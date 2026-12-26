import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  ArrowPathIcon,
  CheckCircleIcon,
  MagnifyingGlassIcon,
  PaperAirplaneIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import DefaultLayout from "../layouts/defaultLayout";
import {
  useGetAbandonmentListQuery,
  useGetAnalyticsOverviewQuery,
  useSendAbandonmentRemindersMutation,
} from "../services/api";

const PERIODS = [7, 30, 90];
const STAGES = [
  { value: "all", label: "All" },
  { value: "cart", label: "Items in cart" },
  { value: "checkout", label: "Unfinished checkout" },
];
const MAX_TITLE = 120;
const MAX_BODY = 300;

const currency = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

const numberFormat = new Intl.NumberFormat("en-NG");

const formatMoney = (value) => currency.format(Number(value) || 0);

const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const relativeTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60 * 1000) return "just now";
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 14) return `${days}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const PUSH_STATUS = {
  reachable: {
    label: "Push reachable",
    className: "bg-green-100 text-green-800",
  },
  promo_disabled: {
    label: "Promo push off",
    className: "bg-amber-100 text-amber-800",
  },
  push_disabled: { label: "Push off", className: "bg-gray-200 text-gray-700" },
  no_device: { label: "No device", className: "bg-gray-100 text-gray-500" },
};

const STAGE_BADGE = {
  cart: { label: "In cart", className: "bg-lightOrange text-amber-900" },
  checkout: {
    label: "Unfinished checkout",
    className: "bg-lightRed text-red-800",
  },
};

function StatCard({ label, value, helper, loading, tone = "default" }) {
  const toneClass =
    tone === "warning"
      ? "border-amber-200 bg-amber-50"
      : tone === "danger"
        ? "border-red-200 bg-red-50"
        : "border-gray-200 bg-white";
  return (
    <div className={`rounded-xl border p-4 shadow-sm ${toneClass}`}>
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
        {label}
      </p>
      {loading ? (
        <div className="mt-2 h-7 w-20 animate-pulse rounded bg-gray-200" />
      ) : (
        <p className="mt-1 text-2xl font-semibold text-gray-900">{value}</p>
      )}
      {helper ? <p className="mt-1 text-xs text-gray-500">{helper}</p> : null}
    </div>
  );
}

function TrendChart({ daily }) {
  const recent = useMemo(() => (daily || []).slice(-14), [daily]);
  const max = useMemo(
    () =>
      Math.max(
        1,
        ...recent.map((day) => Math.max(day.visits || 0, day.orders || 0)),
      ),
    [recent],
  );

  if (recent.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-gray-500">
        No daily activity yet for this period.
      </p>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-4 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-mainGreen" />
          App opens
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-mainPurple" />
          Orders
        </span>
      </div>
      <div className="mt-3 flex h-40 items-end gap-1.5 overflow-x-auto border-b border-gray-200 pb-1">
        {recent.map((day) => (
          <div
            key={day.date}
            className="flex h-full min-w-[28px] flex-1 flex-col justify-end"
            title={`${day.date}: ${day.visits} app opens, ${day.orders} orders, ${formatMoney(day.revenue)}`}
          >
            <div className="flex h-full items-end justify-center gap-[2px]">
              <div
                className="w-2.5 rounded-t bg-mainGreen/80"
                style={{
                  height: `${Math.max((day.visits / max) * 100, day.visits ? 4 : 0)}%`,
                }}
              />
              <div
                className="w-2.5 rounded-t bg-mainPurple/80"
                style={{
                  height: `${Math.max((day.orders / max) * 100, day.orders ? 4 : 0)}%`,
                }}
              />
            </div>
            <span className="mt-1 text-center text-[10px] text-gray-500">
              {day.date.slice(5)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PushBadge({ status }) {
  const config = PUSH_STATUS[status] || PUSH_STATUS.no_device;
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${config.className}`}
    >
      {config.label}
    </span>
  );
}

