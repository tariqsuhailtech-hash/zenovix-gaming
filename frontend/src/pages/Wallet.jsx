import { useEffect, useState } from "react";
import {
    Wallet as WalletIcon,
    ArrowDownLeft,
    ArrowUpRight,
    Repeat2,
    History,
    Clock,
} from "lucide-react";
import { api } from "@/lib/api";

export default function Wallet() {
    const [wallet, setWallet] = useState(null);
    const [tx, setTx] = useState([]);

    useEffect(() => {
        api.get("/wallet").then((r) => setWallet(r.data)).catch(() => {});
        api.get("/wallet/transactions").then((r) => setTx(r.data.items || [])).catch(() => {});
    }, []);

    return (
        <div className="min-h-[100dvh] bg-obsidian pt-16" data-testid="wallet-page">
            <div className="bg-gradient-dark py-12 lg:py-16">
                <div className="page-container">
                    <h1 className="font-display text-3xl lg:text-5xl font-normal text-zenwhite">
                        My Wallet
                    </h1>
                    <p className="text-sm text-zenmuted mt-2">
                        Manage your funds, view history, and track your activity.
                    </p>
                </div>
            </div>

            <div className="page-container -mt-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="glass-card p-6 lg:col-span-1">
                        <div className="flex items-center gap-3 mb-2">
                            <WalletIcon size={24} className="text-amber" />
                            <span className="label-text text-zenmuted">Available Balance</span>
                        </div>
                        <p className="font-mono text-4xl lg:text-5xl text-zenwhite mb-4">
                            ${(wallet?.primary_balance ?? 0).toFixed(2)}
                        </p>
                        <div className="flex gap-2">
                            <button className="btn-amber text-sm py-2 px-4 flex-1" data-testid="wallet-deposit">
                                Deposit
                            </button>
                            <button className="btn-amber-secondary text-sm py-2 px-4 flex-1" data-testid="wallet-withdraw">
                                Withdraw
                            </button>
                        </div>
                    </div>
                    <div className="glass-card p-6">
                        <span className="label-text text-zenmuted">Bonus Funds</span>
                        <p className="font-mono text-2xl text-amber-light mt-1">
                            ${(wallet?.bonus_balance ?? 0).toFixed(2)}
                        </p>
                        <p className="text-xs text-zenmuted mt-1">Wagering: pending</p>
                        <div className="w-full h-1.5 rounded-full bg-zenborder mt-2 overflow-hidden">
                            <div className="h-full rounded-full bg-amber w-[0%]" />
                        </div>
                    </div>
                    <div className="glass-card p-6">
                        <span className="label-text text-zenmuted">Currency</span>
                        <p className="font-mono text-2xl text-zenwhite mt-1">
                            {wallet?.currency || "USD"}
                        </p>
                        <p className="text-xs text-zenmuted mt-1">
                            Account status: {wallet?.locked ? "Locked" : "Active"}
                        </p>
                    </div>
                </div>
            </div>

            <div className="page-container py-6">
                <div className="flex items-center justify-center gap-4 lg:gap-8">
                    {[
                        { icon: ArrowDownLeft, label: "Deposit" },
                        { icon: ArrowUpRight, label: "Withdraw" },
                        { icon: Repeat2, label: "Transfer" },
                        { icon: History, label: "History" },
                    ].map(({ icon: Icon, label }) => (
                        <button key={label} className="flex flex-col items-center gap-2 group">
                            <div className="w-14 h-14 lg:w-16 lg:h-16 rounded-full bg-surface border border-zenborder flex items-center justify-center text-amber group-hover:border-amber transition-colors">
                                <Icon size={22} />
                            </div>
                            <span className="label-text text-[10px] text-zenmuted">{label}</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="bg-surface border-t border-zenborder">
                <div className="page-container py-8 lg:py-12">
                    <h2 className="font-display text-2xl text-zenwhite mb-6">
                        Recent Transactions
                    </h2>
                    {tx.length === 0 ? (
                        <div className="text-center py-12">
                            <Clock size={40} className="text-zenmuted mx-auto mb-3" />
                            <h3 className="font-display text-lg text-zenmuted">
                                No transactions yet
                            </h3>
                            <p className="text-sm text-zenmuted-light mt-1">
                                Once you start playing, your activity will appear here.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-0">
                            {tx.map((t) => (
                                <div
                                    key={t.id}
                                    className="flex items-center gap-3 py-3 border-b border-zenborder"
                                >
                                    <div className="w-8 h-8 rounded-full bg-zenmuted/15 flex items-center justify-center">
                                        <Clock size={14} className="text-zenmuted" />
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-sm text-zenwhite">{t.type}</p>
                                        <p className="text-xs text-zenmuted">{t.description}</p>
                                    </div>
                                    <span
                                        className={`font-mono text-sm ${
                                            t.amount > 0 ? "text-zengreen" : "text-zenred"
                                        }`}
                                    >
                                        {t.amount > 0 ? "+" : ""}
                                        {(t.amount || 0).toFixed(2)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
