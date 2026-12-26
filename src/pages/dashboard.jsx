import {
  Badge,
  Button,
  Card,
  IconButton,
  List,
  ListItem,
  ListItemPrefix,
  ListItemSuffix,
  Tooltip,
} from "@material-tailwind/react";
import DefaultLayout from "../layouts/defaultLayout";
import { useEffect, useMemo, useState } from "react";
import { Analytics } from "../components/analytics/analyticChart";
import { OrderTable } from "../components/molecule/orderTable/orderTable";
import { AddCityDialog } from "../components/molecule/dialogs/addCityDialog";
import { PencilIcon, TrashIcon } from "@heroicons/react/24/solid";
import { UpdateCityDialog } from "../components/molecule/dialogs/updateCityDialog";
import { FastDeliveryConfigDialog } from "../components/molecule/dialogs/fastDeliveryConfigDialog";
import { ShippingCountryDialog } from "../components/molecule/dialogs/shippingCountryDialog";
import { toast } from "react-toastify";
import {
  useDeleteCityMutation,
  useDeleteShippingZoneMutation,
  useGetCustomerQuery,
  useGetPriceListQuery,
  useGetProductTotalQuery,
  useGetShippingZonesQuery,
  useGetTotalRevenueQuery,
  useGetTotalSoldQuery,
} from "../services/api";
import { TruncateString } from "../lib/util/truncateString";
// import { useSelector } from "react-redux";
import { CardDetails } from "../data/cardDetails";
import useDeleteHandler from "../lib/hook/useDeleteHandler";
// import NotificationItem from "../components/notification/NotificationItem";
import { StoreStatusCard } from "../components/molecule/store/StoreStatusCard";
// import { AppUpdateCard } from "../components/molecule/store/AppUpdateCard";

const EMPTY = [];

