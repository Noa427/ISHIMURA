import React from 'react';
import { Activity } from 'lucide-react';

const DashboardView = ({ todayData, coreScore, stasisTimer, setStasisTimer, setIsStasisActive, monthlyHealth }) => {
    const failureCount = todayData.slots.reduce((acc, s) => acc + s.objectives.filter(o => o.status === 'ÉCHEC').length, 0);
    const hasFailures = failureCount > 0;

    // RIG segments calculation
    const segments = 20;
    const filledSegments = Math.ceil((monthlyHealth / 100) * segments);
    const healthColor = monthlyHealth > 70 ? 'bg-ishimura-green glow-green' : monthlyHealth > 30 ? 'bg-ishimura-amber glow-amber' : 'bg-ishimura-red glow-red';

    return (
        <div className="p-8 space-y-8 animate-in fade-in duration-500">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* ... existing stats ... */}
                <div className="industrial-border p-6 flex flex-col justify-between min-h-[160px]">
                    <div className="text-xs opacity-50 tracking-widest mb-2">PUISSANCE_C.O.R.E</div>
                    <div className={`text-5xl font-bold ${coreScore > 50 ? 'text-ishimura-green glow-green' : 'text-ishimura-amber glow-amber'}`}>{coreScore}%</div>
                    <div className="w-full bg-current/10 h-1 mt-4 relative">
                        <div className="bg-current h-full transition-all duration-1000" style={{ width: `${coreScore}%`, boxShadow: '0 0 10px currentColor' }}></div>
                    </div>
                </div>
                <div className="industrial-border p-6 flex flex-col justify-between min-h-[160px]">
                    <div className="text-xs opacity-50 tracking-widest mb-2">MODULE_DE_STASE</div>
                    <div className="text-4xl font-bold text-ishimura-cyan glow-stasis">
                        {Math.floor(stasisTimer / 60)}:{(stasisTimer % 60).toString().padStart(2, '0')}
                    </div>
                    <button
                        onClick={() => { setStasisTimer(25 * 60); setIsStasisActive(true); }}
                        className="text-[10px] border border-ishimura-cyan/30 px-2 py-1 mt-4 hover:bg-ishimura-cyan/10 transition-all text-ishimura-cyan"
                    >
                        INITIALISER_STASE (25M)
                    </button>
                </div>
                <div className="industrial-border p-6 flex flex-col justify-between min-h-[160px]">
                    <div className="text-xs opacity-50 tracking-widest mb-2">INFLUENCE_DU_MARQUEUR</div>
                    <div className={`text-5xl font-bold ${hasFailures ? 'text-ishimura-red glow-red' : 'opacity-20'}`}>{Math.min(failureCount * 10, 100)}%</div>
                    <div className="text-[10px] opacity-30 mt-4 uppercase">{hasFailures ? 'DÉRIVE_COGNITIVE_DÉTECTÉE' : 'ÉTAT_MENTAL_STABLE'}</div>
                </div>
            </div>

            {/* Dead Space RIG (Health Bar) */}
            <div className="industrial-border p-8 bg-black/40 relative overflow-hidden">
                <div className="flex justify-between items-center mb-6">
                    <div className="text-xs font-bold tracking-[0.4em] opacity-50 uppercase">INTÉGRITÉ_VITALE_MENSUELLE (R.I.G.)</div>
                    <div className={`text-2xl font-bold tracking-tighter ${healthColor.split(' ')[0]} ${healthColor.split(' ')[1]}`}>{monthlyHealth}%</div>
                </div>
                <div className="flex gap-2 h-12">
                    {Array.from({ length: segments }).map((_, i) => (
                        <div
                            key={i}
                            className={`flex-1 transition-all duration-1000 ${i < filledSegments ? healthColor : 'bg-current/5 border border-current/10'}`}
                            style={{
                                clipPath: 'polygon(10% 0%, 100% 0%, 90% 100%, 0% 100%)',
                                transform: `skewX(-10deg)`
                            }}
                        ></div>
                    ))}
                </div>
                <div className="mt-4 flex justify-between text-[8px] tracking-[0.2em] opacity-20 uppercase">
                    <span>SYSTÈME_DE_SURVIE_NOMINAL</span>
                    <span>SYNCHRONISATION_BIOMÉTRIQUE_OK</span>
                </div>
                {/* Aesthetic scanline for the RIG */}
                <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-[0.03] scanline-move"></div>
            </div>

            <div className="industrial-border p-8">
                <h3 className="text-xl font-bold mb-6 tracking-widest flex items-center gap-3">
                    <Activity size={20} />
                    APERÇU_DU_JOURNAL_DE_MISSION
                </h3>
                <div className="space-y-4">
                    {todayData.slots.map((slot, idx) => (
                        <div key={idx} className="flex items-center gap-4 border-l-2 border-current/20 pl-4 py-2">
                            <div className="text-sm font-bold opacity-60 w-16">{slot.time}</div>
                            <div className="flex-1 flex items-center gap-4">
                                {slot.objectives.length === 0 ? (
                                    <span className="text-[10px] opacity-20 italic">AUCUNE_DONNÉE_ENREGISTRÉE</span>
                                ) : (
                                    (() => {
                                        const total = slot.objectives.length;
                                        const score = slot.objectives.reduce((sum, o) => sum + (o.status === 'STABLE' ? 1 : o.status === 'BOF' ? 0.5 : 0), 0);
                                        const percent = Math.round((score / total) * 100);
                                        let circleColor = 'bg-ishimura-red glow-red';
                                        if (percent > 70) circleColor = 'bg-ishimura-green glow-green';
                                        else if (percent > 50) circleColor = 'bg-ishimura-amber glow-amber';
                                        return <div className={`w-3 h-3 rounded-full ${circleColor} transition-all duration-1000 animate-pulse-slow`}></div>;
                                    })()
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default DashboardView;
