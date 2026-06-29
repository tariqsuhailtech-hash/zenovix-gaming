import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export default function ProtectedRoute({ children, role }) {
    const { user } = useAuth();
    const location = useLocation();

    if (user === null) {
        return (
            <div
                data-testid="auth-loading"
                className="min-h-[100dvh] bg-obsidian flex items-center justify-center"
            >
                <div className="w-10 h-10 rounded-full border-2 border-zenborder border-t-amber animate-spin-loader" />
            </div>
        );
    }

    if (user === false) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    if (role && !role.includes(user.role)) {
        return <Navigate to="/dashboard" replace />;
    }

    return children;
}
