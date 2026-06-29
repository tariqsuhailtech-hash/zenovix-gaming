import { useEffect, useState } from "react";
import { Bell, Check, CheckCircle2 } from "lucide-react";
import { api } from "@/lib/api";

export default function Notifications() {
    const [items, setItems] = useState([]);
    const [unread, setUnread] = useState(0);

    const load = async () => {
        const r = await api.get("/notifications");
        setItems(r.data.items || []);
        setUnread(r.data.unread || 0);
    };

    useEffect(() => {
        load().catch(() => {});
    }, []);

    const markAll = async () => {
        await api.post("/notifications/read-all");
        load();
    };

    const markOne = async (id) => {
        await api.post(`/notifications/${id}/read`);
        load();
    };

    return (
        <div className="min-h-[100dvh] bg-obsidian pt-16" data-testid="notifications-page">
            <div className="bg-gradient-dark py-10 lg:py-12">
                <div className="page-container flex items-center justify-between">
                    <div>
                        <h1 className="font-display text-3xl lg:text-5xl font-normal text-zenwhite">
                            Notifications
                        </h1>
                        <p className="text-sm text-zenmuted mt-2">
                            {unread} unread of {items.length} total
                        </p>
                    </div>
                    {unread > 0 && (
                        <button
                            data-testid="notif-mark-all"
                            onClick={markAll}
                            className="btn-amber-secondary text-sm"
                        >
                            <CheckCircle2 size={14} /> Mark all read
                        </button>
                    )}
                </div>
            </div>

            <div className="page-container py-8">
                {items.length === 0 ? (
                    <div className="text-center py-20" data-testid="notifications-empty">
                        <Bell size={40} className="text-zenmuted mx-auto mb-3" />
                        <p className="text-zenmuted">You're all caught up.</p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {items.map((n) => (
                            <div
                                key={n.id}
                                className={`glass-card p-4 flex items-start gap-4 ${
                                    !n.read ? "border-amber/30" : ""
                                }`}
                            >
                                <div className="w-10 h-10 rounded-full bg-amber/10 flex items-center justify-center flex-shrink-0">
                                    <Bell size={16} className="text-amber" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm text-zenwhite font-medium">{n.title}</p>
                                    <p className="text-xs text-zenmuted mt-0.5">{n.body}</p>
                                    <p className="font-mono text-[10px] text-zenmuted-light mt-1">
                                        {n.created_at}
                                    </p>
                                </div>
                                {!n.read && (
                                    <button
                                        onClick={() => markOne(n.id)}
                                        className="text-amber text-xs hover:underline flex items-center gap-1"
                                    >
                                        <Check size={12} /> Read
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
