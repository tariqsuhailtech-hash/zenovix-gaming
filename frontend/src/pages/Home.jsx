import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
    ChevronRight,
    Shield,
    Zap,
    Crown,
    Star,
    Gamepad2,
    Users,
    Wallet,
    Clock,
    Heart,
    Play,
    ArrowRight,
    ChevronLeft,
} from "lucide-react";
import { api } from "@/lib/api";

const features = [
    {
        icon: Shield,
        title: "Military-Grade Security",
        desc: "256-bit encryption, cold wallet storage, and real-time fraud detection protect every transaction.",
    },
    {
        icon: Zap,
        title: "Lightning Fast Payouts",
        desc: "Withdraw your winnings in under 2 hours with our automated processing system.",
    },
    {
        icon: Crown,
        title: "Elite VIP Program",
        desc: "From Bronze to Obsidian — unlock personalised rewards, dedicated hosts, and exclusive events.",
    },
];

const vipCards = [
    { tier: "Bronze", color: "#CD7F32", benefits: ["5% cashback", "Monthly bonus", "Priority support"] },
    {
        tier: "Gold",
        color: "#D4A853",
        benefits: ["10% cashback", "Weekly bonus", "Dedicated host", "Faster withdrawals"],
        popular: true,
    },
    {
        tier: "Platinum",
        color: "#E5E4E2",
        benefits: ["15% cashback", "Daily bonus", "Personal concierge", "Instant withdrawals", "Exclusive events"],
    },
];

const stats = [
    { icon: Gamepad2, value: "2,547", label: "Games" },
    { icon: Users, value: "12,847", label: "Players Online" },
    { icon: Wallet, value: "$48.2M", label: "Total Payouts" },
    { icon: Clock, value: "1.8h", label: "Avg Payout Time" },
];

const testimonials = [
    { quote: "The VIP treatment here is unreal. My host knows me by name and the withdrawals are lightning fast.", name: "Marcus T.", tier: "GOLD MEMBER" },
    { quote: "I've played on dozens of platforms. Zenovix is the only one that feels truly premium top to bottom.", name: "Sarah K.", tier: "PLATINUM MEMBER" },
    { quote: "Won a progressive jackpot last month. $43,000 in my account within 90 minutes. Unbelievable.", name: "James R.", tier: "GOLD MEMBER" },
    { quote: "The live casino streams are crystal clear. Feels like I'm sitting at the table in Monaco.", name: "Elena V.", tier: "BRONZE MEMBER" },
];

const providerLogos = ["EVOLUTION", "PRAGMATIC", "NETENT", "PLAYNGO", "MICROGAMING", "RED TIGER"];

