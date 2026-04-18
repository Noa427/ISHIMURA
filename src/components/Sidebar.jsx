import React, { useState, useEffect, useRef } from 'react';
import {
    Home, Clock, Layers, Calendar, Book, Activity, Cpu, Shield, Orbit, Zap, Settings, Menu, X, Play, Pause, RotateCcw
} from 'lucide-react';
import { usePomodoro } from '../hooks/usePomodoro';

const Sidebar = ({ activePage, setActivePage, nodes, activeSkin, totalInstability, todayData, monthlyHealth, rigTrend }) => {
    const { state: pomodoroState, start: startTimer, pause: pauseTimer, reset: resetTimer } = usePomodoro();
    const status = pomodoroState?.status?.toLowerCase() ?? 'idle';
    const type = pomodoroState?.type ?? 'WORK';
    const timeLeft = pomodoroState?.time_left ?? 25 * 60;
    const [isOpen, setIsOpen] = useState(false);
    const navItems = [
        { id: 'accueil', label: 'ACCUEIL', icon: Home },
        { id: 'journee', label: 'JOURNÉE', icon: Clock },
        { id: 'projets', label: 'PROJETS', icon: Layers },
        { id: 'calendrier', label: 'CALENDRIER', icon: Calendar },
        { id: 'journal', label: 'ARCHIVES', icon: Book },
        { id: 'stats', label: 'STATS', icon: Activity },
        { id: 'preferences', label: 'PARAMÈTRES', icon: Settings },
    ];

    const skinColor = activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber';
    const skinGlow = activeSkin === 'cyan' ? 'glow-cyan' : 'glow-amber';

    // RIGs Calculations
    const hpPercent = monthlyHealth;
    const o2Percent = Math.min(100, (todayData.slots.filter(s => s.objectives.every(o => o.status !== 'TODO' && o.status !== 'PROCESS')).length / (todayData.slots.length || 1)) * 100);

    const maxTime = type === 'WORK' ? 25 * 60 : type === 'SHORT_BREAK' ? 5 * 60 : 15 * 60;
    const stasisPercent = Math.min(100, (timeLeft / maxTime) * 100);

    const prevO2 = useRef(o2Percent);
    const prevStasis = useRef(stasisPercent);
    const [depletingO2, setDepletingO2] = useState([]);
    const [depletingStasis, setDepletingStasis] = useState([]);

    useEffect(() => {
        if (o2Percent < prevO2.current) {
            const droppedSegments = [];
            for (let i = 0; i < 15; i++) {
                const val = 100 - (i * (100 / 15));
                if (val <= prevO2.current && val > o2Percent) {
                    droppedSegments.push(i);
                }
            }
            setDepletingO2(droppedSegments);
            setTimeout(() => setDepletingO2([]), 500);
        }
        prevO2.current = o2Percent;
    }, [o2Percent]);

    useEffect(() => {
        if (stasisPercent < prevStasis.current) {
            setDepletingStasis([0]); // Stasis is a single gauge, just flash it
            setTimeout(() => setDepletingStasis([]), 500);
        }
        prevStasis.current = stasisPercent;
    }, [stasisPercent]);

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <>
            {/* Mobile Toggle Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`lg:hidden fixed top-0 left-0 h-16 w-16 flex items-center justify-center border-r border-b border-current/20 backdrop-blur-md transition-all duration-300 z-[100] ${skinColor} ${isOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
                style={{ backgroundColor: 'var(--theme-bg-header)' }}
            >
                <Menu size={24} />
            </button>

            {/* Backdrop for mobile */}
            {isOpen && (
                <div
                    className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-[40]"
                    onClick={() => setIsOpen(false)}
                />
            )}

            <aside className={`fixed lg:relative inset-y-0 left-0 z-50 w-72 border-r border-current/20 flex flex-row transition-transform duration-300 lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'} ${skinColor}`} style={{ backgroundColor: 'var(--theme-bg-sidebar)' }}>
                {/* VERTICAL RIGS (Enlarged Segmented Style) */}
                <div className="w-10 flex flex-col gap-2 p-1 border-r border-current/10 h-full overflow-hidden">
                    {/* Mobile Close Button (Internal) */}
                    <button
                        onClick={() => setIsOpen(false)}
                        className="lg:hidden w-full aspect-square flex items-center justify-center mb-2 border border-current/20 hover:bg-current/10 transition-all"
                    >
                        <X size={16} />
                    </button>
                    {/* O2 RIG (Enlarged) */}
                    <div className="flex-[2] flex flex-col gap-[2px] p-1 border border-ishimura-cyan/30" style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                        {Array.from({ length: 15 }).map((_, i) => {
                            const isActive = 100 - (i * (100 / 15)) <= o2Percent;
                            const isDepleting = depletingO2.includes(i);
                            return (
                                <div key={i} className={`flex-1 border border-ishimura-cyan/30 transition-all duration-500 ${isActive ? 'bg-ishimura-cyan' : isDepleting ? 'animate-deplete' : 'bg-transparent'}`}></div>
                            );
                        })}
                    </div>
                    {/* STASIS RIG (Enlarged) */}
                    <div className={`h-32 flex items-center justify-center border border-blue-500/30 relative overflow-hidden ${depletingStasis.length > 0 ? 'animate-deplete' : ''}`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                        <div className="absolute inset-2 border-2 border-blue-500/30 rounded-full"></div>
                        <div className="absolute inset-2 border-2 border-blue-500 transition-all duration-500" style={{ clipPath: `conic-gradient(from 0deg, white ${stasisPercent}%, transparent ${stasisPercent}%)` }}></div>
                        <div className="absolute inset-0 flex items-center justify-center text-[8px] font-bold font-mono text-blue-400">
                            {formatTime(timeLeft)}
                        </div>
                    </div>
                </div>

                <div className="flex-1 flex flex-col h-full overflow-y-auto custom-scrollbar">
                    <div className="p-6 border-b border-current/20">
                        <div className={`flex items-center gap-3 ${skinColor}`}>
                            <Orbit size={24} className={skinGlow} />
                            <span className="font-bold tracking-[0.2em] text-xl">ISHINOMURA</span>
                        </div>
                        <div className="text-[10px] opacity-40 mt-1 tracking-widest uppercase">ARMURE_DE_SURVIE_v3.1</div>
                    </div>
                    <nav className="flex-1 py-8">
                        {navItems.map((item) => (
                            <button
                                key={item.id}
                                onClick={() => {
                                    setActivePage(item.id);
                                    setIsOpen(false);
                                }}
                                className={`w-full flex items-center gap-4 px-6 py-4 transition-all duration-300 group ${activePage === item.id
                                    ? 'bg-current/10 border-r-2 border-current'
                                    : 'opacity-40 hover:opacity-80 hover:bg-current/5'
                                    }`}
                            >
                                <item.icon size={20} className={activePage === item.id ? skinGlow : ''} />
                                <span className="font-bold tracking-widest text-sm">{item.label}</span>
                            </button>
                        ))}
                    </nav>

                    {/* MINI POMODORO CONTROLS */}
                    {status !== 'idle' && (
                        <div className="px-6 py-4 border-t border-current/10 bg-current/5 flex items-center justify-between">
                            <div className="flex flex-col">
                                <span className="text-[7px] font-bold opacity-40 uppercase tracking-tighter">{type}</span>
                                <span className={`text-xs font-bold font-mono ${type === 'WORK' ? 'text-ishimura-cyan' : 'text-ishimura-amber'}`}>{formatTime(timeLeft)}</span>
                            </div>
                            <div className="flex gap-2">
                                {status === 'running' ? (
                                    <button onClick={pauseTimer} className="p-1 hover:bg-current/10 transition-all"><Pause size={12} /></button>
                                ) : (
                                    <button onClick={startTimer} className="p-1 hover:bg-current/10 transition-all"><Play size={12} /></button>
                                )}
                                <button onClick={resetTimer} className="p-1 hover:bg-current/10 transition-all opacity-40 hover:opacity-100"><RotateCcw size={12} /></button>
                            </div>
                        </div>
                    )}

                    {/* MONOLITH INDICATOR */}
                    <div className="p-6 border-t border-current/10" style={{ backgroundColor: 'var(--theme-bg-secondary)' }}>
                        <div className="flex flex-col gap-4">
                            <div className="flex items-center justify-between text-[10px] opacity-50">
                                <div className="flex items-center gap-2">
                                    <Cpu size={12} />
                                    <span>POINTS: {nodes}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Activity size={12} />
                                    <span>{monthlyHealth}%</span>
                                </div>
                            </div>

                            {rigTrend && (
                                <div className={`text-[8px] mt-2 tracking-widest text-center font-bold uppercase ${!rigTrend.hasEnoughData ? 'opacity-30' :
                                    rigTrend.trend > 0 ? 'text-[#00ffa3]' :
                                        rigTrend.trend < 0 ? 'text-[#ff3366]' :
                                            'text-ishimura-amber'
                                    }`}>
                                    {!rigTrend.hasEnoughData
                                        ? "DONNÉES_INSUFFISANTES_POUR_PRÉDICTION"
                                        : `SI_TU_CONTINUES_CETTE_TENDANCE, DANS 7 JOURS : ${rigTrend.trend > 0 ? '+' : ''}${Math.round(rigTrend.trend)}% CORE`
                                    }
                                </div>
                            )}

                            <div className={`flex flex-col items-center p-3 border border-current/20 ${totalInstability > 80 ? 'border-ishimura-red bg-ishimura-red/5' : ''}`}>
                                <div className={`mb-2 transition-colors duration-500 relative z-50 ${totalInstability > 80 ? 'text-ishimura-red' : totalInstability > 50 ? 'text-ishimura-amber' : 'text-current'}`}>
                                    <Zap size={32} className={totalInstability > 50 ? 'animate-pulse' : ''} />
                                </div>
                                <div className="text-[8px] font-bold tracking-[0.3em] opacity-40 uppercase mb-1">DÉRIVE</div>
                                <div className={`text-xl font-bold italic ${totalInstability > 80 ? 'text-ishimura-red glow-red' : totalInstability > 50 ? 'text-ishimura-amber glow-amber' : ''}`}>
                                    {totalInstability}%
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </aside>
        </>
    );
};

export default Sidebar;

