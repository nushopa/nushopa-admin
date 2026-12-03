import { useEffect } from "react";
import { Outlet, Navigate, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useGetProfileQuery } from "../../services/api";
import { addUser } from "../../redux/user";
import { Loader } from "../common/loaders/index";
const ADMIN_ROLE = 5000;

function ProtectedRoute() {
  const location = useLocation();
  const dispatch = useDispatch();
  const { data, isLoading, isFetching, isError } = useGetProfileQuery(
    undefined,
    {
      refetchOnMountOrArgChange: true,
    },
  );
  const user = data?.customer;

  // keep redux in sync so the rest of the app (navbar etc.) still has the user
  useEffect(() => {
    if (Number(user?.role) === ADMIN_ROLE) dispatch(addUser(user));
  }, [user, dispatch]);

  // Keep the guard in a loading state during the post-login profile refetch.
  // RTK Query can retain an earlier 401 while that new request is in flight;
  // redirecting on that stale error forces a second login.
  if (isLoading || isFetching) return <Loader />;
  if (isError || !user || Number(user.role) !== ADMIN_ROLE) {
    return (
      <Navigate
        to="/sign-in"
        replace
        state={{
          from: `${location.pathname}${location.search}${location.hash}`,
        }}
      />
    );
  }
  return <Outlet />;
}

export default ProtectedRoute;
