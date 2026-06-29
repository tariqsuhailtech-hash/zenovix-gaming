import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function AdminAudit() {
    const [items, setItems] = useState([]);
    useEffect(() => {
        api.get("/admin/audit").then((r) => setItems(r.data.items || []));
    }, []);
    return (
        <div className="p-6 lg:p-8" data-testid="admin-audit">
            <h1 className="font-display text-3xl text-zenwhite mb-1">Audit Log</h1>
            <p className="text-sm text-zenmuted mb-6">
                Immutable record of every actor-resource interaction.
            </p>
            <div className="glass-card overflow-hidden">
                <table className="w-full text-sm">
                    <thead className="bg-surface/60 text-zenmuted">
                        <tr>
                            <th className="text-left p-3 font-medium">Time</th>
                            <th className="text-left p-3 font-medium">Actor</th>
                            <th className="text-left p-3 font-medium">Action</th>
                            <th className="text-left p-3 font-medium">Resource</th>
                            <th className="text-left p-3 font-medium">IP</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((a) => (
                            <tr key={a.id} className="border-t border-zenborder">
                                <td className="p-3 font-mono text-zenmuted-light text-xs">
                                    {(a.created_at || "").slice(0, 19).replace("T", " ")}
                                </td>
                                <td className="p-3 text-zenmuted">{a.actor_email || a.actor_id}</td>
                                <td className="p-3 text-amber">{a.action}</td>
                                <td className="p-3 text-zenmuted">{a.resource || "—"}</td>
                                <td className="p-3 font-mono text-zenmuted-light">
                                    {a.ip || "—"}
                                </td>
                            </tr>
                        ))}
                        {items.length === 0 && (
                            <tr>
                                <td colSpan={5} className="p-6 text-center text-zenmuted">
                                    No audit events yet.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
