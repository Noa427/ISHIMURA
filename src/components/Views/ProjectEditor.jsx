import React, { useState, useRef, useEffect, memo } from 'react';
import {
    Layers, Trash2, Plus, CheckCircle2, Target, Brain, Construction, Flame, Orbit, Satellite, Biohazard, Diamond, Zap, Shield, Clock
} from 'lucide-react';
import UncontrolledInput from '../Common/UncontrolledInput';


const ProjectEditor = ({
    editingProject, setEditingProject, saveProject, deleteProject,
    icons, palette, importances, activeSkin
}) => {
    if (!editingProject) return null;

    const skinColor = activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber';
    const skinBorder = activeSkin === 'cyan' ? 'border-ishimura-cyan' : 'border-ishimura-amber';
    const skinGlow = activeSkin === 'cyan' ? 'glow-cyan' : 'glow-amber';
    const skinShadow = activeSkin === 'cyan' ? 'shadow-neon-cyan' : 'shadow-neon-amber';
    const skinBg = activeSkin === 'cyan' ? 'bg-ishimura-cyan/20' : 'bg-ishimura-amber/20';
    const skinBgHeader = activeSkin === 'cyan' ? 'bg-ishimura-cyan/5' : 'bg-ishimura-amber/5';
    const skinTextMuted = activeSkin === 'cyan' ? 'text-ishimura-cyan/40' : 'text-ishimura-amber/40';
    const skinBorderMuted = activeSkin === 'cyan' ? 'border-ishimura-cyan/20' : 'border-ishimura-amber/20';

    const mainObjectives = editingProject.mainObjectives || [];
    const primarySteps = editingProject.primarySteps || [];
    const secondarySteps = editingProject.secondarySteps || [];

    const doneMain = mainObjectives.filter(s => s.status === 'done').length;
    const donePrimary = primarySteps.filter(s => s.status === 'done').length;
    const doneSecondary = secondarySteps.filter(s => s.status === 'done').length;

    const totalWeightedSteps = (mainObjectives.length * 2) + (primarySteps.length * 2) + secondarySteps.length;
    const totalWeightedDone = (doneMain * 2) + (donePrimary * 2) + doneSecondary;
    const progress = totalWeightedSteps > 0 ? Math.round((totalWeightedDone / totalWeightedSteps) * 100) : 0;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center backdrop-blur-md p-0 sm:p-4 animate-in fade-in duration-300" style={{ backgroundColor: 'var(--theme-bg-modal)' }}>
            <div className={`w-full h-full sm:h-auto max-w-6xl industrial-border ${skinShadow} ${skinBorder} relative overflow-y-auto lg:overflow-hidden`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                {/* Header */}
                <div className={`flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 md:p-6 border-b ${skinBorderMuted} ${skinBgHeader} gap-4`}>
                    <div className="flex items-center gap-4">
                        <div className={`p-2 border ${skinBorder} ${skinColor} ${skinGlow}`}>
                            <Layers size={20} />
                        </div>
                        <h3 className={`text-lg sm:text-2xl font-bold tracking-[0.3em] ${skinColor} uppercase truncate max-w-[200px] sm:max-w-none`}>
                            [CONFIGURATION_MISSION : {editingProject.name}]
                        </h3>
                    </div>
                    <div className="flex items-center gap-6">
                        <div className="flex flex-col items-end">
                            <div className={`text-[10px] font-bold tracking-widest ${skinTextMuted} uppercase`}>ÉTAT_DU_SYSTÈME</div>
                            <div className={`text-xs font-bold ${skinColor} ${skinGlow}`}>COMPLÉTION_{progress}%</div>
                        </div>
                        <button onClick={() => deleteProject(editingProject.id)} className="text-ishimura-red/60 hover:text-ishimura-red p-2 transition-colors">
                            <Trash2 size={20} />
                        </button>
                    </div>
                </div>

                <div className={`grid grid-cols-1 lg:grid-cols-2 gap-0 divide-x ${skinBorderMuted}`}>
                    {/* Left Column: Config */}
                    <div className="p-8 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
                        <div>
                            <div className={`text-[10px] font-bold tracking-widest ${skinTextMuted} mb-4 uppercase`}>DÉSIGNATION</div>
                            <UncontrolledInput
                                className={`w-full border ${skinBorderMuted} p-4 text-xl font-bold ${skinColor} focus:outline-none focus:${skinBorder} placeholder:opacity-10 uppercase`}
                                style={{ backgroundColor: 'var(--theme-bg-input)' }}
                                initialValue={editingProject.name}
                                onCommit={(val) => setEditingProject({ ...editingProject, name: val })}
                                placeholder="NOM_DE_LA_MISSION..."
                            />
                        </div>

                        <div>
                            <div className={`text-[10px] font-bold tracking-widest ${skinTextMuted} mb-4 uppercase`}>PRIORITÉ_STRATÉGIQUE</div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                {importances.map(imp => (
                                    <button
                                        key={imp.id}
                                        onClick={() => setEditingProject({ ...editingProject, importance: imp.id })}
                                        className={`p-4 border transition-all text-center ${editingProject.importance === imp.id ? `${skinBorder} ${skinBg} ${skinColor} ${skinGlow}` : `${skinBorderMuted.replace('/20', '/10')} ${skinColor.replace('text-', 'text-').replace('cyan', 'cyan/30').replace('amber', 'amber/30')} hover:${skinBorderMuted.replace('/20', '/40')}`}`}
                                    >
                                        <div className="text-[10px] font-bold tracking-widest">{imp.label}</div>
                                        <div className="text-[8px] opacity-40 mt-1">IMPACT_X{imp.impact}</div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                            <div>
                                <div className={`text-[10px] font-bold tracking-widest ${skinTextMuted} mb-4 uppercase`}>COULEUR_D'IDENTIFICATION</div>
                                <div className="grid grid-cols-5 gap-2">
                                    {palette.slice(0, 10).map((c, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => setEditingProject({ ...editingProject, color: c })}
                                            className={`w-full aspect-square border-2 transition-all ${editingProject.color === c ? 'scale-110 border-white z-10' : 'border-transparent opacity-40 hover:opacity-100'}`}
                                            style={{ backgroundColor: c, boxShadow: editingProject.color === c ? `0 0 15px ${c}` : 'none' }}
                                        />
                                    ))}
                                </div>
                            </div>
                            <div>
                                <div className={`text-[10px] font-bold tracking-widest ${skinTextMuted} mb-4 uppercase`}>ICÔNE_OPÉRATIONNELLE</div>
                                <div className="grid grid-cols-5 gap-2">
                                    {icons.map((Icon, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => setEditingProject({ ...editingProject, logoId: idx })}
                                            className={`p-2 border transition-all flex items-center justify-center ${editingProject.logoId === idx ? `${skinBorder} ${skinBg} ${skinColor} ${skinGlow}` : `${skinBorderMuted.replace('/20', '/10')} ${skinColor.replace('text-', 'text-').replace('cyan', 'cyan/30').replace('amber', 'amber/30')} hover:${skinBorderMuted.replace('/20', '/40')}`}`}
                                        >
                                            <Icon size={20} />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Objectives */}
                    <div className="p-8 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar" style={{ backgroundColor: 'var(--theme-bg-secondary)' }}>
                        {/* Main Objectives */}
                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <div className={`text-[10px] font-bold tracking-widest ${skinTextMuted} uppercase flex items-center gap-2`}>
                                    <Target size={12} /> OBJECTIFS_CRITIQUES (x2)
                                </div>
                                <button
                                    onClick={() => setEditingProject({ ...editingProject, mainObjectives: [...mainObjectives, { id: Date.now(), text: "", status: 'todo' }] })}
                                    className={`text-[10px] ${skinColor} hover:underline`}
                                >
                                    + AJOUTER
                                </button>
                            </div>
                            <div className="space-y-2">
                                {mainObjectives.map((obj, oIdx) => (
                                    <div key={obj.id} className="flex items-center gap-2 group">
                                        <button
                                            onClick={() => {
                                                const newObjs = [...mainObjectives];
                                                newObjs[oIdx].status = newObjs[oIdx].status === 'done' ? 'todo' : 'done';
                                                setEditingProject({ ...editingProject, mainObjectives: newObjs });
                                            }}
                                            className={`p-2 border transition-all ${obj.status === 'done' ? 'border-ishimura-green text-ishimura-green bg-ishimura-green/10' : `${skinBorderMuted} ${skinColor.replace('text-', 'text-').replace('cyan', 'cyan/20').replace('amber', 'amber/20')}`}`}
                                        >
                                            <CheckCircle2 size={14} />
                                        </button>
                                        <UncontrolledInput
                                            className={`flex-1 border ${skinBorderMuted.replace('/20', '/10')} p-2 text-xs ${skinColor} focus:outline-none focus:${skinBorderMuted.replace('/20', '/40')} uppercase`}
                                            style={{ backgroundColor: 'var(--theme-bg-input)' }}
                                            initialValue={obj.text}
                                            onCommit={(val) => {
                                                const newObjs = mainObjectives.map((o, i) =>
                                                    i === oIdx ? { ...o, text: val } : o
                                                );
                                                setEditingProject({ ...editingProject, mainObjectives: newObjs });
                                            }}
                                            placeholder="OBJECTIF..."
                                        />
                                        <button onClick={() => setEditingProject({ ...editingProject, mainObjectives: mainObjectives.filter(o => o.id !== obj.id) })} className="opacity-0 group-hover:opacity-100 text-ishimura-red/40 hover:text-ishimura-red p-2">
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Primary Steps */}
                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <div className={`text-[10px] font-bold tracking-widest ${skinTextMuted} uppercase flex items-center gap-2`}>
                                    <Brain size={12} /> ÉTAPES_MAJEURES (x2)
                                </div>
                                <button
                                    onClick={() => setEditingProject({ ...editingProject, primarySteps: [...primarySteps, { id: Date.now(), text: "", status: 'todo' }] })}
                                    className={`text-[10px] ${skinColor} hover:underline`}
                                >
                                    + AJOUTER
                                </button>
                            </div>
                            <div className="space-y-2">
                                {primarySteps.map((obj, oIdx) => (
                                    <div key={obj.id} className="flex items-center gap-2 group">
                                        <button
                                            onClick={() => {
                                                const newObjs = [...primarySteps];
                                                newObjs[oIdx].status = newObjs[oIdx].status === 'done' ? 'todo' : 'done';
                                                setEditingProject({ ...editingProject, primarySteps: newObjs });
                                            }}
                                            className={`p-2 border transition-all ${obj.status === 'done' ? 'border-ishimura-green text-ishimura-green bg-ishimura-green/10' : `${skinBorderMuted} ${skinColor.replace('text-', 'text-').replace('cyan', 'cyan/20').replace('amber', 'amber/20')}`}`}
                                        >
                                            <CheckCircle2 size={14} />
                                        </button>
                                        <UncontrolledInput
                                            className={`flex-1 border ${skinBorderMuted.replace('/20', '/10')} p-2 text-xs ${skinColor} focus:outline-none focus:${skinBorderMuted.replace('/20', '/40')} uppercase`}
                                            style={{ backgroundColor: 'var(--theme-bg-input)' }}
                                            initialValue={obj.text}
                                            onCommit={(val) => {
                                                const newObjs = primarySteps.map((o, i) =>
                                                    i === oIdx ? { ...o, text: val } : o
                                                );
                                                setEditingProject({ ...editingProject, primarySteps: newObjs });
                                            }}
                                            placeholder="ÉTAPE_PRIMAIRE..."
                                        />
                                        <button onClick={() => setEditingProject({ ...editingProject, primarySteps: primarySteps.filter(o => o.id !== obj.id) })} className="opacity-0 group-hover:opacity-100 text-ishimura-red/40 hover:text-ishimura-red p-2">
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Secondary Steps */}
                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <div className={`text-[10px] font-bold tracking-widest ${skinTextMuted} uppercase flex items-center gap-2`}>
                                    <Construction size={12} /> ÉTAPES_MINEURES (x1)
                                </div>
                                <button
                                    onClick={() => setEditingProject({ ...editingProject, secondarySteps: [...secondarySteps, { id: Date.now(), text: "", status: 'todo' }] })}
                                    className={`text-[10px] ${skinColor} hover:underline`}
                                >
                                    + AJOUTER
                                </button>
                            </div>
                            <div className="space-y-2">
                                {secondarySteps.map((obj, oIdx) => (
                                    <div key={obj.id} className="flex items-center gap-2 group">
                                        <button
                                            onClick={() => {
                                                const newObjs = [...secondarySteps];
                                                newObjs[oIdx].status = newObjs[oIdx].status === 'done' ? 'todo' : 'done';
                                                setEditingProject({ ...editingProject, secondarySteps: newObjs });
                                            }}
                                            className={`p-2 border transition-all ${obj.status === 'done' ? 'border-ishimura-green text-ishimura-green bg-ishimura-green/10' : `${skinBorderMuted} ${skinColor.replace('text-', 'text-').replace('cyan', 'cyan/20').replace('amber', 'amber/20')}`}`}
                                        >
                                            <CheckCircle2 size={14} />
                                        </button>
                                        <UncontrolledInput
                                            className={`flex-1 border ${skinBorderMuted.replace('/20', '/10')} p-2 text-xs ${skinColor} focus:outline-none focus:${skinBorderMuted.replace('/20', '/40')} uppercase`}
                                            style={{ backgroundColor: 'var(--theme-bg-input)' }}
                                            initialValue={obj.text}
                                            onCommit={(val) => {
                                                const newObjs = secondarySteps.map((o, i) =>
                                                    i === oIdx ? { ...o, text: val } : o
                                                );
                                                setEditingProject({ ...editingProject, secondarySteps: newObjs });
                                            }}
                                            placeholder="ÉTAPE_SECONDAIRE..."
                                        />
                                        <button onClick={() => setEditingProject({ ...editingProject, secondarySteps: secondarySteps.filter(o => o.id !== obj.id) })} className="opacity-0 group-hover:opacity-100 text-ishimura-red/40 hover:text-ishimura-red p-2">
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                <div className={`flex flex-col sm:flex-row justify-between p-4 md:p-8 border-t ${skinBorderMuted} ${skinBgHeader} gap-4`}>
                    <button
                        onClick={() => setEditingProject(null)}
                        className="px-8 py-4 border border-ishimura-red/30 text-ishimura-red/60 hover:text-ishimura-red hover:bg-ishimura-red/10 text-xs font-bold tracking-[0.3em] transition-all uppercase"
                    >
                        ANNULER
                    </button>
                    <button
                        onClick={() => saveProject({
                            ...editingProject,
                            mainObjectives: mainObjectives.map(o => ({ ...o, text: o.text.toUpperCase() })),
                            primarySteps: primarySteps.map(o => ({ ...o, text: o.text.toUpperCase() })),
                            secondarySteps: secondarySteps.map(o => ({ ...o, text: o.text.toUpperCase() }))
                        })}
                        className={`px-6 sm:px-12 py-3 sm:py-4 ${activeSkin === 'cyan' ? 'bg-ishimura-cyan' : 'bg-ishimura-amber'} text-black font-bold text-[10px] sm:text-xs tracking-[0.3em] hover:opacity-80 transition-all flex items-center gap-4 ${skinShadow} animate-pulse-slow`}
                    >
                        <CheckCircle2 size={20} />
                        SAUVEGARDER_MODIFICATIONS
                    </button>
                </div>
            </div>
        </div>
    );
};

export default memo(ProjectEditor);
