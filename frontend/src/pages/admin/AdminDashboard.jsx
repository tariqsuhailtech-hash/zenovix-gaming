import { useEffect, useState } from "react";
import { Users, Gamepad2, Bell, Shield } from "lucide-react";
import { api } from "@/lib/api";

export default function AdminDashboard() {
    const [stats, setStats] = useState(null);

    useEffect(() => {
        api.get("/admin/stats").then((r) => setStats(r.data)).catch(() => {});
    }, []);

    const cards = [
        { label: "Total Players", value: stats?.users_total ?? "—", icon: Users },
        { label: "Active Games", value: stats?.games_total ?? "—", icon: Gamepad2 },
        { label: "Active Promotions", value: stats?.promotions_active ?? "—", icon: Bell },
        { label: "Audit Events Today", value: stats?.audit_today ?? "—", icon: Shield },
    ];

    return (
        <div className="p-6 lg:p-8" data-testid="admin-dashboard">
            <h1 className="font-display text-3xl text-zenwhite mb-1">Platform Overview</h1>
            <p className="text-sm text-zenmuted mb-8">
                Real-time operational metrics for the Zenovix platform.
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {cards.map(({ label, value, icon: Icon }) => (
                    <div key={label} className="glass-card p-5">
                        <div className="flex items-center gap-2 mb-2">
                            <Icon size={16} className="text-amber" />
                            <span className="label-text text-zenmuted text-[10px]">{label}</span>
                        </div>
                        <p className="font-mono text-2xl text-zenwhite">{value}</p>
                    </div>
                ))}
            </div>
            <div className="glass-card p-6 mt-6">
                <h2 className="font-display text-xl text-zenwhite mb-2">System Status</h2>
                <p className="text-sm text-zengreen flex items-center gap-2">
                    <span className="w-2 h-2 bg-zengreen rounded-full" />
                    {stats?.system_status || "operational"}
                </p>
            </div>
        </div>
    );
}
