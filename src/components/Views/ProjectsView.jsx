import React from 'react';
import {
    Plus, Trash2, Layers, Target, Brain, Construction, Flame, Orbit, Satellite, Biohazard, Diamond, Zap
} from 'lucide-react';

const ProjectsView = ({
    data, showArchived, setShowArchived, handleAddProject, setEditingProject, archiveProject,
    icons, palette, importances,
    setTrackingProject, setActivePage  // needed for VALIDER button
}) => {
    const activeProjects = (data.projects || []).filter(p => showArchived ? true : p.status !== 'archived');

    return (
        <div className="p-4 md:p-8 lg:p-16 space-y-8 md:space-y-16 animate-in fade-in duration-700">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                    <h3 className="text-2xl font-bold tracking-[0.4em] uppercase">MODULE_DE_GESTION_CORE</h3>
                    <button
                        onClick={() => setShowArchived(!showArchived)}
                        className={`text-[10px] px-2 py-1 border border-ishimura-cyan/40 text-ishimura-cyan hover:bg-ishimura-cyan/10 transition-all ${showArchived ? 'bg-ishimura-cyan/10' : 'opacity-60'}`}
                    >
                        {showArchived ? 'MASQUER_ARCHIVES' : 'VOIR_ARCHIVES'}
                    </button>
                </div>
                <button onClick={handleAddProject} className="flex items-center gap-2 px-6 py-3 bg-ishimura-amber text-black font-bold text-xs tracking-widest hover:bg-ishimura-amber/80 transition-all shadow-neon-amber">
                    <Plus size={16} /> INITIALISER_NOUVELLE_MISSION
                </button>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                {activeProjects.map(project => {
                    const mainObjectives = project.mainObjectives || [];
                    const primarySteps = project.primarySteps || [];
                    const secondarySteps = project.secondarySteps || [];

                    const donePrimary = mainObjectives.filter(s => s.status === 'done' || s.status === 'DONE').length;
                    const donePrimarySteps = primarySteps.filter(s => s.status === 'done' || s.status === 'DONE').length;
                    const doneSecondary = secondarySteps.filter(s => s.status === 'done' || s.status === 'DONE').length;

                    const totalWeightedSteps = (mainObjectives.length * 2) + (primarySteps.length * 2) + secondarySteps.length;
                    const totalWeightedDone = (donePrimary * 2) + (donePrimarySteps * 2) + doneSecondary;
                    const progress = totalWeightedSteps > 0 ? Math.round((totalWeightedDone / totalWeightedSteps) * 100) : 0;

                    const ProjectIcon = (icons && icons[project.logoId]) || Target;
                    const allMainDone = mainObjectives.length > 0 &&
                        mainObjectives.every(o => o.status === 'DONE' || o.status === 'done') &&
                        primarySteps.every(s => s.status === 'DONE' || s.status === 'done') &&
                        secondarySteps.every(s => s.status === 'DONE' || s.status === 'done');

                    return (
                        <div key={project.id} className={`industrial-border p-4 md:p-8 group transition-all hover:border-current relative overflow-hidden ${project.status === 'archived' ? 'opacity-40 grayscale' : ''}`}>
                            <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-8">
                                <div className="flex flex-wrap gap-4 sm:gap-6">
                                    <div className="p-4 border-2 border-current" style={{ backgroundColor: 'var(--theme-bg-secondary)' }}>
                                        <ProjectIcon size={32} className="glow-amber" style={{ color: project.color }} />
                                    </div>
                                    <div>
                                        <h4 className="text-2xl font-bold tracking-tighter mb-1 uppercase">{project.name}</h4>
                                        <div className="flex items-center gap-3">
                                            <span className="text-[10px] font-bold tracking-widest opacity-40 uppercase">PRIORITÉ :</span>
                                            <span className={`text-[10px] font-bold tracking-widest px-2 py-0.5 border border-current/30 ${project.importance === 'CONVERGENCE' ? 'text-ishimura-red animate-pulse' : ''}`}>{project.importance}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 w-full sm:w-auto">
                                    <div className="text-3xl font-bold tracking-tighter italic">{progress}%</div>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            onClick={() => setEditingProject(project)}
                                            className="text-[10px] font-bold tracking-widest border border-current/20 px-2 py-1 hover:bg-current/10 transition-all"
                                        >
                                            CONFIGURER
                                        </button>
                                        {mainObjectives.length > 0 && setTrackingProject && setActivePage && (
                                            <button
                                                onClick={() => {
                                                    setTrackingProject(project);
                                                    setActivePage('validation');
                                                }}
                                                className="text-[10px] font-bold tracking-widest border border-current/20 px-2 py-1 hover:bg-current/10 transition-all"
                                            >
                                                VALIDER
                                            </button>
                                        )}
                                        <button
                                            onClick={() => archiveProject(project.id, project.status !== 'archived')}
                                            disabled={!allMainDone && project.status !== 'archived'}
                                            className={`text-[10px] font-bold tracking-widest border border-current/20 px-2 py-1 hover:bg-current/10 transition-all ${!allMainDone && project.status !== 'archived' ? 'opacity-20 cursor-not-allowed' : ''}`}
                                        >
                                            {project.status === 'archived' ? 'RÉACTIVER' : 'ARCHIVER'}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Segmented progress bar */}
                            <div className="flex gap-px h-2 mb-4">
                                {mainObjectives.map((obj, i) => (
                                    <div
                                        key={i}
                                        className={`flex-1 ${(obj?.status === 'DONE' || obj?.status === 'done') ? '' : ''}`}
                                        style={{ backgroundColor: (obj?.status === 'DONE' || obj?.status === 'done') ? (project.color || 'currentColor') : 'var(--theme-bg-secondary)' }}
                                    />
                                ))}
                                {mainObjectives.length === 0 && <div className="flex-1" style={{ backgroundColor: 'var(--theme-bg-secondary)' }} />}
                            </div>
                            <div className="text-xs opacity-30 mb-4">
                                {mainObjectives.filter(o => o.status === 'DONE' || o.status === 'done').length}/{mainObjectives.length} OBJECTIFS_SYNCHRONISÉS
                            </div>

                            {/* Pixel progress bar */}
                            <div className="grid grid-cols-10 gap-1 h-4 mt-4 mb-8">
                                {Array.from({ length: 10 }).map((_, i) => (
                                    <div
                                        key={i}
                                        className={`border ${i < Math.floor(progress / 10) ? 'border-transparent' : 'border-current/10'}`}
                                        style={{ backgroundColor: i < Math.floor(progress / 10) ? project.color : undefined }}
                                    ></div>
                                ))}
                            </div>

                            <div className="text-[10px] font-bold tracking-widest opacity-50 flex justify-between">
                                <span>PARALLEL_TRACKS_ENABLED</span>
                                <span>STATUS: {mainObjectives.filter(o => o.status === 'done' || o.status === 'DONE').length}/{mainObjectives.length}</span>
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
