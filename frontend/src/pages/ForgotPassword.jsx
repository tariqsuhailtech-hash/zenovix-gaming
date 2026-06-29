import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowRight, CheckCircle2 } from "lucide-react";
import { api, formatApiError } from "@/lib/api";

export default function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            await api.post("/auth/forgot-password", { email });
            setSubmitted(true);
        } catch (err) {
            setError(formatApiError(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="min-h-[100dvh] bg-obsidian flex items-center justify-center relative overflow-hidden"
            data-testid="forgot-password-page"
        >
            <div className="glow-orb w-[500px] h-[500px] left-1/2 top-1/3 -translate-x-1/2 opacity-30" />
            <div className="relative z-[1] w-full max-w-md px-6">
                <Link to="/" className="flex items-center justify-center gap-3 mb-8">
                    <svg width="36" height="36" viewBox="0 0 32 32" fill="none">
                        <path d="M4 4L16 16L4 28V4Z" fill="#D4A853" />
                        <path d="M28 4L16 16L28 28V4Z" fill="#B08D40" />
                        <path d="M10 4H14L22 16L14 28H10L18 16L10 4Z" fill="#E8C878" />
                    </svg>
                    <span className="text-lg font-medium tracking-[0.05em] text-zenwhite">ZENOVIX</span>
                </Link>
                <div className="glass-card p-6 lg:p-8">
                    <h1 className="font-display text-2xl lg:text-3xl text-zenwhite text-center mb-1">
                        Forgot Password
                    </h1>
                    <p className="text-sm text-zenmuted text-center mb-6">
                        Enter your email and we'll send you a reset link.
                    </p>
                    {submitted ? (
                        <div className="text-center py-4" data-testid="forgot-success">
                            <CheckCircle2 size={40} className="text-amber mx-auto mb-3" />
                            <p className="text-sm text-zenwhite">
                                If the email exists in our system, a reset link has been sent.
                            </p>
                            <Link to="/login" className="btn-amber-secondary mt-6 inline-flex">
                                Back to Sign In
                            </Link>
                        </div>
                    ) : (
                        <form onSubmit={submit} className="space-y-4">
                            {error && (
                                <div className="bg-zenred/10 border border-zenred/30 text-zenred text-sm rounded-md p-3">
                                    {error}
                                </div>
                            )}
                            <div>
                                <label className="label-text text-zenmuted text-[10px] block mb-1.5">Email</label>
                                <div className="relative">
                                    <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zenmuted" />
                                    <input
                                        data-testid="forgot-email"
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="you@example.com"
                                        className="glass-input pl-10"
                                        required
                                    />
                                </div>
                            </div>
                            <button
                                data-testid="forgot-submit"
                                type="submit"
                                className="btn-amber w-full"
                                disabled={loading}
                            >
                                {loading ? "Sending…" : "Send Reset Link"} <ArrowRight size={16} />
                            </button>
                        </form>
                    )}
                </div>
                <p className="text-center text-sm text-zenmuted mt-5">
                    Remembered it?{" "}
                    <Link to="/login" className="text-amber hover:underline">
                        Sign In
                    </Link>
                </p>
            </div>
        </div>
    );
}
