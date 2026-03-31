import React from 'react';
import { Activity, Shield, Target, Zap, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { isHabitActive, formatDate } from '../../utils/calculations';
import WeeklyPactCard from '../WeeklyPactCard';
import PomodoroTimer from '../PomodoroTimer';

const DashboardView = ({
    todayData, coreScore, monthlyHealth,
    weeklyPact, onSavePactCommitments, onTogglePactCommitment, onOpenPactReview, activeSkin,
    validateDay, dateKey, data, setObjectiveStatus, updateParameterStatus, STATUSES, addPomodoroLog
}) => {
    const prevDate = new Date(dateKey);
    prevDate.setDate(prevDate.getDate() - 1);
    const prevDateKey = formatDate(prevDate);
    const prevDayData = data.history[prevDateKey];

    const validationList = todayData.slots.flatMap((s, sIdx) => {
        const slotObjectives = (s.objectives || []).map(o => ({ ...o, itemType: 'obj', slotIdx: sIdx, time: s.time }));
        const habits = data.settings.globalParameters || [];
        const slotParams = habits.filter(p => {
            const slotHour = typeof s.time === 'number' ? s.time : parseInt(s.time.split(':')[0]);
            return isHabitActive(p, dateKey, slotHour);
        }).map(p => ({ ...p, itemType: 'param', slotIdx: sIdx, time: s.time, status: s.parameterStatuses?.[p.id] || 'TODO' }));

        return [...slotObjectives, ...slotParams];
    }).sort((a, b) => a.time.localeCompare(b.time));

    const groupedValidation = validationList.reduce((acc, item) => {
        if (!acc[item.time]) acc[item.time] = [];
        acc[item.time].push(item);
        return acc;
    }, {});

    const uncompletedObjectives = validationList.filter(item => item.itemType === 'obj' && (item.status === 'TODO' || item.status === 'PROCESS')).length;
    const failedHabits = validationList.filter(item => item.itemType === 'param' && item.status === 'ÉCHEC').length;
    const totalUncompleted = validationList.filter(item => item.status === 'TODO' || item.status === 'PROCESS').length;

    const anyFailure = validationList.some(item => item.status === 'ÉCHEC');
    const allStable = validationList.length > 0 && validationList.every(item => item.status === 'STABLE');

    let missionStatusColor = 'text-ishimura-amber';
    let missionStatusBg = 'bg-ishimura-amber/5';
    let missionStatusBorder = 'border-ishimura-amber/30';
    let missionLabel = 'OPÉRATION_PARTIELLE';

    if (totalUncompleted === 0) {
        if (anyFailure) {
            missionStatusColor = 'text-ishimura-red';
            missionStatusBg = 'bg-ishimura-red/5';
            missionStatusBorder = 'border-ishimura-red/30';
            missionLabel = 'ÉCHEC_OPÉRATIONNEL';
        } else if (allStable) {
            missionStatusColor = 'text-ishimura-green';
            missionStatusBg = 'bg-ishimura-green/5';
            missionStatusBorder = 'border-ishimura-green/30';
            missionLabel = 'SUCCÈS_TOTAL';
        }
    }

    return (
        <div className="p-2 md:p-8 space-y-6 md:space-y-8 animate-in fade-in duration-500">
            {/* Mission State Card */}
            <div className={`industrial-border p-6 ${missionStatusBg} ${missionStatusBorder} flex flex-col md:flex-row justify-between items-center gap-6`}>
                <div className="flex items-center gap-6">
                    <div className={`w-16 h-16 border-2 ${missionStatusBorder} flex items-center justify-center ${totalUncompleted > 0 ? 'animate-pulse' : ''}`}>
                        <Target className={missionStatusColor} size={32} />
                    </div>
                    <div>
                        <h3 className={`text-xl font-bold tracking-[0.3em] uppercase ${missionStatusColor}`}>{missionLabel}</h3>
                        <div className="flex gap-4 mt-2">
                            <div className="flex items-center gap-2">
                                <span className="text-[10px] font-bold opacity-40 uppercase">OBJECTIFS_RESTANTS :</span>
                                <span className={`text-sm font-bold ${uncompletedObjectives > 0 ? 'text-ishimura-amber' : 'opacity-20'}`}>{uncompletedObjectives}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-[10px] font-bold opacity-40 uppercase">ÉCHECS_SYSTÈME :</span>
                                <span className={`text-sm font-bold ${failedHabits > 0 ? 'text-ishimura-red' : 'opacity-20'}`}>{failedHabits}</span>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="flex flex-col items-end gap-2 w-full md:w-auto">
                    <button
                        onClick={() => validateDay(dateKey)}
                        disabled={totalUncompleted > 0}
                        className={`w-full md:w-auto px-10 py-4 font-bold text-xs tracking-[0.3em] transition-all uppercase text-center ${totalUncompleted > 0
                            ? 'bg-ishimura-gray/20 text-ishimura-gray/40 border border-ishimura-gray/10 cursor-not-allowed'
                            : anyFailure ? 'bg-ishimura-red text-white hover:bg-ishimura-red/80 shadow-neon-red'
                                : 'bg-ishimura-green text-black hover:bg-ishimura-green/80 shadow-neon-green'}`}
                    >
                        {totalUncompleted > 0 ? 'SYNCHRONISATION_BLOQUÉE' : 'VALIDER_LA_JOURNÉE'}
                    </button>
                    {totalUncompleted > 0 && (
                        <div className="text-[8px] font-bold text-ishimura-red/60 tracking-widest uppercase flex items-center gap-1">
                            <AlertTriangle size={10} /> TOUS_LES_SYSTÈMES_DOIVENT_AVOIR_UN_STATUT_FINAL
                        </div>
                    )}
                </div>
            </div>

            {/* Validation List (formerly Validation Card) */}
            {!todayData.validated && (
                <div className="industrial-border p-4 md:p-6 bg-current/5 border-current/10 space-y-6">
                    <div className="text-[10px] font-bold opacity-40 tracking-widest uppercase border-l-2 border-current pl-2 flex justify-between items-center">
                        <span>SYSTÈMES_À_SYNCHRONISER ({totalUncompleted})</span>
                        <span className="text-[8px] opacity-30 italic uppercase">TRI_PAR_SÉQUENCE_TEMPORELLE</span>
                    </div>

                    <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                        {Object.entries(groupedValidation).length === 0 ? (
                            <div className="text-[10px] opacity-20 italic p-4 border border-dashed border-current/10 text-center uppercase">AUCUNE_DONNÉE_À_SYNCHRONISER_POUR_CETTE_PÉRIODE</div>
                        ) : (
                            Object.entries(groupedValidation).map(([time, items]) => {
                                const allCompleted = items.every(item => item.status !== 'TODO' && item.status !== 'PROCESS');
                                return (
                                    <div key={time} className={`industrial-border flex overflow-hidden transition-all duration-500 ${allCompleted ? 'opacity-40 border-current/10' : 'border-ishimura-amber/30 bg-ishimura-amber/5'}`}>
                                        <div className={`w-16 flex items-center justify-center font-mono text-xs font-bold border-r transition-colors duration-500 ${allCompleted ? 'border-current/10 opacity-40' : 'border-ishimura-amber/30 bg-ishimura-amber/10 text-ishimura-amber'}`}>
                                            {time}
                                        </div>
                                        <div className="flex-1 divide-y divide-current/5">
                                            {items.map((item, i) => {
                                                const isUncompleted = item.status === 'TODO' || item.status === 'PROCESS';
                                                return (
                                                    <div key={`${item.itemType}-${item.id}-${i}`} className="flex flex-col md:flex-row md:items-center justify-between p-3 hover:bg-current/5 transition-all border-l-2 border-ishimura-amber/30 md:border-l-0">
                                                        <div className="flex flex-col mb-4 md:mb-0">
                                                            <span className="text-[7px] opacity-40 font-bold tracking-tighter uppercase">{item.itemType === 'obj' ? 'OBJECTIF' : 'PARAMÈTRE'}</span>
                                                            <span className={`text-xs font-bold truncate max-w-[250px] sm:max-w-[400px] ${isUncompleted ? 'text-ishimura-amber' : ''}`}>{item.text}</span>
                                                        </div>
                                                        <div className="flex flex-wrap gap-2">
                                                            {STATUSES.filter(s => s.id !== 'TODO' && s.id !== 'PROCESS').map(st => (
                                                                <button
                                                                    key={st.id}
                                                                    onClick={() => {
                                                                        if (item.itemType === 'obj') {
                                                                            setObjectiveStatus(item.slotIdx, item.id, st.id);
                                                                        } else {
                                                                            updateParameterStatus(item.slotIdx, item.id, st.id);
                                                                        }
                                                                    }}
                                                                    className={`px-4 py-2 md:px-3 md:py-1 text-[10px] md:text-[8px] font-bold border transition-all ${item.status === st.id
                                                                        ? `${st.border} text-black ${st.id === 'STABLE' ? 'bg-ishimura-green' : st.id === 'BOF' ? 'bg-ishimura-amber' : 'bg-ishimura-red'}`
                                                                        : 'border-current/10 opacity-30 hover:opacity-100'}`}
                                                                >
                                                                    {st.label}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}

            {todayData.validated && (
                <div className="industrial-border p-6 bg-ishimura-green/5 border-ishimura-green/30 flex items-center gap-6">
                    <div className="w-12 h-12 border-2 border-ishimura-green flex items-center justify-center">
                        <Shield className="text-ishimura-green" size={24} />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold tracking-widest uppercase text-ishimura-green">MISSION_SYNCHRONISÉE</h3>
                        <div className="text-[10px] font-bold opacity-60 uppercase">DONNÉES_SYNCHRONISÉES_AVEC_LE_C.O.R.E</div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="industrial-border p-6 flex flex-col justify-between min-h-[160px]">
                    <div className="text-xs opacity-50 tracking-widest mb-2">SCORE_CORE</div>
                    <div className={`text-5xl font-bold ${coreScore > 50 ? 'text-ishimura-green glow-green' : 'text-ishimura-amber glow-amber'}`}>{coreScore}%</div>
                    <div className="w-full bg-current/10 h-1 mt-4 relative">
                        <div className="bg-current h-full transition-all duration-1000" style={{ width: `${coreScore}%`, boxShadow: '0 0 10px currentColor' }}></div>
                    </div>
                </div>
                <PomodoroTimer activeSkin={activeSkin} />
                <div className="industrial-border p-6 flex flex-col justify-between min-h-[160px]">
                    <div className="text-xs opacity-50 tracking-widest mb-2">DÉRIVE</div>
                    <div className={`text-5xl font-bold ${anyFailure ? 'text-ishimura-red glow-red' : 'opacity-20'}`}>{Math.min(validationList.filter(i => i.status === 'ÉCHEC').length * 10, 100)}%</div>
                    <div className="text-[10px] opacity-30 mt-4 uppercase">{anyFailure ? 'DÉRIVE_COGNITIVE_DÉTECTÉE' : 'ÉTAT_MENTAL_STABLE'}</div>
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
                    APERÇU_DES_ARCHIVES (J-1)
                </h3>
                <div className="space-y-4">
                    {!prevDayData ? (
                        <div className="text-[10px] opacity-20 italic p-4 border border-dashed border-current/10 text-center uppercase">AUCUNE_DONNÉE_ENREGISTRÉE_POUR_LA_VEILLE ({prevDateKey})</div>
                    ) : (
                        prevDayData.slots.map((slot) => (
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
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default DashboardView;

