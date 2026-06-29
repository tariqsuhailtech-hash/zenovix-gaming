import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Play, ChevronLeft, Heart, Check, Minus, Plus } from "lucide-react";
import { api } from "@/lib/api";

export default function GameDetail() {
    const { id } = useParams();
    const [game, setGame] = useState(null);
    const [bet, setBet] = useState(2);
    const [isDemo, setIsDemo] = useState(true);
    const [fav, setFav] = useState(false);

    useEffect(() => {
        api.get(`/games/${id}`)
            .then((r) => setGame(r.data))
            .catch(() => setGame(false));
    }, [id]);

    if (game === null)
        return (
            <div className="min-h-[100dvh] bg-obsidian pt-32 text-center text-zenmuted">
                Loading game…
            </div>
        );
    if (game === false)
        return (
            <div className="min-h-[100dvh] bg-obsidian pt-32 text-center text-zenmuted">
                Game not found.{" "}
                <Link to="/games" className="text-amber hover:underline">
                    Back to Games
                </Link>
            </div>
        );

    const adjustBet = (d) =>
        setBet((b) =>
            Math.max(game.min_bet || 0, Math.min(game.max_bet || 1000, +(b + d).toFixed(2)))
        );

    return (
        <div className="min-h-[100dvh] bg-obsidian pt-16" data-testid="game-detail">
            <div className="bg-gradient-to-br from-amber-900/40 to-red-900/20 py-12 lg:py-16">
                <div className="page-container">
                    <div className="flex items-center gap-2 text-sm mb-4">
                        <Link to="/games" className="text-zenmuted hover:text-zenwhite flex items-center gap-1">
                            <ChevronLeft size={14} /> Games
                        </Link>
                        <span className="text-zenmuted">/</span>
                        <span className="text-zenmuted">{game.category}</span>
                        <span className="text-zenmuted">/</span>
                        <span className="text-zenwhite">{game.title}</span>
                    </div>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div>
                            <h1 className="font-display text-3xl lg:text-5xl font-normal text-zenwhite">
                                {game.title}
                            </h1>
                            <p className="text-sm text-zenmuted mt-1">by {game.provider}</p>
                        </div>
                        <span className="px-3 py-1.5 rounded-full bg-zengreen/15 font-mono text-xs text-zengreen">
                            {game.rtp}% RTP
                        </span>
                    </div>
                </div>
            </div>

            <div className="page-container py-6">
                <div className="max-w-4xl mx-auto">
                    <div className="relative aspect-video bg-black rounded-xl border border-zenborder overflow-hidden flex items-center justify-center">
                        <div className="text-center">
                            <div className="w-8 h-8 rounded-full border-2 border-amber border-t-transparent mx-auto mb-3 animate-spin-loader" />
                            <h3 className="font-display text-xl text-zenmuted">Game canvas placeholder</h3>
                            <p className="text-sm text-zenmuted-light mt-1">
                                Game engine wiring lives in Phase 2
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-4">
                        <button
                            data-testid="game-mode-toggle"
                            onClick={() => setIsDemo(!isDemo)}
                            className="btn-ghost text-sm"
                        >
                            {isDemo ? "Demo Mode" : "Real Money"}
                        </button>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => adjustBet(-0.5)}
                                className="w-10 h-10 rounded-lg bg-surface border border-zenborder flex items-center justify-center text-zenwhite hover:border-amber/30"
                            >
                                <Minus size={16} />
                            </button>
                            <div className="px-4 h-10 rounded-lg bg-surface border border-zenborder flex items-center justify-center min-w-[80px]">
                                <span className="font-mono text-sm text-zenwhite">${bet.toFixed(2)}</span>
                            </div>
                            <button
                                onClick={() => adjustBet(0.5)}
                                className="w-10 h-10 rounded-lg bg-surface border border-zenborder flex items-center justify-center text-zenwhite hover:border-amber/30"
                            >
                                <Plus size={16} />
                            </button>
                        </div>
                        <button data-testid="game-play" className="btn-amber h-12 px-8">
                            <Play size={18} /> Play
                        </button>
                    </div>
                </div>
            </div>

            <div className="bg-surface">
                <div className="page-container py-10 lg:py-14">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
                        <div>
                            <h3 className="font-display text-2xl text-zenwhite mb-3">About This Game</h3>
                            <p className="text-sm text-zenmuted leading-relaxed mb-6">
                                {game.description ||
                                    `${game.title} from ${game.provider} delivers premium gameplay backed by Zenovix' RNG and security infrastructure.`}
                            </p>
                            <ul className="space-y-2">
                                {["Verified RNG", "Real-time wallet sync", "Mobile optimised", "Secure session"].map(
                                    (f) => (
                                        <li
                                            key={f}
                                            className="flex items-center gap-2.5 text-sm text-zenwhite"
                                        >
                                            <Check size={16} className="text-zengreen flex-shrink-0" />
                                            {f}
                                        </li>
                                    )
                                )}
                            </ul>
                        </div>
                        <div>
                            <h3 className="font-display text-2xl text-zenwhite mb-3">Game Stats</h3>
                            <div className="grid grid-cols-2 gap-3">
                                {[
                                    ["Volatility", game.volatility, true],
                                    ["Min Bet", `$${(game.min_bet ?? 0).toFixed(2)}`, false],
                                    ["Max Bet", `$${(game.max_bet ?? 0).toFixed(2)}`, false],
                                    ["RTP", `${game.rtp}%`, false],
                                ].map(([label, value, bar]) => (
                                    <div key={label} className="glass-card p-4">
                                        <span className="label-text text-[10px] text-zenmuted">{label}</span>
                                        <span className="font-mono text-lg text-zenwhite block mt-1">
                                            {value}
                                        </span>
                                        {bar && (
                                            <div className="w-full h-1.5 rounded-full bg-zenborder overflow-hidden mt-2">
                                                <div
                                                    className="h-full rounded-full bg-amber"
                                                    style={{
                                                        width:
                                                            value === "High"
                                                                ? "90%"
                                                                : value === "Medium"
                                                                ? "60%"
                                                                : "30%",
                                                    }}
                                                />
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                            <button
                                onClick={() => setFav((f) => !f)}
                                className={`mt-4 w-full glass-card p-3 flex items-center justify-center gap-2 transition-colors ${
                                    fav ? "border-zenred/30 text-zenred" : "text-zenmuted hover:text-amber"
                                }`}
                            >
                                <Heart size={16} className={fav ? "fill-zenred" : ""} />
                                <span className="text-sm">
                                    {fav ? "Remove from Favourites" : "Add to Favourites"}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
