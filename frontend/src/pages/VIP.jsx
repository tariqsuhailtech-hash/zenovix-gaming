import { Crown, Check, X, ArrowRight, Gift, Headset, Zap, CalendarDays, Gem, SlidersHorizontal } from "lucide-react";

const tiers = [
    { name: "Bronze", color: "#CD7F32", points: 0 },
    { name: "Silver", color: "#C0C0C0", points: 5000 },
    { name: "Gold", color: "#D4A853", points: 15000, current: true },
    { name: "Platinum", color: "#E5E4E2", points: 50000 },
    { name: "Diamond", color: "#B9F2FF", points: 150000 },
    { name: "Obsidian", color: "#1A1A1E", points: 500000 },
];

const benefits = [
    { name: "Higher Cashback", desc: "Up to 20% cashback on losses.", icon: Gift },
    { name: "Personal Host", desc: "Dedicated VIP manager 24/7.", icon: Headset },
    { name: "Faster Withdrawals", desc: "Priority processing.", icon: Zap },
    { name: "Exclusive Events", desc: "Real-world & online tournaments.", icon: CalendarDays },
    { name: "Luxury Gifts", desc: "Tailored rewards.", icon: Gem },
    { name: "Custom Limits", desc: "Higher betting limits.", icon: SlidersHorizontal },
];

const comparison = [
    { benefit: "Cashback %", Bronze: "5%", Silver: "7%", Gold: "10%", Platinum: "15%", Diamond: "18%", Obsidian: "20%" },
    { benefit: "Monthly Bonus", Bronze: "$25", Silver: "$50", Gold: "$100", Platinum: "$250", Diamond: "$500", Obsidian: "$1,000" },
    { benefit: "Withdrawal Speed", Bronze: "24h", Silver: "12h", Gold: "2h", Platinum: "1h", Diamond: "30min", Obsidian: "Instant" },
    { benefit: "Dedicated Host", Bronze: "X", Silver: "X", Gold: "X", Platinum: "Check", Diamond: "Check", Obsidian: "Check" },
    { benefit: "Exclusive Events", Bronze: "X", Silver: "X", Gold: "Check", Platinum: "Check", Diamond: "Check", Obsidian: "Check" },
];

export default function VIP() {
    const current = tiers.find((t) => t.current);
    return (
        <div className="min-h-[100dvh] bg-obsidian pt-16" data-testid="vip-page">
            <div className="relative py-16 lg:py-20 overflow-hidden">
                <div
                    className="absolute inset-0 opacity-20"
                    style={{ background: "radial-gradient(ellipse at center,rgba(212,168,83,0.3) 0%,transparent 70%)" }}
                />
                <div className="page-container relative z-[1] text-center">
                    <Crown size={48} className="text-amber mx-auto mb-4" />
                    <h1 className="font-display text-5xl lg:text-[80px] font-light text-zenwhite-pure mb-3">
                        VIP Club
                    </h1>
                    <p className="text-base text-zenmuted max-w-xl mx-auto mb-6">
                        An exclusive world of premium rewards, personalised service, and unmatched privileges.
                    </p>
                    <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber text-obsidian text-sm font-semibold">
                        <Crown size={14} /> Your Tier: {current.name}
                    </span>
                </div>
            </div>

            <div className="page-container py-12 lg:py-16">
                <h2 className="font-display text-2xl text-zenwhite mb-6">Tier Comparison</h2>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px]">
                        <thead>
                            <tr>
                                <th className="text-left p-3 text-xs text-zenmuted font-medium">Benefit</th>
                                {tiers.map((t) => (
                                    <th
                                        key={t.name}
                                        className={`p-3 text-center text-xs font-medium ${
                                            t.current ? "bg-surface text-amber border-l-2 border-amber" : "text-zenmuted"
                                        }`}
                                    >
                                        {t.name}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {comparison.map((row) => (
                                <tr key={row.benefit} className="border-t border-zenborder">
                                    <td className="p-3 text-sm text-zenwhite">{row.benefit}</td>
                                    {tiers.map((t) => {
                                        const v = row[t.name];
                                        return (
                                            <td
                                                key={t.name}
                                                className={`p-3 text-center text-sm ${
                                                    t.current ? "bg-surface/50 border-l-2 border-amber" : ""
                                                }`}
                                            >
                                                {v === "Check" ? (
                                                    <Check size={16} className="text-zengreen mx-auto" />
                                                ) : v === "X" ? (
                                                    <X size={16} className="text-zenmuted mx-auto" />
                                                ) : (
                                                    <span className="text-zenwhite">{v}</span>
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="bg-surface py-12 lg:py-16">
                <div className="page-container">
                    <h2 className="font-display text-2xl lg:text-3xl text-zenwhite mb-8 text-center">
                        Perks at Every Level
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
                        {benefits.map(({ icon: Icon, name, desc }) => (
                            <div key={name} className="glass-card p-6">
                                <div className="w-10 h-10 rounded-full bg-amber/10 flex items-center justify-center mb-4">
                                    <Icon size={20} className="text-amber" />
                                </div>
                                <h3 className="font-display text-lg text-zenwhite mb-2">{name}</h3>
                                <p className="text-sm text-zenmuted leading-relaxed">{desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="page-container py-16 text-center">
                <h2 className="font-display text-3xl text-zenwhite mb-3">Start Your Journey</h2>
                <p className="text-sm text-zenmuted mb-6 max-w-md mx-auto">
                    Every bet earns loyalty points. The more you play, the faster you climb.
                </p>
                <button className="btn-amber px-8 py-3">
                    Play Now <ArrowRight size={16} />
                </button>
            </div>
        </div>
    );
}
