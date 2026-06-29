import { Link } from "react-router-dom";
import {
    ArrowRight,
    MessageCircle,
    Twitter,
    Send,
    Youtube,
} from "lucide-react";

export default function Footer() {
    return (
        <footer
            data-testid="footer"
            className="relative bg-surface border-t border-zenborder"
        >
            <div className="glow-orb w-[400px] h-[400px] -top-[200px] left-1/2 -translate-x-1/2 opacity-30" />
            <div className="relative z-[2] pt-16 pb-8 page-container">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8 mb-12">
                    <div>
                        <Link to="/" className="flex items-center gap-3 mb-4">
                            <svg
                                width="28"
                                height="28"
                                viewBox="0 0 32 32"
                                fill="none"
                            >
                                <path d="M4 4L16 16L4 28V4Z" fill="#D4A853" />
                                <path d="M28 4L16 16L28 28V4Z" fill="#B08D40" />
                                <path
                                    d="M10 4H14L22 16L14 28H10L18 16L10 4Z"
                                    fill="#E8C878"
                                />
                            </svg>
                            <span className="text-sm font-medium tracking-[0.05em] text-zenwhite">
                                ZENOVIX
                            </span>
                        </Link>
                        <p className="text-sm text-zenmuted leading-relaxed">
                            The Future of Gaming
                        </p>
                    </div>
                    <div>
                        <h4 className="label-text text-zenmuted-light mb-4">
                            Platform
                        </h4>
                        <ul className="space-y-2.5">
                            {[
                                ["Games", "/games"],
                                ["Promotions", "/promotions"],
                                ["VIP", "/vip"],
                                ["Wallet", "/wallet"],
                            ].map(([label, path]) => (
                                <li key={label}>
                                    <Link
                                        to={path}
                                        className="text-sm text-zenmuted hover:text-zenwhite transition-colors duration-300"
                                    >
                                        {label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <h4 className="label-text text-zenmuted-light mb-4">
                            Support
                        </h4>
                        <ul className="space-y-2.5">
                            {[
                                ["Help Center", "/support"],
                                ["Responsible Gaming", "/profile"],
                                ["Terms of Service", "#"],
                                ["Privacy Policy", "#"],
                            ].map(([label, path]) => (
                                <li key={label}>
                                    <Link
                                        to={path}
                                        className="text-sm text-zenmuted hover:text-zenwhite transition-colors duration-300"
                                    >
                                        {label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <h4 className="label-text text-zenmuted-light mb-4">
                            Connect
                        </h4>
                        <div className="flex items-center gap-3 mb-6">
                            {[
                                [MessageCircle, "Discord"],
                                [Twitter, "Twitter"],
                                [Send, "Telegram"],
                                [Youtube, "YouTube"],
                            ].map(([Icon, label]) => (
                                <a
                                    key={label}
                                    href="#"
                                    aria-label={label}
                                    className="w-8 h-8 flex items-center justify-center text-zenmuted hover:text-amber transition-colors duration-300"
                                >
                                    <Icon size={18} />
                                </a>
                            ))}
                        </div>
                        <div className="relative">
                            <input
                                data-testid="footer-newsletter-input"
                                type="email"
                                placeholder="Enter your email"
                                className="glass-input pr-10 text-sm"
                            />
                            <button
                                data-testid="footer-newsletter-submit"
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-zenmuted hover:text-amber transition-colors"
                                aria-label="Subscribe"
                            >
                                <ArrowRight size={18} />
                            </button>
                        </div>
                    </div>
                </div>
                <div className="border-t border-zenborder pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="font-mono text-[11px] text-zenmuted">
                        © 2026 Zenovix. All rights reserved.
                    </p>
                    <p className="font-mono text-[11px] text-zenmuted">
                        License #8842-ZX · 18+ Responsible Gaming
                    </p>
                </div>
            </div>
        </footer>
    );
}