export default function Dashboard() {
  const { data: customersData, isLoading: l1 } = useGetCustomerQuery({
    page: 1,
    limit: 1,
  });
  const { data: priceListData, isLoading: l2 } = useGetPriceListQuery();
  const { data: shippingData, isLoading: l6 } = useGetShippingZonesQuery();
  const {
    data: productsData,
    isLoading: l3,
    error: productsError,
  } = useGetProductTotalQuery();
  const { data: revenueData, isLoading: l4 } = useGetTotalRevenueQuery();
  const { data: soldData, isLoading: l5 } = useGetTotalSoldQuery();

  // Surface failures instead of silently showing 0
  useEffect(() => {
    if (productsError) console.error("Product total failed:", productsError);
  }, [productsError]);

  const totalCustomer = customersData?.totalItems ?? 0;
  const cityPrice = priceListData?.prices ?? EMPTY;
  const shippingZones = shippingData?.zones ?? EMPTY;
  const totalProducts = productsData?.totalProducts ?? 0;
  const totalRevenue = revenueData?.totalRevenue ?? 0;
  // Accepts either a plain number or an object like { totalSold }
  const totalProductSold =
    typeof soldData === "number" ? soldData : (soldData?.totalSold ?? 0);

  // Notifications are fetched + kept live (socket) by HeaderInfo,
  // so here we only read them from the store.
  //const notifications = useSelector((state) => state.notifications);
  // const sortedNotifications = useMemo(
  //   () =>
  //     notifications
  //       .slice()
  //       .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
  //   [notifications],
  // );

  const sortedCities = useMemo(
    () =>
      cityPrice
        .slice()
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [cityPrice],
  );

  const [openCityDialog, setOpenCityDialog] = useState(false);
  const [updateOpen, setUpdateOpen] = useState(false);
  const [selectedCityId, setSelectedCityId] = useState(null);
  const [fastDeliveryConfigOpen, setFastDeliveryConfigOpen] = useState(false);
  const [shippingDialogOpen, setShippingDialogOpen] = useState(false);
  const [selectedShippingZone, setSelectedShippingZone] = useState(null);

  const [deleteCityMutation] = useDeleteCityMutation();
  const { handleDelete } = useDeleteHandler(deleteCityMutation);
  const [deleteShippingZone] = useDeleteShippingZoneMutation();

  const openAddShipping = () => {
    setSelectedShippingZone(null);
    setShippingDialogOpen(true);
  };

  const openEditShipping = (zone) => {
    setSelectedShippingZone(zone);
    setShippingDialogOpen(true);
  };

  const handleDeleteShipping = async (id) => {
    if (!window.confirm("Remove this shipping country?")) return;
    try {
      await deleteShippingZone(id).unwrap();
      toast.success("Shipping country removed.");
    } catch (error) {
      console.error("Could not remove shipping country:", error);
      toast.error(error?.data?.message || "Could not remove shipping country.");
    }
  };

  if (l1 || l2 || l3 || l4 || l5 || l6) {
    return <div>Loading...</div>;
  }

  const handleOpenCityDialog = () =>
    setOpenCityDialog((prevState) => !prevState);

  const handleUpdateOpen = (CityId) => {
    setSelectedCityId(CityId);
    setUpdateOpen(true);
  };

  return (
    <DefaultLayout>
      <AddCityDialog open={openCityDialog} handleOpen={handleOpenCityDialog} />
      <UpdateCityDialog
        open={updateOpen}
        handleOpen={() => setUpdateOpen(false)}
        CityId={selectedCityId}
      />
      <FastDeliveryConfigDialog
        open={fastDeliveryConfigOpen}
        handleOpen={setFastDeliveryConfigOpen}
      />
      <ShippingCountryDialog
        open={shippingDialogOpen}
        handleOpen={setShippingDialogOpen}
        zone={selectedShippingZone}
      />
      <div className="px-3 pt-6 font-medium my-2">
        <StoreStatusCard />
        {/* <AppUpdateCard /> */}
        <CardDetails
          totalRevenue={totalRevenue}
          totalCustomer={totalCustomer}
          totalProducts={totalProducts}
          totalProductSold={totalProductSold}
        />
        <div className="capitalize pt-8 font-workSans pb-1 text-lg">
          Analytics
        </div>
        <div className="w-full flex gap-5 justify-between">
          <div className="w-[70%]">
            <Analytics />
          </div>
          <div className="w-[30%] mt-3">
            {/* <Card className="w-full mt-9 overflow-y-auto h-[20rem] rounded-md">
              {sortedNotifications.length > 0 ? (
                <List className="my-2 p-0">
                  {sortedNotifications.map((item, index) => (
                    <NotificationItem
                      key={item._id ?? index}
                      item={item}
                      compact
                    />
                  ))}
                </List>
              ) : (
                <div className="mx-auto pt-32 text-mainGreen capitalize text-center">
                  no new notifications <br /> please refresh
                </div>
              )}
            </Card> */}

            <div className="mb-2 mt-8 flex items-center justify-between gap-2">
              <div className="font-workSans text-lg font-semibold">
                Shipping countries
              </div>
              <Badge content={shippingZones.length}>
                <Button className="bg-mainGreen" onClick={openAddShipping}>
                  Add country
                </Button>
              </Badge>
            </div>
            <Card className="w-[95%] mt-2 overflow-y-auto p-4 h-[16rem] rounded-md">
              {shippingZones.length === 0 ? (
                <div className="mx-auto pt-20 text-center text-sm text-gray-500">
                  No export shipping countries yet.
                </div>
              ) : (
                <List className="my-2 p-0">
                  {shippingZones.map((zone) => (
                    <ListItem
                      key={zone._id}
                      className="group rounded-md py-1.5 px-1 text-sm font-normal text-green-gray-700 hover:bg-green-500 hover:text-white focus:bg-green-500 focus:text-white"
                    >
                      <ListItemPrefix className="flex">
                        <Tooltip content="Edit shipping country">
                          <IconButton
                            variant="text"
                            onClick={() => openEditShipping(zone)}
                          >
                            <PencilIcon className="h-4 w-4" />
                          </IconButton>
                        </Tooltip>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="font-medium">
                              {TruncateString({
                                str: zone.name || zone.country,
                                num: 12,
                              })}
                            </span>
                            <span className="text-xs opacity-70">
                              {zone.country}
                            </span>
                          </div>
                          <div className="text-[11px] opacity-80">
                            ₦{Number(zone.ratePerKg).toLocaleString()}/kg · min{" "}
                            {zone.minKg}kg
                            {zone.active ? "" : " · inactive"}
                          </div>
                        </div>
                      </ListItemPrefix>

                      <ListItemSuffix className="flex">
                        <Tooltip content="Delete shipping country">
                          <IconButton
                            variant="text"
                            onClick={() => handleDeleteShipping(zone._id)}
                          >
                            <TrashIcon className="h-4 w-4 text-red-900" />
                          </IconButton>
                        </Tooltip>
                      </ListItemSuffix>
                    </ListItem>
                  ))}
                </List>
              )}
            </Card>
          </div>
        </div>

        <div className="w-full flex mt-10 justify-between">
          <div className="w-[80%]">
            <OrderTable />
          </div>
          <div className="w-[20%]">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="font-workSans text-lg font-semibold">
                Delivery fees by city
              </div>
              <Badge content={cityPrice.length}>
                <Button className="bg-mainGreen" onClick={handleOpenCityDialog}>
                  Add delivery area
                </Button>
              </Badge>
            </div>
            <Card className="w-[95%] mt-9 overflow-y-auto p-4 h-[20rem] rounded-md">
              <List className="my-2 p-0">
                {sortedCities.map((item, index) => (
                  <div key={item._id ?? index}>
                    <ListItem className="group rounded-md py-1.5 px-1 text-sm font-normal text-green-gray-700 hover:bg-green-500 hover:text-white focus:bg-green-500 focus:text-white">
                      <ListItemPrefix className="flex">
                        <Tooltip content="Edit city">
                          <IconButton
                            variant="text"
                            onClick={() => handleUpdateOpen(item?._id)}
                          >
                            <PencilIcon className="h-4 w-4" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip content={item?.city}>
                          <div>
                            {TruncateString({ str: item?.city, num: 15 })}
                          </div>
                        </Tooltip>
                      </ListItemPrefix>

                      <ListItemSuffix className="flex">
                        <div className="font-workSans text-md text-mainGreen hover:text-black">
                          ₦{item?.estimatePrice}
                        </div>

                        <Tooltip content="Delete city">
                          <IconButton
                            variant="text"
                            onClick={() => handleDelete(item._id)}
                          >
                            <TrashIcon className="h-4 w-4 text-red-900" />
                          </IconButton>
                        </Tooltip>
                      </ListItemSuffix>
                    </ListItem>
                  </div>
                ))}
              </List>
            </Card>
            <Button
              variant="outlined"
              className="mt-4 w-[95%]"
              onClick={() => setFastDeliveryConfigOpen(true)}
            >
              Configure fast delivery API
            </Button>
          </div>
        </div>
      </div>
    </DefaultLayout>
  );
}
