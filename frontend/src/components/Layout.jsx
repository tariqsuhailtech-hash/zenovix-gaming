import { Outlet } from "react-router-dom";
import Navigation from "./Navigation";
import Footer from "./Footer";

export default function Layout() {
    return (
        <div className="min-h-[100dvh] bg-obsidian text-zenwhite">
            <Navigation />
            <main>
                <Outlet />
            </main>
            <Footer />
        </div>
    );
}
