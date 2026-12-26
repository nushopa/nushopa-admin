import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Landing from "./pages/landing";
import UserSignIn from "./pages/auth/userSignIn";
import ProtectedRoute from "./components/protectedRoute/index";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import ProductDescription from "./pages/productDescription";
import Customer from "./pages/customer";
import UserSignUp from "./pages/auth/userSignUp";
import OTPVerification from "./pages/auth/otpVerification";
import Order from "./pages/order";
import OrderDetails from "./pages/orderDetails";
import Newsletter from "./pages/newsletter";
import Referrals from "./pages/referrals";
import Marketplace from "./pages/marketplace";
import Dashboard from "./pages/dashboard";
import Distributors from "./pages/distributors";
import ChatApp from "./pages/chatpage";
import Driver from "./pages/driver";
import { DriverDetail } from "./components/molecule/driver/driverDetail";
import Support from "./pages/support";
import NotificationPage from "./pages/notification";
import AnalyticsPage from "./pages/analytics";
import AppSupportPage from "./pages/appSupport";
import { DistributorDetail } from "./components/molecule/distributorsTable/distributorsDetail";
import GalleryPage from "./pages/GalleryPage";
import Departments from "./pages/departments";
import Ingredients from "./pages/ingredients";
import Stories from "./pages/stories";
import IngredientDetail from "./pages/ingredientDetail";
import ErrorBoundary from "./components/common/ErrorBoundary";

function App() {
  return (
    <>
      <Router>
        <ErrorBoundary>
          <Routes>
            <Route path="/sign-in" element={<UserSignIn />} />
            <Route path="/sign-up" element={<UserSignUp />} />
            <Route path="/verify-otp" element={<OTPVerification />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/products" element={<Landing />} />
              <Route path="/product/:id" element={<ProductDescription />} />
              <Route path="/customer" element={<Customer />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/app-support" element={<AppSupportPage />} />
              <Route path="/order" element={<Order />} />
              <Route path="/order/:orderID" element={<OrderDetails />} />
              <Route path="/newsletter" element={<Newsletter />} />
              <Route path="/referrals" element={<Referrals />} />
              <Route path="/marketplace" element={<Marketplace />} />
              <Route path="/distributors" element={<Distributors />} />
              <Route path="/driver" element={<Driver />} />
              <Route path="/notifications" element={<NotificationPage />} />
              <Route path="/support-message" element={<Support />} />
              <Route path="/driver/:driverId" element={<DriverDetail />} />
              <Route
                path="/distributor/:distributorId"
                element={<DistributorDetail />}
              />
              <Route path="/departments" element={<Departments />} />
              <Route
                path="/categories"
                element={<Navigate to="/departments" replace />}
              />
              <Route path="/chat/:distributorId" element={<ChatApp />} />
              <Route path="/gallery" element={<GalleryPage />} />
              <Route path="/ingredients" element={<Ingredients />} />
              <Route path="/stories" element={<Stories />} />
              <Route path="/ingredients/:id" element={<IngredientDetail />} />
            </Route>
          </Routes>
        </ErrorBoundary>
      </Router>
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
    </>
  );
}

export default App;
