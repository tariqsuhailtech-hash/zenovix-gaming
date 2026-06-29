import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { api } from "@/lib/api";

export default function AdminPlayers() {
    const [items, setItems] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);

    const load = (q) => {
        setLoading(true);
        api.get("/admin/players", { params: q ? { search: q } : {} })
            .then((r) => setItems(r.data.items || []))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        load("");
    }, []);

    return (
        <div className="p-6 lg:p-8" data-testid="admin-players">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="font-display text-3xl text-zenwhite mb-1">Players</h1>
                    <p className="text-sm text-zenmuted">{items.length} accounts</p>
                </div>
                <form
                    className="relative"
                    onSubmit={(e) => {
                        e.preventDefault();
                        load(search);
                    }}
                >
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zenmuted" />
                    <input
                        data-testid="admin-players-search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by email or username"
                        className="glass-input pl-9 h-10 w-72 text-sm"
                    />
                </form>
            </div>
            <div className="glass-card overflow-hidden">
                <table className="w-full text-sm">
                    <thead className="bg-surface/60 text-zenmuted">
                        <tr>
                            <th className="text-left p-3 font-medium">Username</th>
                            <th className="text-left p-3 font-medium">Email</th>
                            <th className="text-left p-3 font-medium">Role</th>
                            <th className="text-left p-3 font-medium">Status</th>
                            <th className="text-left p-3 font-medium">VIP</th>
                            <th className="text-left p-3 font-medium">Created</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading && (
                            <tr>
                                <td colSpan={6} className="p-6 text-center text-zenmuted">
                                    Loading…
                                </td>
                            </tr>
                        )}
                        {!loading &&
                            items.map((u) => (
                                <tr key={u.id} className="border-t border-zenborder">
                                    <td className="p-3 text-zenwhite">{u.username}</td>
                                    <td className="p-3 text-zenmuted">{u.email}</td>
                                    <td className="p-3 text-amber capitalize">{u.role}</td>
                                    <td className="p-3 text-zengreen capitalize">{u.status}</td>
                                    <td className="p-3 text-zenmuted-light capitalize">
                                        {u.vip_tier}
                                    </td>
                                    <td className="p-3 font-mono text-zenmuted-light text-xs">
                                        {(u.created_at || "").slice(0, 10)}
                                    </td>
                                </tr>
                            ))}
                        {!loading && items.length === 0 && (
                            <tr>
                                <td colSpan={6} className="p-6 text-center text-zenmuted">
                                    No players found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
