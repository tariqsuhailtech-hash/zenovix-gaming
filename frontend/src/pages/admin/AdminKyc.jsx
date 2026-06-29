import { useEffect, useState } from "react";
import { ShieldCheck, ShieldX, Eye } from "lucide-react";
import { api, formatApiError } from "@/lib/api";

const stateColors = {
    pending: "text-zenmuted",
    submitted: "text-amber",
    under_review: "text-amber-light",
    verified: "text-zengreen",
    rejected: "text-zenred",
};

export default function AdminKyc() {
    const [items, setItems] = useState([]);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    const load = () => {
        setLoading(true);
        api.get("/security/kyc/queue")
            .then((r) => setItems(r.data.items || []))
            .catch((e) => setError(formatApiError(e)))
            .finally(() => setLoading(false));
    };
    useEffect(load, []);

    const review = async (userId, state) => {
        setError("");
        try {
            await api.post(`/security/kyc/${userId}/review`, {
                state,
                note: `${state} via admin console`,
            });
            load();
        } catch (e) {
            setError(formatApiError(e));
        }
    };

    return (
        <div className="p-6 lg:p-8" data-testid="admin-kyc">
            <h1 className="font-display text-3xl text-zenwhite mb-1">KYC Review Queue</h1>
            <p className="text-sm text-zenmuted mb-6">{items.length} submissions pending review</p>
            {error && (
                <div className="bg-zenred/10 border border-zenred/30 text-zenred text-sm rounded-md p-3 mb-4">
                    {error}
                </div>
            )}
            {loading ? (
                <p className="text-zenmuted">Loading…</p>
            ) : items.length === 0 ? (
                <div className="glass-card p-10 text-center">
                    <ShieldCheck size={40} className="text-zengreen mx-auto mb-3" />
                    <p className="text-zenmuted">No KYC submissions pending.</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {items.map((row) => (
                        <div key={row.id} className="glass-card p-4" data-testid={`kyc-row-${row.user_id}`}>
                            <div className="flex items-center justify-between flex-wrap gap-3">
                                <div>
                                    <p className="text-sm text-zenwhite font-mono">{row.user_id}</p>
                                    <p className={`text-xs ${stateColors[row.state] || ""} mt-1`}>
                                        {row.state.toUpperCase()}
                                    </p>
                                    <p className="text-[11px] text-zenmuted mt-0.5">
                                        Submitted: {(row.submitted_at || "").slice(0, 19).replace("T", " ")}
                                    </p>
                                    <p className="text-[11px] text-zenmuted">
                                        Documents: {(row.documents || []).length}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => review(row.user_id, "under_review")}
                                        className="btn-ghost text-xs"
                                    >
                                        <Eye size={12} /> Mark Under Review
                                    </button>
                                    <button
                                        onClick={() => review(row.user_id, "verified")}
                                        className="btn-amber text-xs py-1.5 px-3"
                                        data-testid={`kyc-approve-${row.user_id}`}
                                    >
                                        <ShieldCheck size={12} /> Approve
                                    </button>
                                    <button
                                        onClick={() => review(row.user_id, "rejected")}
                                        className="btn-amber-secondary text-xs py-1.5 px-3"
                                        data-testid={`kyc-reject-${row.user_id}`}
                                    >
                                        <ShieldX size={12} /> Reject
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
