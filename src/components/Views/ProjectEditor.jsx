import React from 'react';
import {
    Layers, Trash2, Plus, CheckCircle2, ChevronUp, ChevronDown, Target, Brain, Construction, Flame, Orbit, Satellite, Biohazard, Diamond, Zap, Shield
} from 'lucide-react';

const ProjectEditor = ({
    editingProject, setEditingProject, setIsCreatingProject, saveProject, deleteProject,
    icons, palette, importances
}) => {
    if (!editingProject) return null;

    const mainObjectives = editingProject.mainObjectives || [];
    const primarySteps = editingProject.primarySteps || editingProject.linearSteps || [];
    const secondarySteps = editingProject.secondarySteps || [];

    const doneMain = mainObjectives.filter(s => s.status === 'done').length;
    const donePrimary = primarySteps.filter(s => s.status === 'done').length;
    const doneSecondary = secondarySteps.filter(s => s.status === 'done').length;

    const totalWeightedSteps = (mainObjectives.length * 2) + (primarySteps.length * 2) + secondarySteps.length;
    const totalWeightedDone = (doneMain * 2) + (donePrimary * 2) + doneSecondary;
    const progress = totalWeightedSteps > 0 ? Math.round((totalWeightedDone / totalWeightedSteps) * 100) : 0;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-300">
            <div className="w-full max-w-6xl industrial-border bg-black/90 shadow-neon-amber border-ishimura-amber relative overflow-hidden">
                {/* Header */}
                <div className="flex justify-between items-center p-6 border-b border-ishimura-amber/30 bg-ishimura-amber/5">
                    <div className="flex items-center gap-4">
                        <div className="p-2 border border-ishimura-amber text-ishimura-amber glow-amber">
                            <Layers size={20} />
                        </div>
                        <h3 className="text-2xl font-bold tracking-[0.3em] text-ishimura-amber uppercase">
                            [PROJET_OPÉRATIONNEL : {editingProject.name}]
                        </h3>
                    </div>
                    <div className="flex items-center gap-6">
                        <div className="flex flex-col items-end">
                            <div className="text-[10px] font-bold tracking-widest text-ishimura-amber/40 uppercase">ÉTAT_DU_SYSTÈME</div>
                            <div className="text-xs font-bold text-ishimura-amber glow-amber">OPTIMAL_O2_{progress}%</div>
                        </div>
                        <button onClick={() => deleteProject(editingProject.id)} className="text-ishimura-red/60 hover:text-ishimura-red p-2 transition-colors">
                            <Trash2 size={20} />
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 divide-x divide-ishimura-amber/20">
                    {/* Left Column: Configuration */}
                    <div className="p-8 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
                        <div>
                            <div className="text-[10px] font-bold tracking-widest text-ishimura-amber/40 mb-4 uppercase">DÉSIGNATION_DU_PROJET</div>
                            <input
                                type="text"
                                className="w-full bg-black/40 border border-ishimura-amber/20 p-4 text-xl font-bold text-ishimura-amber focus:outline-none focus:border-ishimura-amber placeholder:opacity-10"
                                value={editingProject.name}
                                onChange={(e) => setEditingProject({ ...editingProject, name: e.target.value.toUpperCase() })}
                                placeholder="NOM_DU_PROJET..."
                            />
                        </div>

                        <div>
                            <div className="text-[10px] font-bold tracking-widest text-ishimura-amber/40 mb-4 uppercase">NIVEAU_D'IMPORTANCE_STRATÉGIQUE</div>
                            <div className="grid grid-cols-3 gap-4">
                                {importances.map(imp => (
                                    <button
                                        key={imp.id}
                                        onClick={() => setEditingProject({ ...editingProject, importance: imp.id })}
                                        className={`p-4 border transition-all text-center ${editingProject.importance === imp.id ? 'border-ishimura-amber bg-ishimura-amber/20 text-ishimura-amber glow-amber' : 'border-ishimura-amber/10 text-ishimura-amber/30 hover:border-ishimura-amber/40'}`}
                                    >
                                        <div className="text-[10px] font-bold tracking-widest">{imp.label}</div>
                                        <div className="text-[8px] opacity-40 mt-1">MULTIPLICATEUR_X{imp.impact}</div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-8">
                            <div>
                                <div className="text-[10px] font-bold tracking-widest text-ishimura-amber/40 mb-4 uppercase">IDENTIFICATEUR_VISUEL</div>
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
                                <div className="text-[10px] font-bold tracking-widest text-ishimura-amber/40 mb-4 uppercase">ICÔNE_OPÉRATIONNELLE</div>
                                <div className="grid grid-cols-5 gap-2">
                                    {icons.map((Icon, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => setEditingProject({ ...editingProject, logoId: idx })}
                                            className={`p-2 border transition-all flex items-center justify-center ${editingProject.logoId === idx ? 'border-ishimura-amber bg-ishimura-amber/20 text-ishimura-amber glow-amber' : 'border-ishimura-amber/10 text-ishimura-amber/30 hover:border-ishimura-amber/40'}`}
                                        >
                                            <Icon size={20} />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Objectives */}
                    <div className="p-8 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar bg-black/20">
                        {/* Main Objectives */}
                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <div className="text-[10px] font-bold tracking-widest text-ishimura-amber/40 uppercase flex items-center gap-2">
                                    <Target size={12} /> OBJECTIFS_PRINCIPAUX (Poids_x2)
                                </div>
                                <button
                                    onClick={() => setEditingProject({ ...editingProject, mainObjectives: [...mainObjectives, { id: Date.now(), text: "", status: 'todo' }] })}
                                    className="text-[10px] text-ishimura-amber hover:underline"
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
                                            className={`p-2 border transition-all ${obj.status === 'done' ? 'border-ishimura-green text-ishimura-green bg-ishimura-green/10' : 'border-ishimura-amber/20 text-ishimura-amber/20'}`}
                                        >
                                            <CheckCircle2 size={14} />
                                        </button>
                                        <input
                                            type="text"
                                            className="flex-1 bg-black/40 border border-ishimura-amber/10 p-2 text-xs text-ishimura-amber focus:outline-none focus:border-ishimura-amber/40"
                                            value={obj.text}
                                            onChange={(e) => {
                                                const newObjs = [...mainObjectives];
                                                newObjs[oIdx].text = e.target.value.toUpperCase();
                                                setEditingProject({ ...editingProject, mainObjectives: newObjs });
                                            }}
                                            placeholder="OBJECTIF..."
                                        />
                                        <button
                                            onClick={() => setEditingProject({ ...editingProject, mainObjectives: mainObjectives.filter(o => o.id !== obj.id) })}
                                            className="opacity-0 group-hover:opacity-100 text-ishimura-red/40 hover:text-ishimura-red p-2"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Primary Steps */}
                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <div className="text-[10px] font-bold tracking-widest text-ishimura-amber/40 uppercase flex items-center gap-2">
                                    <Brain size={12} /> PHASES_PRIMAIRES (Poids_x2)
                                </div>
                                <button
                                    onClick={() => setEditingProject({ ...editingProject, primarySteps: [...primarySteps, { id: Date.now(), title: "", status: 'todo' }] })}
                                    className="text-[10px] text-ishimura-amber hover:underline"
                                >
                                    + AJOUTER
                                </button>
                            </div>
                            <div className="space-y-2">
                                {primarySteps.map((step, sIdx) => (
                                    <div key={step.id} className="flex items-center gap-2 group">
                                        <button
                                            onClick={() => {
                                                const newSteps = [...primarySteps];
                                                newSteps[sIdx].status = newSteps[sIdx].status === 'done' ? 'todo' : 'done';
                                                setEditingProject({ ...editingProject, primarySteps: newSteps });
                                            }}
                                            className={`p-2 border transition-all ${step.status === 'done' ? 'border-ishimura-green text-ishimura-green bg-ishimura-green/10' : 'border-ishimura-amber/20 text-ishimura-amber/20'}`}
                                        >
                                            <CheckCircle2 size={14} />
                                        </button>
                                        <input
                                            type="text"
                                            className="flex-1 bg-black/40 border border-ishimura-amber/10 p-2 text-xs text-ishimura-amber focus:outline-none focus:border-ishimura-amber/40"
                                            value={step.title}
                                            onChange={(e) => {
                                                const newSteps = [...primarySteps];
                                                newSteps[sIdx].title = e.target.value.toUpperCase();
                                                setEditingProject({ ...editingProject, primarySteps: newSteps });
                                            }}
                                            placeholder="PHASE..."
                                        />
                                        <button
                                            onClick={() => setEditingProject({ ...editingProject, primarySteps: primarySteps.filter(s => s.id !== step.id) })}
                                            className="opacity-0 group-hover:opacity-100 text-ishimura-red/40 hover:text-ishimura-red p-2"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Secondary Steps */}
                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <div className="text-[10px] font-bold tracking-widest text-ishimura-amber/40 uppercase flex items-center gap-2">
                                    <Construction size={12} /> ÉTAPES_SECONDAIRES (Poids_x1)
                                </div>
                                <button
                                    onClick={() => setEditingProject({ ...editingProject, secondarySteps: [...secondarySteps, { id: Date.now(), title: "", status: 'todo' }] })}
                                    className="text-[10px] text-ishimura-amber hover:underline"
                                >
                                    + AJOUTER
                                </button>
                            </div>
                            <div className="space-y-2">
                                {secondarySteps.map((step, sIdx) => (
                                    <div key={step.id} className="flex items-center gap-2 group">
                                        <button
                                            onClick={() => {
                                                const newSteps = [...secondarySteps];
                                                newSteps[sIdx].status = newSteps[sIdx].status === 'done' ? 'todo' : 'done';
                                                setEditingProject({ ...editingProject, secondarySteps: newSteps });
                                            }}
                                            className={`p-2 border transition-all ${step.status === 'done' ? 'border-ishimura-green text-ishimura-green bg-ishimura-green/10' : 'border-ishimura-amber/20 text-ishimura-amber/20'}`}
                                        >
                                            <CheckCircle2 size={14} />
                                        </button>
                                        <input
                                            type="text"
                                            className="flex-1 bg-black/40 border border-ishimura-amber/10 p-2 text-xs text-ishimura-amber focus:outline-none focus:border-ishimura-amber/40"
                                            value={step.title}
                                            onChange={(e) => {
                                                const newSteps = [...secondarySteps];
                                                newSteps[sIdx].title = e.target.value.toUpperCase();
                                                setEditingProject({ ...editingProject, secondarySteps: newSteps });
                                            }}
                                            placeholder="ÉTAPE..."
                                        />
                                        <button
                                            onClick={() => setEditingProject({ ...editingProject, secondarySteps: secondarySteps.filter(s => s.id !== step.id) })}
                                            className="opacity-0 group-hover:opacity-100 text-ishimura-red/40 hover:text-ishimura-red p-2"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex justify-between p-8 border-t border-ishimura-amber/20 bg-ishimura-amber/5">
                    <button
                        onClick={() => { setEditingProject(null); setIsCreatingProject(false); }}
                        className="px-8 py-4 border border-ishimura-red/30 text-ishimura-red/60 hover:text-ishimura-red hover:bg-ishimura-red/10 text-xs font-bold tracking-[0.3em] transition-all uppercase"
                    >
                        ABANDONNER
                    </button>
                    <button
                        onClick={() => saveProject(editingProject)}
                        className="px-12 py-4 bg-ishimura-amber text-black font-bold text-xs tracking-[0.3em] hover:bg-ishimura-amber/80 transition-all flex items-center gap-4 shadow-neon-amber animate-pulse-slow"
                    >
                        <CheckCircle2 size={20} />
                        INITIALISER_SYSTÈME
                    </button>
                </div>

                {/* Aesthetic Overlays */}
                <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-50 opacity-[0.05] scanline-move"></div>
                <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-ishimura-amber"></div>
                <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-ishimura-amber"></div>
                <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-ishimura-amber"></div>
                <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-ishimura-amber"></div>
            </div>
        </div>
    );
};

export default ProjectEditor;
