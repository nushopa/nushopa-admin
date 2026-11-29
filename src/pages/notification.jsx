import { Card, List } from "@material-tailwind/react";
import DefaultLayout from "../layouts/defaultLayout";
import { useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  markAllNotificationsRead,
  selectUnreadCount,
} from "../redux/notificationSlice";
import { useMarkAllNotificationsReadMutation } from "../services/api";
import { BellSlashIcon } from "@heroicons/react/24/solid";
import NotificationItem from "../components/notification/NotificationItem";
import EnablePushNotifications from "../components/notification/EnablePushNotifications";

export default function NotificationPage() {
  // HeaderInfo (rendered by the layout) fetches the list with RTK Query and
  // keeps it live over the socket, so this page only reads from the store.
  const notifications = useSelector((state) => state.notifications);
  const unreadCount = useSelector(selectUnreadCount);
  const dispatch = useDispatch();
  const [markAllRead, { isLoading: markingAll }] =
    useMarkAllNotificationsReadMutation();

  const handleMarkAll = async () => {
    dispatch(markAllNotificationsRead());
    try {
      await markAllRead().unwrap();
    } catch {
      toast.error("Could not mark notifications as read.");
    }
  };

  const sorted = useMemo(
    () =>
      notifications
        .slice()
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [notifications],
  );

  return (
    <DefaultLayout>
      <div className="px-4 py-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold text-mainGreen">
            Notifications
            {unreadCount > 0 && (
              <span className="ml-2 rounded-full bg-red-500 px-2 py-0.5 text-sm text-white">
                {unreadCount} unread
              </span>
            )}
          </h1>
          <button
            type="button"
            onClick={handleMarkAll}
            disabled={unreadCount === 0 || markingAll}
            className="rounded-lg border border-mainGreen px-4 py-2 text-sm font-medium text-mainGreen hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Mark all as read
          </button>
        </div>
        <EnablePushNotifications />
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex-1">
            <Card className="p-6 rounded-lg shadow-lg overflow-hidden bg-white">
              {sorted.length > 0 ? (
                <List>
                  {sorted.map((item, index) => (
                    <NotificationItem key={item._id ?? index} item={item} />
                  ))}
                </List>
              ) : (
                <div className="text-center py-20">
                  <BellSlashIcon className="w-40 mx-auto mb-4" />
                  <p className="text-lg text-gray-500">You’re all caught up!</p>
                  <p className="text-gray-400">No new notifications for now.</p>
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </DefaultLayout>
  );
}
