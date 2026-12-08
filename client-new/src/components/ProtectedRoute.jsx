import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";

function ProtectedRoute({ children, role }) {
  const { userInfo } = useSelector((state) => state.auth);

  if (!userInfo || !userInfo.token) {
    return <Navigate to="/login" replace />;
  }

  if (role && userInfo.role !== role) {
    const fallbackPath = userInfo.role === "admin" ? "/admin" : "/delivery";
    return <Navigate to={fallbackPath} replace />;
  }

  return children;
}

export default ProtectedRoute;
