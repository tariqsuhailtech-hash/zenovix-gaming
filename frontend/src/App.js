import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";

import { AuthProvider } from "@/contexts/AuthContext";
import ScrollToTop from "@/components/ScrollToTop";
import Layout from "@/components/Layout";
import ProtectedRoute from "@/components/ProtectedRoute";

import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import ForgotPassword from "@/pages/ForgotPassword";
import Games from "@/pages/Games";
import GameDetail from "@/pages/GameDetail";
import Wallet from "@/pages/Wallet";
import Profile from "@/pages/Profile";
import Promotions from "@/pages/Promotions";
import VIP from "@/pages/VIP";
import Support from "@/pages/Support";
import Dashboard from "@/pages/Dashboard";
import Notifications from "@/pages/Notifications";

import AdminLayout from "@/pages/admin/AdminLayout";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminPlayers from "@/pages/admin/AdminPlayers";
import AdminGames from "@/pages/admin/AdminGames";
import AdminAudit from "@/pages/admin/AdminAudit";
import AdminFlags from "@/pages/admin/AdminFlags";
import AdminMaintenance from "@/pages/admin/AdminMaintenance";
import AdminKyc from "@/pages/admin/AdminKyc";
import Hub from "@/pages/Hub";

import "@/App.css";

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <ScrollToTop />
                <Toaster position="top-right" theme="dark" />
                <Routes>
                    {/* Public + general */}
                    <Route element={<Layout />}>
                        <Route path="/" element={<Home />} />
                        <Route path="/games" element={<Games />} />
                        <Route path="/games/:id" element={<GameDetail />} />
                        <Route path="/promotions" element={<Promotions />} />
                        <Route path="/vip" element={<VIP />} />
                        <Route path="/support" element={<Support />} />
                        {/* Authenticated user routes (still under main layout) */}
                        <Route
                            path="/dashboard"
                            element={
                                <ProtectedRoute>
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/wallet"
                            element={
                                <ProtectedRoute>
                                    <Wallet />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/profile"
                            element={
                                <ProtectedRoute>
                                    <Profile />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/notifications"
                            element={
                                <ProtectedRoute>
                                    <Notifications />
                                </ProtectedRoute>
                            }
                        />
                        <Route
                            path="/hub"
                            element={
                                <ProtectedRoute>
                                    <Hub />
                                </ProtectedRoute>
                            }
                        />
                    </Route>

                    {/* Auth routes (no layout) */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />

                    {/* Admin (RBAC) */}
                    <Route
                        path="/admin"
                        element={
                            <ProtectedRoute role={["admin", "super_admin"]}>
                                <AdminLayout />
                            </ProtectedRoute>
                        }
                    >
                        <Route index element={<AdminDashboard />} />
                        <Route path="players" element={<AdminPlayers />} />
                        <Route path="games" element={<AdminGames />} />
                        <Route path="audit" element={<AdminAudit />} />
                        <Route path="kyc" element={<AdminKyc />} />
                        <Route path="flags" element={<AdminFlags />} />
                        <Route path="maintenance" element={<AdminMaintenance />} />
                    </Route>
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;
