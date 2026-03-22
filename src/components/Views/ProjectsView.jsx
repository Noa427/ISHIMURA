import React from 'react';
import {
    Plus, Trash2, ChevronUp, ChevronDown, Layers, Target, Brain, Construction, Flame, Orbit, Satellite, Biohazard, Diamond, Zap, Shield, CheckCircle2
} from 'lucide-react';

const ProjectsView = ({
    data, showArchived, setShowArchived, handleAddProject, setEditingProject, archiveProject,
    icons, palette, importances
}) => {
    const activeProjects = (data.projects || []).filter(p => showArchived ? true : p.status !== 'archived');

    return (
        <div className="p-16 space-y-16 animate-in fade-in duration-700">
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-6">
                    <h3 className="text-2xl font-bold tracking-[0.4em] uppercase">MODULE_DE_GESTION_C.O.R.E</h3>
                    <button
                        onClick={() => setShowArchived(!showArchived)}
                        className={`text-[10px] px-2 py-1 border border-ishimura-cyan/40 text-ishimura-cyan hover:bg-ishimura-cyan/10 transition-all ${showArchived ? 'bg-ishimura-cyan/10' : 'opacity-60'}`}
                    >
                        {showArchived ? 'MASQUER_ARCHIVES' : 'VOIR_ARCHIVES'}
                    </button>
                </div>
                <button onClick={handleAddProject} className="flex items-center gap-2 px-6 py-3 bg-ishimura-amber text-black font-bold text-xs tracking-widest hover:bg-ishimura-amber/80 transition-all shadow-neon-amber">
                    <Plus size={16} /> INITIALISER_NOUVEAU_PROJET
                </button>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                {activeProjects.map(project => {
                    const primaryObjectives = project.primaryObjectives || project.mainObjectives || [];
                    const secondaryObjectives = project.secondaryObjectives || project.secondarySteps || [];

                    const donePrimary = primaryObjectives.filter(s => s.status === 'done').length;
                    const doneSecondary = secondaryObjectives.filter(s => s.status === 'done').length;

                    const totalWeightedSteps = (primaryObjectives.length * 2) + secondaryObjectives.length;
                    const totalWeightedDone = (donePrimary * 2) + doneSecondary;
                    const progress = totalWeightedSteps > 0 ? Math.round((totalWeightedDone / totalWeightedSteps) * 100) : 0;

                    const ProjectIcon = icons[project.logoId] || Target;

                    return (
                        <div key={project.id} className={`industrial-border p-8 group transition-all hover:border-current relative overflow-hidden ${project.status === 'archived' ? 'opacity-40 grayscale' : ''}`}>
                            <div className="flex justify-between items-start mb-8">
                                <div className="flex gap-6">
                                    <div className="p-4 border-2 border-current bg-current/5">
                                        <ProjectIcon size={32} className="glow-amber" style={{ color: project.color }} />
                                    </div>
                                    <div>
                                        <h4 className="text-2xl font-bold tracking-tighter mb-1 uppercase">{project.name}</h4>
                                        <div className="flex items-center gap-3">
                                            <span className="text-[10px] font-bold tracking-widest opacity-40 uppercase">IMPORTANCE :</span>
                                            <span className={`text-[10px] font-bold tracking-widest px-2 py-0.5 border border-current/30 ${project.importance === 'CONVERGENCE' ? 'text-ishimura-red animate-pulse' : ''}`}>{project.importance}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end gap-2">
                                    <div className="text-3xl font-bold tracking-tighter italic">{progress}%</div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => setEditingProject(project)}
                                            className="text-[10px] font-bold tracking-widest border border-current/20 px-2 py-1 hover:bg-current/10 transition-all cursor-pointer pointer-events-auto relative z-[99]"
                                        >
                                            CONFIGURER
                                        </button>
                                        <button
                                            onClick={() => archiveProject(project.id, project.status !== 'archived')}
                                            className="text-[10px] font-bold tracking-widest border border-current/20 px-2 py-1 hover:bg-current/10 transition-all cursor-pointer pointer-events-auto relative z-[100]"
                                        >
                                            {project.status === 'archived' ? 'RÉACTIVER' : 'ARCHIVER'}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="w-full bg-current/5 h-2 mb-8 relative overflow-hidden">
                                <div className="h-full transition-all duration-1000 relative" style={{ width: `${progress}%`, backgroundColor: project.color, boxShadow: `0 0 15px ${project.color}` }}>
                                    <div className="absolute top-0 left-0 w-full h-full scanline-move opacity-30"></div>
                                </div>
                            </div>

                            <div className="space-y-6">
                                {/* Main Objectives */}
                                {(project.mainObjectives || []).length > 0 && (
                                    <div>
                                        <div className="text-[10px] font-bold tracking-[0.3em] opacity-30 mb-3 flex items-center gap-2 uppercase">
                                            <Target size={12} /> OBJECTIFS_STRATÉGIQUES
                                        </div>
                                        <div className="grid grid-cols-1 gap-2">
                                            {(project.mainObjectives || []).map(obj => (
                                                <div key={obj.id} className={`p-3 border ${obj.status === 'done' ? 'border-ishimura-green/30 bg-ishimura-green/5' : 'border-current/10 bg-black/20'} flex items-center justify-between transition-all`}>
                                                    <span className={`text-xs font-bold tracking-wide ${obj.status === 'done' ? 'text-ishimura-green/60 line-through' : ''}`}>{obj.text}</span>
                                                    {obj.status === 'done' && <CheckCircle2 size={14} className="text-ishimura-green" />}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Primary Steps */}
                                {(project.primarySteps || []).length > 0 && (
                                    <div>
                                        <div className="text-[10px] font-bold tracking-[0.3em] opacity-30 mb-3 flex items-center gap-2 uppercase">
                                            <Brain size={12} /> ÉTAPES_PRIMAIRES
                                        </div>
                                        <div className="grid grid-cols-1 gap-2">
                                            {(project.primarySteps || []).map(obj => (
                                                <div key={obj.id} className={`p-3 border ${obj.status === 'done' ? 'border-ishimura-green/30 bg-ishimura-green/5' : 'border-current/10 bg-black/20'} flex items-center justify-between transition-all`}>
                                                    <span className={`text-xs font-bold tracking-wide ${obj.status === 'done' ? 'text-ishimura-green/60 line-through' : ''}`}>{obj.text}</span>
                                                    {obj.status === 'done' && <CheckCircle2 size={14} className="text-ishimura-green" />}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Secondary Steps */}
                                {(project.secondarySteps || []).length > 0 && (
                                    <div>
                                        <div className="text-[10px] font-bold tracking-[0.3em] opacity-30 mb-3 flex items-center gap-2 uppercase">
                                            <Construction size={12} /> ÉTAPES_SECONDAIRES
                                        </div>
                                        <div className="grid grid-cols-1 gap-2">
                                            {(project.secondarySteps || []).map(obj => (
                                                <div key={obj.id} className={`p-3 border ${obj.status === 'done' ? 'border-ishimura-green/30 bg-ishimura-green/5' : 'border-current/10 bg-black/20'} flex items-center justify-between transition-all`}>
                                                    <span className={`text-xs font-bold tracking-wide ${obj.status === 'done' ? 'text-ishimura-green/60 line-through' : ''}`}>{obj.text}</span>
                                                    {obj.status === 'done' && <CheckCircle2 size={14} className="text-ishimura-green" />}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Background Decoration */}
                            <div className="absolute -bottom-4 -right-4 opacity-[0.03] rotate-12">
                                <ProjectIcon size={120} />
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default ProjectsView;
