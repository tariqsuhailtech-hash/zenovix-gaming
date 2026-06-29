import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Wallet as WalletIcon,
    Crown,
    Gamepad2,
    Bell,
    ArrowRight,
    TrendingUp,
    Shield,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

export default function Dashboard() {
    const { user } = useAuth();
    const [wallet, setWallet] = useState(null);
    const [featured, setFeatured] = useState([]);
    const [notifs, setNotifs] = useState({ items: [], unread: 0 });

    useEffect(() => {
        api.get("/wallet").then((r) => setWallet(r.data)).catch(() => {});
        api.get("/games", { params: { featured: true, limit: 6 } })
            .then((r) => setFeatured(r.data.items || []))
            .catch(() => {});
        api.get("/notifications").then((r) => setNotifs(r.data)).catch(() => {});
    }, []);

    return (
        <div className="min-h-[100dvh] bg-obsidian pt-16" data-testid="dashboard-page">
            <div className="bg-gradient-dark py-10 lg:py-12">
                <div className="page-container">
                    <span className="eyebrow mb-2 block">Welcome back</span>
                    <h1 className="font-display text-3xl lg:text-5xl font-normal text-zenwhite">
                        Hello, {user?.username}
                    </h1>
                    <p className="text-sm text-zenmuted mt-2">
                        Here's your activity at a glance.
                    </p>
                </div>
            </div>

            <div className="page-container -mt-6">
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                    <div className="glass-card p-6 lg:col-span-2" data-testid="dashboard-wallet-card">
                        <div className="flex items-center gap-3 mb-2">
                            <WalletIcon size={22} className="text-amber" />
                            <span className="label-text text-zenmuted">Available Balance</span>
                        </div>
                        <p className="font-mono text-4xl lg:text-5xl text-zenwhite mb-4">
                            ${(wallet?.primary_balance ?? 0).toFixed(2)}
                        </p>
                        <p className="text-xs text-zenmuted">
                            Bonus funds: ${(wallet?.bonus_balance ?? 0).toFixed(2)}
                        </p>
                        <div className="flex gap-2 mt-4">
                            <Link to="/wallet" className="btn-amber text-sm py-2 px-4">
                                Deposit
                            </Link>
                            <Link to="/wallet" className="btn-amber-secondary text-sm py-2 px-4">
                                Withdraw
                            </Link>
                        </div>
                    </div>
                    <div className="glass-card p-6">
                        <div className="flex items-center gap-2 mb-2">
                            <Crown size={18} className="text-amber" />
                            <span className="label-text text-zenmuted">VIP Tier</span>
                        </div>
                        <p className="font-display text-2xl text-zenwhite uppercase">
                            {user?.vip_tier || "Bronze"}
                        </p>
                        <Link
                            to="/vip"
                            className="text-amber text-xs hover:underline inline-flex items-center gap-1 mt-2"
                        >
                            View benefits <ArrowRight size={12} />
                        </Link>
                    </div>
                    <div className="glass-card p-6">
                        <div className="flex items-center gap-2 mb-2">
                            <Bell size={18} className="text-amber" />
                            <span className="label-text text-zenmuted">Notifications</span>
                        </div>
                        <p className="font-mono text-2xl text-zenwhite">{notifs.unread} unread</p>
                        <Link
                            to="/notifications"
                            className="text-amber text-xs hover:underline inline-flex items-center gap-1 mt-2"
                        >
                            View all <ArrowRight size={12} />
                        </Link>
                    </div>
                </div>
            </div>

            <div className="page-container py-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="glass-card p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-display text-xl text-zenwhite">Recommended Games</h3>
                            <Link to="/games" className="text-amber text-sm hover:underline">
                                Browse all
                            </Link>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            {featured.slice(0, 4).map((g) => (
                                <Link
                                    key={g.id}
                                    to={`/games/${g.slug}`}
                                    className="glass-card overflow-hidden group"
                                    data-testid={`dashboard-game-${g.slug}`}
                                >
                                    <div className="aspect-video bg-gradient-to-br from-amber-900/40 to-red-900/20 flex items-center justify-center">
                                        <Gamepad2 size={28} className="text-amber/50" />
                                    </div>
                                    <div className="p-2">
                                        <p className="text-xs text-zenwhite truncate">{g.title}</p>
                                        <p className="font-mono text-[10px] text-zengreen">{g.rtp}% RTP</p>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div className="glass-card p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-display text-xl text-zenwhite">Quick Actions</h3>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            {[
                                { label: "Promotions", to: "/promotions", icon: TrendingUp },
                                { label: "VIP Club", to: "/vip", icon: Crown },
                                { label: "Profile", to: "/profile", icon: Shield },
                                { label: "Support", to: "/support", icon: Bell },
                            ].map(({ label, to, icon: Icon }) => (
                                <Link
                                    key={label}
                                    to={to}
                                    className="glass-card p-4 flex flex-col items-center text-center hover:border-amber/30"
                                >
                                    <Icon size={22} className="text-amber mb-2" />
                                    <span className="text-sm text-zenwhite">{label}</span>
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
