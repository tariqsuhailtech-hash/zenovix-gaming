import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, Wallet, Crown, LogOut, LayoutDashboard, Shield } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/api";

const navLinks = [
    { label: "Games", path: "/games" },
    { label: "Promotions", path: "/promotions" },
    { label: "VIP", path: "/vip" },
    { label: "Support", path: "/support" },
];

export default function Navigation() {
    const [scrolled, setScrolled] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [userMenu, setUserMenu] = useState(false);
    const [balance, setBalance] = useState(0);
    const location = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 100);
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    useEffect(() => {
        if (user && user.id) {
            api.get("/wallet")
                .then((r) => setBalance(r.data.primary_balance ?? 0))
                .catch(() => {});
        }
    }, [user]);

    useEffect(() => {
        setMobileOpen(false);
        setUserMenu(false);
    }, [location.pathname]);

    const isActive = (p) => location.pathname === p;
    const isAuthed = user && user.id;
    const isAdmin = isAuthed && (user.role === "admin" || user.role === "super_admin");

    return (
        <>
            <nav
                data-testid="primary-nav"
                className={`fixed top-0 left-0 right-0 z-[100] h-16 flex items-center justify-between transition-all duration-300 ${
                    scrolled
                        ? "bg-[rgba(5,5,5,0.85)] backdrop-blur-[16px] border-b border-[rgba(255,255,255,0.04)]"
                        : "bg-transparent"
                }`}
                style={{ padding: "0 40px" }}
            >
                <Link
                    to="/"
                    data-testid="nav-logo"
                    className="flex items-center gap-3 group"
                >
                    <svg
                        width="32"
                        height="32"
                        viewBox="0 0 32 32"
                        fill="none"
                        className="transition-all duration-300 group-hover:drop-shadow-[0_0_8px_rgba(212,168,83,0.4)]"
                    >
                        <path d="M4 4L16 16L4 28V4Z" fill="#D4A853" />
                        <path d="M28 4L16 16L28 28V4Z" fill="#B08D40" />
                        <path d="M10 4H14L22 16L14 28H10L18 16L10 4Z" fill="#E8C878" />
                    </svg>
                    <span className="text-sm font-medium tracking-[0.05em] text-zenwhite">
                        ZENOVIX
                    </span>
                </Link>

                <div className="hidden lg:flex items-center gap-8">
                    {navLinks.map((l) => (
                        <Link
                            key={l.path}
                            to={l.path}
                            data-testid={`nav-link-${l.label.toLowerCase()}`}
                            className={`relative text-sm font-medium tracking-[0.05em] transition-colors duration-300 pb-1 ${
                                isActive(l.path)
                                    ? "text-amber"
                                    : "text-zenmuted hover:text-zenwhite"
                            }`}
                        >
                            {l.label}
                        </Link>
                    ))}
                </div>

                <div className="flex items-center gap-4">
                    {isAuthed && (
                        <Link
                            to="/wallet"
                            data-testid="nav-wallet"
                            className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface border border-zenborder hover:border-amber/30 transition-all duration-300"
                        >
                            <Wallet size={16} className="text-amber" />
                            <span className="font-mono text-sm text-amber">
                                ${balance.toFixed(2)}
                            </span>
                        </Link>
                    )}

                    {isAuthed && (
                        <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber/10 border border-amber/20">
                            <Crown size={14} className="text-amber" />
                            <span className="label-text text-amber text-[10px]">
                                {(user.vip_tier || "bronze").toUpperCase()}
                            </span>
                        </div>
                    )}

                    {!isAuthed ? (
                        <>
                            <Link
                                to="/login"
                                data-testid="nav-login"
                                className="hidden sm:block text-sm text-zenmuted hover:text-zenwhite transition-colors"
                            >
                                Sign In
                            </Link>
                            <button
                                data-testid="nav-cta-register"
                                onClick={() => navigate("/register")}
                                className="hidden sm:block btn-amber text-xs py-2.5 px-5"
                            >
                                Get Started
                            </button>
                        </>
                    ) : (
                        <div className="relative hidden sm:block">
                            <button
                                data-testid="nav-user-menu"
                                onClick={() => setUserMenu((v) => !v)}
                                className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-zenborder hover:border-amber/30 transition"
                            >
                                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-amber to-amber-light flex items-center justify-center text-obsidian text-xs font-semibold">
                                    {(user.username || user.email)[0].toUpperCase()}
                                </div>
                                <span className="text-sm text-zenwhite max-w-[120px] truncate">
                                    {user.username}
                                </span>
                            </button>
                            {userMenu && (
                                <div className="absolute right-0 top-12 w-56 glass-card p-2 z-[110]">
                                    <Link
                                        to="/dashboard"
                                        data-testid="nav-menu-dashboard"
                                        className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-zenwhite hover:bg-surface transition"
                                    >
                                        <LayoutDashboard size={16} /> Dashboard
                                    </Link>
                                    <Link
                                        to="/hub"
                                        data-testid="nav-menu-hub"
                                        className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-zenwhite hover:bg-surface transition"
                                    >
                                        <Crown size={16} /> Player Hub
                                    </Link>
                                    <Link
                                        to="/profile"
                                        className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-zenwhite hover:bg-surface transition"
                                    >
                                        Profile
                                    </Link>
                                    {isAdmin && (
                                        <Link
                                            to="/admin"
                                            data-testid="nav-menu-admin"
                                            className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-amber hover:bg-surface transition"
                                        >
                                            <Shield size={16} /> Admin Console
                                        </Link>
                                    )}
                                    <button
                                        data-testid="nav-menu-logout"
                                        onClick={async () => {
                                            await logout();
                                            navigate("/");
                                        }}
                                        className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-zenred hover:bg-surface transition"
                                    >
                                        <LogOut size={16} /> Sign Out
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    <button
                        data-testid="nav-mobile-toggle"
                        onClick={() => setMobileOpen(true)}
                        className="lg:hidden text-zenwhite p-2"
                        aria-label="Open menu"
                    >
                        <Menu size={24} />
                    </button>
                </div>
            </nav>

            {/* Mobile overlay */}
            <div
                className={`fixed inset-0 z-[200] bg-obsidian transition-transform duration-500 lg:hidden ${
                    mobileOpen ? "translate-x-0" : "translate-x-full"
                }`}
                style={{ transitionTimingFunction: "cubic-bezier(0.22,1,0.36,1)" }}
            >
                <div className="flex justify-end p-5">
                    <button
                        onClick={() => setMobileOpen(false)}
                        className="text-zenwhite p-2"
                        aria-label="Close menu"
                    >
                        <X size={32} />
                    </button>
                </div>
                <div className="flex flex-col items-center gap-6 pt-8">
                    {navLinks.map((l) => (
                        <Link
                            key={l.path}
                            to={l.path}
                            className={`font-display text-3xl transition-all ${
                                isActive(l.path) ? "text-amber" : "text-zenwhite hover:text-amber"
                            }`}
                        >
                            {l.label}
                        </Link>
                    ))}
                    {isAuthed && (
                        <>
                            <Link
                                to="/dashboard"
                                className="font-display text-3xl text-zenwhite hover:text-amber"
                            >
                                Dashboard
                            </Link>
                            <Link
                                to="/wallet"
                                className="font-display text-3xl text-zenwhite hover:text-amber"
                            >
                                Wallet
                            </Link>
                            <Link
                                to="/profile"
                                className="font-display text-3xl text-zenwhite hover:text-amber"
                            >
                                Profile
                            </Link>
                        </>
                    )}
                    <div className="flex flex-col items-center gap-4 mt-8">
                        {!isAuthed ? (
                            <>
                                <Link to="/login" className="btn-amber-secondary">
                                    Sign In
                                </Link>
                                <Link to="/register" className="btn-amber">
                                    Create Account
                                </Link>
                            </>
                        ) : (
                            <button
                                onClick={async () => {
                                    await logout();
                                    navigate("/");
                                }}
                                className="btn-amber-secondary"
                            >
                                Sign Out
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
