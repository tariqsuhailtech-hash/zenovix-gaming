import { useEffect, useState } from "react";
import {
    Wallet as WalletIcon,
    Gift,
    Trophy,
    Crown,
    QrCode,
    ShieldCheck,
    ShieldAlert,
    Copy,
    Check,
} from "lucide-react";
import { api, formatApiError } from "@/lib/api";

export default function PlayerHub() {
    const [wallets, setWallets] = useState({});
    const [vip, setVip] = useState(null);
    const [achievements, setAchievements] = useState([]);
    const [referral, setReferral] = useState(null);
    const [twoFa, setTwoFa] = useState({ enrolled: false, enabled: false });
    const [enrollData, setEnrollData] = useState(null);
    const [otpCode, setOtpCode] = useState("");
    const [kyc, setKyc] = useState({ state: "pending" });
    const [error, setError] = useState("");
    const [copied, setCopied] = useState(false);
    const [activateMsg, setActivateMsg] = useState("");

    const load = () => {
        api.get("/ledger/wallets").then((r) => setWallets(r.data)).catch(() => {});
        api.get("/loyalty/vip/me").then((r) => setVip(r.data)).catch(() => {});
        api.get("/loyalty/achievements/me")
            .then((r) => setAchievements(r.data.items || []))
            .catch(() => {});
        api.get("/loyalty/referral/me").then((r) => setReferral(r.data)).catch(() => {});
        api.get("/security/2fa/status").then((r) => setTwoFa(r.data)).catch(() => {});
        api.get("/security/kyc/me").then((r) => setKyc(r.data)).catch(() => {});
    };
    useEffect(load, []);

    const enroll2fa = async () => {
        try {
            const r = await api.post("/security/2fa/enroll");
            setEnrollData(r.data);
        } catch (e) {
            setError(formatApiError(e));
        }
    };

    const activate2fa = async () => {
        setActivateMsg("");
        try {
            await api.post("/security/2fa/activate", { code: otpCode });
            setActivateMsg("Two-factor activated");
            setEnrollData(null);
            setOtpCode("");
            load();
        } catch (e) {
            setError(formatApiError(e));
        }
    };

    const copyCode = () => {
        if (!referral?.code) return;
        navigator.clipboard.writeText(referral.code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const submitKyc = async () => {
        try {
            await api.post("/security/kyc/submit", {
                documents: [
                    { type: "id_card", ref: "demo_doc_a" },
                    { type: "selfie", ref: "demo_doc_b" },
                ],
            });
            load();
        } catch (e) {
            setError(formatApiError(e));
        }
    };

    return (
        <div className="min-h-[100dvh] bg-obsidian pt-16" data-testid="hub-page">
            <div className="bg-gradient-dark py-10 lg:py-12">
                <div className="page-container">
                    <span className="eyebrow mb-2 block">Player Hub</span>
                    <h1 className="font-display text-3xl lg:text-5xl font-normal text-zenwhite">
                        Loyalty &amp; Security
                    </h1>
                    <p className="text-sm text-zenmuted mt-2">
                        Track VIP progress, achievements, referrals and account security.
                    </p>
                </div>
            </div>

            {error && (
                <div className="page-container pt-4">
                    <div className="bg-zenred/10 border border-zenred/30 text-zenred text-sm rounded-md p-3">
                        {error}
                    </div>
                </div>
            )}

            <div className="page-container py-8 grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Ledger wallets */}
                <div className="glass-card p-6 lg:col-span-2" data-testid="hub-wallets">
                    <div className="flex items-center gap-2 mb-4">
                        <WalletIcon size={20} className="text-amber" />
                        <h3 className="font-display text-xl text-zenwhite">Ledger Wallets</h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {["main", "bonus", "reward"].map((k) => (
                            <div key={k} className="bg-surface/60 border border-zenborder rounded-lg p-4">
                                <span className="label-text text-zenmuted text-[10px] capitalize">{k}</span>
                                <p className="font-mono text-2xl text-zenwhite mt-1">
                                    ${(wallets[k]?.balance ?? 0).toFixed(2)}
                                </p>
                                <p className="text-[10px] text-zenmuted-light mt-0.5">
                                    {wallets[k]?.currency || "USD"}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* VIP progress */}
                <div className="glass-card p-6" data-testid="hub-vip">
                    <div className="flex items-center gap-2 mb-3">
                        <Crown size={18} className="text-amber" />
                        <h3 className="font-display text-lg text-zenwhite">VIP Progress</h3>
                    </div>
                    <p className="font-display text-3xl text-amber uppercase">
                        {vip?.tier?.name || "Bronze"}
                    </p>
                    <p className="text-xs text-zenmuted mt-1">
                        {vip?.points ?? 0} points · {vip?.tier?.cashback
                            ? `${(vip.tier.cashback * 100).toFixed(0)}% cashback`
                            : ""}
                    </p>
                    {vip?.next_tier && (
                        <>
                            <div className="w-full h-1.5 rounded-full bg-zenborder overflow-hidden mt-3">
                                <div
                                    className="h-full bg-amber transition-all"
                                    style={{
                                        width: `${Math.min(
                                            100,
                                            (vip.points / vip.next_tier.points) * 100
                                        )}%`,
                                    }}
                                />
                            </div>
                            <p className="text-[11px] text-zenmuted mt-1">
                                {vip.to_next} pts to <span className="text-amber capitalize">{vip.next_tier.name}</span>
                            </p>
                        </>
                    )}
                </div>
            </div>

            <div className="page-container pb-8 grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Achievements */}
                <div className="glass-card p-6" data-testid="hub-achievements">
                    <div className="flex items-center gap-2 mb-4">
                        <Trophy size={18} className="text-amber" />
                        <h3 className="font-display text-lg text-zenwhite">Achievements</h3>
                    </div>
                    {achievements.length === 0 ? (
                        <p className="text-sm text-zenmuted">No achievements yet — keep playing.</p>
                    ) : (
                        <div className="grid grid-cols-2 gap-3">
                            {achievements.map((a) => (
                                <div key={a.id} className="bg-surface/60 border border-zenborder rounded-lg p-3">
                                    <p className="text-sm text-zenwhite">{a.title}</p>
                                    <p className="font-mono text-[10px] text-amber">+{a.points} pts</p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Referral */}
                <div className="glass-card p-6" data-testid="hub-referral">
                    <div className="flex items-center gap-2 mb-4">
                        <Gift size={18} className="text-amber" />
                        <h3 className="font-display text-lg text-zenwhite">Referral Code</h3>
                    </div>
                    {referral && (
                        <>
                            <div className="bg-surface/60 border border-zenborder rounded-lg p-4 flex items-center justify-between">
                                <span className="font-mono text-xl text-amber tracking-wider">
                                    {referral.code}
                                </span>
                                <button
                                    onClick={copyCode}
                                    data-testid="hub-referral-copy"
                                    className="btn-ghost text-xs"
                                >
                                    {copied ? <Check size={14} /> : <Copy size={14} />}
                                    {copied ? "Copied" : "Copy"}
                                </button>
                            </div>
                            <p className="text-xs text-zenmuted mt-2">
                                {referral.count} successful referrals
                            </p>
                        </>
                    )}
                </div>
            </div>

            <div className="page-container pb-12 grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* 2FA */}
                <div className="glass-card p-6" data-testid="hub-2fa">
                    <div className="flex items-center gap-2 mb-3">
                        <QrCode size={18} className="text-amber" />
                        <h3 className="font-display text-lg text-zenwhite">Two-Factor Auth</h3>
                    </div>
                    <p className="text-sm text-zenmuted mb-3">
                        Status:{" "}
                        <span
                            className={
                                twoFa.enabled
                                    ? "text-zengreen"
                                    : twoFa.enrolled
                                    ? "text-amber"
                                    : "text-zenmuted-light"
                            }
                        >
                            {twoFa.enabled
                                ? "ACTIVE"
                                : twoFa.enrolled
                                ? "ENROLLED · pending activation"
                                : "DISABLED"}
                        </span>
                    </p>
                    {activateMsg && (
                        <p className="text-sm text-zengreen mb-3">{activateMsg}</p>
                    )}
                    {!enrollData && !twoFa.enabled && (
                        <button
                            data-testid="hub-2fa-enroll"
                            onClick={enroll2fa}
                            className="btn-amber-secondary text-xs"
                        >
                            {twoFa.enrolled ? "Re-enroll" : "Enroll"}
                        </button>
                    )}
                    {enrollData && (
                        <div className="space-y-2 mt-2">
                            <p className="text-xs text-zenmuted">
                                Scan this URI in your authenticator app:
                            </p>
                            <code className="block bg-surface/60 border border-zenborder rounded p-2 text-[10px] text-zenmuted-light break-all">
                                {enrollData.otpauth_uri}
                            </code>
                            <input
                                data-testid="hub-2fa-code"
                                type="text"
                                placeholder="6-digit code"
                                value={otpCode}
                                onChange={(e) => setOtpCode(e.target.value)}
                                className="glass-input"
                            />
                            <button
                                data-testid="hub-2fa-activate"
                                onClick={activate2fa}
                                className="btn-amber w-full"
                            >
                                Activate
                            </button>
                        </div>
                    )}
                </div>

                {/* KYC */}
                <div className="glass-card p-6" data-testid="hub-kyc">
                    <div className="flex items-center gap-2 mb-3">
                        {kyc.state === "verified" ? (
                            <ShieldCheck size={18} className="text-zengreen" />
                        ) : (
                            <ShieldAlert size={18} className="text-amber" />
                        )}
                        <h3 className="font-display text-lg text-zenwhite">Identity Verification</h3>
                    </div>
                    <p className="text-sm text-zenmuted mb-3">
                        Status:{" "}
                        <span className="text-amber uppercase">{kyc.state}</span>
                    </p>
                    {kyc.state === "pending" || kyc.state === "rejected" ? (
                        <button
                            data-testid="hub-kyc-submit"
                            onClick={submitKyc}
                            className="btn-amber text-xs"
                        >
                            Submit Documents
                        </button>
                    ) : (
                        <p className="text-xs text-zenmuted-light">
                            Documents on file. We'll notify you when review completes.
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
