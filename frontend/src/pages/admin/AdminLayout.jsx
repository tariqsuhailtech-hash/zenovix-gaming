import { Link, NavLink, Outlet } from "react-router-dom";
import { LayoutDashboard, Users, Gamepad2, Shield, ArrowLeft, ShieldCheck, ToggleLeft, Hammer } from "lucide-react";

const items = [
    { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/admin/players", label: "Players", icon: Users },
    { to: "/admin/games", label: "Games", icon: Gamepad2 },
    { to: "/admin/kyc", label: "KYC Queue", icon: ShieldCheck },
    { to: "/admin/audit", label: "Audit Log", icon: Shield },
    { to: "/admin/flags", label: "Feature Flags", icon: ToggleLeft },
    { to: "/admin/maintenance", label: "Maintenance", icon: Hammer },
];

export default function AdminLayout() {
    return (
        <div className="min-h-[100dvh] bg-obsidian flex" data-testid="admin-layout">
            <aside className="w-60 border-r border-zenborder bg-surface flex-shrink-0 hidden md:flex flex-col">
                <Link to="/" className="flex items-center gap-3 px-5 h-16 border-b border-zenborder">
                    <svg width="26" height="26" viewBox="0 0 32 32" fill="none">
                        <path d="M4 4L16 16L4 28V4Z" fill="#D4A853" />
                        <path d="M28 4L16 16L28 28V4Z" fill="#B08D40" />
                        <path d="M10 4H14L22 16L14 28H10L18 16L10 4Z" fill="#E8C878" />
                    </svg>
                    <span className="text-sm font-medium tracking-[0.05em] text-zenwhite">
                        ZENOVIX
                    </span>
                </Link>
                <div className="px-3 py-4 flex flex-col gap-1 flex-1">
                    <p className="label-text text-zenmuted-light text-[10px] px-3 mb-2">
                        Admin Console
                    </p>
                    {items.map((it) => (
                        <NavLink
                            key={it.to}
                            to={it.to}
                            end={it.end}
                            data-testid={`admin-nav-${it.label.toLowerCase().replace(/\s+/g, "-")}`}
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-3 py-2 rounded-md text-sm transition ${
                                    isActive
                                        ? "bg-amber/10 text-amber border-l-2 border-amber"
                                        : "text-zenmuted hover:text-zenwhite hover:bg-surface/60"
                                }`
                            }
                        >
                            <it.icon size={16} />
                            {it.label}
                        </NavLink>
                    ))}
                </div>
                <Link
                    to="/dashboard"
                    className="flex items-center gap-2 px-5 py-4 text-xs text-zenmuted hover:text-zenwhite border-t border-zenborder"
                >
                    <ArrowLeft size={14} /> Back to App
                </Link>
            </aside>
            <main className="flex-1 min-w-0">
                <header className="h-16 border-b border-zenborder flex items-center px-6 sticky top-0 bg-obsidian/95 backdrop-blur-md z-10">
                    <span className="eyebrow text-[10px]">Operator Console</span>
                </header>
                <Outlet />
            </main>
        </div>
    );
}
