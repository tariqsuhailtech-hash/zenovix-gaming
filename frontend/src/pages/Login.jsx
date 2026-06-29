import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Eye, EyeOff, Mail, Lock, ArrowRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [localError, setLocalError] = useState("");
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const from = location.state?.from?.pathname || "/dashboard";

    const submit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setLocalError("");
        const r = await login(email, password);
        setLoading(false);
        if (r.ok) navigate(from, { replace: true });
        else setLocalError(r.error);
    };

    return (
        <div className="min-h-[100dvh] bg-obsidian flex items-center justify-center relative overflow-hidden" data-testid="login-page">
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
                    <h1 className="font-display text-2xl lg:text-3xl text-zenwhite text-center mb-1">Welcome Back</h1>
                    <p className="text-sm text-zenmuted text-center mb-6">Sign in to your account to continue</p>

                    {localError && (
                        <div
                            data-testid="login-error"
                            className="bg-zenred/10 border border-zenred/30 text-zenred text-sm rounded-md p-3 mb-4"
                        >
                            {localError}
                        </div>
                    )}

                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <label className="label-text text-zenmuted text-[10px] block mb-1.5">Email</label>
                            <div className="relative">
                                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zenmuted" />
                                <input
                                    data-testid="login-email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    className="glass-input pl-10"
                                    required
                                />
                            </div>
                        </div>
                        <div>
                            <label className="label-text text-zenmuted text-[10px] block mb-1.5">Password</label>
                            <div className="relative">
                                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zenmuted" />
                                <input
                                    data-testid="login-password"
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    className="glass-input pl-10 pr-10"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((v) => !v)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zenmuted hover:text-zenwhite"
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>
                        <div className="flex items-center justify-end">
                            <Link to="/forgot-password" className="text-xs text-amber hover:underline">
                                Forgot password?
                            </Link>
                        </div>
                        <button
                            data-testid="login-submit"
                            type="submit"
                            disabled={loading}
                            className="btn-amber w-full"
                        >
                            {loading ? "Signing in…" : "Sign In"} <ArrowRight size={16} />
                        </button>
                    </form>
                </div>
                <p className="text-center text-sm text-zenmuted mt-5">
                    Don't have an account?{" "}
                    <Link to="/register" className="text-amber hover:underline">
                        Create Account
                    </Link>
                </p>
            </div>
        </div>
    );
}
