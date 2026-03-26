import React from 'react';
import { Activity, Shield } from 'lucide-react';
import { isHabitActive } from '../../utils/calculations';
import WeeklyPactCard from '../WeeklyPactCard';

const DashboardView = ({
    todayData, coreScore, stasisTimer, setStasisTimer, setIsStasisActive, monthlyHealth,
    weeklyPact, onSavePactCommitments, onTogglePactCommitment, onOpenPactReview, activeSkin,
    validateDay, dateKey, data
}) => {
    const failureCount = todayData.slots.reduce((acc, s) => acc + s.objectives.filter(o => o.status === 'ÉCHEC').length, 0);
    const hasFailures = failureCount > 0;

    const uncompletedObjectivesList = todayData.slots.flatMap(s =>
        s.objectives.filter(o => o.status === 'TODO' || o.status === 'PROCESS').map(o => ({ ...o, time: s.time }))
    );
    const uncompletedParamsList = todayData.slots.flatMap(s => {
        const habits = data.settings.globalParameters || [];
        return habits.filter(p => {
            const status = s.parameterStatuses?.[p.id] || 'TODO';
            const slotHour = typeof s.time === 'number' ? s.time : parseInt(s.time.split(':')[0]);
            return isHabitActive(p, dateKey, slotHour) && (status === 'TODO' || status === 'PROCESS');
        }).map(p => ({ ...p, time: s.time }));
    });

    return (
        <div className="p-8 space-y-8 animate-in fade-in duration-500">
            {/* Validation Card */}
            {!todayData.validated && (
                <div className="industrial-border p-6 bg-ishimura-amber/5 border-ishimura-amber/30 space-y-6">
                    <div className="flex flex-col md:flex-row justify-between items-center gap-6 border-b border-ishimura-amber/20 pb-6">
                        <div className="flex items-center gap-6">
                            <div className="w-12 h-12 border-2 border-ishimura-amber flex items-center justify-center animate-pulse">
                                <Activity className="text-ishimura-amber" size={24} />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold tracking-widest uppercase">ÉTAT_DE_LA_MISSION_JOURNALIÈRE</h3>
                                <div className="text-[10px] font-bold opacity-60 uppercase mt-1">ANALYSE_DES_SYSTÈMES_EN_COURS...</div>
                            </div>
                        </div>
                        <button
                            onClick={() => validateDay(dateKey)}
                            className="px-8 py-3 bg-ishimura-amber text-black font-bold text-xs tracking-[0.3em] hover:bg-ishimura-amber/80 transition-all shadow-neon-amber uppercase"
                        >
                            VALIDER_LA_JOURNÉE
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-3">
                            <div className="text-[10px] font-bold opacity-40 tracking-widest uppercase border-l-2 border-ishimura-amber pl-2">OBJECTIFS_ACTIFS ({uncompletedObjectivesList.length})</div>
                            <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                                {uncompletedObjectivesList.length === 0 ? (
                                    <div className="text-[10px] opacity-20 italic">AUCUN_OBJECTIF_EN_ATTENTE</div>
                                ) : (
                                    uncompletedObjectivesList.map((obj, i) => (
                                        <div key={i} className="flex justify-between items-center p-2 border border-current/10 bg-black/20">
                                            <span className="text-xs font-bold truncate pr-4">{obj.text}</span>
                                            <span className="text-[8px] opacity-40 font-mono">{obj.time}</span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                        <div className="space-y-3">
                            <div className="text-[10px] font-bold opacity-40 tracking-widest uppercase border-l-2 border-ishimura-amber pl-2">PARAMÈTRES_VITAUX ({uncompletedParamsList.length})</div>
                            <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                                {uncompletedParamsList.length === 0 ? (
                                    <div className="text-[10px] opacity-20 italic">TOUS_LES_SYSTÈMES_NOMINAUX</div>
                                ) : (
                                    uncompletedParamsList.map((p, i) => (
                                        <div key={i} className="flex justify-between items-center p-2 border border-current/10 bg-black/20">
                                            <span className="text-xs font-bold truncate pr-4">{p.text}</span>
                                            <span className="text-[8px] opacity-40 font-mono">{p.time}</span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {todayData.validated && (
                <div className="industrial-border p-6 bg-ishimura-green/5 border-ishimura-green/30 flex items-center gap-6">
                    <div className="w-12 h-12 border-2 border-ishimura-green flex items-center justify-center">
                        <Shield className="text-ishimura-green" size={24} />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold tracking-widest uppercase text-ishimura-green">MISSION_VALIDÉE</h3>
                        <div className="text-[10px] font-bold opacity-60 uppercase">DONNÉES_SYNCHRONISÉES_AVEC_LE_C.O.R.E</div>
                    </div>
                </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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

            {/* Weekly Pact Card */}
            <WeeklyPactCard
                weeklyPact={weeklyPact}
                onSaveCommitments={onSavePactCommitments}
                onToggleCommitment={onTogglePactCommitment}
                onOpenReview={onOpenPactReview}
                activeSkin={activeSkin}
            />

            <div className="industrial-border p-8">
                <h3 className="text-xl font-bold mb-6 tracking-widest flex items-center gap-3">
                    <Activity size={20} />
                    APERÇU_DU_JOURNAL_DE_MISSION
                </h3>
                <div className="space-y-4">
                    {todayData.slots.map((slot) => (
                        <div key={slot.time} className="flex items-center gap-4 border-l-2 border-current/20 pl-4 py-2">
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
