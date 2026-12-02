import { useState } from "react";
import { toast } from "react-toastify";
import {
  Card,
  CardBody,
  CardHeader,
  Input,
  Button,
  Typography,
} from "@material-tailwind/react";
import {
  useApproveReferralRewardMutation,
  useCheckReferralRewardStatusMutation,
  useGetReferralRewardsQuery,
  useMarkReferralRewardCreditedMutation,
  useRejectReferralRewardMutation,
  useRetryReferralRewardMutation,
} from "../../../services/api";
import Pagination from "../pagination/pagination";
import { Loader } from "../../common/loaders";

const TABS = [
  ["pending_approval", "Needs approval"],
  ["approved", "Approved"],
  ["processing", "Processing"],
  ["credited", "Credited"],
  ["failed", "Failed"],
  ["rejected", "Rejected"],
  ["all", "All"],
];

const NETWORKS = [
  ["", "Auto-detect"],
  ["mtn", "MTN"],
  ["airtel", "Airtel"],
  ["glo", "Glo"],
  ["9mobile", "9mobile"],
];

const BADGE = {
  pending_approval: "bg-yellow-100 text-yellow-800",
  approved: "bg-blue-100 text-blue-800",
  processing: "bg-indigo-100 text-indigo-800",
  credited: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800",
  rejected: "bg-gray-200 text-gray-700",
};

const fmt = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "-";

const errMsg = (e) =>
  e?.data?.message || "Something went wrong. Please try again.";

