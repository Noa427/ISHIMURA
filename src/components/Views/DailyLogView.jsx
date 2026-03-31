import React, { useState, useRef, useEffect } from 'react';

import {
    Plus, Trash2, Activity, Layers, CheckCircle2,
    Target, Frown, Meh, Smile, Shield, ChevronLeft, ChevronRight, MessageSquare, Lock, Edit2
} from 'lucide-react';
import { isHabitActive } from '../../utils/calculations';
import { usePomodoro } from '../../contexts/PomodoroContext';

const DailyLogView = ({
    dateKey, isPastDate, currentDate, setCurrentDate,
    todayData, updateTodayData, addSlot, closeLog, closeDayManually,
    canCloseDay, lastSlotTime, updateMood, updateParameterStatus,
    deleteParameter, setObjectiveStatus, deleteObjective, addObjective,
    addingParamToSlot, setAddingParamToSlot, paramInputText, setParamInputText,
    addParameter, STATUSES, data, currentWeek, totalInstability, updateSlotImportance,
    stasisFocus, setStasisFocus, projects, setData,
    editSlot, updateParameter
}) => {
    const { status: pomodoroStatus } = usePomodoro();
    const isStasisActive = pomodoroStatus === 'running';
    const [localLog, setLocalLog] = useState(todayData.writtenLog || '');

    // Sync localLog with todayData.writtenLog when dateKey changes
    useEffect(() => {
        setLocalLog(todayData.writtenLog || '');
    }, [dateKey]);


    const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
    const [isDeleteSlotModalOpen, setIsDeleteSlotModalOpen] = useState(false);
    const slotToDeleteRef = useRef(null);
    const [selectedSlotForProject, setSelectedSlotForProject] = useState(null);
    const [editingParameterId, setEditingParameterId] = useState(null);
    const [editingObjectiveId, setEditingObjectiveId] = useState(null);
    const [localObjectiveText, setLocalObjectiveText] = useState('');

    const [paramHours, setParamHours] = useState([]);
    const [paramDays, setParamDays] = useState([]);
    const [paramRecurrence, setParamRecurrence] = useState('ALWAYS');
    const IMPORTANCES = [
        { id: 'STANDARD', label: 'PROTOCOLE_NORMAL', color: 'border-ishimura-gray/60', textColor: 'text-ishimura-gray' },
        { id: 'INFESTATION', label: 'ALERTE_MENACE', color: 'border-ishimura-cyan', textColor: 'text-ishimura-cyan' },
        { id: 'CONVERGENCE', label: 'CRITIQUE_MAJEUR', color: 'border-ishimura-red', textColor: 'text-ishimura-red' },
    ];

    const formatDate = (date) => date.toISOString().split('T')[0];

    const isSlotActive = (slot, date) => {
        const slotHour = typeof slot.time === 'number' ? slot.time : parseInt(slot.time.split(':')[0]);
        return isHabitActive(slot, date, slotHour);
    };

    return (
        <div className={`p-4 md:p-8 space-y-6 animate-in slide-in-from-bottom-4 duration-500 ${isPastDate ? 'opacity-50' : ''}`}>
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
                        <div className="text-[10px] font-bold tracking-[0.4em] opacity-30 uppercase">JOURNAL_OPÉRATIONNEL_ACTIF</div>
                    )}
                </div>
                {!isPastDate && (
                    <div className="flex gap-4">
                        <button onClick={addSlot} className="flex items-center gap-2 px-4 py-2 border border-current/30 hover:bg-current/10 transition-all text-[10px] font-bold tracking-widest">
                            <Plus size={14} /> AJOUTER_CRÉNEAU
                        </button>
                    </div>
                )}
            </div>

            <div className="space-y-8">
                {todayData.slots.filter(slot => isSlotActive(slot, dateKey)).map((slot, sIdx) => {
                    const importance = IMPORTANCES.find(i => i.id === (slot.importance || 'STANDARD')) || IMPORTANCES[0];
                    return (
                        <div key={slot.time} className={`industrial-border p-6 border-l-4 ${importance.color} relative`}>
                            {/* Slot header */}
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 border-b border-current/10 pb-4 gap-4">
                                <div className="flex flex-wrap items-center gap-4 sm:gap-8">
                                    <div className="flex items-center gap-3">
                                        <div className="text-3xl font-bold tracking-tighter italic">{slot.time}</div>
                                        {!isPastDate && (
                                            <button
                                                onClick={() => editSlot(slot)}
                                                className="p-2 text-current/40 hover:text-current transition-all"
                                            >
                                                <Edit2 size={14} />
                                            </button>
                                        )}
                                    </div>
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
                                        <button
                                            onClick={() => {
                                                slotToDeleteRef.current = slot;
                                                setIsDeleteSlotModalOpen(true);
                                            }}
                                            className="text-ishimura-red/40 hover:text-ishimura-red transition-colors"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                {/* PARAMETERS */}
                                <div className="space-y-4">
                                    <div className="text-[10px] font-bold tracking-[0.3em] opacity-30 mb-4 flex items-center gap-2 uppercase">
                                        <Activity size={12} /> INDICATEURS_SYSTÈME
                                    </div>
                                    <div className="grid grid-cols-1 gap-3">
                                        {(data.settings.globalParameters || []).map(param => {
                                            const paramStatus = slot.parameterStatuses?.[param.id] || 'TODO';
                                            const statusInfo = STATUSES.find(s => s.id === paramStatus) || STATUSES[0];
                                            const isFocused = stasisFocus?.type === 'param' && stasisFocus?.id === param.id;

                                            const slotHour = parseInt(slot.time.split(':')[0]);
                                            if (!isHabitActive(param, dateKey, slotHour)) return null;

                                            return (
                                                <div
                                                    key={param.id}
                                                    onClick={() => isStasisActive && setStasisFocus({ type: 'param', id: param.id })}
                                                    className={`flex flex-col p-3 border-2 ${statusInfo.border} transition-all group relative overflow-hidden ${isFocused ? 'stasis-focus' : ''}`}
                                                    style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                                                    <div className="flex items-center justify-between mb-3">
                                                        <div className="flex items-center gap-4">
                                                            <div className={`w-3 h-3 ${statusInfo.glow.split(' ')[1] || 'bg-ishimura-gray'}`}></div>
                                                            <div className="flex flex-col">
                                                                <span className="text-[8px] font-bold opacity-50 tracking-tighter uppercase">{param.scope === 'HOUR' ? 'HEURE' : param.scope === 'DAY' ? 'JOURNÉE' : param.scope === 'WEEK' ? 'SEMAINE' : 'TOUJOURS'}</span>
                                                                <span className={`text-sm font-bold tracking-wide ${statusInfo.color} ${statusInfo.glow.split(' ')[0]}`}>{param.text}</span>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            {!isPastDate && (
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setEditingParameterId(param.id);
                                                                        setParamInputText(param.text);
                                                                        setParamHours(param.hours || []);
                                                                        setParamDays(param.days || []);
                                                                        setParamRecurrence(param.recurrence || 'ALWAYS');
                                                                        setAddingParamToSlot(sIdx);
                                                                    }}
                                                                    className="opacity-0 group-hover:opacity-100 text-current/40 hover:text-current transition-all"
                                                                >
                                                                    <Edit2 size={14} />
                                                                </button>
                                                            )}
                                                            {!isPastDate && <button onClick={(e) => { e.stopPropagation(); deleteParameter(param.id); }} className="opacity-0 group-hover:opacity-100 text-ishimura-red/60 hover:text-ishimura-red"><Trash2 size={14} /></button>}
                                                        </div>
                                                    </div>
                                                    <div className="flex flex-wrap gap-2 md:gap-1">
                                                        {STATUSES.filter(s => s.id !== 'TODO' && s.id !== 'PROCESS').map(st => (
                                                            <button
                                                                key={st.id}
                                                                onClick={() => !isPastDate && updateParameterStatus(sIdx, param.id, st.id)}
                                                                disabled={isPastDate}
                                                                className={`flex-1 text-[10px] md:text-[8px] font-bold py-2 md:py-1 border ${paramStatus === st.id ? `${st.border} ${st.color} bg-current/10` : 'border-current/10 opacity-30 hover:opacity-100'} transition-all ${isPastDate ? 'cursor-default' : ''}`}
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
                                            <button onClick={() => {
                                                setEditingParameterId(null);
                                                setParamInputText('');
                                                setParamHours([]);
                                                setParamDays([]);
                                                setParamRecurrence('ALWAYS');
                                                setAddingParamToSlot(sIdx);
                                            }} className="w-full py-3 border border-dashed border-current/20 text-[10px] font-bold tracking-widest opacity-30 hover:opacity-100 hover:bg-current/5 transition-all">
                                                [+ PARAMÈTRE]
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* OBJECTIVES */}
                                <div className="space-y-4">
                                    <div className="text-[10px] font-bold tracking-[0.3em] opacity-30 mb-4 flex items-center justify-between uppercase">
                                        <div className="flex items-center gap-2"><Target size={12} /> OBJECTIFS_OPÉRATIONNELS</div>
                                        {!isPastDate && (
                                            <button
                                                onClick={() => { setSelectedSlotForProject(sIdx); setIsProjectModalOpen(true); }}
                                                className="text-[8px] border border-current/30 px-2 py-1 hover:bg-current/10 transition-all"
                                            >
                                                + DEPUIS_PROJET
                                            </button>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-1 gap-3">
                                        {(slot.objectives || []).map((obj) => {
                                            const statusInfo = STATUSES.find(s => s.id === obj.status) || STATUSES[0];
                                            const isFocused = stasisFocus?.type === 'obj' && stasisFocus?.id === obj.id;
                                            const isEditing = editingObjectiveId === obj.id;

                                            return (
                                                <div
                                                    key={obj.id}
                                                    onClick={() => isStasisActive && setStasisFocus({ type: 'obj', id: obj.id })}
                                                    className={`flex flex-col p-3 border ${statusInfo.border} transition-all group ${isFocused ? 'stasis-focus' : ''}`}
                                                    style={{ backgroundColor: 'var(--theme-bg-card)' }}
                                                >
                                                    <div className="flex items-center justify-between mb-3">
                                                        <div className="flex items-center gap-4 flex-1">
                                                            <div className={`w-3 h-3 ${statusInfo.glow.split(' ')[1] || 'bg-ishimura-gray'}`}></div>
                                                            <div className="flex flex-col flex-1">
                                                                {obj.projectName && (
                                                                    <div className="flex items-center gap-1 mb-1">
                                                                        <span className="text-[7px] font-bold px-1 py-0.5 border border-current/20 opacity-40 uppercase tracking-tighter">
                                                                            {obj.projectName}
                                                                        </span>
                                                                    </div>
                                                                )}
                                                                {isEditing ? (
                                                                    <input
                                                                        autoFocus
                                                                        type="text"
                                                                        className="w-full bg-transparent border-b border-current/30 text-sm font-bold tracking-wide focus:outline-none focus:border-current"
                                                                        value={localObjectiveText}
                                                                        onChange={(e) => setLocalObjectiveText(e.target.value)}
                                                                        onBlur={() => {
                                                                            if (localObjectiveText.trim()) {
                                                                                const newObjectives = slot.objectives.map(o =>
                                                                                    o.id === obj.id ? { ...o, text: localObjectiveText.toUpperCase() } : o
                                                                                );
                                                                                const newSlots = todayData.slots.map((s, idx) =>
                                                                                    idx === sIdx ? { ...s, objectives: newObjectives } : s
                                                                                );
                                                                                updateTodayData({ ...todayData, slots: newSlots });
                                                                            }
                                                                            setEditingObjectiveId(null);
                                                                        }}
                                                                        onKeyDown={(e) => {
                                                                            if (e.key === 'Enter') {
                                                                                e.target.blur();
                                                                            }
                                                                        }}
                                                                    />
                                                                ) : (
                                                                    <span className={`text-sm font-bold tracking-wide ${statusInfo.color} ${statusInfo.glow.split(' ')[0]}`}>{obj.text}</span>
                                                                )}
                                                            </div>
                                                        </div>
                                                        {!isPastDate && (
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    onClick={() => {
                                                                        setEditingObjectiveId(obj.id);
                                                                        setLocalObjectiveText(obj.text);
                                                                    }}
                                                                    className="opacity-0 group-hover:opacity-100 text-current/40 hover:text-current transition-all"
                                                                >
                                                                    <Edit2 size={14} />
                                                                </button>
                                                                <button onClick={() => deleteObjective(sIdx, obj.id)} className="opacity-0 group-hover:opacity-100 text-ishimura-red/60 hover:text-ishimura-red"><Trash2 size={14} /></button>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="flex flex-wrap gap-2 md:gap-1">
                                                        {STATUSES.map(st => (
                                                            <button
                                                                key={st.id}
                                                                onClick={() => !isPastDate && setObjectiveStatus(sIdx, obj.id, st.id)}
                                                                disabled={isPastDate}
                                                                className={`flex-1 text-[10px] md:text-[8px] font-bold py-2 md:py-1 border ${obj.status === st.id ? `${st.border} ${st.color} bg-current/10` : 'border-current/10 opacity-30 hover:opacity-100'} transition-all ${isPastDate ? 'cursor-default' : ''}`}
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
                                                    id={`obj-input-${sIdx}`}
                                                    type="text"
                                                    placeholder="AJOUTER_OBJECTIF ..."
                                                    className="w-full border border-current/30 p-4 text-xs font-bold tracking-widest focus:outline-none focus:border-current placeholder:opacity-20"
                                                    style={{ backgroundColor: 'var(--theme-bg-input)' }}
                                                    onKeyDown={(e) => { if (e.key === 'Enter') { addObjective(sIdx, e.target.value); e.target.value = ''; } }}
                                                />
                                                <div
                                                    className="absolute right-4 top-1/2 -translate-y-1/2 opacity-20 hover:opacity-100 cursor-pointer transition-all"
                                                    onClick={() => {
                                                        const input = document.getElementById(`obj-input-${sIdx}`);
                                                        if (input && input.value.trim()) {
                                                            addObjective(sIdx, input.value);
                                                            input.value = '';
                                                        }
                                                    }}
                                                >
                                                    <Plus size={16} />
                                                </div>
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
                    <MessageSquare size={16} /> RAPPORT_ÉCRIT : RAPPORT_POST_OPÉRATION
                </h3>
                <textarea
                    className="w-full border border-current/20 p-4 text-xs focus:outline-none focus:border-current min-h-[150px] placeholder:text-current/10 font-mono"
                    style={{ backgroundColor: 'var(--theme-bg-input)' }}
                    placeholder="ENREGISTREZ_VOS_RÉFLEXIONS_SUR_LA_PERFORMANCE_DU_JOUR..."
                    value={localLog}
                    onChange={(e) => setLocalLog(e.target.value)}
                    onBlur={() => updateTodayData({ ...todayData, writtenLog: localLog })}
                    disabled={isPastDate}
                    readOnly={isPastDate}
                />

            </div>

            {/* Delete Slot Confirmation Modal */}
            {isDeleteSlotModalOpen && (
                <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                    <div className="bg-ishimura-gray/10 border border-current p-8 max-w-md w-[95%] md:w-full">
                        <h2 className="text-xl font-bold mb-4 uppercase">CONFIRMATION_DE_SUPPRESSION</h2>
                        <p className="text-sm mb-6">SUPPRIMER_CE_CRÉNEAU_POUR:</p>

                        <div className="grid grid-cols-1 gap-3 mb-6">
                            <button
                                onClick={() => {
                                    const slotToDelete = slotToDeleteRef.current;
                                    updateTodayData({
                                        ...todayData,
                                        slots: todayData.slots.filter(s => s.time !== slotToDelete.time)
                                    });
                                    setIsDeleteSlotModalOpen(false);
                                }}
                                className="w-full py-3 border border-current/20 text-sm font-bold tracking-widest hover:bg-current/10 transition-all"
                            >
                                CETTE_JOURNÉE_UNIQUEMENT
                            </button>
                            <button
                                onClick={() => {
                                    const slotToDelete = slotToDeleteRef.current;

                                    setData(prev => {
                                        // 1. Suppression dans l'historique (jours non validés)
                                        const updatedHistory = { ...prev.history };
                                        Object.keys(updatedHistory).forEach(date => {
                                            if (!updatedHistory[date].validated) {
                                                updatedHistory[date] = {
                                                    ...updatedHistory[date],
                                                    slots: updatedHistory[date].slots.filter(s => s.time !== slotToDelete.time)
                                                };
                                            }
                                        });

                                        // 2. Suppression dans les réglages par défaut
                                        const updatedSettings = {
                                            ...prev.settings,
                                            defaultSlots: prev.settings.defaultSlots.filter(s => s.time !== slotToDelete.time)
                                        };

                                        return {
                                            ...prev,
                                            history: updatedHistory,
                                            settings: updatedSettings
                                        };
                                    });

                                    setIsDeleteSlotModalOpen(false);
                                }}
                                className="w-full py-3 border border-ishimura-red/30 text-ishimura-red text-sm font-bold tracking-widest hover:bg-ishimura-red/10 transition-all"
                            >
                                TOUS_LES_JOURS_NON_VALIDÉS
                            </button>
                        </div>

                        <button
                            onClick={() => setIsDeleteSlotModalOpen(false)}
                            className="w-full py-2 border border-current/40 text-[10px] font-bold"
                        >
                            ANNULER
                        </button>
                    </div>
                </div>
            )}

            {/* Project Steps Modal - Placeholder for now, will be created next */}
            {/* Project Steps Modal - Redesigned */}
            {isProjectModalOpen && (() => {
                const activeSkin = data?.settings?.activeSkin || 'cyan';
                const skinColor = activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber';
                const skinBorder = activeSkin === 'cyan' ? 'border-ishimura-cyan' : 'border-ishimura-amber';
                const skinBg = activeSkin === 'cyan' ? 'bg-ishimura-cyan' : 'bg-ishimura-amber';
                const skinGlow = activeSkin === 'cyan' ? 'glow-cyan' : 'glow-amber';
                const skinShadow = activeSkin === 'cyan' ? 'shadow-neon-cyan' : 'shadow-neon-amber';
                const skinBgMuted = activeSkin === 'cyan' ? 'bg-ishimura-cyan/10' : 'bg-ishimura-amber/10';
                const skinBorderMuted = activeSkin === 'cyan' ? 'border-ishimura-cyan/20' : 'border-ishimura-amber/20';

                return (
                    <div className="fixed inset-0 z-[2000] flex items-center justify-center backdrop-blur-xl p-4 animate-in fade-in duration-500" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}>
                        <div className={`industrial-border ${skinBorderMuted} p-6 max-w-2xl w-[95%] md:w-full max-h-[90vh] overflow-y-auto space-y-6 relative shadow-[0_0_50px_rgba(0,255,255,0.1)] custom-scrollbar`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                            {/* Header */}
                            <div className={`flex items-center gap-3 border-b ${skinBorderMuted} pb-4`}>
                                <div className={`p-2 border ${skinBorder} ${skinBgMuted} ${skinShadow}`}>
                                    <Layers size={18} className={skinColor} />
                                </div>
                                <div>
                                    <h2 className={`text-lg font-bold tracking-[0.3em] ${skinColor} uppercase ${skinGlow}`}>SÉLECTIONNER_ÉTAPES_PROJET</h2>
                                    <div className="text-[7px] opacity-40 tracking-[0.1em] mt-0.5 uppercase">SÉLECTION_D_OBJECTIFS_OPÉRATIONNELS</div>
                                </div>
                            </div>

                            <div className="space-y-8 mb-6">
                                {projects.filter(p => p.status === 'active').map(project => {
                                    const steps = [...(project.mainObjectives || []), ...(project.primarySteps || []), ...(project.secondarySteps || [])]
                                        .filter(s => s.status !== 'done' && s.status !== 'DONE');

                                    if (steps.length === 0) return null;

                                    return (
                                        <div key={project.id} className="space-y-3">
                                            <div className="flex items-center gap-3">
                                                <div className="w-1 h-4" style={{ backgroundColor: project.color }}></div>
                                                <div className="text-[10px] font-bold tracking-[0.2em] uppercase opacity-60" style={{ color: project.color }}>
                                                    {project.name}
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-1 gap-2">
                                                {steps.map(step => (
                                                    <button
                                                        key={step.id}
                                                        onClick={() => {
                                                            addObjective(selectedSlotForProject, step.text, project.importance, 'project', project.id, project.name);
                                                            setIsProjectModalOpen(false);
                                                        }}

                                                        className="group w-full text-left p-4 border border-current/10 hover:border-current/30 hover:bg-current/5 transition-all flex justify-between items-center relative overflow-hidden"
                                                        style={{ backgroundColor: 'var(--theme-bg-input)' }}
                                                    >
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-2 h-2 rounded-full border border-current/30 group-hover:border-current transition-colors" style={{ borderColor: project.color }}></div>
                                                            <span className="text-xs font-bold tracking-wide opacity-80 group-hover:opacity-100 transition-opacity">{step.text}</span>
                                                        </div>
                                                        <div className="flex items-center gap-3">
                                                            <span className="text-[8px] font-bold opacity-30 tracking-widest uppercase group-hover:opacity-60">{project.importance}</span>
                                                            <Plus size={14} className="opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0" />
                                                        </div>
                                                        {/* Left accent line */}
                                                        <div className="absolute left-0 top-0 bottom-0 w-0.5 opacity-0 group-hover:opacity-100 transition-opacity" style={{ backgroundColor: project.color }}></div>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className={`flex justify-end pt-6 border-t ${skinBorderMuted}`}>
                                <button
                                    onClick={() => setIsProjectModalOpen(false)}
                                    className="px-8 py-3 border border-ishimura-red/30 text-ishimura-red/60 hover:text-ishimura-red hover:bg-ishimura-red/10 text-[9px] font-bold tracking-[0.2em] transition-all uppercase"
                                >
                                    ANNULER
                                </button>
                            </div>

                            {/* Scanline effect */}
                            <div className="absolute inset-0 pointer-events-none opacity-[0.02] scanline-move"></div>
                        </div>
                    </div>
                );
            })()}
            {/* Parameter Modal */}
            {
                addingParamToSlot !== null && (() => {
                    const activeSkin = data?.settings?.activeSkin || 'cyan';
                    const skinColor = activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber';
                    const skinBorder = activeSkin === 'cyan' ? 'border-ishimura-cyan' : 'border-ishimura-amber';
                    const skinBg = activeSkin === 'cyan' ? 'bg-ishimura-cyan' : 'bg-ishimura-amber';
                    const skinGlow = activeSkin === 'cyan' ? 'glow-cyan' : 'glow-amber';
                    const skinShadow = activeSkin === 'cyan' ? 'shadow-neon-cyan' : 'shadow-neon-amber';
                    const skinAccent = activeSkin === 'cyan' ? 'text-ishimura-cyan/60' : 'text-ishimura-amber/60';
                    const skinBgMuted = activeSkin === 'cyan' ? 'bg-ishimura-cyan/10' : 'bg-ishimura-amber/10';
                    const skinBgHover = activeSkin === 'cyan' ? 'bg-ishimura-cyan/20' : 'bg-ishimura-amber/20';
                    const skinBorderMuted = activeSkin === 'cyan' ? 'border-ishimura-cyan/20' : 'border-ishimura-amber/20';
                    const skinBorderInput = activeSkin === 'cyan' ? 'border-ishimura-cyan/30' : 'border-ishimura-amber/30';
                    const skinBgInputHover = activeSkin === 'cyan' ? 'hover:bg-ishimura-cyan/5' : 'hover:bg-ishimura-amber/5';

                    return (
                        <div className="fixed inset-0 z-[2000] flex items-center justify-center backdrop-blur-xl p-4 animate-in fade-in duration-500" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}>
                            <div className={`industrial-border ${skinBorderMuted} p-6 max-w-2xl w-[95%] md:w-full max-h-[90vh] overflow-y-auto space-y-6 relative shadow-[0_0_50px_rgba(0,255,255,0.1)] custom-scrollbar`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                                {/* Background decoration */}
                                <div className={`absolute top-0 right-0 w-48 h-48 ${activeSkin === 'cyan' ? 'bg-ishimura-cyan/5' : 'bg-ishimura-amber/5'} rounded-full blur-3xl -mr-24 -mt-24 pointer-events-none`}></div>

                                <div className={`flex items-center gap-3 border-b ${skinBorderMuted} pb-4`}>
                                    <div className={`p-2 border ${skinBorder} ${skinBgMuted} ${skinShadow}`}>
                                        <Activity size={18} className={skinColor} />
                                    </div>
                                    <div>
                                        <h2 className={`text-lg font-bold tracking-[0.3em] ${skinColor} uppercase ${skinGlow}`}>
                                            {editingParameterId ? 'MODIFIER_INDICATEUR' : 'CONFIGURER_INDICATEUR'}
                                        </h2>
                                        <div className="text-[7px] opacity-40 tracking-[0.1em] mt-0.5 uppercase italic">
                                            {editingParameterId ? 'ATTENTION : TOUTE_MODIFICATION_EST_GLOBALE_ET_AFFECTERA_TOUS_LES_CRÉNEAUX_ACTIFS.' : 'INITIALISATION_PROTOCOLE'}
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className={`text-[9px] font-bold tracking-widest ${skinAccent} uppercase flex items-center gap-2`}>
                                        <Target size={10} /> DÉSIGNATION
                                    </label>
                                    <input
                                        autoFocus
                                        type="text"
                                        value={paramInputText}
                                        onChange={(e) => setParamInputText(e.target.value)}
                                        placeholder="NOM_DE_L_INDICATEUR..."
                                        className={`w-full border-b ${skinBorderInput} p-3 text-xl font-bold ${skinColor} focus:outline-none focus:${skinBorder} focus:${skinBgInputHover} transition-all placeholder:opacity-10 uppercase`}
                                        style={{ backgroundColor: 'var(--theme-bg-input)' }}
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-4">
                                        <label className={`text-[9px] font-bold tracking-widest ${skinAccent} uppercase flex items-center gap-2`}>
                                            <Shield size={10} /> JOURS
                                        </label>
                                        <div className="grid grid-cols-2 gap-2">
                                            {['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'].map((day) => {
                                                const isActive = (paramDays || []).includes(day);
                                                return (
                                                    <button
                                                        key={day}
                                                        onClick={() => {
                                                            const currentDays = paramDays || [];
                                                            const newDays = currentDays.includes(day)
                                                                ? currentDays.filter(d => d !== day)
                                                                : [...currentDays, day];
                                                            setParamDays(newDays);
                                                        }}
                                                        className={`text-[9px] font-bold py-2 border transition-all duration-300 ${isActive ? `${skinBorder} ${skinBgHover} ${skinColor} ${skinShadow}` : 'border-current/10 opacity-30 hover:opacity-100 hover:border-current/30'}`}
                                                    >
                                                        {day.toUpperCase()}
                                                    </button>
                                                );
                                            })}
                                            <button
                                                onClick={() => setParamDays(['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'])}
                                                className={`col-span-2 text-[9px] font-bold py-2 border transition-all ${paramDays?.length === 7 ? `${skinBorder} ${skinBgHover} ${skinColor} ${skinShadow}` : 'border-current/20 opacity-40 hover:opacity-100 hover:bg-current/5'}`}
                                            >
                                                TOUTE_LA_SEMAINE
                                            </button>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <label className={`text-[9px] font-bold tracking-widest ${skinAccent} uppercase flex items-center gap-2`}>
                                            <Layers size={10} /> HEURES
                                        </label>
                                        <div className="grid grid-cols-2 gap-2 max-h-[160px] overflow-y-auto pr-1 custom-scrollbar">
                                            {todayData.slots.map(slot => {
                                                const h = parseInt(slot.time.split(':')[0]);
                                                const isActive = (paramHours || []).includes(h);
                                                return (
                                                    <button
                                                        key={slot.time}
                                                        onClick={() => {
                                                            const currentHours = paramHours || [];
                                                            const newHours = currentHours.includes(h)
                                                                ? currentHours.filter(hour => hour !== h)
                                                                : [...currentHours, h];
                                                            setParamHours(newHours);
                                                        }}
                                                        className={`text-[9px] font-bold py-2 border transition-all duration-300 ${isActive ? `${skinBorder} ${skinBgHover} ${skinColor} ${skinShadow}` : 'border-current/10 opacity-30 hover:opacity-100 hover:border-current/30'}`}
                                                    >
                                                        {slot.time}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <label className={`text-[9px] font-bold tracking-widest ${skinAccent} uppercase flex items-center gap-2`}>
                                        <Activity size={10} /> RÉCURRENCE
                                    </label>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        {[
                                            { id: 'WEEK', label: 'SEMAINE' },
                                            { id: 'MONTH', label: 'MOIS' },
                                            { id: 'ALWAYS', label: 'TOUJOURS' }
                                        ].map(rec => (
                                            <button
                                                key={rec.id}
                                                onClick={() => setParamRecurrence(rec.id)}
                                                className={`p-3 text-[9px] font-bold border transition-all duration-300 ${paramRecurrence === rec.id ? `${skinBorder} ${skinBgHover} ${skinColor} ${skinShadow}` : 'border-current/10 opacity-30 hover:opacity-100 hover:border-current/30'}`}
                                            >
                                                {rec.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className={`flex justify-between items-center pt-6 border-t ${skinBorderMuted}`}>
                                    <button
                                        onClick={() => {
                                            setAddingParamToSlot(null);
                                            setEditingParameterId(null);
                                        }}
                                        className="px-6 py-3 border border-ishimura-red/30 text-ishimura-red/60 hover:text-ishimura-red hover:bg-ishimura-red/10 text-[9px] font-bold tracking-[0.2em] transition-all uppercase"
                                    >
                                        ANNULER
                                    </button>
                                    <button
                                        onClick={() => {
                                            if (editingParameterId) {
                                                updateParameter(editingParameterId, {
                                                    text: paramInputText.toUpperCase(),
                                                    hours: paramHours,
                                                    days: paramDays,
                                                    recurrence: paramRecurrence
                                                });
                                            } else {
                                                addParameter(addingParamToSlot, paramInputText, 'ALWAYS', paramHours, paramDays, paramRecurrence);
                                            }
                                            setAddingParamToSlot(null);
                                            setEditingParameterId(null);
                                            setParamInputText('');
                                            setParamHours([]);
                                            setParamDays([]);
                                            setParamRecurrence('ALWAYS');
                                        }}
                                        className={`px-8 py-3 ${skinBg} text-black font-bold text-[9px] tracking-[0.2em] hover:opacity-80 transition-all ${skinShadow} uppercase flex items-center gap-2`}
                                    >
                                        <CheckCircle2 size={14} /> {editingParameterId ? 'METTRE_À_JOUR' : 'ENREGISTRER'}
                                    </button>
                                </div>

                                {/* Scanline effect */}
                                <div className="absolute inset-0 pointer-events-none opacity-[0.02] scanline-move"></div>
                            </div>
                        </div>
                    );
                })()
            }
        </div>
    );
};

export default DailyLogView;
