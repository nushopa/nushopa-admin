import { io } from "socket.io-client";

// Without a named variable here, `URL` means the browser's built-in URL class,
// which crashes socket.io at import time and leaves the page blank.
const SOCKET_URL = import.meta.env.VITE_BASE_URL;

export const socket = io(SOCKET_URL, {
  withCredentials: true,
  query: { portal: "admin" },
});
