import React from 'react';
import {
    Home, Clock, Layers, Calendar, Book, Activity, Cpu, Shield, Orbit
} from 'lucide-react';

const Sidebar = ({ activePage, setActivePage, nodes, activeSkin, totalInstability }) => {
    const navItems = [
        { id: 'accueil', label: 'ACCUEIL', icon: Home },
        { id: 'journee', label: 'JOURNÉE', icon: Clock },
        { id: 'projets', label: 'PROJETS', icon: Layers },
        { id: 'calendrier', label: 'CALENDRIER', icon: Calendar },
        { id: 'journal', label: 'JOURNAL', icon: Book },
        { id: 'stats', label: 'STATS', icon: Activity },
        { id: 'bench', label: 'ÉTABLI', icon: Cpu },
    ];

    const skinColor = activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber';
    const skinGlow = activeSkin === 'cyan' ? 'glow-cyan' : 'glow-amber';

    return (
        <aside className={`w-64 border-r border-current/20 flex flex-col bg-black/50 backdrop-blur-sm z-30 ${skinColor}`}>
            <div className="p-6 border-b border-current/20">
                <div className={`flex items-center gap-3 animate-flicker ${skinColor}`}>
                    <Orbit size={24} className={skinGlow} />
                    <span className="font-bold tracking-[0.2em] text-xl">ISHIMURA</span>
                </div>
                <div className="text-[10px] opacity-40 mt-1 tracking-widest">USG_ISHIMURA_OS_v2.5</div>
            </div>
            <nav className="flex-1 py-8">
                {navItems.map((item) => (
                    <button
                        key={item.id}
                        onClick={() => {
                            if (item.id === 'bench' && totalInstability >= 100) return;
                            setActivePage(item.id);
                        }}
                        disabled={item.id === 'bench' && totalInstability >= 100}
                        className={`w-full flex items-center gap-4 px-6 py-4 transition-all duration-300 group ${activePage === item.id
                            ? 'bg-current/10 border-r-2 border-current'
                            : 'opacity-40 hover:opacity-80 hover:bg-current/5'
                            } ${item.id === 'bench' && totalInstability >= 100 ? 'cursor-not-allowed grayscale' : ''}`}
                    >
                        {item.id === 'bench' && totalInstability >= 100 ? <Shield size={20} className="text-ishimura-red" /> : <item.icon size={20} className={activePage === item.id ? skinGlow : ''} />}
                        <span className="font-bold tracking-widest text-sm">{item.id === 'bench' && totalInstability >= 100 ? 'VERROUILLÉ' : item.label}</span>
                    </button>
                ))}
            </nav>
            <div className="p-6 border-t border-current/10">
                <div className="flex items-center justify-between text-[10px] opacity-30">
                    <div className="flex items-center gap-2">
                        <Cpu size={12} />
                        <span>NŒUDS: {nodes}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Activity size={12} />
                        <span>98%</span>
                    </div>
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
