import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Mail, Lock, User, ArrowRight, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function Register() {
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [agreed, setAgreed] = useState(false);
    const [loading, setLoading] = useState(false);
    const [localError, setLocalError] = useState("");
    const { register } = useAuth();
    const navigate = useNavigate();

    const passwordStrength = () => {
        if (!password) return 0;
        let s = 0;
        if (password.length >= 8) s++;
        if (/[A-Z]/.test(password)) s++;
        if (/[0-9]/.test(password)) s++;
        if (/[^A-Za-z0-9]/.test(password)) s++;
        return s;
    };
    const strength = passwordStrength();
    const strengthLabels = ["Weak", "Fair", "Good", "Strong"];
    const strengthColors = ["bg-zenred", "bg-orange-500", "bg-amber", "bg-zengreen"];

    const submit = async (e) => {
        e.preventDefault();
        setLocalError("");
        if (password !== confirm) {
            setLocalError("Passwords do not match");
            return;
        }
        setLoading(true);
        const r = await register({ email, username, password });
        setLoading(false);
        if (r.ok) navigate("/dashboard", { replace: true });
        else setLocalError(r.error);
    };

    return (
        <div className="min-h-[100dvh] bg-obsidian flex items-center justify-center relative overflow-hidden py-8" data-testid="register-page">
            <div className="glow-orb w-[500px] h-[500px] left-1/2 top-1/3 -translate-x-1/2 opacity-30" />
            <div className="relative z-[1] w-full max-w-md px-6">
                <Link to="/" className="flex items-center justify-center gap-3 mb-6">
                    <svg width="36" height="36" viewBox="0 0 32 32" fill="none">
                        <path d="M4 4L16 16L4 28V4Z" fill="#D4A853" />
                        <path d="M28 4L16 16L28 28V4Z" fill="#B08D40" />
                        <path d="M10 4H14L22 16L14 28H10L18 16L10 4Z" fill="#E8C878" />
                    </svg>
                    <span className="text-lg font-medium tracking-[0.05em] text-zenwhite">ZENOVIX</span>
                </Link>

                <div className="glass-card p-6 lg:p-8">
                    <h1 className="font-display text-2xl lg:text-3xl text-zenwhite text-center mb-1">Create Account</h1>
                    <p className="text-sm text-zenmuted text-center mb-6">Join 50,000+ players in 30 seconds</p>

                    <div className="bg-gradient-to-r from-amber/15 to-amber-light/10 border border-amber/20 rounded-lg p-3 mb-5 flex items-center gap-3">
                        <CheckCircle2 size={20} className="text-amber flex-shrink-0" />
                        <div>
                            <p className="text-sm text-amber font-medium">Welcome Bonus Included</p>
                            <p className="text-[11px] text-zenmuted">100% up to $1,000 + 100 Free Spins</p>
                        </div>
                    </div>

                    {localError && (
                        <div
                            data-testid="register-error"
                            className="bg-zenred/10 border border-zenred/30 text-zenred text-sm rounded-md p-3 mb-4"
                        >
                            {localError}
                        </div>
                    )}

                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <label className="label-text text-zenmuted text-[10px] block mb-1.5">Username</label>
                            <div className="relative">
                                <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zenmuted" />
                                <input
                                    data-testid="register-username"
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="Choose a username"
                                    className="glass-input pl-10"
                                    required
                                    minLength={3}
                                />
                            </div>
                        </div>
                        <div>
                            <label className="label-text text-zenmuted text-[10px] block mb-1.5">Email</label>
                            <div className="relative">
                                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zenmuted" />
                                <input
                                    data-testid="register-email"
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
                                    data-testid="register-password"
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Create a strong password"
                                    className="glass-input pl-10 pr-10"
                                    required
                                    minLength={8}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((v) => !v)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zenmuted hover:text-zenwhite"
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                            {password && (
                                <div className="mt-2">
                                    <div className="flex gap-1 mb-1">
                                        {[1, 2, 3, 4].map((i) => (
                                            <div
                                                key={i}
                                                className={`h-1 flex-1 rounded-full ${
                                                    i <= strength ? strengthColors[strength - 1] : "bg-zenborder"
                                                }`}
                                            />
                                        ))}
                                    </div>
                                    {strength > 0 && (
                                        <span className="text-[10px] text-zenmuted">
                                            {strengthLabels[strength - 1]}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                        <div>
                            <label className="label-text text-zenmuted text-[10px] block mb-1.5">Confirm Password</label>
                            <div className="relative">
                                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zenmuted" />
                                <input
                                    data-testid="register-confirm"
                                    type="password"
                                    value={confirm}
                                    onChange={(e) => setConfirm(e.target.value)}
                                    placeholder="Confirm your password"
                                    className="glass-input pl-10"
                                    required
                                />
                            </div>
                            {confirm && password !== confirm && (
                                <p className="text-xs text-zenred mt-1">Passwords do not match</p>
                            )}
                        </div>
                        <label className="flex items-start gap-2 cursor-pointer">
                            <input
                                data-testid="register-terms"
                                type="checkbox"
                                checked={agreed}
                                onChange={(e) => setAgreed(e.target.checked)}
                                className="mt-1 accent-amber"
                            />
                            <span className="text-xs text-zenmuted leading-relaxed">
                                I agree to the{" "}
                                <Link to="#" className="text-amber hover:underline">
                                    Terms of Service
                                </Link>{" "}
                                and{" "}
                                <Link to="#" className="text-amber hover:underline">
                                    Privacy Policy
                                </Link>
                                . I confirm I am 18+ years old.
                            </span>
                        </label>
                        <button
                            data-testid="register-submit"
                            type="submit"
                            disabled={!agreed || loading || password !== confirm}
                            className="btn-amber w-full"
                        >
                            {loading ? "Creating account…" : "Create Account"} <ArrowRight size={16} />
                        </button>
                    </form>
                </div>
                <p className="text-center text-sm text-zenmuted mt-5">
                    Already have an account?{" "}
                    <Link to="/login" className="text-amber hover:underline">
                        Sign In
                    </Link>
                </p>
            </div>
        </div>
    );
}
