import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { api } from "@/lib/api";

export default function MaintenanceBanner() {
    const [status, setStatus] = useState({ enabled: false, message: "" });

    useEffect(() => {
        let mounted = true;
        const poll = () =>
            api
                .get("/admin/maintenance")
                .then((r) => mounted && setStatus(r.data))
                .catch(() => {});
        poll();
        const id = setInterval(poll, 60_000);
        return () => {
            mounted = false;
            clearInterval(id);
        };
    }, []);

    if (!status.enabled) return null;
    return (
        <div
            data-testid="maintenance-banner"
            className="fixed top-0 inset-x-0 z-[150] bg-amber/95 text-obsidian px-4 py-2 flex items-center justify-center gap-2 text-sm font-medium shadow-modal"
        >
            <AlertTriangle size={14} />
            {status.message || "Maintenance in progress — some features may be unavailable."}
        </div>
    );
}
