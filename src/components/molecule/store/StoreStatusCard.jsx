import { useEffect, useState } from "react";
import { Card, Button, Switch, Typography } from "@material-tailwind/react";
import { toast } from "react-toastify";
import {
  useGetStoreStatusQuery,
  useUpdateStoreStatusMutation,
} from "../../../services/api";

const MAX_MESSAGE = 300;

/**
 * Master switch for the customer market. While it is off, customers see
 * "market closed" and cannot add to cart, check out, or pay.
 */
export function StoreStatusCard() {
  const { data, isLoading, isError, refetch } = useGetStoreStatusQuery();
  const [updateStatus, { isLoading: saving }] = useUpdateStoreStatusMutation();

  const isOpen = data?.is_open !== false;
  const [message, setMessage] = useState("");
  const [editedMessage, setEditedMessage] = useState(false);

  // Keep the text box in sync with the server until the admin edits it.
  useEffect(() => {
    if (!editedMessage)
      setMessage(data?.is_open === false ? data?.message || "" : "");
  }, [data, editedMessage]);

  const save = async (nextOpen) => {
    try {
      const res = await updateStatus({
        is_open: nextOpen,
        // The message only matters while closed.
        closed_message: nextOpen ? "" : message.trim(),
      }).unwrap();
      setEditedMessage(false);
      toast.success(
        res?.message || (nextOpen ? "Market opened." : "Market closed."),
      );
    } catch (err) {
      toast.error(err?.data?.message || "Could not update the market status.");
    }
  };

  const handleToggle = () => {
    if (saving || isLoading || isError) return;
    if (isOpen) {
      const ok = window.confirm(
        "Close the market? Customers will not be able to add items, check out or pay until you open it again.",
      );
      if (!ok) return;
    }
    save(!isOpen);
  };

  return (
    <Card
      className={`mb-6 p-4 border ${
        isError
          ? "border-amber-300 bg-amber-50"
          : isOpen
            ? "border-green-200 bg-white"
            : "border-red-300 bg-red-50"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Typography variant="h6" color="blue-gray" className="font-workSans">
            Customer market:{" "}
            {isLoading ? (
              "…"
            ) : isError ? (
              "status unavailable"
            ) : (
              <span className={isOpen ? "text-green-700" : "text-red-700"}>
                {isOpen ? "Open" : "Closed"}
              </span>
            )}
          </Typography>
          <Typography variant="small" className="font-normal text-gray-600">
            {isOpen
              ? "Customers can order normally. Turn this off to stop all ordering."
              : "Customers see \u201cmarket closed\u201d and cannot order. Turn this on to reopen."}
          </Typography>
        </div>

        {isError ? (
          <Button size="sm" variant="outlined" onClick={refetch}>
            Retry
          </Button>
        ) : (
          <Switch
            color="green"
            label={isOpen ? "Open" : "Closed"}
            checked={isOpen}
            disabled={isLoading || saving}
            onChange={handleToggle}
            aria-label="Toggle customer market open or closed"
          />
        )}
      </div>

      {!isError && (
        <div className="mt-3">
          <label
            htmlFor="closed-message"
            className="block text-sm font-medium text-gray-700"
          >
            Message customers see while closed (optional)
          </label>
          <div className="mt-1 flex flex-col gap-2 md:flex-row">
            <input
              id="closed-message"
              type="text"
              maxLength={MAX_MESSAGE}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setEditedMessage(true);
              }}
              placeholder="e.g. We're closed for the night. We reopen at 8am."
              className="w-full rounded-lg border border-gray-300 p-2 text-sm outline-none focus:border-mainGreen"
            />
            {!isOpen && (
              <Button
                size="sm"
                className="bg-mainGreen whitespace-nowrap"
                disabled={saving || !editedMessage}
                onClick={() => save(false)}
              >
                Save message
              </Button>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
