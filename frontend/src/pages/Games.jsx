import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
    Search,
    Heart,
    Play,
    ChevronLeft,
    ChevronRight,
    SlidersHorizontal,
    Gamepad2,
} from "lucide-react";
import { api } from "@/lib/api";

const sortOptions = ["Popular", "RTP High-Low", "A-Z"];
const categories = ["All", "Slots", "Live Casino", "Table Games", "Jackpot"];

export default function Games() {
    const [games, setGames] = useState([]);
    const [search, setSearch] = useState("");
    const [selectedSort, setSelectedSort] = useState("Popular");
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [favorites, setFavorites] = useState([]);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const perPage = 8;

    useEffect(() => {
        setLoading(true);
        api.get("/games", { params: { limit: 100 } })
            .then((r) => setGames(r.data.items || []))
            .finally(() => setLoading(false));
    }, []);

    const filtered = useMemo(() => {
        let list = [...games];
        if (search) {
            const q = search.toLowerCase();
            list = list.filter(
                (g) =>
                    g.title.toLowerCase().includes(q) ||
                    g.provider.toLowerCase().includes(q) ||
                    g.category.toLowerCase().includes(q)
            );
        }
        if (selectedCategory !== "All") {
            list = list.filter((g) => g.category === selectedCategory);
        }
        if (selectedSort === "RTP High-Low") list.sort((a, b) => b.rtp - a.rtp);
        else if (selectedSort === "A-Z") list.sort((a, b) => a.title.localeCompare(b.title));
        return list;
    }, [games, search, selectedCategory, selectedSort]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    const paginated = filtered.slice((page - 1) * perPage, page * perPage);

    const toggleFav = (id) =>
        setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));

    return (
        <div className="min-h-[100dvh] bg-obsidian pt-16" data-testid="games-page">
            <div className="bg-surface border-b border-zenborder">
                <div className="page-container py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="font-display text-2xl lg:text-4xl font-normal text-zenwhite">
                            All Games
                        </h1>
                        <p className="text-sm text-zenmuted mt-0.5">
                            {games.length} games available
                        </p>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                        <div className="relative">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zenmuted" />
                            <input
                                data-testid="games-search"
                                type="text"
                                placeholder="Search games..."
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                                className="glass-input pl-9 pr-4 h-10 w-52 text-sm"
                            />
                        </div>
                        <select
                            data-testid="games-sort"
                            value={selectedSort}
                            onChange={(e) => setSelectedSort(e.target.value)}
                            className="glass-input h-10 text-sm cursor-pointer"
                        >
                            {sortOptions.map((s) => (
                                <option key={s} value={s}>
                                    {s}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            <div className="page-container py-4">
                <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar">
                    <SlidersHorizontal size={14} className="text-zenmuted flex-shrink-0" />
                    {categories.map((c) => (
                        <button
                            key={c}
                            data-testid={`games-cat-${c.replace(/\s+/g, "-").toLowerCase()}`}
                            onClick={() => {
                                setSelectedCategory(c);
                                setPage(1);
                            }}
                            className={`px-4 py-1.5 rounded-full text-xs font-medium tracking-[0.05em] whitespace-nowrap transition-all duration-300 ${
                                selectedCategory === c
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
                {loading ? (
                    <div className="text-center py-20 text-zenmuted">Loading games…</div>
                ) : paginated.length > 0 ? (
                    <>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
                            {paginated.map((g) => (
                                <Link
                                    to={`/games/${g.slug}`}
                                    key={g.id}
                                    data-testid={`game-card-${g.slug}`}
                                    className="glass-card overflow-hidden group"
                                >
                                    <div className="relative aspect-video bg-gradient-to-br from-amber-900/40 to-red-900/20 overflow-hidden">
                                        <div className="absolute inset-0 flex items-center justify-center opacity-20">
                                            <Play size={32} className="text-amber/40" />
                                        </div>
                                        <div className="absolute inset-0 bg-[rgba(5,5,5,0.7)] flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                            <div className="w-12 h-12 rounded-full border-2 border-amber flex items-center justify-center mb-2">
                                                <Play size={20} className="text-amber ml-0.5" />
                                            </div>
                                            <span className="label-text text-amber text-[10px]">
                                                Play Now
                                            </span>
                                        </div>
                                        <button
                                            onClick={(e) => {
                                                e.preventDefault();
                                                toggleFav(g.id);
                                            }}
                                            className="absolute top-2 right-2 p-1.5 rounded-full bg-[rgba(5,5,5,0.6)] text-zenmuted hover:text-zenred transition-colors"
                                            aria-label="favourite"
                                        >
                                            <Heart
                                                size={14}
                                                className={favorites.includes(g.id) ? "fill-zenred text-zenred" : ""}
                                            />
                                        </button>
                                    </div>
                                    <div className="p-3 lg:p-4">
                                        <h3 className="font-display text-base lg:text-lg font-medium text-zenwhite truncate">
                                            {g.title}
                                        </h3>
                                        <p className="text-xs text-zenmuted mt-0.5">{g.provider}</p>
                                        <div className="flex items-center justify-between mt-2">
                                            <span className="px-2 py-0.5 rounded-full bg-surface text-[9px] font-medium text-zenmuted-light uppercase">
                                                {g.category}
                                            </span>
                                            <span className="font-mono text-[11px] text-zengreen">
                                                {g.rtp}%
                                            </span>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                        {totalPages > 1 && (
                            <div className="flex items-center justify-center gap-2 mt-10">
                                <button
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    className="w-10 h-10 rounded-lg bg-surface border border-zenborder flex items-center justify-center text-zenmuted hover:text-amber disabled:opacity-30"
                                >
                                    <ChevronLeft size={16} />
                                </button>
                                {[...Array(totalPages)].map((_, i) => (
                                    <button
                                        key={i}
                                        onClick={() => setPage(i + 1)}
                                        className={`w-10 h-10 rounded-lg font-mono text-sm ${
                                            page === i + 1
                                                ? "bg-amber text-obsidian"
                                                : "bg-surface border border-zenborder text-zenwhite hover:border-amber/30"
                                        }`}
                                    >
                                        {i + 1}
                                    </button>
                                ))}
                                <button
                                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                    disabled={page === totalPages}
                                    className="w-10 h-10 rounded-lg bg-surface border border-zenborder flex items-center justify-center text-zenmuted hover:text-amber disabled:opacity-30"
                                >
                                    <ChevronRight size={16} />
                                </button>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <Gamepad2 size={48} className="text-zenmuted mb-4" />
                        <h3 className="font-display text-xl text-zenwhite mb-2">No games found</h3>
                        <p className="text-sm text-zenmuted mb-4">
                            Try adjusting your filters or search terms.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
