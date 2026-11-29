import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCreateAdminMutation } from "../../services/api";
import { toast } from "react-toastify";
import AuthLayout from "../../layouts/authLayout";

import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
const ADMIN_ROLE = 5000;
const UserSignUp = () => {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phoneNumber: "",
    password: "",
    confirmPassword: "",
    adminCode: "",
  });

  const [passwordError, setPasswordError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [createUser, { isLoading }] = useCreateAdminMutation();
  const navigate = useNavigate();

  const validatePasswords = (password, confirmPassword) => {
    if (password && password.length < 6) {
      return "Password must be at least 6 characters";
    }
    if (confirmPassword && password !== confirmPassword) {
      return "Passwords do not match";
    }
    return "";
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const next = { ...formData, [name]: value };
    setFormData(next);

    if (name === "password" || name === "confirmPassword") {
      setPasswordError(validatePasswords(next.password, next.confirmPassword));
    }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (isLoading) return;

    const email = formData.email.trim().toLowerCase();

    if (
      !formData.firstName.trim() ||
      !formData.lastName.trim() ||
      !email ||
      !formData.phoneNumber.trim() ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      toast.error("Please fill in all fields");
      return;
    }

    const validationError = validatePasswords(
      formData.password,
      formData.confirmPassword,
    );
    if (validationError) {
      setPasswordError(validationError);
      toast.error(validationError);
      return;
    }

    const payload = {
      first_name: formData.firstName.trim(),
      last_name: formData.lastName.trim(),
      email,
      password: formData.password,
      phone_number: formData.phoneNumber.trim(),
      role: ADMIN_ROLE,
    };
    // Only sent when filled in; the very first admin needs no code.
    if (formData.adminCode.trim())
      payload.admin_code = formData.adminCode.trim();

    try {
      // The account is only created after the emailed OTP is verified, so
      // there is no user/session yet — don't put anything in Redux here.
      await createUser(payload).unwrap();
      localStorage.setItem("pendingVerificationEmail", email);
      toast.success(
        "OTP sent to your email. Please verify to complete registration.",
      );
      navigate("/verify-otp");
    } catch (err) {
      toast.error(
        err?.data?.message || "Registration failed. Please try again.",
      );
    }
  };

  return (
    <AuthLayout>
      <h2 className="text-xl font-semibold font-workSans mb-4">
        Create an Admin Account
      </h2>
      <form className="bg-white rounded-lg p-8" onSubmit={handleSubmit}>
        {/* First & Last Name */}
        <div className="flex flex-col md:flex-row gap-4 md:gap-5">
          <div className="w-full md:w-1/2">
            <label
              htmlFor="firstName"
              className="text-[#000] mb-2 font-workSans text-md font-semibold"
            >
              First Name:
            </label>
            <input
              type="text"
              id="firstName"
              name="firstName"
              required
              value={formData.firstName}
              onChange={handleChange}
              placeholder="Enter your first name"
              className="w-full p-2 border-2 mt-2 rounded-lg outline-none border-[#7B7B7B] border-opacity-50 mb-4"
            />
          </div>
          <div className="w-full md:w-1/2">
            <label
              htmlFor="lastName"
              className="text-[#000] mb-2 font-workSans text-md font-semibold"
            >
              Last Name:
            </label>
            <input
              type="text"
              id="lastName"
              name="lastName"
              placeholder="Enter your last name"
              required
              value={formData.lastName}
              onChange={handleChange}
              className="w-full p-2 border-2 mt-2 rounded-lg outline-none border-[#7B7B7B] border-opacity-50 mb-4"
            />
          </div>
        </div>

        {/* Email */}
        <div className="gap-4 md:gap-5 pt-2">
          <div className="w-full">
            <label
              htmlFor="email"
              className="text-[#000] font-workSans font-semibold"
            >
              Email Address:
            </label>
            <input
              type="email"
              id="email"
              name="email"
              required
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
              className="w-full p-2 border-2 mt-2 rounded-lg outline-none border-[#7B7B7B] border-opacity-50 mb-4"
            />
          </div>
        </div>

        {/* Phone Number */}
        <div className="gap-4 md:gap-5 pt-2">
          <div className="w-full">
            <label
              htmlFor="phoneNumber"
              className="text-[#000] font-workSans font-semibold"
            >
              Phone Number:
            </label>
            <input
              type="tel"
              id="phoneNumber"
              name="phoneNumber"
              required
              value={formData.phoneNumber}
              onChange={handleChange}
              placeholder="Enter your Phone Number"
              className="w-full p-2 border-2 mt-2 rounded-lg outline-none border-[#7B7B7B] border-opacity-50 mb-4"
            />
          </div>
        </div>

        {/* Admin access code */}
        <div className="gap-4 md:gap-5 pt-2">
          <div className="w-full">
            <label
              htmlFor="adminCode"
              className="text-[#000] font-workSans font-semibold"
            >
              Admin Access Code:
            </label>
            <input
              type="password"
              id="adminCode"
              name="adminCode"
              autoComplete="off"
              value={formData.adminCode}
              onChange={handleChange}
              placeholder="Required unless you are the first admin"
              className="w-full p-2 border-2 mt-2 rounded-lg outline-none border-[#7B7B7B] border-opacity-50 mb-4"
            />
          </div>
        </div>

        {/* Password Fields */}
        <div className="flex flex-col md:flex-row gap-4 md:gap-5">
          {/* Password */}
          <div className="w-full md:w-1/2">
            <label
              htmlFor="password"
              className="text-[#000] mb-2 font-workSans text-md font-semibold"
            >
              Password:
            </label>
            <div className="relative mt-2">
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                name="password"
                required
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your Password"
                className="w-full p-2 pr-10 border-2 rounded-lg outline-none border-[#7B7B7B] border-opacity-50 mb-4"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-2.5 text-gray-500 hover:text-gray-700 focus:outline-none"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <AiOutlineEyeInvisible size={20} />
                ) : (
                  <AiOutlineEye size={20} />
                )}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="w-full md:w-1/2">
            <label
              htmlFor="confirmPassword"
              className="text-[#000] mb-2 font-workSans text-md font-semibold"
            >
              Confirm Password:
            </label>
            <div className="relative mt-2">
              <input
                type={showConfirmPassword ? "text" : "password"}
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm your Password"
                required
                className="w-full p-2 pr-10 border-2 rounded-lg outline-none border-[#7B7B7B] border-opacity-50 mb-4"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="absolute right-3 top-2.5 text-gray-500 hover:text-gray-700 focus:outline-none"
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
              >
                {showConfirmPassword ? (
                  <AiOutlineEyeInvisible size={20} />
                ) : (
                  <AiOutlineEye size={20} />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Password Error */}
        {passwordError && (
          <p className="text-red-500 text-sm mt-1 mb-2">{passwordError}</p>
        )}

        <div className="w-full flex items-center justify-center">
          <div className="text-[#000] font-workSans font-normal text-[16px] py-3 w-full">
            By creating an account, you agree to Nushopa{" "}
            <span>
              <a href="#" className="text-mainGreen">
                Terms & Conditions
              </a>
            </span>
          </div>
        </div>

        <button
          type="submit"
          className="bg-mainGreen w-full text-center text-white py-3 px-5 rounded-md hover:bg-green-600 mt-4 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={isLoading}
        >
          {isLoading ? "Creating Account..." : "Create an Account"}
        </button>

        <div className="relative flex w-[90%] mx-auto flex-row py-6">
          <div className="w-full inline-flex items-center text-xs align-middle">
            <div className="ms-2 w-full h-px flex-1 bg-gray-200 dark:bg-gray-700"></div>
          </div>
          <div className="shrink px-3 basis-0 flex-1 group">
            <span className="w-7 h-7 flex justify-center items-center font-medium text-gray-800 rounded-full">
              or
            </span>
          </div>
          <div className="w-full inline-flex items-center text-xs align-middle">
            <div className="w-full h-px flex-1 bg-gray-200 dark:bg-gray-700"></div>
          </div>
        </div>

        <div className="flex w-full justify-center gap-3 items-center flex-row">
          <div>
            <a href="#">
              <img
                className="w-[3rem]"
                src="https://res.cloudinary.com/phantom1245/image/upload/v1702037705/farm2home/Frame_268_fpbpmd.png"
                alt="Sign up with Google"
              />
            </a>
          </div>
          <div>
            <a href="#">
              <img
                className="w-[3rem]"
                src="https://res.cloudinary.com/phantom1245/image/upload/v1702037689/farm2home/Frame_267_queazd.png"
                alt=""
              />
            </a>
          </div>
        </div>

        <div className="w-full py-4">
          <div className="text-center text-[#000] font-workSans font-normal text-[16px] py-3 w-full">
            Already have an account?{" "}
            <span>
              <a href="/sign-in" className="text-mainGreen">
                Sign In
              </a>
            </span>
          </div>
        </div>
      </form>
    </AuthLayout>
  );
};

export default UserSignUp;