function Row({ reward }) {
  const [network, setNetwork] = useState(reward.network || "");
  const [approve, { isLoading: approving }] =
    useApproveReferralRewardMutation();
  const [reject, { isLoading: rejecting }] = useRejectReferralRewardMutation();
  const [markCredited, { isLoading: crediting }] =
    useMarkReferralRewardCreditedMutation();
  const [checkStatus, { isLoading: checking }] =
    useCheckReferralRewardStatusMutation();
  const [retry, { isLoading: retrying }] = useRetryReferralRewardMutation();
  const busy = approving || rejecting || crediting || checking || retrying;

  const run = async (fn, arg, ok) => {
    try {
      await fn(arg).unwrap();
      toast.success(ok);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const who = `${reward.referrer?.name || "this customer"} (${reward.phone || reward.referrer?.phone || "no phone"})`;

  const onApprove = () => {
    if (
      !window.confirm(
        `Approve ${reward.plan} data for ${who}?\nThis can't be undone.`,
      )
    )
      return;
    run(
      approve,
      { id: reward.id, network: network || undefined },
      "Reward approved",
    );
  };
  const onReject = () => {
    const reason = window.prompt(
      "Reason for rejecting (shown only to admins):",
    );
    if (reason === null) return;
    run(reject, { id: reward.id, reason }, "Reward rejected");
  };
  const onMarkCredited = () => {
    const reference = window.prompt(
      `Confirm you have sent ${reward.plan} data to ${who}.\nOptional reference / note:`,
    );
    if (reference === null) return;
    run(markCredited, { id: reward.id, reference }, "Marked as credited");
  };

  const btn = "px-3 py-1.5 text-xs normal-case";

  return (
    <tr className="border-b border-gray-100 align-top text-sm">
      <td className="p-3">
        <div className="font-medium text-gray-900">{reward.referrer?.name}</div>
        <div className="text-xs text-gray-500">
          {reward.referrer?.role} - {reward.referrer?.referral_code}
        </div>
        <div className="text-xs text-gray-500">{reward.referrer?.email}</div>
      </td>
      <td className="p-3">
        <div>
          {reward.phone || reward.referrer?.phone || (
            <span className="text-red-600">No phone on file</span>
          )}
        </div>
        {reward.status === "pending_approval" || reward.status === "failed" ? (
          <select
            value={network}
            onChange={(e) => setNetwork(e.target.value)}
            className="mt-1 rounded border border-gray-300 px-2 py-1 text-xs"
            aria-label="Network"
          >
            {NETWORKS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        ) : (
          <div className="text-xs uppercase text-gray-500">
            {reward.network || ""}
          </div>
        )}
      </td>
      <td className="p-3">
        <div className="text-xs text-gray-700">
          {reward.referred.map((r) => (
            <div key={r.id}>
              {r.name}{" "}
              <span className="text-gray-400">paid {fmt(r.qualified_at)}</span>
            </div>
          ))}
        </div>
      </td>
      <td className="p-3 whitespace-nowrap">
        <div>{reward.plan}</div>
        <div className="text-xs text-gray-500">
          earned {fmt(reward.created_at)}
        </div>
        {reward.claimed_at && (
          <div className="text-xs text-green-700">
            claimed {fmt(reward.claimed_at)}
          </div>
        )}
      </td>
      <td className="p-3">
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${BADGE[reward.status] || ""}`}
        >
          {reward.status.replace("_", " ")}
        </span>
        {reward.failure_reason && (
          <div className="mt-1 text-xs text-red-600">
            {reward.failure_reason}
          </div>
        )}
        {reward.rejected_reason && (
          <div className="mt-1 text-xs text-gray-500">
            {reward.rejected_reason}
          </div>
        )}
        {reward.provider_reference && (
          <div className="mt-1 text-xs text-gray-500">
            Ref: {reward.provider_reference}
          </div>
        )}
      </td>
      <td className="p-3">
        <div className="flex flex-wrap gap-2">
          {reward.status === "pending_approval" &&
            (reward.claimed_at ? (
              <Button
                size="sm"
                color="green"
                className={btn}
                disabled={busy}
                onClick={onApprove}
              >
                Approve
              </Button>
            ) : (
              <span className="text-xs text-gray-500">
                Waiting for customer claim
              </span>
            ))}
          {reward.status === "failed" && (
            <Button
              size="sm"
              color="green"
              className={btn}
              disabled={busy}
              onClick={() =>
                run(
                  retry,
                  { id: reward.id, network: network || undefined },
                  "Retried",
                )
              }
            >
              Retry
            </Button>
          )}
          {reward.status === "processing" && (
            <Button
              size="sm"
              variant="outlined"
              className={btn}
              disabled={busy}
              onClick={() => run(checkStatus, reward.id, "Status refreshed")}
            >
              Check status
            </Button>
          )}
          {["approved", "processing", "failed"].includes(reward.status) && (
            <Button
              size="sm"
              variant="outlined"
              color="green"
              className={btn}
              disabled={busy}
              onClick={onMarkCredited}
            >
              Mark credited
            </Button>
          )}
          {["pending_approval", "approved", "failed"].includes(
            reward.status,
          ) && (
            <Button
              size="sm"
              variant="text"
              color="red"
              className={btn}
              disabled={busy}
              onClick={onReject}
            >
              Reject
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
}

export function ReferralTable() {
  const [status, setStatus] = useState("pending_approval");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, isFetching, isError, refetch } = useGetReferralRewardsQuery({
    status,
    search,
    page,
    limit: 15,
  });

  const counts = data?.counts || {};
  const rewards = data?.rewards || [];

  const pick = (s) => {
    setStatus(s);
    setPage(1);
  };

  return (
    <Card className="h-full w-[96%] mx-auto">
      <CardHeader floated={false} shadow={false} className="rounded-none">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            {TABS.map(([key, label]) => (
              <button
                key={key}
                onClick={() => pick(key)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                  status === key
                    ? "bg-mainGreen text-white"
                    : "bg-gray-100 text-gray-700"
                }`}
              >
                {label}
                {key !== "all" && counts[key] ? ` (${counts[key]})` : ""}
              </button>
            ))}
          </div>
          <div className="w-full md:w-72">
            <Input
              label="Search name, email, phone or code"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>
      </CardHeader>

      <CardBody className="px-0 overflow-x-auto">
        {isFetching ? (
          <div className="flex justify-center py-10">
            <Loader />
          </div>
        ) : isError ? (
          <div className="py-10 text-center">
            <Typography>Couldn&apos;t load rewards.</Typography>
            <Button size="sm" className="mt-2" onClick={refetch}>
              Try again
            </Button>
          </div>
        ) : rewards.length === 0 ? (
          <Typography className="py-10 text-center text-gray-600">
            Nothing here yet.
          </Typography>
        ) : (
          <table className="w-full min-w-[900px] table-auto text-left">
            <thead>
              <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                <th className="p-3">Referrer</th>
                <th className="p-3">Phone / network</th>
                <th className="p-3">Paying referrals</th>
                <th className="p-3">Reward</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rewards.map((r) => (
                <Row key={r.id} reward={r} />
              ))}
            </tbody>
          </table>
        )}
      </CardBody>

      <Pagination
        currentPage={page}
        totalItems={data?.totalPages || 1}
        onPageChange={setPage}
      />
    </Card>
  );
}
