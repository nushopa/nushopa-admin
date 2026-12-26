import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  ArrowPathIcon,
  BugAntIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  MagnifyingGlassIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import DefaultLayout from "../layouts/defaultLayout";
import {
  useDeleteErrorLogMutation,
  useGetErrorLogsQuery,
  useUpdateErrorLogMutation,
} from "../services/api";

const DAY_OPTIONS = [
  { value: 1, label: "24 hours" },
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
];
const LEVEL_OPTIONS = [
  { value: "all", label: "All levels" },
  { value: "fatal", label: "Fatal" },
  { value: "error", label: "Error" },
  { value: "warning", label: "Warning" },
];
const STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" },
  { value: "all", label: "All" },
];

const SOURCE_FALLBACK = [
  { value: "nushopa-mobile", label: "Nushopa Mobile", platform: "mobile" },
  { value: "merchant", label: "Merchant", platform: "mobile" },
  { value: "nushopa", label: "Nushopa Web", platform: "web" },
  { value: "nushopa-admin", label: "Admin", platform: "web" },
  { value: "nushopa-market-rep", label: "Market Rep", platform: "web" },
  { value: "nushopa-logistics", label: "Logistics", platform: "web" },
];

const SOURCE_BADGE = {
  "nushopa-mobile": "bg-lightGreen text-mainGreen",
  merchant: "bg-lightOrange text-amber-900",
  nushopa: "bg-emerald-100 text-emerald-800",
  "nushopa-admin": "bg-lightPurple text-purple-900",
  "nushopa-market-rep": "bg-sky-100 text-sky-800",
  "nushopa-logistics": "bg-lightRed text-red-800",
};

const LEVEL_BADGE = {
  fatal: "bg-red-600 text-white",
  error: "bg-red-100 text-red-800",
  warning: "bg-amber-100 text-amber-800",
};

const sourceLabel = (value) =>
  SOURCE_FALLBACK.find((item) => item.value === value)?.label || value;

const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
};

const relativeTime = (value) => {
  if (!value) return "never";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "never";
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60 * 1000) return "just now";
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};

function SummaryCard({ label, value, helper, loading, tone = "default" }) {
  const toneClass =
    tone === "danger"
      ? "border-red-200 bg-red-50"
      : tone === "success"
        ? "border-green-200 bg-green-50"
        : "border-gray-200 bg-white";
  return (
    <div className={`rounded-xl border p-4 shadow-sm ${toneClass}`}>
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
        {label}
      </p>
      {loading ? (
        <div className="mt-2 h-7 w-16 animate-pulse rounded bg-gray-200" />
      ) : (
        <p className="mt-1 text-2xl font-semibold text-gray-900">{value}</p>
      )}
      {helper ? <p className="mt-1 text-xs text-gray-500">{helper}</p> : null}
    </div>
  );
}

