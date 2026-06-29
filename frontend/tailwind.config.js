/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: ["class"],
    content: ["./src/**/*.{js,jsx,ts,tsx}", "./public/index.html"],
    theme: {
        extend: {
            colors: {
                border: "hsl(var(--border))",
                input: "hsl(var(--input))",
                ring: "hsl(var(--ring))",
                background: "hsl(var(--background))",
                foreground: "hsl(var(--foreground))",
                card: {
                    DEFAULT: "hsl(var(--card))",
                    foreground: "hsl(var(--card-foreground))",
                },
                popover: {
                    DEFAULT: "hsl(var(--popover))",
                    foreground: "hsl(var(--popover-foreground))",
                },
                primary: {
                    DEFAULT: "hsl(var(--primary))",
                    foreground: "hsl(var(--primary-foreground))",
                },
                secondary: {
                    DEFAULT: "hsl(var(--secondary))",
                    foreground: "hsl(var(--secondary-foreground))",
                },
                muted: {
                    DEFAULT: "hsl(var(--muted))",
                    foreground: "hsl(var(--muted-foreground))",
                },
                accent: {
                    DEFAULT: "hsl(var(--accent))",
                    foreground: "hsl(var(--accent-foreground))",
                },
                destructive: {
                    DEFAULT: "hsl(var(--destructive))",
                    foreground: "hsl(var(--destructive-foreground))",
                },
                // Zenovix Design Language Tokens
                obsidian: "#050505",
                surface: {
                    DEFAULT: "#0A0A0A",
                    light: "#111111",
                },
                zenborder: {
                    DEFAULT: "#1E1E1E",
                    light: "#2A2A2A",
                },
                amber: {
                    DEFAULT: "#D4A853",
                    light: "#E8C878",
                    dark: "#B08D40",
                    glow: "rgba(212, 168, 83, 0.15)",
                },
                zenwhite: {
                    DEFAULT: "#F0EDE8",
                    pure: "#FFFFFF",
                },
                zenmuted: {
                    DEFAULT: "#6B6863",
                    light: "#8A8680",
                },
                zengreen: "#22C55E",
                zenred: "#EF4444",
                bronze: "#CD7F32",
                silver: "#C0C0C0",
                platinum: "#E5E4E2",
                diamond: "#B9F2FF",
            },
            fontFamily: {
                display: ['"Cormorant Garamond"', "serif"],
                body: ["Inter", "sans-serif"],
                mono: ['"JetBrains Mono"', "monospace"],
            },
            borderRadius: {
                lg: "var(--radius)",
                md: "calc(var(--radius) - 2px)",
                sm: "calc(var(--radius) - 4px)",
            },
            boxShadow: {
                card: "0 4px 24px rgba(0,0,0,0.4)",
                "card-hover": "0 8px 40px rgba(212,168,83,0.08)",
                modal: "0 24px 80px rgba(0,0,0,0.6)",
                glow: "0 0 60px rgba(212,168,83,0.12)",
            },
            keyframes: {
                "accordion-down": {
                    from: { height: "0" },
                    to: { height: "var(--radix-accordion-content-height)" },
                },
                "accordion-up": {
                    from: { height: "var(--radix-accordion-content-height)" },
                    to: { height: "0" },
                },
                "shimmer-sweep": {
                    "0%": { backgroundPosition: "200% 0" },
                    "100%": { backgroundPosition: "-200% 0" },
                },
                "orb-drift": {
                    "0%": { transform: "translate(0,0)" },
                    "100%": { transform: "translate(30px,-20px)" },
                },
                "spin-loader": {
                    "0%": { transform: "rotate(0deg)" },
                    "100%": { transform: "rotate(360deg)" },
                },
                "fade-up": {
                    "0%": { opacity: "0", transform: "translateY(20px)" },
                    "100%": { opacity: "1", transform: "translateY(0)" },
                },
            },
            animation: {
                "accordion-down": "accordion-down 0.2s ease-out",
                "accordion-up": "accordion-up 0.2s ease-out",
                "shimmer-sweep": "shimmer-sweep 3s linear infinite",
                "shimmer-title": "shimmer-sweep 5s linear infinite",
                "orb-drift": "orb-drift 20s ease-in-out infinite alternate",
                "spin-loader": "spin-loader 1s linear infinite",
                "fade-up": "fade-up 0.7s cubic-bezier(0.22,1,0.36,1) both",
            },
        },
    },
    plugins: [require("tailwindcss-animate")],
};
