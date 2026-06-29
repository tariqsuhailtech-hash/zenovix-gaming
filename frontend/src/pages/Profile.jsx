import { useState } from "react";
import { User, Shield, Settings as SettingsIcon, Smartphone, Bell, Crown } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { api, formatApiError } from "@/lib/api";

const sidebar = [
    { id: "personal", label: "Personal Info", icon: User },
    { id: "security", label: "Security", icon: Shield },
    { id: "preferences", label: "Preferences", icon: SettingsIcon },
    { id: "responsible", label: "Responsible Gaming", icon: Bell },
];

export default function Profile() {
    const { user, refresh } = useAuth();
    const [tab, setTab] = useState("personal");
    const [fullName, setFullName] = useState(user?.full_name || "");
    const [savedMsg, setSavedMsg] = useState("");
    const [err, setErr] = useState("");

    const saveProfile = async () => {
        setSavedMsg("");
        setErr("");
        try {
            await api.patch("/users/me", { full_name: fullName });
            await refresh();
            setSavedMsg("Profile updated");
        } catch (e) {
            setErr(formatApiError(e));
        }
    };

    return (
        <div className="min-h-[100dvh] bg-obsidian pt-16" data-testid="profile-page">
            <div className="bg-gradient-dark py-10 lg:py-12">
                <div className="page-container flex items-center gap-4">
                    <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-full bg-gradient-to-br from-amber to-amber-light p-[2px]">
                        <div className="w-full h-full rounded-full bg-surface flex items-center justify-center">
                            <span className="font-display text-xl lg:text-2xl text-amber">
                                {(user?.username || "U")[0].toUpperCase()}
                            </span>
                        </div>
                    </div>
                    <div>
                        <h1 className="font-display text-2xl lg:text-4xl font-normal text-zenwhite">
                            {user?.username}
                        </h1>
                        <p className="text-sm text-zenmuted">{user?.email}</p>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber text-obsidian text-[10px] font-semibold tracking-[0.05em] mt-1">
                            <Crown size={10} />
                            {(user?.vip_tier || "BRONZE").toUpperCase()} MEMBER
                        </span>
                    </div>
                </div>
            </div>

            <div className="page-container py-8">
                <div className="flex flex-col lg:flex-row gap-6">
                    <aside className="lg:w-60 flex-shrink-0">
                        <div className="flex lg:flex-col gap-1 overflow-x-auto hide-scrollbar">
                            {sidebar.map((s) => (
                                <button
                                    key={s.id}
                                    data-testid={`profile-tab-${s.id}`}
                                    onClick={() => setTab(s.id)}
                                    className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm whitespace-nowrap transition-all ${
                                        tab === s.id
                                            ? "bg-surface text-zenwhite border-l-2 border-amber"
                                            : "text-zenmuted hover:text-zenwhite hover:bg-surface/50"
                                    }`}
                                >
                                    <s.icon size={18} />
                                    {s.label}
                                </button>
                            ))}
                        </div>
                    </aside>

                    <div className="flex-1 min-w-0">
                        {tab === "personal" && (
                            <div className="space-y-6">
                                <h2 className="font-display text-2xl text-zenwhite mb-4">
                                    Personal Information
                                </h2>
                                {savedMsg && (
                                    <div
                                        data-testid="profile-save-toast"
                                        role="status"
                                        className="bg-zengreen/10 border border-zengreen/30 text-zengreen text-sm rounded-md p-3"
                                    >
                                        {savedMsg}
                                    </div>
                                )}
                                {err && (
                                    <div className="bg-zenred/10 border border-zenred/30 text-zenred text-sm rounded-md p-3">
                                        {err}
                                    </div>
                                )}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="label-text text-zenmuted text-[10px] block mb-1.5">
                                            Username
                                        </label>
                                        <input
                                            type="text"
                                            disabled
                                            value={user?.username || ""}
                                            className="glass-input opacity-60"
                                        />
                                    </div>
                                    <div>
                                        <label className="label-text text-zenmuted text-[10px] block mb-1.5">
                                            Email
                                        </label>
                                        <input
                                            type="text"
                                            disabled
                                            value={user?.email || ""}
                                            className="glass-input opacity-60"
                                        />
                                    </div>
                                    <div className="sm:col-span-2">
                                        <label className="label-text text-zenmuted text-[10px] block mb-1.5">
                                            Full Name
                                        </label>
                                        <input
                                            data-testid="profile-fullname"
                                            type="text"
                                            value={fullName}
                                            onChange={(e) => setFullName(e.target.value)}
                                            className="glass-input"
                                        />
                                    </div>
                                </div>
                                <button
                                    data-testid="profile-save"
                                    onClick={saveProfile}
                                    className="btn-amber text-sm"
                                >
                                    Save Changes
                                </button>
                            </div>
                        )}

                        {tab === "security" && (
                            <div className="space-y-6">
                                <h2 className="font-display text-2xl text-zenwhite mb-4">Security</h2>
                                <div className="glass-card p-4 flex items-center justify-between">
                                    <div>
                                        <p className="text-sm text-zenwhite">Password</p>
                                        <p className="text-xs text-zenmuted">
                                            Use the "Forgot password" link to reset
                                        </p>
                                    </div>
                                </div>
                                <div className="glass-card p-4 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <Smartphone size={18} className="text-amber" />
                                        <div>
                                            <p className="text-sm text-zenwhite">
                                                Two-Factor Authentication
                                            </p>
                                            <p className="text-xs text-zenmuted">
                                                Coming in Phase 2
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {tab === "preferences" && (
                            <div className="space-y-6">
                                <h2 className="font-display text-2xl text-zenwhite mb-4">
                                    Preferences
                                </h2>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="label-text text-zenmuted text-[10px] block mb-1.5">
                                            Language
                                        </label>
                                        <select className="glass-input cursor-pointer">
                                            {["English", "Spanish", "French", "German"].map((l) => (
                                                <option key={l}>{l}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="label-text text-zenmuted text-[10px] block mb-1.5">
                                            Currency
                                        </label>
                                        <select className="glass-input cursor-pointer">
                                            {["USD", "EUR", "GBP", "BTC"].map((c) => (
                                                <option key={c}>{c}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                        )}

                        {tab === "responsible" && (
                            <div className="space-y-6">
                                <h2 className="font-display text-2xl text-zenwhite mb-4">
                                    Responsible Gaming
                                </h2>
                                <p className="text-sm text-zenmuted">
                                    Set deposit and loss limits, take cool-off breaks, or self-exclude.
                                    Detailed controls will be available in Phase 2.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
