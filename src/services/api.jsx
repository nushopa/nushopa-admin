import { fetchBaseQuery, createApi, retry } from "@reduxjs/toolkit/query/react";
import { clearUser } from "../redux/user";
import { toast } from "react-toastify";

export const PORTAL = "admin";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_BASE_URL,
  credentials: "include",
  prepareHeaders: (headers) => {
    headers.set("X-Portal", PORTAL);
    return headers;
  },
});

const retryingBaseQuery = retry(
  async (args, api, extraOptions) => {
    const result = await rawBaseQuery(args, api, extraOptions);
    const status = result.error?.status;
    if (typeof status === "number" && status < 500) retry.fail(result.error);
    return result;
  },
  {
    maxRetries: 0,
    backoff: (attempt) =>
      new Promise((resolve) =>
        setTimeout(resolve, Math.min(1500 * (attempt + 1), 8000)),
      ),
  },
);

// A 401 from these means wrong credentials, not "session ended".
const AUTH_FLOW_ENDPOINTS = new Set([
  "loginAdmin",
  "requestPhoneOtp",
  "verifyPhoneOtp",
  "createAdmin",
  "verifyRegistrationOTP",
  "resendRegistrationOTP",
  "logoutAdmin",
]);

const baseQuery = async (args, api, extraOptions) => {
  const result = await retryingBaseQuery(args, api, extraOptions);

  if (result.error?.status === 401 && !AUTH_FLOW_ENDPOINTS.has(api.endpoint)) {
    if (api.endpoint === "getProfile") {
      // The server itself says there is no valid session.
      const wasSignedIn = api.getState().user?.isLoggedIn;
      api.dispatch(clearUser());
      if (wasSignedIn) {
        toast.info("Your session has expired. Please sign in again.", {
          toastId: "session-expired",
        });
      }
    } else {
      // Some other request was rejected: re-check the session instead of
      // guessing. If it really ended, getProfile fails with 401 and
      // <ProtectedRoute/> redirects to /sign-in.
      api.dispatch(adminApi.util.invalidateTags(["Admin"]));
    }
  }
  return result;
};

const paged = ({ page = 1, limit = 15 } = {}) => ({ page, limit });