export default function AppSupportPage() {
  const [days, setDays] = useState(7);
  const [source, setSource] = useState("all");
  const [level, setLevel] = useState("all");
  const [status, setStatus] = useState("open");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [expanded, setExpanded] = useState(() => new Set());

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 350);
    return () => clearTimeout(timer);
  }, [query]);

  const { data, isLoading, isFetching, isError, refetch } =
    useGetErrorLogsQuery(
      {
        days,
        source,
        level,
        status,
        q: debouncedQuery,
        limit: 200,
      },
      { pollingInterval: autoRefresh ? 30000 : 0 },
    );

  const [updateErrorLog, { isLoading: updating }] = useUpdateErrorLogMutation();
  const [deleteErrorLog, { isLoading: deleting }] = useDeleteErrorLogMutation();

  const entries = useMemo(() => data?.entries ?? [], [data]);
  const summary = data?.summary;
  const sourceStats = summary?.sources ?? SOURCE_FALLBACK;
  const totalOpenAcrossSources = sourceStats.reduce(
    (sum, item) => sum + (item.open ?? 0),
    0,
  );

  const toggleExpanded = (id) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleResolved = async (entry) => {
    try {
      await updateErrorLog({
        id: entry._id,
        resolved: !entry.resolved,
      }).unwrap();
      toast.success(
        entry.resolved ? "Error reopened." : "Error marked resolved.",
      );
    } catch (err) {
      toast.error(err?.data?.message || "Could not update this error log.");
    }
  };

  const handleDelete = async (entry) => {
    const ok = window.confirm(
      `Delete this ${sourceLabel(entry.source)} error log permanently?`,
    );
    if (!ok) return;
    try {
      await deleteErrorLog(entry._id).unwrap();
      toast.success("Error log deleted.");
    } catch (err) {
      toast.error(err?.data?.message || "Could not delete this error log.");
    }
  };

  const busy = updating || deleting;

  return (
    <DefaultLayout>
      <div className="px-4 py-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-mainGreen">
              App Support
            </h1>
            <p className="text-sm text-gray-500">
              Runtime error logs from Nushopa Mobile, Merchant, and the Nushopa
              Web, Admin, Market Rep, and Logistics portals.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-600">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="h-4 w-4 accent-mainGreen"
              />
              Auto-refresh (30s)
            </label>
            <button
              type="button"
              onClick={refetch}
              disabled={isFetching}
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <ArrowPathIcon
                className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>
        </div>

        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                Mobile app update settings
              </h2>
              <p className="text-xs text-gray-500">
                Preview of the force-update / store-link configuration shown to
                mobile users.
              </p>
            </div>
            <a
              href="/app-support/mobile-update-settings.png"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-mainGreen hover:bg-green-50"
            >
              Open full image
            </a>
          </div>
          <img
            src="/app-support/mobile-update-settings.png"
            alt="Nushopa mobile app update policy settings"
            className="max-h-80 w-full rounded-lg border border-gray-200 bg-white object-contain object-left"
          />
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <SummaryCard
            label="Open errors"
            value={summary?.open ?? 0}
            helper={`${totalOpenAcrossSources} unresolved across sources`}
            loading={isLoading}
            tone={summary?.open > 0 ? "danger" : "success"}
          />
          <SummaryCard
            label="Resolved"
            value={summary?.resolved ?? 0}
            helper="Marked resolved by admins"
            loading={isLoading}
            tone="success"
          />
          <SummaryCard
            label="Stored errors"
            value={summary?.total ?? 0}
            helper={`Within the last ${days === 1 ? "24 hours" : `${days} days`}`}
            loading={isLoading}
          />
          <SummaryCard
            label="Showing"
            value={data?.total ?? 0}
            helper={`${entries.length} loaded on this page`}
            loading={isLoading}
          />
        </div>

        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-gray-900">
              Error sources
            </h2>
            <span className="text-xs text-gray-500">
              {sourceStats.filter((item) => (item.open ?? 0) > 0).length} of{" "}
              {sourceStats.length} with open errors
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-7">
            <button
              type="button"
              onClick={() => setSource("all")}
              className={`rounded-lg border p-3 text-left transition-colors ${
                source === "all"
                  ? "border-mainGreen bg-green-50 ring-1 ring-mainGreen"
                  : "border-gray-200 bg-white hover:bg-gray-50"
              }`}
            >
              <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-900">
                <BugAntIcon className="h-4 w-4 text-mainGreen" />
                All sources
              </div>
              <p className="mt-1 text-xs text-gray-500">
                {summary?.open ?? 0} open · {summary?.total ?? 0} total
              </p>
            </button>
            {sourceStats.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setSource(item.value)}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  source === item.value
                    ? "border-mainGreen bg-green-50 ring-1 ring-mainGreen"
                    : "border-gray-200 bg-white hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-sm font-semibold text-gray-900">
                    {item.label}
                  </span>
                  {item.open > 0 ? (
                    <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
                      {item.open}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-gray-500 capitalize">
                  {item.platform} · {item.total ?? 0} total
                </p>
                <p className="text-[11px] text-gray-400">
                  Last: {relativeTime(item.lastSeenAt)}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-end gap-3 border-b border-gray-100 p-4">
            <div className="relative min-w-[220px] flex-1">
              <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search message, stack, route or device id"
                className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-mainGreen"
              />
            </div>
            <div>
              <label
                htmlFor="error-level"
                className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-gray-500"
              >
                Level
              </label>
              <select
                id="error-level"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-mainGreen"
              >
                {LEVEL_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-gray-500">
                Period
              </span>
              <div className="flex rounded-lg border border-gray-200 bg-white p-1">
                {DAY_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setDays(option.value)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                      days === option.value
                        ? "bg-mainGreen text-white"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-gray-500">
                Status
              </span>
              <div className="flex rounded-lg border border-gray-200 bg-white p-1">
                {STATUS_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setStatus(option.value)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                      status === option.value
                        ? "bg-mainGreen text-white"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="border-b border-gray-100 bg-gray-50 px-4 py-2 text-xs text-gray-500">
            {source === "all" ? "All sources" : sourceLabel(source)} ·{" "}
            {status === "open"
              ? "Open errors"
              : status === "resolved"
                ? "Resolved errors"
                : "Open and resolved errors"}{" "}
            · {data?.total ?? 0} matching
            {data?.total > entries.length
              ? ` (showing latest ${entries.length})`
              : ""}
          </div>

          {isError ? (
            <div className="flex items-center justify-between px-4 py-8 text-sm text-red-700">
              <span>Could not load error logs.</span>
              <button
                type="button"
                onClick={refetch}
                className="font-semibold underline"
              >
                Retry
              </button>
            </div>
          ) : isLoading ? (
            <div className="space-y-3 p-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 w-full animate-pulse rounded-lg bg-gray-100"
                />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="px-4 py-16 text-center">
              <CheckCircleIcon className="mx-auto mb-3 h-10 w-10 text-green-500" />
              <p className="text-base font-medium text-gray-700">
                {status === "open"
                  ? "No open errors for these filters"
                  : "No error logs match these filters"}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Try a wider period, another source, or switch status to All.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {entries.map((entry) => {
                const isOpen = expanded.has(entry._id);
                return (
                  <li
                    key={entry._id}
                    className={`p-4 ${entry.resolved ? "bg-gray-50/70" : "bg-white"}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                              SOURCE_BADGE[entry.source] ||
                              "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {sourceLabel(entry.source)}
                          </span>
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold uppercase ${
                              LEVEL_BADGE[entry.level] ||
                              "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {entry.level || "error"}
                          </span>
                          {entry.resolved ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                              <CheckCircleIcon className="h-3.5 w-3.5" />
                              Resolved
                            </span>
                          ) : null}
                          <span
                            className="text-xs text-gray-500"
                            title={formatDateTime(entry.occurredAt)}
                          >
                            {relativeTime(entry.occurredAt)} ·{" "}
                            {formatDateTime(entry.occurredAt)}
                          </span>
                        </div>

                        <p className="mt-2 break-words text-sm font-medium text-gray-900">
                          {entry.message}
                        </p>

                        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500">
                          {entry.route ? (
                            <span className="font-mono">{entry.route}</span>
                          ) : null}
                          {entry.appVersion ? (
                            <span>v{entry.appVersion}</span>
                          ) : null}
                          {entry.platform ? (
                            <span className="capitalize">{entry.platform}</span>
                          ) : null}
                          {entry.deviceId ? (
                            <span className="font-mono">
                              device {entry.deviceId.slice(0, 16)}
                              {entry.deviceId.length > 16 ? "…" : ""}
                            </span>
                          ) : null}
                          {entry.user_model ? (
                            <span>
                              user {entry.user_model}
                              {entry.user_id
                                ? ` ${String(entry.user_id).slice(0, 8)}…`
                                : ""}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleExpanded(entry._id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                        >
                          {isOpen ? (
                            <ChevronUpIcon className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDownIcon className="h-3.5 w-3.5" />
                          )}
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleResolved(entry)}
                          disabled={busy}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium disabled:opacity-50 ${
                            entry.resolved
                              ? "border-amber-200 text-amber-800 hover:bg-amber-50"
                              : "border-green-300 text-mainGreen hover:bg-green-50"
                          }`}
                        >
                          {entry.resolved ? "Reopen" : "Mark resolved"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(entry)}
                          disabled={busy}
                          aria-label="Delete error log"
                          title="Delete error log"
                          className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          <TrashIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {isOpen ? (
                      <div className="mt-3 space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
                        <div>
                          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                            Stack trace
                          </p>
                          <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words rounded bg-gray-900 p-3 font-mono text-[11px] leading-relaxed text-gray-100">
                            {entry.stack || "No stack trace captured."}
                          </pre>
                        </div>
                        {entry.metadata &&
                        Object.keys(entry.metadata).length > 0 ? (
                          <div>
                            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                              Context
                            </p>
                            <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded border border-gray-200 bg-white p-3 font-mono text-[11px] text-gray-700">
                              {JSON.stringify(entry.metadata, null, 2)}
                            </pre>
                          </div>
                        ) : null}
                        <div className="grid grid-cols-1 gap-1 text-xs text-gray-500 sm:grid-cols-2">
                          <p>
                            <span className="font-medium text-gray-700">
                              Occurred:
                            </span>{" "}
                            {formatDateTime(entry.occurredAt)}
                          </p>
                          <p>
                            <span className="font-medium text-gray-700">
                              Received:
                            </span>{" "}
                            {formatDateTime(entry.createdAt)}
                          </p>
                          {entry.userAgent ? (
                            <p className="sm:col-span-2 break-words">
                              <span className="font-medium text-gray-700">
                                User agent:
                              </span>{" "}
                              {entry.userAgent}
                            </p>
                          ) : null}
                          {entry.resolvedAt ? (
                            <p className="sm:col-span-2">
                              <span className="font-medium text-gray-700">
                                Resolved:
                              </span>{" "}
                              {formatDateTime(entry.resolvedAt)}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </DefaultLayout>
  );
}