function StageBadge({ entry }) {
  const config = STAGE_BADGE[entry.stage] || STAGE_BADGE.cart;
  return (
    <div className="flex flex-col items-start gap-1">
      <span
        className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${config.className}`}
      >
        {config.label}
      </span>
      {entry.stage === "checkout" &&
      entry.failureReason === "payment_failed" ? (
        <span className="text-[11px] text-red-600">Payment failed</span>
      ) : null}
      {entry.stage === "checkout" &&
      entry.failureReason === "checkout_not_completed" ? (
        <span className="text-[11px] text-gray-500">Left before paying</span>
      ) : null}
    </div>
  );
}

export default function AnalyticsPage() {
  const [days, setDays] = useState(30);
  const [stage, setStage] = useState("all");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selected, setSelected] = useState(() => new Set());
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 350);
    return () => clearTimeout(timer);
  }, [query]);

  const {
    data: overview,
    isLoading: loadingOverview,
    isFetching: fetchingOverview,
    isError: overviewError,
    refetch: refetchOverview,
  } = useGetAnalyticsOverviewQuery(days);

  const {
    data: listData,
    isLoading: loadingList,
    isFetching: fetchingList,
    isError: listError,
    refetch: refetchList,
  } = useGetAbandonmentListQuery({
    days,
    stage,
    q: debouncedQuery,
    limit: 200,
  });

  const [sendReminders, { isLoading: sending }] =
    useSendAbandonmentRemindersMutation();

  const entries = useMemo(() => listData?.entries ?? [], [listData]);
  const summary = overview?.abandonment ?? listData?.summary;

  useEffect(() => {
    const validIds = new Set(entries.map((entry) => entry.customerId));
    setSelected((prev) => {
      const next = new Set(Array.from(prev).filter((id) => validIds.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [entries]);

  const reachableEntries = useMemo(
    () => entries.filter((entry) => entry.pushReachable),
    [entries],
  );
  const allSelected =
    entries.length > 0 &&
    entries.every((entry) => selected.has(entry.customerId));

  const toggleSelected = (customerId) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(customerId)) next.delete(customerId);
      else next.add(customerId);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected((prev) => {
      if (allSelected) {
        const next = new Set(prev);
        entries.forEach((entry) => next.delete(entry.customerId));
        return next;
      }
      const next = new Set(prev);
      entries.forEach((entry) => next.add(entry.customerId));
      return next;
    });
  };

  const selectReachable = () => {
    setSelected(new Set(reachableEntries.map((entry) => entry.customerId)));
  };

  const handleSend = async () => {
    const customerIds = Array.from(selected);
    if (customerIds.length === 0) {
      toast.error("Select at least one customer to remind.");
      return;
    }
    if (title.length > MAX_TITLE || body.length > MAX_BODY) {
      toast.error("Reminder title or message is too long.");
      return;
    }

    const ok = window.confirm(
      `Send a reminder to ${customerIds.length} customer${
        customerIds.length === 1 ? "" : "s"
      }? Customers with promo notifications turned off still get the in-app notification, but no push.`,
    );
    if (!ok) return;

    try {
      const res = await sendReminders({
        customerIds,
        title: title.trim() || undefined,
        body: body.trim() || undefined,
        days,
      }).unwrap();
      const parts = [
        `Reminded ${res.notified || 0} customer${res.notified === 1 ? "" : "s"}`,
        `${res.pushDelivered || 0} push delivered`,
      ];
      if (res.skipped) parts.push(`${res.skipped} skipped`);
      if (res.failed) parts.push(`${res.failed} failed`);
      toast.success(parts.join(" · "));
      if (res.notified > 0) {
        setSelected(new Set());
        setTitle("");
        setBody("");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Could not send reminders.");
    }
  };

  const selectedCount = selected.size;
  const visits = overview?.visits;
  const orders = overview?.orders;

  return (
    <DefaultLayout>
      <div className="px-4 py-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-mainGreen">Analytics</h1>
            <p className="text-sm text-gray-500">
              App visits, orders, and customers who left items in their cart or
              stopped mid-checkout.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-gray-200 bg-white p-1">
              {PERIODS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setDays(option)}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    days === option
                      ? "bg-mainGreen text-white"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  {option} days
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                refetchOverview();
                refetchList();
              }}
              disabled={fetchingOverview || fetchingList}
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <ArrowPathIcon
                className={`h-4 w-4 ${fetchingOverview || fetchingList ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>
        </div>

        {overviewError ? (
          <div className="mb-4 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>Could not load the analytics overview.</span>
            <button
              type="button"
              onClick={refetchOverview}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        ) : null}

        <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          <StatCard
            label="Unique visitors"
            value={numberFormat.format(visits?.uniqueVisitors ?? 0)}
            helper={`${numberFormat.format(visits?.registeredVisitors ?? 0)} signed in · ${numberFormat.format(visits?.anonymousVisitors ?? 0)} guests`}
            loading={loadingOverview}
          />
          <StatCard
            label="App opens"
            value={numberFormat.format(visits?.totalVisits ?? 0)}
            helper="Consented app launches"
            loading={loadingOverview}
          />
          <StatCard
            label="Orders"
            value={numberFormat.format(orders?.totalOrders ?? 0)}
            helper={`${numberFormat.format(orders?.ordersToday ?? 0)} today`}
            loading={loadingOverview}
          />
          <StatCard
            label="Revenue"
            value={formatMoney(orders?.totalRevenue)}
            helper={`Avg ${formatMoney(orders?.averageOrderValue)} per order`}
            loading={loadingOverview}
          />
          <StatCard
            label="Push reachable"
            value={numberFormat.format(summary?.reachable ?? 0)}
            helper={`${numberFormat.format(summary?.unreachable ?? 0)} unreachable`}
            loading={loadingOverview && loadingList}
          />
          <StatCard
            label="Items in cart"
            value={numberFormat.format(summary?.cartOnly ?? 0)}
            helper={formatMoney(summary?.cartValue)}
            loading={loadingOverview && loadingList}
            tone="warning"
          />
          <StatCard
            label="Unfinished checkout"
            value={numberFormat.format(summary?.checkout ?? 0)}
            helper={formatMoney(summary?.checkoutValue)}
            loading={loadingOverview && loadingList}
            tone="danger"
          />
          <StatCard
            label="Abandoned value"
            value={formatMoney(summary?.totalValue)}
            helper={`${numberFormat.format(summary?.totalCustomers ?? 0)} customers to follow up`}
            loading={loadingOverview && loadingList}
          />
        </div>

        {visits?.trackingNote ? (
          <p className="mb-6 -mt-3 text-xs text-gray-500">
            {visits.trackingNote} Orders and revenue come from completed orders.
          </p>
        ) : null}

        <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm lg:col-span-2">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-900">
                Last 14 days
              </h2>
            </div>
            {loadingOverview ? (
              <div className="h-44 w-full animate-pulse rounded bg-gray-100" />
            ) : (
              <TrendChart daily={overview?.daily} />
            )}
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-base font-semibold text-gray-900">
              Most viewed screens
            </h2>
            {loadingOverview ? (
              <div className="space-y-2">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-6 w-full animate-pulse rounded bg-gray-100"
                  />
                ))}
              </div>
            ) : overview?.topScreens?.length ? (
              <ul className="space-y-2">
                {overview.topScreens.map((screen) => (
                  <li
                    key={screen.route}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="truncate font-mono text-gray-700">
                      {screen.route === "/" ? "/ (Home)" : screen.route}
                    </span>
                    <span className="ml-3 shrink-0 rounded-full bg-lightGreen px-2 py-0.5 text-xs font-medium text-mainGreen">
                      {numberFormat.format(screen.views)} views
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-gray-500">
                No screen views recorded yet.
              </p>
            )}

            {orders?.byType?.length ? (
              <div className="mt-5 border-t border-gray-100 pt-4">
                <h3 className="mb-2 text-sm font-semibold text-gray-900">
                  Orders by type
                </h3>
                <ul className="space-y-1.5">
                  {orders.byType.map((row) => (
                    <li
                      key={row.orderType}
                      className="flex items-center justify-between text-sm capitalize"
                    >
                      <span className="text-gray-600">{row.orderType}</span>
                      <span className="text-gray-900">
                        {numberFormat.format(row.orders)} ·{" "}
                        {formatMoney(row.revenue)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-4">
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                Cart &amp; checkout follow-up
              </h2>
              <p className="text-xs text-gray-500">
                Customers with items still in their cart, or a checkout they did
                not finish (payment failed or pending for 10+ minutes).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {STAGES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setStage(option.value)}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${
                    stage === option.value
                      ? "border-mainGreen bg-mainGreen text-white"
                      : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b border-gray-100 p-4">
            <div className="relative min-w-[220px] flex-1">
              <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, email, phone or customer id"
                className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-mainGreen"
              />
            </div>
            <span className="text-xs text-gray-500">
              {numberFormat.format(listData?.total ?? entries.length)} found
              {(listData?.total ?? 0) > entries.length
                ? ` (showing ${entries.length})`
                : ""}
            </span>
          </div>

          {listError ? (
            <div className="flex items-center justify-between px-4 py-6 text-sm text-red-700">
              <span>Could not load customers with unfinished carts.</span>
              <button
                type="button"
                onClick={refetchList}
                className="font-semibold underline"
              >
                Retry
              </button>
            </div>
          ) : loadingList ? (
            <div className="space-y-3 p-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-12 w-full animate-pulse rounded bg-gray-100"
                />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="px-4 py-16 text-center">
              <UserGroupIcon className="mx-auto mb-3 h-10 w-10 text-gray-300" />
              <p className="text-base font-medium text-gray-700">
                No abandoned carts or unfinished checkouts
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Try a wider date range or clear the search/filter.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 bg-gray-50 px-4 py-2.5">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-700">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="h-4 w-4 accent-mainGreen"
                  />
                  Select all shown ({entries.length})
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={selectReachable}
                    disabled={reachableEntries.length === 0}
                    className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Select push reachable ({reachableEntries.length})
                  </button>
                  {selectedCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => setSelected(new Set())}
                      className="text-xs font-medium text-gray-500 underline"
                    >
                      Clear selection
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100 text-left text-sm">
                  <thead className="bg-white text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="w-10 px-4 py-3" />
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Stage</th>
                      <th className="px-4 py-3">Items</th>
                      <th className="px-4 py-3">Value</th>
                      <th className="px-4 py-3">Last activity</th>
                      <th className="px-4 py-3">Push</th>
                      <th className="px-4 py-3">Reminders</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {entries.map((entry) => {
                      const isSelected = selected.has(entry.customerId);
                      return (
                        <tr
                          key={entry.customerId}
                          className={isSelected ? "bg-green-50/60" : "bg-white"}
                        >
                          <td className="px-4 py-3 align-top">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelected(entry.customerId)}
                              aria-label={`Select ${entry.name}`}
                              className="mt-0.5 h-4 w-4 accent-mainGreen"
                            />
                          </td>
                          <td className="px-4 py-3 align-top">
                            <p className="font-medium text-gray-900">
                              {entry.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {entry.email || entry.phone || entry.customerId}
                            </p>
                          </td>
                          <td className="px-4 py-3 align-top">
                            <StageBadge entry={entry} />
                          </td>
                          <td className="max-w-[240px] px-4 py-3 align-top">
                            <p className="font-medium text-gray-900">
                              {entry.totalQuantity} item
                              {entry.totalQuantity === 1 ? "" : "s"}
                            </p>
                            <p
                              className="truncate text-xs text-gray-500"
                              title={entry.items
                                .map((item) => `${item.quantity}× ${item.name}`)
                                .join(", ")}
                            >
                              {entry.items
                                .map((item) => `${item.quantity}× ${item.name}`)
                                .join(", ")}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 align-top font-medium text-gray-900">
                            {formatMoney(entry.value)}
                          </td>
                          <td
                            className="whitespace-nowrap px-4 py-3 align-top text-gray-600"
                            title={formatDateTime(entry.lastActivityAt)}
                          >
                            {relativeTime(entry.lastActivityAt)}
                          </td>
                          <td className="px-4 py-3 align-top">
                            <PushBadge status={entry.pushStatus} />
                            {entry.platforms?.length ? (
                              <p className="mt-1 text-[11px] capitalize text-gray-400">
                                {entry.platforms.join(", ")}
                              </p>
                            ) : null}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 align-top text-xs text-gray-600">
                            {entry.remindersSent > 0 ? (
                              <>
                                <span className="font-medium text-gray-900">
                                  {entry.remindersSent} sent
                                </span>
                                <br />
                                Last {relativeTime(entry.lastReminderAt)}
                              </>
                            ) : (
                              <span className="text-gray-400">Never</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <div className="border-t border-gray-100 bg-gray-50 p-4">
            <h3 className="text-sm font-semibold text-gray-900">
              Send reminder
            </h3>
            <p className="mb-3 text-xs text-gray-500">
              Sends an in-app notification and a push notification. Customers
              who turned off Promo Notifications get the in-app message only.
              Leave the fields blank to use a personalised default message for
              each customer.
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label
                  htmlFor="reminder-title"
                  className="block text-xs font-medium text-gray-600"
                >
                  Title (optional)
                </label>
                <input
                  id="reminder-title"
                  type="text"
                  maxLength={MAX_TITLE}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Finish your order"
                  className="mt-1 w-full rounded-lg border border-gray-300 bg-white p-2 text-sm outline-none focus:border-mainGreen"
                />
                <p className="mt-1 text-right text-[11px] text-gray-400">
                  {title.length}/{MAX_TITLE}
                </p>
              </div>
              <div>
                <label
                  htmlFor="reminder-body"
                  className="block text-xs font-medium text-gray-600"
                >
                  Message (optional)
                </label>
                <textarea
                  id="reminder-body"
                  rows={2}
                  maxLength={MAX_BODY}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="e.g. Your items are still waiting — complete your order now."
                  className="mt-1 w-full resize-y rounded-lg border border-gray-300 bg-white p-2 text-sm outline-none focus:border-mainGreen"
                />
                <p className="mt-1 text-right text-[11px] text-gray-400">
                  {body.length}/{MAX_BODY}
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-gray-500">
                {selectedCount > 0 ? (
                  <span className="inline-flex items-center gap-1 font-medium text-mainGreen">
                    <CheckCircleIcon className="h-4 w-4" />
                    {selectedCount} customer{selectedCount === 1 ? "" : "s"}{" "}
                    selected
                  </span>
                ) : (
                  "Select customers from the table above to send a reminder."
                )}
              </p>
              <button
                type="button"
                onClick={handleSend}
                disabled={selectedCount === 0 || sending}
                className="inline-flex items-center gap-2 rounded-lg bg-mainGreen px-4 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <PaperAirplaneIcon className="h-4 w-4" />
                {sending
                  ? "Sending…"
                  : `Send reminder${selectedCount ? ` (${selectedCount})` : ""}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </DefaultLayout>
  );
}
