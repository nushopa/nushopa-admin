import { useEffect } from "react";
import { Outlet, Navigate, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useGetProfileQuery } from "../../services/api";
import { addUser } from "../../redux/user";
import { Loader } from "../common/loaders/index";

const ADMIN_ROLE = 5000;

// Shown when the API can't be reached. NOT a logout: the cookie is untouched.
const ServerUnreachable = ({ onRetry, retrying }) => (
  <div className="flex h-screen w-full flex-col items-center justify-center gap-4 px-6 text-center">
    <h1 className="text-xl font-semibold">Can&apos;t reach the server</h1>
    <p className="max-w-md text-sm text-gray-600">
      Your session is still saved. The server is taking too long to respond (it
      may be waking up). Check your connection and try again.
    </p>
    <button
      type="button"
      onClick={onRetry}
      disabled={retrying}
      className="rounded-md bg-mainGreen px-5 py-2 text-white disabled:opacity-60"
    >
      {retrying ? "Trying…" : "Try again"}
    </button>
  </div>
);

function ProtectedRoute() {
  const location = useLocation();
  const dispatch = useDispatch();
  const { data, error, isLoading, isFetching, isError, refetch } =
    useGetProfileQuery(undefined, { refetchOnMountOrArgChange: true });

  const user = data?.customer;
  const isAdmin = Number(user?.role) === ADMIN_ROLE;
  const status = error?.status;
  const sessionRejected = status === 401 || status === 403;

  // keep redux in sync so the rest of the app (navbar etc.) has the user
  useEffect(() => {
    if (isAdmin) dispatch(addUser(user));
  }, [isAdmin, user, dispatch]);

  // First load, or a refetch still carrying an old error from before sign-in.
  if (isLoading || (isFetching && isError)) return <Loader />;

  const goToSignIn = (
    <Navigate
      to="/sign-in"
      replace
      state={{
        from: `${location.pathname}${location.search}${location.hash}`,
      }}
    />
  );

  // Server says the session is gone. RTK keeps the last good `data` after a
  // failed refetch, so this must run before looking at `user`.
  if (isError && sessionRejected) return goToSignIn;

  // Network problem / 5xx with nothing cached: don't pretend we logged out.
  if (isError && !user) {
    return <ServerUnreachable onRetry={refetch} retrying={isFetching} />;
  }

  // Signed in, but not as an admin.
  if (!isAdmin) return goToSignIn;

  return <Outlet />;
}

export default ProtectedRoute;