export default function Home() {
    const [activeTestimonial, setActiveTestimonial] = useState(0);
    const [featured, setFeatured] = useState([]);
    const heroRef = useRef(null);

    useEffect(() => {
        api.get("/games", { params: { featured: true, limit: 6 } })
            .then((r) => setFeatured(r.data.items || []))
            .catch(() => setFeatured([]));
    }, []);

    useEffect(() => {
        const interval = setInterval(() => {
            setActiveTestimonial((p) => (p + 1) % testimonials.length);
        }, 5000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div data-testid="home-page">
            {/* HERO */}
            <section
                ref={heroRef}
                className="relative min-h-[100dvh] flex flex-col justify-center overflow-hidden"
                style={{ background: "radial-gradient(ellipse at center,#0A0A0A 0%,#050505 70%)" }}
            >
                {/* Ambient orbs */}
                <div className="glow-orb w-[600px] h-[600px] -right-[100px] top-[20%] opacity-60" />
                <div className="glow-orb w-[500px] h-[500px] -left-[150px] top-[40%] opacity-40" style={{ animationDelay: "-7s" }} />
                <div
                    className="absolute inset-0 opacity-[0.04] pointer-events-none"
                    style={{
                        backgroundImage:
                            "linear-gradient(#1E1E1E 1px,transparent 1px),linear-gradient(90deg,#1E1E1E 1px,transparent 1px)",
                        backgroundSize: "40px 40px",
                    }}
                />

                <div className="relative z-[1] pl-[10vw] pr-8 pt-16 animate-fade-up">
                    <span className="eyebrow mb-6 block">Premium Gaming Experience</span>
                    <h1
                        data-testid="hero-title"
                        className="font-display text-[60px] sm:text-[80px] lg:text-[100px] font-light leading-[0.95] tracking-[-0.03em] text-zenwhite-pure title-shimmer mb-4"
                    >
                        ZENOVIX
                    </h1>
                    <p className="font-display text-xl sm:text-2xl lg:text-4xl font-light text-zenwhite mb-6">
                        Where Fortune Meets Excellence
                    </p>
                    <p className="text-base text-zenmuted max-w-[480px] leading-relaxed mb-8">
                        Enter a world of premium gaming with 500+ titles, exclusive VIP rewards,
                        and industry-leading security. Your seat at the table awaits.
                    </p>
                    <div className="flex items-center gap-4 flex-wrap">
                        <Link to="/register" data-testid="hero-cta-primary" className="btn-amber">
                            Start Playing
                        </Link>
                        <Link to="/games" data-testid="hero-cta-secondary" className="btn-ghost">
                            Explore Games <ChevronRight size={16} />
                        </Link>
                    </div>
                </div>

                <div className="absolute bottom-0 left-0 right-0 z-[1]">
                    <div className="bg-[rgba(10,10,10,0.5)] backdrop-blur-[12px] border-t border-zenborder px-8 lg:px-10 py-4">
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-0">
                            {[
                                { value: "2,500+", label: "Games" },
                                { value: "$12M+", label: "Paid Out" },
                                { value: "50K+", label: "Active Players" },
                                { value: "24/7", label: "Support" },
                            ].map((s, i) => (
                                <div
                                    key={s.label}
                                    className={`flex flex-col items-center lg:items-start ${i > 0 ? "lg:border-l lg:border-zenborder" : ""} lg:pl-8`}
                                >
                                    <span className="label-text text-zenmuted text-[10px]">{s.label}</span>
                                    <span className="font-mono text-lg text-zenwhite">{s.value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* TRUSTED BY */}
            <section className="bg-surface py-6">
                <div className="text-center mb-4">
                    <span className="label-text text-zenmuted-light text-[10px]">
                        Trusted By Industry Leaders
                    </span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-8 lg:gap-16 px-8">
                    {providerLogos.map((n) => (
                        <span
                            key={n}
                            className="label-text text-[14px] lg:text-[16px] text-zenmuted opacity-50 hover:opacity-100 transition-opacity duration-300"
                        >
                            {n}
                        </span>
                    ))}
                </div>
            </section>

            {/* FEATURED GAMES */}
            <section className="bg-gradient-dark py-20 lg:py-24" data-testid="featured-games-section">
                <div className="page-container mb-10">
                    <div className="flex items-end justify-between">
                        <div>
                            <span className="eyebrow mb-2 block">Featured Titles</span>
                            <h2 className="font-display text-4xl lg:text-[56px] font-normal text-zenwhite">
                                Handpicked For You
                            </h2>
                        </div>
                        <Link to="/games" className="hidden sm:flex items-center gap-1 text-amber text-sm font-medium hover:underline">
                            View All <ArrowRight size={16} />
                        </Link>
                    </div>
                </div>
                <div className="pl-[10vw] pr-8">
                    <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-4">
                        {featured.length === 0 &&
                            [...Array(6)].map((_, i) => (
                                <div key={i} className="glass-card min-w-[260px] w-[260px] aspect-[1/1] opacity-50" />
                            ))}
                        {featured.map((g) => (
                            <Link
                                to={`/games/${g.slug}`}
                                key={g.id}
                                data-testid={`featured-game-${g.slug}`}
                                className="glass-card min-w-[260px] w-[260px] lg:min-w-[280px] lg:w-[280px] overflow-hidden group"
                            >
                                <div
                                    className={`relative aspect-[16/10] bg-gradient-to-br from-amber-900/40 to-red-900/20 overflow-hidden`}
                                >
                                    <div className="absolute inset-0 flex items-center justify-center opacity-30">
                                        <Gamepad2 size={48} className="text-amber/40" />
                                    </div>
                                    <div className="absolute inset-0 bg-[rgba(5,5,5,0.7)] flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                        <div className="w-12 h-12 rounded-full border-2 border-amber flex items-center justify-center mb-2">
                                            <Play size={20} className="text-amber ml-0.5" />
                                        </div>
                                        <span className="label-text text-amber text-[10px]">Play Now</span>
                                    </div>
                                    <button
                                        className="absolute top-2 right-2 p-1.5 rounded-full bg-[rgba(5,5,5,0.6)] text-zenmuted hover:text-zenred transition-colors"
                                        onClick={(e) => e.preventDefault()}
                                        aria-label="favourite"
                                    >
                                        <Heart size={16} />
                                    </button>
                                </div>
                                <div className="p-4">
                                    <h3 className="font-display text-lg font-medium text-zenwhite truncate">
                                        {g.title}
                                    </h3>
                                    <p className="text-sm text-zenmuted mt-0.5">{g.provider}</p>
                                    <div className="flex items-center justify-between mt-3">
                                        <span className="px-2.5 py-1 rounded-full bg-surface text-[10px] font-medium text-zenmuted-light uppercase">
                                            {g.category}
                                        </span>
                                        <span className="font-mono text-xs text-zengreen">{g.rtp}% RTP</span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* WHY ZENOVIX */}
            <section className="relative bg-obsidian py-20 lg:py-24 overflow-hidden">
                <div className="glow-orb w-[400px] h-[400px] -left-[100px] top-1/4 opacity-40" />
                <div className="page-container relative z-[1]">
                    <div className="text-center mb-12">
                        <span className="eyebrow mb-2 block">Why Zenovix</span>
                        <h2 className="font-display text-4xl lg:text-6xl font-normal text-zenwhite">
                            Built Different
                        </h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
                        {features.map(({ icon: Icon, title, desc }) => (
                            <div key={title} className="glass-card p-6 lg:p-8">
                                <div className="w-10 h-10 rounded-full bg-surface flex items-center justify-center mb-4">
                                    <Icon size={20} className="text-amber" />
                                </div>
                                <h3 className="font-display text-xl lg:text-2xl font-medium text-zenwhite mb-2">
                                    {title}
                                </h3>
                                <p className="text-sm text-zenmuted leading-relaxed">{desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <div className="shimmer-divider" />

            {/* VIP TIERS */}
            <section className="bg-obsidian py-20 lg:py-24">
                <div className="page-container">
                    <div className="text-center mb-12">
                        <span className="eyebrow mb-2 block">VIP Program</span>
                        <h2 className="font-display text-4xl lg:text-6xl font-normal text-zenwhite">
                            Climb the Ranks
                        </h2>
                        <p className="text-base text-zenmuted mt-3 max-w-md mx-auto">
                            Every bet brings you closer to exclusive rewards
                        </p>
                    </div>
                    <div className="flex flex-col lg:flex-row items-center justify-center gap-6 lg:gap-0">
                        {vipCards.map((c, i) => (
                            <div
                                key={c.tier}
                                className={`glass-card w-[280px] lg:w-[300px] p-6 lg:p-8 relative ${
                                    i === 1 ? "lg:scale-100 lg:z-10" : "lg:scale-90 lg:opacity-80"
                                }`}
                                style={{
                                    borderColor: c.color + "30",
                                    background: `linear-gradient(180deg,${c.color}10 0%,rgba(10,10,10,0.6) 40%)`,
                                }}
                            >
                                {c.popular && (
                                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-amber text-obsidian text-[10px] font-semibold tracking-[0.05em]">
                                        MOST POPULAR
                                    </span>
                                )}
                                <h3 className="font-display text-4xl lg:text-5xl font-light mb-6" style={{ color: c.color }}>
                                    {c.tier}
                                </h3>
                                <ul className="space-y-3">
                                    {c.benefits.map((b) => (
                                        <li key={b} className="flex items-center gap-2.5 text-sm text-zenwhite">
                                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                                <circle cx="8" cy="8" r="8" fill={c.color} fillOpacity="0.2" />
                                                <path
                                                    d="M5 8L7 10L11 6"
                                                    stroke={c.color}
                                                    strokeWidth="1.5"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                />
                                            </svg>
                                            {b}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* STATS */}
            <section className="relative bg-gradient-dark py-20 lg:py-24">
                <div
                    className="absolute inset-0 opacity-[0.03]"
                    style={{
                        backgroundImage:
                            "linear-gradient(#1E1E1E 1px,transparent 1px),linear-gradient(90deg,#1E1E1E 1px,transparent 1px)",
                        backgroundSize: "40px 40px",
                    }}
                />
                <div className="page-container relative z-[1]">
                    <div className="text-center mb-12">
                        <span className="eyebrow mb-2 block">Platform Stats</span>
                        <h2 className="font-display text-3xl lg:text-5xl font-normal text-zenwhite">
                            Numbers That Speak
                        </h2>
                    </div>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
                        {stats.map(({ icon: Icon, value, label }) => (
                            <div key={label} className="glass-card p-6 lg:p-8 text-center">
                                <div className="flex justify-center mb-3">
                                    <Icon size={32} className="text-amber" />
                                </div>
                                <div className="font-mono text-2xl lg:text-[40px] text-zenwhite mb-1">{value}</div>
                                <div className="text-sm text-zenmuted">{label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* TESTIMONIALS */}
            <section className="bg-surface py-20 lg:py-24">
                <div className="page-container">
                    <div className="text-center mb-10">
                        <span className="eyebrow mb-2 block">Player Stories</span>
                        <h2 className="font-display text-3xl lg:text-5xl font-normal text-zenwhite">
                            What Our Players Say
                        </h2>
                    </div>
                    <div className="relative max-w-4xl mx-auto">
                        <div className="overflow-hidden">
                            <div
                                className="flex transition-transform duration-500 ease-out"
                                style={{ transform: `translateX(-${activeTestimonial * 100}%)` }}
                            >
                                {testimonials.map((t, i) => (
                                    <div key={i} className="w-full flex-shrink-0 px-4">
                                        <div className="glass-card p-6 lg:p-10 text-center">
                                            <div className="flex justify-center gap-1 mb-4">
                                                {[...Array(5)].map((_, j) => (
                                                    <Star key={j} size={18} className="text-amber fill-amber" />
                                                ))}
                                            </div>
                                            <p className="text-base lg:text-lg text-zenwhite italic leading-relaxed mb-6">
                                                "{t.quote}"
                                            </p>
                                            <p className="text-sm text-amber font-medium">{t.name}</p>
                                            <span className="label-text text-[10px] text-zenmuted-light mt-1">
                                                {t.tier}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="flex justify-center gap-2 mt-6">
                            {testimonials.map((_, i) => (
                                <button
                                    key={i}
                                    onClick={() => setActiveTestimonial(i)}
                                    className={`h-2 rounded-full transition-all duration-300 ${
                                        i === activeTestimonial ? "bg-amber w-6" : "bg-zenborder w-2"
                                    }`}
                                    aria-label={`testimonial ${i + 1}`}
                                />
                            ))}
                        </div>
                        <button
                            onClick={() => setActiveTestimonial((p) => (p - 1 + testimonials.length) % testimonials.length)}
                            className="absolute left-0 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-surface border border-zenborder flex items-center justify-center text-zenmuted hover:text-amber hover:border-amber/30 transition -translate-x-4 lg:-translate-x-12"
                            aria-label="prev"
                        >
                            <ChevronLeft size={18} />
                        </button>
                        <button
                            onClick={() => setActiveTestimonial((p) => (p + 1) % testimonials.length)}
                            className="absolute right-0 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-surface border border-zenborder flex items-center justify-center text-zenmuted hover:text-amber hover:border-amber/30 transition translate-x-4 lg:translate-x-12"
                            aria-label="next"
                        >
                            <ChevronRight size={18} />
                        </button>
                    </div>
                </div>
            </section>

            <div className="shimmer-divider" />

            {/* CTA */}
            <section className="relative bg-obsidian py-20 lg:py-24 overflow-hidden">
                <div className="glow-orb w-[500px] h-[500px] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-40" />
                <div className="page-container relative z-[1] text-center max-w-2xl mx-auto">
                    <h2 className="font-display text-4xl lg:text-[56px] font-normal text-zenwhite mb-4">
                        Ready to Play?
                    </h2>
                    <p className="text-base text-zenmuted mb-8">
                        Join 50,000+ players in the ultimate gaming experience. Sign up in 30
                        seconds and claim your welcome bonus.
                    </p>
                    <Link to="/register" data-testid="bottom-cta-register" className="btn-amber text-base py-4 px-12">
                        Create Account
                    </Link>
                    <p className="mt-4 text-sm">
                        <span className="text-zenmuted">Already a member? </span>
                        <Link to="/login" className="text-amber hover:underline">
                            Sign In
                        </Link>
                    </p>
                </div>
            </section>
        </div>
    );
}
