import { useState } from "react";
import { MessageCircle, Mail, HelpCircle, Search, ChevronDown, ChevronUp, CheckCircle2 } from "lucide-react";

const faqs = [
    { q: "How do I create an account?", a: "Click 'Get Started' in the top navigation and fill in your email and password." },
    { q: "What payment methods are accepted?", a: "Foundation phase: payment rails are in Phase 2." },
    { q: "How long do withdrawals take?", a: "Standard withdrawals are processed within 2 hours after Phase 2 ships." },
    { q: "Is my personal information secure?", a: "We use 256-bit SSL encryption and bcrypt password hashing." },
    { q: "What browsers are supported?", a: "Latest Chrome, Firefox, Safari, and Edge." },
];

const services = [
    { name: "Website", uptime: "99.99%" },
    { name: "Games API", uptime: "99.98%" },
    { name: "Auth", uptime: "99.97%" },
    { name: "Support", uptime: "100%" },
];

export default function Support() {
    const [search, setSearch] = useState("");
    const [open, setOpen] = useState(0);

    const filtered = faqs.filter(
        (f) => !search || f.q.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="min-h-[100dvh] bg-obsidian pt-16" data-testid="support-page">
            <div className="bg-gradient-dark py-12 lg:py-16">
                <div className="page-container text-center">
                    <h1 className="font-display text-3xl lg:text-5xl font-normal text-zenwhite mb-3">
                        Help Center
                    </h1>
                    <p className="text-sm text-zenmuted max-w-lg mx-auto mb-6">
                        Find answers, contact our team, or get assistance with any issue. 24/7.
                    </p>
                    <div className="relative max-w-lg mx-auto">
                        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zenmuted" />
                        <input
                            data-testid="support-search"
                            type="text"
                            placeholder="Search for answers..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="glass-input pl-11 pr-4 h-[52px] text-base"
                        />
                    </div>
                </div>
            </div>

            <div className="page-container py-8 border-b border-zenborder">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                        { Icon: MessageCircle, title: "Live Chat", desc: "Average response: 2 minutes", cta: "Start Chat" },
                        { Icon: Mail, title: "Email Support", desc: "Response within 4 hours", cta: "Send Email" },
                        { Icon: HelpCircle, title: "Knowledge Base", desc: "500+ articles", cta: "Browse FAQ" },
                    ].map(({ Icon, title, desc, cta }) => (
                        <div key={title} className="glass-card p-6 text-center">
                            <div className="w-12 h-12 rounded-full bg-amber/10 flex items-center justify-center mx-auto mb-3">
                                <Icon size={22} className="text-amber" />
                            </div>
                            <h3 className="font-display text-lg text-zenwhite mb-1">{title}</h3>
                            <p className="text-xs text-zenmuted mb-4">{desc}</p>
                            <button className="btn-amber-secondary text-xs py-2 px-4">{cta}</button>
                        </div>
                    ))}
                </div>
            </div>

            <div className="page-container py-10 lg:py-14">
                <h2 className="font-display text-2xl text-zenwhite mb-6">Frequently Asked Questions</h2>
                <div className="space-y-2">
                    {filtered.map((f, i) => (
                        <div key={i} className="glass-card overflow-hidden">
                            <button
                                onClick={() => setOpen(open === i ? null : i)}
                                className="w-full p-4 lg:p-5 flex items-center justify-between text-left"
                            >
                                <span className="text-sm text-zenwhite pr-4">{f.q}</span>
                                {open === i ? (
                                    <ChevronUp size={18} className="text-zenmuted" />
                                ) : (
                                    <ChevronDown size={18} className="text-zenmuted" />
                                )}
                            </button>
                            {open === i && (
                                <div className="px-4 lg:px-5 pb-4 lg:pb-5">
                                    <p className="text-sm text-zenmuted leading-relaxed">{f.a}</p>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            <div className="bg-surface border-t border-zenborder">
                <div className="page-container py-8 lg:py-10">
                    <h2 className="font-display text-xl text-zenwhite mb-4">System Status</h2>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        {services.map((s) => (
                            <div key={s.name} className="glass-card p-4">
                                <div className="flex items-center gap-2 mb-1">
                                    <div className="w-2 h-2 rounded-full bg-zengreen" />
                                    <span className="text-sm text-zenwhite">{s.name}</span>
                                </div>
                                <p className="text-xs text-zengreen">Operational</p>
                                <p className="font-mono text-[10px] text-zenmuted-light mt-1">
                                    {s.uptime} uptime
                                </p>
                            </div>
                        ))}
                    </div>
                    <p className="text-xs text-zengreen text-center mt-4 flex items-center justify-center gap-1.5">
                        <CheckCircle2 size={14} /> All systems operational
                    </p>
                </div>
            </div>
        </div>
    );
}
