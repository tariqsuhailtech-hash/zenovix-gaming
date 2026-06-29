import { Outlet } from "react-router-dom";
import Navigation from "./Navigation";
import Footer from "./Footer";
import MaintenanceBanner from "./MaintenanceBanner";

export default function Layout() {
    return (
        <div className="min-h-[100dvh] bg-obsidian text-zenwhite">
            <MaintenanceBanner />
            <Navigation />
            <main>
                <Outlet />
            </main>
            <Footer />
        </div>
    );
}
