import React, { useEffect, useState } from "react";
import API from "../services/api";
import { useDispatch, useSelector } from "react-redux";
import { setCredentials } from "../redux/authSlice";
import { useNavigate, Link } from "react-router-dom";
import BrandLogo from "../assets/hubcenter-logo.svg";
import { FaEnvelope, FaEye, FaEyeSlash, FaShieldAlt } from "react-icons/fa";
import { ImSpinner2 } from "react-icons/im";
import Swal from "sweetalert2";
import InstallAppButton from "../components/InstallAppButton";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { userInfo } = useSelector((state) => state.auth);

  useEffect(() => {
    if (userInfo?.token) {
      navigate(userInfo.role === "admin" ? "/admin" : "/delivery", {
        replace: true,
      });
    }
  }, [userInfo, navigate]);

  const brandGradient = "from-[#8b5cf6] via-[#d946ef] to-[#3b82f6]";

  const submitHandler = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await API.post("/auth/login", { email, password });
      dispatch(setCredentials(data));

      Swal.fire({
        icon: "success",
        title: "Welcome Back",
        text: "Access Granted to HubCenter Dashboard",
        background: "#0a0a0a",
        color: "#fff",
        confirmButtonColor: "#8b5cf6",
        timer: 1400,
        showConfirmButton: false,
        customClass: {
          popup: "rounded-[2rem] border border-white/10 shadow-2xl",
        },
      });

      setTimeout(() => {
        if (data.role === "admin") {
          navigate("/admin", { replace: true });
        } else {
          navigate("/delivery", { replace: true });
        }
      }, 1200);
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Access Denied",
        text:
          err.response?.data?.message ||
          "Invalid credentials. Please verify and try again.",
        background: "#0a0a0a",
        color: "#fff",
        confirmButtonColor: "#ef4444",
        customClass: {
          popup: "rounded-[2rem] border border-white/10 shadow-2xl",
        },
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050505] relative overflow-hidden px-4 py-8 pb-24 sm:pb-12 font-sans">
      {/* Background Luxury Ambient Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[320px] sm:w-[500px] h-[320px] sm:h-[500px] bg-violet-600/20 blur-[120px] rounded-full animate-pulse pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[320px] sm:w-[500px] h-[320px] sm:h-[500px] bg-blue-600/10 blur-[120px] rounded-full animate-pulse delay-1000 pointer-events-none"></div>

      {/* Centered Login Card */}
      <div className="relative w-full max-w-[450px] z-10">
        <div className="p-[1.5px] rounded-[2.2rem] sm:rounded-[3rem] bg-gradient-to-b from-white/20 via-white/5 to-transparent shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
          <form
            onSubmit={submitHandler}
            className="w-full backdrop-blur-3xl bg-black/60 rounded-[2.2rem] sm:rounded-[3rem] p-6 sm:p-8 md:p-12 border border-white/10"
          >
            {/* Brand Logo */}
            <div className="flex flex-col items-center mb-8 sm:mb-10">
              <div className="relative p-[3px] rounded-3xl bg-gradient-to-tr from-[#8b5cf6] via-[#d946ef] to-[#3b82f6] mb-5 shadow-xl shadow-violet-500/20">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[1.35rem] bg-[#070b18] flex items-center justify-center overflow-hidden p-1">
                  <img
                    src={BrandLogo}
                    alt="HubCenter Logo"
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>

              <h1 className="text-3xl md:text-4xl font-black tracking-tight text-white mb-2 italic">
                HubCenter<span className="text-violet-500">.</span>
              </h1>
              <p className="text-gray-400 text-[10px] uppercase tracking-[0.35em] font-bold text-center">
                Logistics Command Portal
              </p>
            </div>

            {/* Inputs */}
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-gray-400 ml-2 uppercase tracking-[0.2em] flex items-center gap-2">
                  <FaEnvelope className="text-violet-500" /> Identity
                </label>
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  placeholder="name@company.com"
                  className="w-full bg-white/[0.03] text-white placeholder-gray-600 border border-white/10 rounded-2xl px-5 py-3.5 sm:px-6 sm:py-4 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:bg-white/[0.05] transition-all duration-300"
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-gray-400 ml-2 uppercase tracking-[0.2em] flex items-center gap-2">
                  <FaShieldAlt className="text-violet-500" /> Passphrase
                </label>
                <div className="relative">
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    placeholder="Enter password"
                    className="w-full bg-white/[0.03] text-white placeholder-gray-600 border border-white/10 rounded-2xl px-5 py-3.5 pr-12 sm:px-6 sm:py-4 sm:pr-14 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:bg-white/[0.05] transition-all duration-300"
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 sm:right-5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-violet-400 transition-colors"
                  >
                    {showPassword ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
                  </button>
                </div>
              </div>
            </div>

            <button
              disabled={loading}
              className={`w-full mt-8 sm:mt-10 py-4 relative group overflow-hidden rounded-2xl bg-gradient-to-r ${brandGradient} transition-all duration-500 hover:shadow-[0_0_30px_-5px_#8b5cf6] hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 cursor-pointer`}
            >
              <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-in-out skew-x-12"></div>

              <span className="relative z-10 flex items-center justify-center gap-3 text-white font-black text-xs tracking-[0.2em]">
                {loading ? (
                  <ImSpinner2 className="animate-spin text-xl" />
                ) : (
                  "INITIALIZE SESSION"
                )}
              </span>
            </button>

            {/* Footer */}
            <div className="mt-8 sm:mt-10 pt-6 border-t border-white/5 flex flex-col items-center gap-4">
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                <Link
                  to="/"
                  className="text-[11px] font-bold text-slate-300 hover:text-white uppercase tracking-[0.18em] transition-colors"
                >
                  &larr; Home
                </Link>
                <span className="text-slate-700">&bull;</span>
                <Link
                  to="/catalog"
                  className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 uppercase tracking-[0.18em] transition-colors"
                >
                  Medicine Catalog &rarr;
                </Link>
                <span className="text-slate-700">&bull;</span>
                <Link
                  to="/track"
                  className="text-[11px] font-bold text-violet-400 hover:text-violet-300 uppercase tracking-[0.18em] transition-colors"
                >
                  Track Shipment &rarr;
                </Link>
                <span className="text-slate-700">&bull;</span>
                <Link
                  to="/request-order"
                  className="text-[11px] font-bold text-emerald-400 hover:text-emerald-300 uppercase tracking-[0.18em] transition-colors"
                >
                  Request Delivery &rarr;
                </Link>
                <span className="text-slate-700">&bull;</span>
                <Link
                  to="/help"
                  className="text-[11px] font-bold text-amber-400 hover:text-amber-300 uppercase tracking-[0.18em] transition-colors"
                >
                  Help FAQ &rarr;
                </Link>
              </div>
              <div className="flex items-center gap-3 px-4 py-1.5 bg-white/[0.02] rounded-full border border-white/5">
                <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_#22c55e]"></span>
                <span className="text-[9px] text-gray-400 uppercase font-bold tracking-widest">
                  End-to-End Encrypted
                </span>
              </div>
              <p className="text-[9px] text-gray-500 uppercase tracking-[0.25em] text-center">
                &copy; 2026 HubCenter Private Limited
              </p>
            </div>
          </form>
        </div>
      </div>

      {/* WhatsApp-style Floating Left App Download Button */}
      <InstallAppButton variant="floating-left" />
    </div>
  );
}

export default Login;