export const adminApi = createApi({
  reducerPath: "adminApi",
  tagTypes: [
    "Admin",
    "Advert",
    "Product",
    "Customer",
    "Distributor",
    "Market",
    "Newsletter",
    "Driver",
    "Order",
    "Notification",
    "PriceList",
    "ShippingZone",
    "DeliveryProvider",
    "Contact",
    "Store",
    "AppUpdate",
    "Ingredient",
    "Referral",
    "Story",
    "Category",
    "Department",
    "Analytics",
    "ErrorLog",
  ],
  baseQuery,
  endpoints: (builder) => ({
    // ---------- Auth / session ----------
    loginAdmin: builder.mutation({
      query: (data) => ({ url: "login", method: "POST", body: data }),
      invalidatesTags: ["Admin"],
    }),
    requestPhoneOtp: builder.mutation({
      query: (data) => ({
        url: "auth/phone-login/request-otp",
        method: "POST",
        body: data,
      }),
    }),
    verifyPhoneOtp: builder.mutation({
      query: (data) => ({
        url: "auth/phone-login/verify-otp",
        method: "POST",
        body: data,
      }),
    }),
    createAdmin: builder.mutation({
      query: (data) => ({ url: "create", method: "POST", body: data }),
    }),
    // NOTE: adjust these URLs to match your customer router.
    verifyRegistrationOTP: builder.mutation({
      query: (data) => ({ url: "verify-otp", method: "POST", body: data }),
    }),
    resendRegistrationOTP: builder.mutation({
      query: (data) => ({ url: "resend-otp", method: "POST", body: data }),
    }),
    getProfile: builder.query({
      query: () => "profile",
      providesTags: ["Admin"],
      // Don't treat a sleeping/slow API as "logged out": retry for ~40s.
      extraOptions: { maxRetries: 6 },
    }),
    logoutAdmin: builder.mutation({
      query: () => ({ url: "logout", method: "POST" }),
    }),

    // ---------- Products (aligned with product.router.js) ----------
    singleProduct: builder.query({
      query: (id) => `product/${id}`,
      providesTags: ["Product"],
    }),
    // Backend filters by `q` (product_cat), not `product_cat`
    relatedProducts: builder.query({
      query: (productCat) =>
        `product?department=all&q=${encodeURIComponent(productCat)}`,
      providesTags: ["Product"],
    }),
    getProduct: builder.query({
      query: () => "product?department=all",
      providesTags: ["Product"],
    }),
    getProducts: builder.query({
      query: (args) => ({
        url: "product",
        params: {
          ...paged(args),
          department: args?.department || "all",
          ...(args?.search ? { search: args.search } : {}),
        },
      }),
      providesTags: ["Product"],
    }),
    // Returns { totalProducts }
    getProductTotal: builder.query({
      query: () => "product/count",
      providesTags: ["Product"],
    }),
    addProduct: builder.mutation({
      query: (data) => ({ url: "product", method: "POST", body: data }),
      invalidatesTags: ["Product"],
    }),
    updateProduct: builder.mutation({
      query: (data) => ({ url: "product", method: "PUT", body: data }),
      invalidatesTags: ["Product"],
    }),
    toggleProductStock: builder.mutation({
      query: ({ id, out_of_stock }) => ({
        url: "product/stock",
        method: "PATCH",
        body: { id, out_of_stock },
      }),
      invalidatesTags: ["Product"],
    }),
    // Admin switch: stop / resume customers ordering one product.
    toggleProductDisabled: builder.mutation({
      query: ({ id, is_disabled }) => ({
        url: "product/disable",
        method: "PATCH",
        body: { id, is_disabled },
      }),
      invalidatesTags: ["Product"],
    }),
    deleteProduct: builder.mutation({
      query: (id) => ({ url: `product/${id}`, method: "DELETE" }),
      invalidatesTags: ["Product"],
    }),
    getCategory: builder.query({ query: () => "category/get" }),

    getAdminCategories: builder.query({
      query: (department) => ({
        url: "category/admin/all",
        params: department ? { department } : {},
      }),
      providesTags: ["Category"],
    }),
    addCategory: builder.mutation({
      query: (data) => ({ url: "category/add", method: "POST", body: data }),
      invalidatesTags: ["Category"],
    }),
    updateCategory: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `category/update/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Category", "Product"],
    }),
    deleteCategory: builder.mutation({
      query: (id) => ({ url: `category/delete/${id}`, method: "DELETE" }),
      invalidatesTags: ["Category"],
    }),
    reorderCategories: builder.mutation({
      query: ({ department, ids }) => ({
        url: "category/reorder",
        method: "PUT",
        body: { ...(department ? { department } : {}), ids },
      }),
      invalidatesTags: ["Category"],
    }),

    // ---------- Departments ----------
    getDepartments: builder.query({
      query: () => "department/all",
      providesTags: ["Department"],
    }),
    addDepartment: builder.mutation({
      query: (data) => ({ url: "department", method: "POST", body: data }),
      invalidatesTags: ["Department"],
    }),
    updateDepartment: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `department/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Department"],
    }),

    // ---------- Orders ----------
    getOrders: builder.query({
      query: (args) => ({
        url: "order",
        params: {
          ...paged(args),
          ...(args?.order_type && args.order_type !== "all"
            ? { order_type: args.order_type }
            : {}),
        },
      }),
      providesTags: ["Order"],
    }),
    updateOrderClassification: builder.mutation({
      query: (data) => ({
        url: "order/classification",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Order"],
    }),
    getOrder: builder.query({
      query: (orderID) => `order/${orderID}`,
      providesTags: ["Order"],
    }),
    getTotalRevenue: builder.query({
      query: () => "order/total/order",
      providesTags: ["Order"],
    }),
    getTotalSold: builder.query({
      query: () => "order/total/sold",
      providesTags: ["Order"],
    }),
    getAssignedDriver: builder.query({
      query: (orderID) => `order/driver/assigned/${orderID}`,
      providesTags: ["Order"],
    }),
    getAssignedDistributor: builder.query({
      query: (orderID) => `order/assigned/${orderID}`,
      providesTags: ["Order"],
    }),
    // Which order (if any) a distributor is currently linked to.
    // Confirm this route exists on your backend.
    getDistributorAssignment: builder.query({
      query: (distributorID) => `order/assigned-distributor/${distributorID}`,
      providesTags: ["Order"],
    }),
    getDistributorOrders: builder.query({
      query: (distributorID) => `order/distributor/${distributorID}`,
      providesTags: ["Order"],
    }),
    updateStatus: builder.mutation({
      query: (data) => ({ url: "order/update", method: "PUT", body: data }),
      invalidatesTags: ["Order"],
    }),
    updateAssign: builder.mutation({
      query: ({ orderID, distributorID }) => ({
        url: "order/assign",
        method: "POST",
        body: { orderID, distributorID },
      }),
      invalidatesTags: ["Order"],
    }),
    // distributorID is optional so both old and new callers work.
    updateUnassign: builder.mutation({
      query: ({ orderID, distributorID }) => ({
        url: "order/unassign",
        method: "POST",
        body: { orderID, distributorID },
      }),
      invalidatesTags: ["Order"],
    }),
    assignDriver: builder.mutation({
      query: ({ orderID, driverID }) => ({
        url: "order/assign-driver",
        method: "PUT",
        body: { orderID, driverID },
      }),
      invalidatesTags: ["Order"],
    }),
    unassignDriver: builder.mutation({
      query: ({ orderID }) => ({
        url: "order/unassign-driver",
        method: "PUT",
        body: { orderID },
      }),
      invalidatesTags: ["Order"],
    }),

    // ---------- Customers ----------
    getCustomer: builder.query({
      query: (args) => ({ url: "customers", params: paged(args) }),
      providesTags: ["Customer"],
    }),
    singleCustomer: builder.query({
      query: (id) => `customers/${id}`,
      providesTags: ["Customer"],
    }),
    deleteCustomer: builder.mutation({
      query: (id) => ({ url: `customers/${id}`, method: "DELETE" }),
      invalidatesTags: ["Customer", "Distributor"],
    }),

    // ---------- Distributors ----------
    getDistributors: builder.query({
      query: (args) => ({
        url: "customers/distributors",
        params: {
          ...paged(args),
          assignmentEligible: args?.assignmentEligible,
        },
      }),
      providesTags: ["Distributor"],
    }),
    getDistributor: builder.query({
      query: (id) => `customers/distributors/${id}`,
      providesTags: ["Distributor"],
    }),
    addDistributors: builder.mutation({
      query: (data) => ({
        url: "create",
        method: "POST",
        body: { ...data, role: 6000 },
      }),
      invalidatesTags: ["Distributor", "Customer"],
    }),
    updateDistributors: builder.mutation({
      query: (data) => ({ url: "update/profile", method: "PUT", body: data }),
      invalidatesTags: ["Distributor", "Customer"],
    }),
    deleteDistributor: builder.mutation({
      query: (id) => ({ url: `customers/${id}`, method: "DELETE" }),
      invalidatesTags: ["Distributor", "Customer"],
    }),
    patchDistributorStatus: builder.mutation({
      query: ({ id, status, reason }) => ({
        url: `customers/distributors/${id}/status`,
        method: "PATCH",
        body: { status, reason },
      }),
      invalidatesTags: ["Distributor"],
    }),

    // ---------- Drivers ----------
    getDrivers: builder.query({
      query: (args) => ({
        url: "driver",
        params: {
          ...paged(args),
          assignmentEligible: args?.assignmentEligible,
        },
      }),
      providesTags: ["Driver"],
    }),
    getDriver: builder.query({
      query: (id) => `driver/${id}`,
      providesTags: ["Driver"],
    }),
    setDriverReview: builder.mutation({
      query: ({ id, review }) => ({
        url: `driver/${id}/review`,
        method: "PUT",
        body: { review },
      }),
      invalidatesTags: ["Driver"],
    }),
    deleteDriver: builder.mutation({
      query: (id) => ({ url: `driver/${id}`, method: "DELETE" }),
      invalidatesTags: ["Driver"],
    }),

    // ---------- Markets ----------
    getMarkets: builder.query({
      query: (args) => ({ url: "marketplace/market", params: paged(args) }),
      providesTags: ["Market"],
    }),
    addMarket: builder.mutation({
      query: (data) => ({
        url: "marketplace/add-market",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Market"],
    }),
    updateMarket: builder.mutation({
      query: (data) => ({
        url: "marketplace/market",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Market"],
    }),
    deleteMarket: builder.mutation({
      query: (id) => ({
        url: `marketplace/delete-market/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Market"],
    }),

    // ---------- Price list (cities) ----------
    getPriceList: builder.query({
      query: () => "pricelist",
      providesTags: ["PriceList"],
    }),
    addCity: builder.mutation({
      query: (data) => ({ url: "pricelist/add", method: "POST", body: data }),
      invalidatesTags: ["PriceList"],
    }),
    updateCity: builder.mutation({
      query: (data) => ({ url: "pricelist/edit", method: "PUT", body: data }),
      invalidatesTags: ["PriceList"],
    }),
    deleteCity: builder.mutation({
      query: (id) => ({ url: `pricelist/delete/${id}`, method: "DELETE" }),
      invalidatesTags: ["PriceList"],
    }),

    // ---------- Shipping countries (export shipping zones) ----------
    getShippingZones: builder.query({
      query: () => "shipping-zones/all",
      providesTags: ["ShippingZone"],
    }),
    addShippingZone: builder.mutation({
      query: (data) => ({
        url: "shipping-zones/add",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["ShippingZone"],
    }),
    updateShippingZone: builder.mutation({
      query: (data) => ({
        url: "shipping-zones/edit",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["ShippingZone"],
    }),
    deleteShippingZone: builder.mutation({
      query: (id) => ({ url: `shipping-zones/delete/${id}`, method: "DELETE" }),
      invalidatesTags: ["ShippingZone"],
    }),
    getFastDeliveryConfig: builder.query({
      query: () => "checkout/delivery-provider",
      providesTags: ["DeliveryProvider"],
    }),
    updateFastDeliveryConfig: builder.mutation({
      query: (data) => ({
        url: "checkout/delivery-provider",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["DeliveryProvider"],
    }),

    // ---------- Referral rewards (1GB data for 5 paying referrals) ----------
    getReferralRewards: builder.query({
      query: ({
        status = "pending_approval",
        search = "",
        page = 1,
        limit = 15,
      } = {}) => ({
        url: "referral/admin/rewards",
        params: { status, search, page, limit },
      }),
      providesTags: ["Referral"],
    }),
    approveReferralReward: builder.mutation({
      query: ({ id, network, note }) => ({
        url: `referral/admin/rewards/${id}/approve`,
        method: "POST",
        body: { network, note },
      }),
      invalidatesTags: ["Referral"],
    }),
    rejectReferralReward: builder.mutation({
      query: ({ id, reason }) => ({
        url: `referral/admin/rewards/${id}/reject`,
        method: "POST",
        body: { reason },
      }),
      invalidatesTags: ["Referral"],
    }),
    markReferralRewardCredited: builder.mutation({
      query: ({ id, reference }) => ({
        url: `referral/admin/rewards/${id}/mark-credited`,
        method: "POST",
        body: { reference },
      }),
      invalidatesTags: ["Referral"],
    }),
    checkReferralRewardStatus: builder.mutation({
      query: (id) => ({
        url: `referral/admin/rewards/${id}/check-status`,
        method: "POST",
      }),
      invalidatesTags: ["Referral"],
    }),
    retryReferralReward: builder.mutation({
      query: ({ id, network }) => ({
        url: `referral/admin/rewards/${id}/retry`,
        method: "POST",
        body: { network },
      }),
      invalidatesTags: ["Referral"],
    }),

    // ---------- Newsletter ----------
    getNewsletter: builder.query({
      query: (args) => ({ url: "news", params: paged(args) }),
      providesTags: ["Newsletter"],
    }),
    deleteNewsletter: builder.mutation({
      query: (id) => ({ url: `news/${id}`, method: "DELETE" }),
      invalidatesTags: ["Newsletter"],
    }),

    // ---------- Support / contact ----------
    getContacts: builder.query({
      query: (args) => ({ url: "contact", params: paged(args) }),
      providesTags: ["Contact"],
    }),

    // ---------- Notifications ----------
    // Admin feed: { notifications: [{..., read}], unreadCount }
    getNotifications: builder.query({
      query: () => "notification/admin",
      providesTags: ["Notification"],
    }),
    markNotificationRead: builder.mutation({
      query: (id) => ({
        url: `notification/admin/${id}/read`,
        method: "PATCH",
      }),
      invalidatesTags: ["Notification"],
    }),
    markAllNotificationsRead: builder.mutation({
      query: () => ({ url: "notification/admin/read-all", method: "PATCH" }),
      invalidatesTags: ["Notification"],
    }),

    // ---------- Ingredient lists ----------
    getIngredientLists: builder.query({
      query: () => "ingredients/admin/all",
      providesTags: ["Ingredient"],
    }),
    getIngredientList: builder.query({
      query: (id) => `ingredients/admin/${id}`,
      providesTags: ["Ingredient"],
    }),
    createIngredientList: builder.mutation({
      query: (body) => ({ url: "ingredients", method: "POST", body }),
      invalidatesTags: ["Ingredient"],
    }),
    updateIngredientList: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `ingredients/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Ingredient"],
    }),
    deleteIngredientList: builder.mutation({
      query: (id) => ({ url: `ingredients/${id}`, method: "DELETE" }),
      invalidatesTags: ["Ingredient"],
    }),

    // ---------- Stories / blog ----------
    getStories: builder.query({
      query: () => "stories/admin/all",
      providesTags: ["Story"],
    }),
    getStory: builder.query({
      query: (id) => `stories/admin/${id}`,
      providesTags: ["Story"],
    }),
    createStory: builder.mutation({
      query: (body) => ({ url: "stories", method: "POST", body }),
      invalidatesTags: ["Story"],
    }),
    updateStory: builder.mutation({
      query: ({ id, body }) => ({ url: `stories/${id}`, method: "PUT", body }),
      invalidatesTags: ["Story"],
    }),
    deleteStory: builder.mutation({
      query: (id) => ({ url: `stories/${id}`, method: "DELETE" }),
      invalidatesTags: ["Story"],
    }),
    addIngredientItem: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `ingredients/${id}/items`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Ingredient"],
    }),
    updateIngredientItem: builder.mutation({
      query: ({ id, productId, quantity }) => ({
        url: `ingredients/${id}/items/${productId}`,
        method: "PATCH",
        body: { quantity },
      }),
      invalidatesTags: ["Ingredient"],
    }),
    removeIngredientItem: builder.mutation({
      query: ({ id, productId }) => ({
        url: `ingredients/${id}/items/${productId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Ingredient"],
    }),

    // ---------- Market open / closed ----------
    getStoreStatus: builder.query({
      query: () => "store/status",
      providesTags: ["Store"],
    }),
    updateStoreStatus: builder.mutation({
      query: (data) => ({ url: "store/status", method: "PATCH", body: data }),
      invalidatesTags: ["Store"],
    }),

    // ---------- Mobile app update policy ----------
    getAppUpdatePolicy: builder.query({
      query: () => "app/update-policy",
      providesTags: ["AppUpdate"],
    }),
    updateAppUpdatePolicy: builder.mutation({
      query: (data) => ({
        url: "app/update-policy",
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: ["AppUpdate"],
    }),

    // ---------- Adverts ----------
    // type: "normal" | "promotion" | undefined (all)
    getAdverts: builder.query({
      query: (type) => (type ? `adverts?type=${type}` : "adverts"),
      providesTags: ["Advert"],
    }),
    uploadAdvert: builder.mutation({
      query: (data) => ({ url: "adverts", method: "POST", body: data }),
      invalidatesTags: ["Advert"],
    }),
    editAdvert: builder.mutation({
      query: ({ id, data }) => ({
        url: `adverts/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Advert"],
    }),
    deleteAdvert: builder.mutation({
      query: (id) => ({ url: `adverts/${id}`, method: "DELETE" }),
      invalidatesTags: ["Advert"],
    }),

    // ---------- Mobile analytics / abandonment reminders ----------
    getAnalyticsOverview: builder.query({
      query: (days = 30) => `analytics/overview?days=${days}`,
      providesTags: ["Analytics"],
    }),
    getAbandonmentList: builder.query({
      query: ({ days = 30, stage = "all", q = "", limit = 100 } = {}) => {
        const params = new URLSearchParams({
          days: String(days),
          stage,
          limit: String(limit),
        });
        if (q.trim()) params.set("q", q.trim());
        return `analytics/abandonment?${params.toString()}`;
      },
      providesTags: ["Analytics"],
    }),
    sendAbandonmentReminders: builder.mutation({
      query: (body) => ({
        url: "analytics/reminders",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Analytics", "Notification"],
    }),

    // ---------- App Support error logs ----------
    getErrorLogs: builder.query({
      query: ({
        days = 7,
        source = "all",
        level = "all",
        status = "open",
        q = "",
        limit = 100,
      } = {}) => {
        const params = new URLSearchParams({
          days: String(days),
          status,
          limit: String(limit),
        });
        if (source !== "all") params.set("source", source);
        if (level !== "all") params.set("level", level);
        if (q.trim()) params.set("q", q.trim());
        return `support/errors?${params.toString()}`;
      },
      providesTags: ["ErrorLog"],
    }),
    updateErrorLog: builder.mutation({
      query: ({ id, resolved }) => ({
        url: `support/errors/${id}`,
        method: "PATCH",
        body: { resolved },
      }),
      invalidatesTags: ["ErrorLog"],
    }),
    deleteErrorLog: builder.mutation({
      query: (id) => ({ url: `support/errors/${id}`, method: "DELETE" }),
      invalidatesTags: ["ErrorLog"],
    }),
  }),
});

export const {
  useLoginAdminMutation,
  useRequestPhoneOtpMutation,
  useVerifyPhoneOtpMutation,
  useCreateAdminMutation,
  useVerifyRegistrationOTPMutation,
  useResendRegistrationOTPMutation,
  useGetProfileQuery,
  useLogoutAdminMutation,
  useSingleProductQuery,
  useRelatedProductsQuery,
  useGetProductQuery,
  useGetProductsQuery,
  useGetProductTotalQuery,
  useAddProductMutation,
  useUpdateProductMutation,
  useToggleProductStockMutation,
  useToggleProductDisabledMutation,
  useDeleteProductMutation,
  useGetCategoryQuery,
  useGetOrdersQuery,
  useGetOrderQuery,
  useUpdateOrderClassificationMutation,
  useGetTotalRevenueQuery,
  useGetTotalSoldQuery,
  useGetAssignedDriverQuery,
  useGetAssignedDistributorQuery,
  useGetDistributorAssignmentQuery,
  useGetDistributorOrdersQuery,
  useUpdateStatusMutation,
  useUpdateAssignMutation,
  useUpdateUnassignMutation,
  useAssignDriverMutation,
  useUnassignDriverMutation,
  useGetCustomerQuery,
  useSingleCustomerQuery,
  useDeleteCustomerMutation,
  useGetDistributorsQuery,
  useGetDistributorQuery,
  useAddDistributorsMutation,
  useUpdateDistributorsMutation,
  useDeleteDistributorMutation,
  usePatchDistributorStatusMutation,
  useGetDriversQuery,
  useGetDriverQuery,
  useSetDriverReviewMutation,
  useDeleteDriverMutation,
  useGetMarketsQuery,
  useAddMarketMutation,
  useUpdateMarketMutation,
  useDeleteMarketMutation,
  useGetPriceListQuery,
  useAddCityMutation,
  useUpdateCityMutation,
  useDeleteCityMutation,
  useGetShippingZonesQuery,
  useAddShippingZoneMutation,
  useUpdateShippingZoneMutation,
  useDeleteShippingZoneMutation,
  useGetFastDeliveryConfigQuery,
  useUpdateFastDeliveryConfigMutation,
  useGetNewsletterQuery,
  useGetReferralRewardsQuery,
  useApproveReferralRewardMutation,
  useRejectReferralRewardMutation,
  useMarkReferralRewardCreditedMutation,
  useCheckReferralRewardStatusMutation,
  useRetryReferralRewardMutation,
  useDeleteNewsletterMutation,
  useGetContactsQuery,
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useGetIngredientListsQuery,
  useGetIngredientListQuery,
  useCreateIngredientListMutation,
  useUpdateIngredientListMutation,
  useDeleteIngredientListMutation,
  useGetStoriesQuery,
  useGetStoryQuery,
  useCreateStoryMutation,
  useUpdateStoryMutation,
  useDeleteStoryMutation,
  useAddIngredientItemMutation,
  useUpdateIngredientItemMutation,
  useRemoveIngredientItemMutation,
  useGetStoreStatusQuery,
  useUpdateStoreStatusMutation,
  useGetAppUpdatePolicyQuery,
  useUpdateAppUpdatePolicyMutation,
  useGetAdvertsQuery,
  useUploadAdvertMutation,
  useEditAdvertMutation,
  useDeleteAdvertMutation,
  useGetAdminCategoriesQuery,
  useAddCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
  useReorderCategoriesMutation,
  useGetDepartmentsQuery,
  useAddDepartmentMutation,
  useUpdateDepartmentMutation,
  useGetAnalyticsOverviewQuery,
  useGetAbandonmentListQuery,
  useSendAbandonmentRemindersMutation,
  useGetErrorLogsQuery,
  useUpdateErrorLogMutation,
  useDeleteErrorLogMutation,
} = adminApi;
