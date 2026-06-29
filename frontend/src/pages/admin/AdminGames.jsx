import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function AdminGames() {
    const [items, setItems] = useState([]);
    useEffect(() => {
        api.get("/admin/games").then((r) => setItems(r.data.items || []));
    }, []);
    return (
        <div className="p-6 lg:p-8" data-testid="admin-games">
            <h1 className="font-display text-3xl text-zenwhite mb-1">Games Library</h1>
            <p className="text-sm text-zenmuted mb-6">{items.length} games registered</p>
            <div className="glass-card overflow-hidden">
                <table className="w-full text-sm">
                    <thead className="bg-surface/60 text-zenmuted">
                        <tr>
                            <th className="text-left p-3 font-medium">Title</th>
                            <th className="text-left p-3 font-medium">Provider</th>
                            <th className="text-left p-3 font-medium">Category</th>
                            <th className="text-left p-3 font-medium">RTP</th>
                            <th className="text-left p-3 font-medium">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((g) => (
                            <tr key={g.id} className="border-t border-zenborder">
                                <td className="p-3 text-zenwhite">{g.title}</td>
                                <td className="p-3 text-zenmuted">{g.provider}</td>
                                <td className="p-3 text-zenmuted">{g.category}</td>
                                <td className="p-3 font-mono text-zengreen">{g.rtp}%</td>
                                <td className="p-3 text-zengreen capitalize">{g.status}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
