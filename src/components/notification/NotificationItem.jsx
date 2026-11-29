import { ListItem, ListItemPrefix } from "@material-tailwind/react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { markNotificationRead } from "../../redux/notificationSlice";
import { useMarkNotificationReadMutation } from "../../services/api";
import { TruncateString } from "../../lib/util/truncateString";
import { timeSince } from "../../lib/util/notificationTime";

export default function NotificationItem({ item, compact = false }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [markRead] = useMarkNotificationReadMutation();

  // Never crash the page because of one bad notification.
  if (!item || typeof item !== "object") return null;

  const date = item.createdAt ? new Date(item.createdAt) : null;
  const validDate = date && !Number.isNaN(date.getTime());

  const formattedDate = validDate
    ? date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      })
    : "";
  const createdAtFull = validDate ? date.toLocaleString() : "";
  const ago = validDate ? timeSince(item.createdAt) : "";

  const handleClick = () => {
    // Opening a notification reads it: the badge drops immediately and the
    // server remembers it for this admin.
    if (item._id && !item.read) {
      dispatch(markNotificationRead(item._id));
      markRead(item._id);
    }
    switch (item.category) {
      case "newsletter":
        navigate("/newsletter");
        break;
      case "support-portal":
        navigate("/support-message");
        break;
      case "account-creation":
        navigate("/customer");
        break;
      case "order":
      case "market-rep":
        if (item.orderId) navigate(`/order/${item.orderId}`);
        else if (item.category === "order") navigate("/order");
        break;
      case "driver":
        navigate("/driver");
        break;
      case "distributor":
        navigate("/distributors");
        break;
      case "onboarding": {
        const type = item.metadata?.userType;
        navigate(
          type === "marketrep"
            ? "/distributors"
            : type === "rider"
              ? "/driver"
              : "/customer",
        );
        break;
      }
      default:
        break;
    }
  };

  const titleSize = compact ? "text-md" : "text-lg";
  const titleBase = `${titleSize} font-medium group-hover:text-mainGreen`;
  const titleDark = `${titleBase} text-black`;
  const titleGray = `${titleBase} text-gray-700`;
  const meta = "text-sm text-gray-400 mt-1";

  const timeLine = (
    <p className={meta}>
      {ago} {ago && formattedDate ? "•" : ""} {formattedDate}
    </p>
  );
  const createdLine = <p className={meta}>Created At: {createdAtFull}</p>;

  let content;
  switch (item.category) {
    case "newsletter":
      content = (
        <div>
          <div className={titleDark}>{item.title}</div>
          <p className="text-gray-600">{item.message}</p>
          {timeLine}
        </div>
      );
      break;
    case "support-portal":
      content = (
        <div>
          <div className={titleDark}>
            Support Portal Message: {item.message}
          </div>
          <p className="text-gray-600">{item.title}</p>
          {timeLine}
        </div>
      );
      break;
    case "account-creation":
      content = (
        <div>
          <div className={titleDark}>New Account Created: {item.full_name}</div>
          <p className="text-gray-600">{item.title}</p>
          {timeLine}
        </div>
      );
      break;
    case "order":
      content = (
        <div>
          <div className={titleGray}>{item.title}</div>
          <p className="text-gray-600">{item.message}</p>
          <p className={meta}>Order ID: {item.orderId}</p>
          <p className={meta}>Customer ID: {item.customer_id}</p>
          {createdLine}
        </div>
      );
      break;
    case "market-rep":
    case "driver":
      content = (
        <div>
          <div className={titleGray}>{item.title}</div>
          <p className="text-gray-600">{item.message}</p>
          {createdLine}
        </div>
      );
      break;
    default:
      content = (
        <div>
          <div className={titleGray}>
            {TruncateString({ str: item.full_name || "", num: 25 })}
          </div>
          <p className="text-gray-600">{item.message}</p>
          {timeLine}
        </div>
      );
  }

  const unread = item.read === false;

  return (
    <ListItem
      onClick={handleClick}
      aria-label={unread ? "Unread notification" : "Notification"}
      className={`group flex items-start ${
        compact ? "p-3" : "p-4"
      } rounded-lg hover:bg-gray-100 cursor-pointer transition ${
        unread ? "bg-green-50" : ""
      }`}
    >
      <ListItemPrefix>
        <div className="relative w-12 h-12 bg-mainGreen text-white flex items-center justify-center rounded-full">
          PF
          {unread && (
            <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-red-500" />
          )}
        </div>
      </ListItemPrefix>
      {content}
    </ListItem>
  );
}
