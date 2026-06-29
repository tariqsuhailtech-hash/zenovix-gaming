import { useEffect, useState } from "react";
import { ToggleLeft, ToggleRight, Loader2 } from "lucide-react";
import { api, formatApiError } from "@/lib/api";

export default function AdminFlags() {
    const [flags, setFlags] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState("");

    const load = () => {
        setLoading(true);
        api.get("/admin/feature-flags")
            .then((r) => setFlags(r.data.items || []))
            .catch((e) => setError(formatApiError(e)))
            .finally(() => setLoading(false));
    };
    useEffect(load, []);

    const toggle = async (flag) => {
        setBusy(flag.key);
        setError("");
        try {
            await api.put(`/admin/feature-flags/${flag.key}`, { value: !flag.value });
            load();
        } catch (e) {
            setError(formatApiError(e));
        } finally {
            setBusy(null);
        }
    };

    return (
        <div className="p-6 lg:p-8" data-testid="admin-flags">
            <h1 className="font-display text-3xl text-zenwhite mb-1">Feature Flags</h1>
            <p className="text-sm text-zenmuted mb-6">
                Runtime configuration switches. Changes apply immediately.
            </p>
            {error && (
                <div className="bg-zenred/10 border border-zenred/30 text-zenred text-sm rounded-md p-3 mb-4">
                    {error}
                </div>
            )}
            <div className="space-y-2">
                {loading && <p className="text-zenmuted">Loading…</p>}
                {!loading &&
                    flags.map((f) => (
                        <div
                            key={f.key}
                            className="glass-card p-4 flex items-center justify-between"
                            data-testid={`flag-row-${f.key}`}
                        >
                            <div>
                                <p className="text-sm text-zenwhite font-medium">{f.key}</p>
                                <p className="text-xs text-zenmuted">{f.description}</p>
                            </div>
                            <button
                                data-testid={`flag-toggle-${f.key}`}
                                onClick={() => toggle(f)}
                                disabled={busy === f.key}
                                className="flex items-center gap-2 text-amber hover:text-amber-light disabled:opacity-50"
                            >
                                {busy === f.key ? (
                                    <Loader2 size={28} className="animate-spin-loader" />
                                ) : f.value ? (
                                    <ToggleRight size={28} className="text-zengreen" />
                                ) : (
                                    <ToggleLeft size={28} className="text-zenmuted" />
                                )}
                                <span className="font-mono text-xs">
                                    {f.value ? "ON" : "OFF"}
                                </span>
                            </button>
                        </div>
                    ))}
            </div>
        </div>
    );
}
