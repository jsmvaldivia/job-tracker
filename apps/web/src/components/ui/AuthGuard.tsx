import { Navigate, Outlet } from "react-router-dom";
import { useAuthCheck } from "../../hooks/use-auth";

export default function AuthGuard() {
  const { data, isLoading, isError } = useAuthCheck();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  if (isError || !data?.authenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
