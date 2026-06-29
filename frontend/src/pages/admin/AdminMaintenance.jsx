import { useEffect, useState } from "react";
import { AlertTriangle, Save } from "lucide-react";
import { api, formatApiError } from "@/lib/api";

export default function AdminMaintenance() {
    const [status, setStatus] = useState({ enabled: false, message: "" });
    const [enabled, setEnabled] = useState(false);
    const [message, setMessage] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [savedMsg, setSavedMsg] = useState("");

    useEffect(() => {
        api.get("/admin/maintenance").then((r) => {
            setStatus(r.data);
            setEnabled(!!r.data.enabled);
            setMessage(r.data.message || "");
        });
    }, []);

    const save = async () => {
        setSaving(true);
        setError("");
        setSavedMsg("");
        try {
            const r = await api.put("/admin/maintenance", { enabled, message });
            setStatus(r.data);
            setSavedMsg("Maintenance status saved");
        } catch (e) {
            setError(formatApiError(e));
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="p-6 lg:p-8" data-testid="admin-maintenance">
            <h1 className="font-display text-3xl text-zenwhite mb-1">Maintenance Mode</h1>
            <p className="text-sm text-zenmuted mb-6">
                When enabled, all public surfaces display the configured banner.
            </p>

            {error && (
                <div className="bg-zenred/10 border border-zenred/30 text-zenred text-sm rounded-md p-3 mb-4">
                    {error}
                </div>
            )}
            {savedMsg && (
                <div
                    data-testid="maintenance-saved"
                    className="bg-zengreen/10 border border-zengreen/30 text-zengreen text-sm rounded-md p-3 mb-4"
                >
                    {savedMsg}
                </div>
            )}

            <div className="glass-card p-6 max-w-2xl">
                <div className="flex items-center gap-3 mb-4">
                    <AlertTriangle
                        size={20}
                        className={status.enabled ? "text-amber" : "text-zenmuted"}
                    />
                    <span className="label-text text-zenmuted">Current Status</span>
                    <span
                        className={`font-mono text-xs ${
                            status.enabled ? "text-amber" : "text-zengreen"
                        }`}
                    >
                        {status.enabled ? "MAINTENANCE" : "OPERATIONAL"}
                    </span>
                </div>
                <label className="flex items-center gap-3 mb-4 cursor-pointer">
                    <input
                        data-testid="maintenance-toggle"
                        type="checkbox"
                        checked={enabled}
                        onChange={(e) => setEnabled(e.target.checked)}
                        className="accent-amber w-4 h-4"
                    />
                    <span className="text-sm text-zenwhite">Enable maintenance mode</span>
                </label>
                <label className="label-text text-zenmuted text-[10px] block mb-1.5">
                    Public banner message
                </label>
                <textarea
                    data-testid="maintenance-message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="We'll be back shortly…"
                    rows={3}
                    className="glass-input mb-4 resize-none"
                />
                <button
                    data-testid="maintenance-save"
                    onClick={save}
                    disabled={saving}
                    className="btn-amber"
                >
                    <Save size={14} /> {saving ? "Saving…" : "Save"}
                </button>
            </div>
        </div>
    );
}
