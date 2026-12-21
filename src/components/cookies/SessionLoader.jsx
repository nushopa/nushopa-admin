import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { useGetProfileQuery } from "../../services/api";
import { addUser, clearUser } from "../../redux/user";

const ADMIN_ROLE = 5000;

// Keeps redux `user` in step with the server. Never blocks rendering:
// <ProtectedRoute/> is the only gate and shows its own loader.
export default function SessionLoader({ children }) {
  const dispatch = useDispatch();
  const { data, error } = useGetProfileQuery();

  useEffect(() => {
    const user = data?.customer;
    if (user && Number(user.role) === ADMIN_ROLE) {
      dispatch(addUser(user));
    } else if (user || error?.status === 401) {
      dispatch(clearUser());
    }
  }, [data, error, dispatch]);

  return children;
}
