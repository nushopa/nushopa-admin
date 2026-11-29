import { createSlice } from "@reduxjs/toolkit";

const toArray = (p) =>
  Array.isArray(p) ? p : (p?.notifications ?? p?.data ?? []);

// Every notification carries an explicit boolean `read`.
const normalize = (n) => ({ ...n, read: n?.read === true });

const notificationSlice = createSlice({
  name: "notifications",
  initialState: [],
  reducers: {
    setNotifications: (state, action) =>
      toArray(action.payload).filter(Boolean).map(normalize),

    // Live notification from the socket. Ignored if we already have it, so a
    // refetch + a socket event can never double the count.
    addNotification: (state, action) => {
      const incoming = action.payload;
      if (!incoming?._id) return;
      if (state.some((n) => n._id === incoming._id)) return;
      state.unshift({ ...incoming, read: false });
    },

    markNotificationRead: (state, action) => {
      const item = state.find((n) => n._id === action.payload);
      if (item) item.read = true;
    },

    markAllNotificationsRead: (state) => {
      state.forEach((n) => {
        n.read = true;
      });
    },
  },
});

export const {
  setNotifications,
  addNotification,
  markNotificationRead,
  markAllNotificationsRead,
} = notificationSlice.actions;

export const selectUnreadCount = (state) =>
  state.notifications.filter((n) => !n.read).length;

export default notificationSlice.reducer;
