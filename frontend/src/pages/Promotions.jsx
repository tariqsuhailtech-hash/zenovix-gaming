import { useEffect, useState } from "react";
import { Gift, Percent, Trophy, Crown } from "lucide-react";
import { api } from "@/lib/api";

const cats = ["All", "Welcome", "Cashback", "Tournaments", "VIP"];
const iconFor = (c) =>
    c === "Welcome" ? Gift : c === "Cashback" ? Percent : c === "Tournaments" ? Trophy : Crown;

export default function Promotions() {
    const [promos, setPromos] = useState([]);
    const [active, setActive] = useState("All");

    useEffect(() => {
        api.get("/promotions", { params: active !== "All" ? { category: active } : {} })
            .then((r) => setPromos(r.data.items || []))
            .catch(() => {});
    }, [active]);

    return (
        <div className="min-h-[100dvh] bg-obsidian pt-16" data-testid="promotions-page">
            <div className="relative py-16 lg:py-20 overflow-hidden">
                <div className="glow-orb w-[450px] h-[450px] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-50" />
                <div className="page-container relative z-[1] text-center">
                    <span className="eyebrow mb-2 block">Exclusive Offers</span>
                    <h1 className="font-display text-4xl lg:text-6xl font-normal text-zenwhite mb-3">
                        Promotions & Rewards
                    </h1>
                    <p className="text-base text-zenmuted max-w-xl mx-auto">
                        Boost your play with deposit bonuses, free spins, cashback, and VIP rewards.
                    </p>
                </div>
            </div>

            <div className="page-container pb-6">
                <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar">
                    {cats.map((c) => (
                        <button
                            key={c}
                            data-testid={`promo-cat-${c.toLowerCase()}`}
                            onClick={() => setActive(c)}
                            className={`px-4 py-1.5 rounded-full text-xs font-medium tracking-[0.05em] whitespace-nowrap transition-all ${
                                active === c
                                    ? "bg-amber text-obsidian"
                                    : "bg-surface text-zenmuted border border-zenborder hover:border-amber/30"
                            }`}
                        >
                            {c}
                        </button>
                    ))}
                </div>
            </div>

            <div className="page-container pb-16">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
                    {promos.map((p) => {
                        const Icon = iconFor(p.category);
                        return (
                            <div key={p.id} className="glass-card overflow-hidden">
                                <div className="relative h-28 bg-gradient-to-br from-amber-600/30 to-orange-600/20 overflow-hidden">
                                    <div className="absolute inset-0 flex items-center justify-center opacity-10">
                                        <Icon size={64} className="text-white" />
                                    </div>
                                    {p.badge && (
                                        <span className="absolute top-3 left-3 px-2 py-0.5 rounded-full bg-zenred text-white text-[9px] font-semibold tracking-[0.05em]">
                                            {p.badge}
                                        </span>
                                    )}
                                    <div className="absolute inset-0 bg-gradient-to-t from-obsidian/60 to-transparent" />
                                </div>
                                <div className="p-5">
                                    <h3 className="font-display text-xl text-zenwhite mb-1">
                                        {p.title}
                                    </h3>
                                    <p className="text-sm text-zenmuted mb-4">{p.description}</p>
                                    <ul className="space-y-1 mb-4">
                                        {(p.terms || []).map((t) => (
                                            <li
                                                key={t}
                                                className="text-[11px] text-zenmuted-light flex items-start gap-1.5"
                                            >
                                                <span className="text-amber mt-0.5">•</span>
                                                {t}
                                            </li>
                                        ))}
                                    </ul>
                                    <button className="btn-amber w-full text-sm py-2.5">
                                        {p.cta || "Claim"}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                    {promos.length === 0 && (
                        <p className="col-span-full text-center text-zenmuted py-16">
                            No promotions in this category yet.
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
