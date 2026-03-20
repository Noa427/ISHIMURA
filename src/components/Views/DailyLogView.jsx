import React from 'react';
import {
    ChevronLeft, ChevronRight, Plus, CheckCircle2, Trash2, Frown, Meh, Smile, MessageSquare, Shield
} from 'lucide-react';

const DailyLogView = ({
    dateKey, isPastDate, currentDate, setCurrentDate, todayData, updateTodayData,
    addSlot, closeLog, closeDayManually, canCloseDay, lastSlotTime,
    updateMood, updateParameterStatus, deleteParameter, setObjectiveStatus, deleteObjective,
    addObjective, addingParamToSlot, setAddingParamToSlot, paramInputText, setParamInputText, addParameter,
    STATUSES, data, currentWeek, totalInstability
}) => {
    return (
        <div className="p-8 space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-4">
                    <button onClick={() => setCurrentDate(new Date(currentDate.setDate(currentDate.getDate() - 1)))} className="p-2 hover:bg-current/10">
                        <ChevronLeft size={20} />
                    </button>
                    <div className="text-xl font-bold tracking-widest">
                        {dateKey} {isPastDate && <span className="text-[10px] opacity-40 ml-2 border border-current/30 px-1">LOG_ARCHIVÉ</span>}
                    </div>
                    <button onClick={() => setCurrentDate(new Date(currentDate.setDate(currentDate.getDate() + 1)))} className="p-2 hover:bg-current/10">
                        <ChevronRight size={20} />
                    </button>
                </div>
                {!isPastDate && (
                    <div className="flex gap-2">
                        <button onClick={addSlot} className="flex items-center gap-2 px-4 py-2 border border-current/30 hover:bg-current/10 text-xs font-bold tracking-widest transition-all">
                            <Plus size={14} /> AJOUTER_CRÉNEAU_HORAIRE
                        </button>
                        <button onClick={closeLog} className="flex items-center gap-2 px-4 py-2 border border-ishimura-green/30 text-ishimura-green hover:bg-ishimura-green/10 text-xs font-bold tracking-widest transition-all glow-green">
                            <CheckCircle2 size={14} /> CLÔTURER_LOG_&_SYNCHRONISATION
                        </button>
                    </div>
                )}
            </div>

            <div className="space-y-8">
                {todayData.slots.map((slot, sIdx) => (
                    <div key={sIdx} className="industrial-border p-6">
                        <div className="flex justify-between items-center mb-4 border-b border-current/10 pb-2">
                            <div className="flex items-center gap-6">
                                <div className="text-2xl font-bold tracking-tighter italic">{slot.time}</div>
                                <div className="flex gap-2">
                                    <button onClick={() => updateMood(sIdx, 'sad')} className={`p-1 transition-all ${slot.mood === 'sad' ? 'text-ishimura-red scale-125' : 'opacity-20 hover:opacity-50'}`}><Frown size={18} /></button>
                                    <button onClick={() => updateMood(sIdx, 'neutral')} className={`p-1 transition-all ${slot.mood === 'neutral' ? 'text-ishimura-amber scale-125' : 'opacity-20 hover:opacity-50'}`}><Meh size={18} /></button>
                                    <button onClick={() => updateMood(sIdx, 'happy')} className={`p-1 transition-all ${slot.mood === 'happy' ? 'text-ishimura-green scale-125' : 'opacity-20 hover:opacity-50'}`}><Smile size={18} /></button>
                                </div>
                            </div>
                            {!isPastDate && (
                                <button onClick={() => updateTodayData({ ...todayData, slots: todayData.slots.filter((_, i) => i !== sIdx) })} className="text-ishimura-red/40 hover:text-ishimura-red transition-colors">
                                    <Trash2 size={14} />
                                </button>
                            )}
                        </div>
                        <div className="space-y-4 mb-6">
                            {/* Scoped Parameters */}
                            {(data.settings.globalParameters || []).filter(p => {
                                if (p.scope === 'ALWAYS') return true;
                                if (p.scope === 'WEEK' && p.week === currentWeek) return true;
                                if (p.scope === 'DAY' && p.date === dateKey) return true;
                                if (p.scope === 'HOUR' && p.date === dateKey && p.time === slot.time) return true;
                                return false;
                            }).map(param => {
                                const paramStatus = slot.parameterStatuses?.[param.id] || 'TODO';
                                const statusInfo = STATUSES.find(s => s.id === paramStatus) || STATUSES[0];
                                return (
                                    <div key={param.id} className={`flex flex-col p-3 border-2 ${statusInfo.border} bg-ishimura-amber/5 transition-all group relative overflow-hidden`}>
                                        <div className="absolute top-0 left-0 text-[6px] font-bold bg-current text-black px-1 tracking-tighter opacity-50">{param.scope === 'HOUR' ? 'HEURE' : param.scope === 'DAY' ? 'JOURNÉE' : param.scope === 'WEEK' ? 'SEMAINE' : 'TOUJOURS'}</div>
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-3 h-3 ${statusInfo.glow.split(' ')[1] || 'bg-ishimura-gray'}`}></div>
                                                <span className={`text-sm font-bold tracking-wide ${statusInfo.color} ${statusInfo.glow.split(' ')[0]}`}>{param.text}</span>
                                            </div>
                                            {!isPastDate && <button onClick={(e) => { e.stopPropagation(); deleteParameter(param.id); }} className="opacity-0 group-hover:opacity-100 text-ishimura-red/60 hover:text-ishimura-red"><Trash2 size={14} /></button>}
                                        </div>
                                        <div className="flex gap-2">
                                            {STATUSES.filter(s => s.id !== 'PROCESS').map(s => (
                                                <button
                                                    key={s.id}
                                                    onClick={() => updateParameterStatus(sIdx, param.id, s.id)}
                                                    disabled={isPastDate}
                                                    className={`flex-1 py-1 text-[8px] font-bold tracking-widest border transition-all ${paramStatus === s.id ? `${s.color} ${s.border} ${s.glow}` : 'border-current/10 opacity-30 hover:opacity-100'}`}
                                                >
                                                    {s.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}

                            {/* Regular Objectives */}
                            {(slot.objectives || []).length === 0 && isPastDate && <div className="text-[10px] opacity-20 italic py-2">AUCUNE_DONNÉE_ENREGISTRÉE_POUR_CE_CRÉNEAU</div>}
                            {(slot.objectives || []).map((obj) => {
                                const statusInfo = STATUSES.find(s => s.id === obj.status) || STATUSES[0];
                                return (
                                    <div key={obj.id} className={`flex flex-col p-3 border ${statusInfo.border} bg-black/40 transition-all group`}>
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-3 h-3 ${statusInfo.glow.split(' ')[1] || 'bg-ishimura-gray'}`}></div>
                                                <span className={`text-sm font-bold tracking-wide ${statusInfo.color} ${statusInfo.glow.split(' ')[0]}`}>{obj.text}</span>
                                            </div>
                                            {!isPastDate && <button onClick={(e) => { e.stopPropagation(); deleteObjective(sIdx, obj.id); }} className="opacity-0 group-hover:opacity-100 text-ishimura-red/60 hover:text-ishimura-red"><Trash2 size={14} /></button>}
                                        </div>
                                        <div className="flex gap-2">
                                            {STATUSES.map(s => (
                                                <button
                                                    key={s.id}
                                                    onClick={() => setObjectiveStatus(sIdx, obj.id, s.id)}
                                                    disabled={isPastDate}
                                                    className={`flex-1 py-1 text-[8px] font-bold tracking-widest border transition-all ${obj.status === s.id ? `${s.color} ${s.border} ${s.glow}` : 'border-current/10 opacity-30 hover:opacity-100'}`}
                                                >
                                                    {s.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        {!isPastDate && (
                            <div className="space-y-4">
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setAddingParamToSlot(addingParamToSlot === sIdx ? null : sIdx)}
                                        className={`px-4 py-2 border ${addingParamToSlot === sIdx ? 'bg-current text-black' : 'border-current/30 text-current/60'} text-[10px] font-bold tracking-widest transition-all hover:bg-current/10`}
                                    >
                                        {addingParamToSlot === sIdx ? '[ANNULER]' : '[+ PARAMÈTRE]'}
                                    </button>
                                    <input
                                        type="text"
                                        placeholder="AJOUTER_OBJECTIF..."
                                        className="bg-transparent border border-current/20 text-xs p-2 flex-1 focus:outline-none focus:border-current placeholder:text-current/20"
                                        onKeyDown={(e) => { if (e.key === 'Enter') { addObjective(sIdx, e.target.value); e.target.value = ''; } }}
                                    />
                                </div>

                                {addingParamToSlot === sIdx && (
                                    <div className="p-4 bg-current/5 border border-current/20 space-y-4 animate-in slide-in-from-top-2">
                                        <input
                                            autoFocus
                                            type="text"
                                            placeholder="NOM_DU_PARAMÈTRE..."
                                            className="w-full bg-black/40 border border-current/20 text-xs p-3 focus:outline-none focus:border-current placeholder:text-current/20"
                                            value={paramInputText}
                                            onChange={(e) => setParamInputText(e.target.value)}
                                        />
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                            {['HOUR', 'DAY', 'WEEK', 'ALWAYS'].map(scope => (
                                                <button
                                                    key={scope}
                                                    onClick={() => addParameter(sIdx, paramInputText, scope)}
                                                    className="px-2 py-2 border border-current/20 hover:bg-current/20 text-[8px] font-bold tracking-widest transition-all"
                                                >
                                                    {scope === 'HOUR' ? 'HEURE' : scope === 'DAY' ? 'JOURNÉE' : scope === 'WEEK' ? 'SEMAINE' : 'TOUJOURS'}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {/* Written Log Section */}
            <div className="industrial-border p-6 mt-12 bg-ishimura-amber/5">
                <h3 className="text-sm font-bold tracking-[0.3em] mb-4 flex items-center gap-2">
                    <MessageSquare size={16} /> LOG_ÉCRIT : RAPPORT_POST_MISSION
                </h3>
                <textarea
                    className="w-full bg-black/30 border border-current/20 p-4 text-xs focus:outline-none focus:border-current min-h-[150px] placeholder:text-current/10 font-mono"
                    placeholder="ENREGISTREZ_VOS_RÉFLEXIONS_SUR_LA_PERFORMANCE_DU_JOUR..."
                    value={todayData.writtenLog}
                    onChange={(e) => updateTodayData({ ...todayData, writtenLog: e.target.value })}
                    disabled={isPastDate}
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

// Helper for date formatting inside component if needed, but passed as prop here.
const formatDate = (date) => date.toISOString().split('T')[0];

export default DailyLogView;
