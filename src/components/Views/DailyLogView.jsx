import React, { useState } from 'react';
import {
    Plus, Trash2, Activity,
    Target, Frown, Meh, Smile, Shield, ChevronLeft, ChevronRight, MessageSquare, Lock
} from 'lucide-react';

const DailyLogView = ({
    dateKey, isPastDate, currentDate, setCurrentDate,
    todayData, updateTodayData, addSlot, closeLog, closeDayManually,
    canCloseDay, lastSlotTime, updateMood, updateParameterStatus,
    deleteParameter, setObjectiveStatus, deleteObjective, addObjective,
    addingParamToSlot, setAddingParamToSlot, paramInputText, setParamInputText,
    addParameter, STATUSES, data, currentWeek, totalInstability, updateSlotImportance,
    stasisFocus, setStasisFocus, isStasisActive
}) => {
    const IMPORTANCES = [
        { id: 'STANDARD', label: 'PROTOCOLE_STANDARD', color: 'border-ishimura-gray/60', textColor: 'text-ishimura-gray' },
        { id: 'INFESTATION', label: 'ALERTE_INFESTATION', color: 'border-ishimura-cyan', textColor: 'text-ishimura-cyan' },
        { id: 'CONVERGENCE', label: 'CONVERGENCE_CRITIQUE', color: 'border-ishimura-red', textColor: 'text-ishimura-red' },
    ];

    const formatDate = (date) => date.toISOString().split('T')[0];

    return (
        <div className={`p-8 space-y-6 animate-in slide-in-from-bottom-4 duration-500 ${isPastDate ? 'opacity-50' : ''}`}>
            {/* HEADER */}
            <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                        <button onClick={() => setCurrentDate(new Date(currentDate.setDate(currentDate.getDate() - 1)))} className="p-2 hover:bg-current/10 border border-current/20 transition-all">
                            <ChevronLeft size={20} />
                        </button>
                        <div className="text-3xl font-bold tracking-[0.2em]">{dateKey}</div>
                        <button onClick={() => setCurrentDate(new Date(currentDate.setDate(currentDate.getDate() + 1)))} className="p-2 hover:bg-current/10 border border-current/20 transition-all">
                            <ChevronRight size={20} />
                        </button>
                    </div>
                    {isPastDate ? (
                        <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.4em] text-ishimura-red/70 uppercase">
                            <Lock size={12} />
                            JOURNAL_VERROUILLÉ
                        </div>
                    ) : (
                        <div className="text-[10px] font-bold tracking-[0.4em] opacity-30 uppercase">LOG_DE_MISSION_ACTIF</div>
                    )}
                </div>
                {!isPastDate && (
                    <div className="flex gap-4">
                        <button onClick={addSlot} className="flex items-center gap-2 px-4 py-2 border border-current/30 hover:bg-current/10 transition-all text-[10px] font-bold tracking-widest">
                            <Plus size={14} /> AJOUTER_CRÉNEAU
                        </button>
                        <button onClick={closeDayManually} className="flex items-center gap-2 px-4 py-2 bg-ishimura-red text-black font-bold text-[10px] tracking-widest hover:bg-ishimura-red/80 transition-all shadow-neon-red">
                            <Shield size={14} /> CLÔTURER_MISSION
                        </button>
                    </div>
                )}
            </div>

            <div className="space-y-8">
                {todayData.slots.map((slot, sIdx) => {
                    const importance = IMPORTANCES.find(i => i.id === (slot.importance || 'STANDARD')) || IMPORTANCES[0];
                    return (
                        <div key={slot.time} className={`industrial-border p-6 border-l-4 ${importance.color} relative`}>
                            {/* Slot header */}
                            <div className="flex justify-between items-center mb-6 border-b border-current/10 pb-4">
                                <div className="flex items-center gap-8">
                                    <div className="text-3xl font-bold tracking-tighter italic">{slot.time}</div>
                                    {!isPastDate && (
                                        <div className="flex items-center gap-4">
                                            {IMPORTANCES.map(imp => (
                                                <button
                                                    key={imp.id}
                                                    onClick={() => updateSlotImportance(sIdx, imp.id)}
                                                    className={`text-[8px] font-bold tracking-widest px-2 py-1 border transition-all ${slot.importance === imp.id ? `${imp.color} ${imp.textColor} bg-current/5` : 'opacity-20 hover:opacity-50 border-transparent'}`}
                                                >
                                                    {imp.label}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <div className="flex items-center gap-6">
                                    <div className="flex gap-2">
                                        {['sad', 'neutral', 'happy'].map((m) => (
                                            <button
                                                key={m}
                                                onClick={() => !isPastDate && updateMood(sIdx, m)}
                                                className={`p-2 transition-all ${slot.mood === m ? 'text-current scale-125' : 'opacity-20 hover:opacity-50'} ${isPastDate ? 'cursor-default' : ''}`}
                                            >
                                                {m === 'sad' ? <Frown size={20} /> : m === 'neutral' ? <Meh size={20} /> : <Smile size={20} />}
                                            </button>
                                        ))}
                                    </div>
                                    {!isPastDate && (
                                        <button onClick={() => updateTodayData({ ...todayData, slots: todayData.slots.filter((_, i) => i !== sIdx) })} className="text-ishimura-red/40 hover:text-ishimura-red transition-colors">
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                {/* PARAMETERS */}
                                <div className="space-y-4">
                                    <div className="text-[10px] font-bold tracking-[0.3em] opacity-30 mb-4 flex items-center gap-2 uppercase">
                                        <Activity size={12} /> PARAMÈTRES_VITAUX
                                    </div>
                                    <div className="grid grid-cols-1 gap-3">
                                        {(data.settings.globalParameters || []).filter(p => {
                                            if (p.scope === 'ALWAYS') return true;
                                            if (p.scope === 'DAY' && p.date === dateKey) return true;
                                            if (p.scope === 'WEEK' && p.week === currentWeek) return true;
                                            if (p.scope === 'HOUR' && p.time === slot.time && p.date === dateKey) return true;
                                            return false;
                                        }).map(param => {
                                            const paramStatus = slot.parameterStatuses?.[param.id] || 'TODO';
                                            const statusInfo = STATUSES.find(s => s.id === paramStatus) || STATUSES[0];
                                            const isFocused = stasisFocus?.type === 'param' && stasisFocus?.id === param.id;
                                            return (
                                                <div
                                                    key={param.id}
                                                    onClick={() => isStasisActive && setStasisFocus({ type: 'param', id: param.id })}
                                                    className={`flex flex-col p-3 border-2 ${statusInfo.border} transition-all group relative overflow-hidden ${isFocused ? 'stasis-focus' : ''}`}
                                                    style={{ backgroundColor: 'var(--theme-bg-card)' }}
                                                >
                                                    <div className="flex items-center justify-between mb-3">
                                                        <div className="flex items-center gap-4">
                                                            <div className={`w-3 h-3 ${statusInfo.glow.split(' ')[1] || 'bg-ishimura-gray'}`}></div>
                                                            <div className="flex flex-col">
                                                                <span className="text-[8px] font-bold opacity-50 tracking-tighter uppercase">{param.scope === 'HOUR' ? 'HEURE' : param.scope === 'DAY' ? 'JOURNÉE' : param.scope === 'WEEK' ? 'SEMAINE' : 'TOUJOURS'}</span>
                                                                <span className={`text-sm font-bold tracking-wide ${statusInfo.color} ${statusInfo.glow.split(' ')[0]}`}>{param.text}</span>
                                                            </div>
                                                        </div>
                                                        {!isPastDate && <button onClick={(e) => { e.stopPropagation(); deleteParameter(param.id); }} className="opacity-0 group-hover:opacity-100 text-ishimura-red/60 hover:text-ishimura-red"><Trash2 size={14} /></button>}
                                                    </div>
                                                    <div className="flex gap-1">
                                                        {STATUSES.filter(s => s.id !== 'TODO' && s.id !== 'PROCESS').map(st => (
                                                            <button
                                                                key={st.id}
                                                                onClick={() => !isPastDate && updateParameterStatus(sIdx, param.id, st.id)}
                                                                disabled={isPastDate}
                                                                className={`flex-1 text-[8px] font-bold py-1 border ${paramStatus === st.id ? `${st.border} ${st.color} bg-current/10` : 'border-current/10 opacity-30 hover:opacity-100'} transition-all ${isPastDate ? 'cursor-default' : ''}`}
                                                            >
                                                                {st.label}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        {/* Add parameter button — locked for past dates */}
                                        {!isPastDate && (
                                            addingParamToSlot === sIdx ? (
                                                <div className="p-4 border border-current/20 space-y-4 animate-in slide-in-from-top-2" style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                                                    <input
                                                        autoFocus
                                                        type="text"
                                                        value={paramInputText}
                                                        onChange={(e) => setParamInputText(e.target.value)}
                                                        placeholder="NOM_DU_PARAMÈTRE..."
                                                        className="w-full border border-current/30 p-2 text-xs focus:outline-none focus:border-current"
                                                        style={{ backgroundColor: 'var(--theme-bg-input)' }}
                                                    />
                                                    <div className="flex gap-2">
                                                        {['HOUR', 'DAY', 'WEEK', 'ALWAYS'].map(scope => (
                                                            <button
                                                                key={scope}
                                                                onClick={() => addParameter(sIdx, paramInputText, scope)}
                                                                className="flex-1 text-[8px] font-bold py-2 border border-current/30 hover:bg-current/10 transition-all"
                                                            >
                                                                {scope}
                                                            </button>
                                                        ))}
                                                    </div>
                                                    <button onClick={() => setAddingParamToSlot(null)} className="w-full text-[8px] font-bold py-1 opacity-40 hover:opacity-100">ANNULER</button>
                                                </div>
                                            ) : (
                                                <button onClick={() => setAddingParamToSlot(sIdx)} className="w-full py-3 border border-dashed border-current/20 text-[10px] font-bold tracking-widest opacity-30 hover:opacity-100 hover:bg-current/5 transition-all">
                                                    [+ PARAMÈTRE]
                                                </button>
                                            )
                                        )}
                                    </div>
                                </div>

                                {/* OBJECTIVES */}
                                <div className="space-y-4">
                                    <div className="text-[10px] font-bold tracking-[0.3em] opacity-30 mb-4 flex items-center gap-2 uppercase">
                                        <Target size={12} /> OBJECTIFS_DE_MISSION
                                    </div>
                                    <div className="grid grid-cols-1 gap-3">
                                        {(slot.objectives || []).map((obj) => {
                                            const statusInfo = STATUSES.find(s => s.id === obj.status) || STATUSES[0];
                                            const isFocused = stasisFocus?.type === 'obj' && stasisFocus?.id === obj.id;
                                            return (
                                                <div
                                                    key={obj.id}
                                                    onClick={() => isStasisActive && setStasisFocus({ type: 'obj', id: obj.id })}
                                                    className={`flex flex-col p-3 border ${statusInfo.border} transition-all group ${isFocused ? 'stasis-focus' : ''}`}
                                                    style={{ backgroundColor: 'var(--theme-bg-card)' }}
                                                >
                                                    <div className="flex items-center justify-between mb-3">
                                                        <div className="flex items-center gap-4">
                                                            <div className={`w-3 h-3 ${statusInfo.glow.split(' ')[1] || 'bg-ishimura-gray'}`}></div>
                                                            <span className={`text-sm font-bold tracking-wide ${statusInfo.color} ${statusInfo.glow.split(' ')[0]}`}>{obj.text}</span>
                                                        </div>
                                                        {!isPastDate && (
                                                            <button onClick={() => deleteObjective(sIdx, obj.id)} className="opacity-0 group-hover:opacity-100 text-ishimura-red/60 hover:text-ishimura-red"><Trash2 size={14} /></button>
                                                        )}
                                                    </div>
                                                    <div className="flex gap-1">
                                                        {STATUSES.map(st => (
                                                            <button
                                                                key={st.id}
                                                                onClick={() => !isPastDate && setObjectiveStatus(sIdx, obj.id, st.id)}
                                                                disabled={isPastDate}
                                                                className={`flex-1 text-[8px] font-bold py-1 border ${obj.status === st.id ? `${st.border} ${st.color} bg-current/10` : 'border-current/10 opacity-30 hover:opacity-100'} transition-all ${isPastDate ? 'cursor-default' : ''}`}
                                                            >
                                                                {st.label}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        {/* Objective input — hidden for past dates */}
                                        {!isPastDate && (
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    placeholder="AJOUTER_OBJECTIF ..."
                                                    className="w-full border border-current/30 p-4 text-xs font-bold tracking-widest focus:outline-none focus:border-current placeholder:opacity-20"
                                                    style={{ backgroundColor: 'var(--theme-bg-input)' }}
                                                    onKeyDown={(e) => { if (e.key === 'Enter') { addObjective(sIdx, e.target.value); e.target.value = ''; } }}
                                                />
                                                <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-20"><Plus size={16} /></div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Written Log */}
            <div className="industrial-border p-6 mt-12 bg-ishimura-amber/5">
                <h3 className="text-sm font-bold tracking-[0.3em] mb-4 flex items-center gap-2">
                    <MessageSquare size={16} /> LOG_ÉCRIT : RAPPORT_POST_MISSION
                </h3>
                <textarea
                    className="w-full border border-current/20 p-4 text-xs focus:outline-none focus:border-current min-h-[150px] placeholder:text-current/10 font-mono"
                    style={{ backgroundColor: 'var(--theme-bg-input)' }}
                    placeholder="ENREGISTREZ_VOS_RÉFLEXIONS_SUR_LA_PERFORMANCE_DU_JOUR..."
                    value={todayData.writtenLog}
                    onChange={(e) => updateTodayData({ ...todayData, writtenLog: e.target.value })}
                    disabled={isPastDate}
                    readOnly={isPastDate}
                />
            </div>

            {/* Closure Section */}
            {dateKey === formatDate(new Date()) && (
                <div className="mt-12 flex flex-col items-center gap-4">
                    <div className="text-[10px] font-bold tracking-[0.3em] opacity-40 uppercase">CLÔTURE_DE_LA_MISSION</div>
                    <button
                        onClick={closeDayManually}
                        disabled={!canCloseDay}
                        className={`w-full py-6 industrial-border flex items-center justify-center gap-4 transition-all ${canCloseDay ? 'bg-ishimura-red/20 border-ishimura-red text-ishimura-red hover:bg-ishimura-red/30 glow-red' : 'opacity-20 cursor-not-allowed'}`}
                    >
                        <Shield size={24} />
                        <span className="text-xl font-bold tracking-[0.4em]">CLÔTURER_LA_JOURNÉE</span>
                    </button>
                    {!canCloseDay && (
                        <div className="text-[10px] opacity-30 italic">
                            DISPONIBLE_APRÈS_LE_DERNIER_CRÉNEAU_ENREGISTRÉ ({lastSlotTime})
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default DailyLogView;
