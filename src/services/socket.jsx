import { io } from "socket.io-client";

// Same server as the REST API (VITE_BASE_URL). An optional VITE_SOCKET_URL
// overrides it if the socket lives elsewhere.
const URL = (
  import.meta.env.VITE_SOCKET_URL ||
  import.meta.env.VITE_BASE_URL ||
  "http://localhost:3000"
).replace(/\/+$/, "");

// withCredentials lets the browser send the auth cookie on the handshake,
// which is how the server knows this socket belongs to a signed-in admin.
export const socket = io(URL, { withCredentials: true });
