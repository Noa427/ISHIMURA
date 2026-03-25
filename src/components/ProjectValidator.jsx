import React from 'react';
import { Lock, CheckCircle2, MoreVertical, X, ArrowLeft } from 'lucide-react';

const ProjectValidator = ({ project, onValidate, onClose, onBack }) => {
    // Support both onClose and onBack for backwards compatibility
    const handleClose = onClose || onBack || (() => { });

    if (!project) return null;

    // Calculate locked status based on parallel tracks rule
    const objectivesWithStatus = (project.mainObjectives || []).map((obj, i) => ({
        ...obj,
        isLocked: i > 1 && (project.mainObjectives[i - 2].status !== 'done' && project.mainObjectives[i - 2].status !== 'DONE')
    }));

    const doneCount = objectivesWithStatus.filter(o => o.status === 'done' || o.status === 'DONE').length;
    const total = objectivesWithStatus.length;
    const progress = total > 0 ? Math.round((doneCount / total) * 100) : 0;

    return (
        <div className="fixed inset-0 z-[1000] backdrop-blur-xl flex items-center justify-center p-8 pointer-events-auto" style={{ backgroundColor: 'var(--theme-bg-modal)' }}>
            <div className="w-full max-w-3xl industrial-border p-8 relative max-h-[90vh] overflow-y-auto custom-scrollbar" style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                {/* Top accent line in project color */}
                <div className="absolute inset-x-0 top-0 h-[2px]" style={{ backgroundColor: project.color || 'currentColor' }} />

                {/* Header */}
                <div className="flex justify-between items-start mb-6">
                    <div>
                        <h2 className="text-2xl font-bold tracking-wide uppercase" style={{ color: project.color }}>
                            {project.name}
                        </h2>
                        <div className="text-[10px] opacity-40 tracking-widest mt-1">VALIDATEUR_PARALLEL_TRACKS — {doneCount}/{total} COMPLETÉS</div>
                    </div>
                    <button
                        onClick={handleClose}
                        className="p-2 hover:bg-current/10 border border-current/20 transition-all"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Progress bar */}
                <div className="mb-6">
                    <div className="w-full bg-current/10 h-1">
                        <div
                            className="h-full transition-all duration-700"
                            style={{ width: `${progress}%`, backgroundColor: project.color || 'currentColor' }}
                        />
                    </div>
                    <div className="text-right text-[9px] opacity-30 mt-1">{progress}%</div>
                </div>

                {/* Objectives */}
                <div className="grid grid-cols-1 gap-4">
                    {objectivesWithStatus.map((obj) => {
                        const isDone = obj.status === 'done' || obj.status === 'DONE';
                        return (
                            <div
                                key={obj.id}
                                className={`p-4 border-2 flex items-center justify-between transition-all ${isDone
                                    ? 'border-ishimura-green bg-ishimura-green/10 text-ishimura-green'
                                    : obj.isLocked
                                        ? 'border-ishimura-gray/30 bg-black/20 text-ishimura-gray/40'
                                        : 'border-current/50 hover:border-current bg-black/30'
                                    }`}
                            >
                                <div className="flex items-center gap-4">
                                    {obj.isLocked ? (
                                        <Lock size={18} className="flex-shrink-0" />
                                    ) : isDone ? (
                                        <CheckCircle2 size={18} className="flex-shrink-0" />
                                    ) : (
                                        <MoreVertical size={18} className="flex-shrink-0" />
                                    )}
                                    <div>
                                        <span className={`font-bold tracking-wide ${isDone ? 'line-through opacity-60' : ''}`}>
                                            {obj.text}
                                        </span>
                                        {obj.isLocked && (
                                            <div className="text-[8px] opacity-40 tracking-widest mt-1">
                                                VERROUILLÉ — COMPLÉTER_L'OBJECTIF_PRÉCÉDENT_D'ABORD
                                            </div>
                                        )}
                                    </div>
                                </div>
                                {!obj.isLocked && !isDone && (
                                    <button
                                        onClick={() => onValidate(obj.id)}
                                        className="px-3 py-1 text-[10px] font-bold tracking-widest border border-current hover:bg-current/10 transition-all flex-shrink-0"
                                    >
                                        VALIDER
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Back button */}
                <button
                    onClick={handleClose}
                    className="mt-8 flex items-center gap-2 text-[10px] opacity-40 hover:opacity-80 transition-all"
                >
                    <ArrowLeft size={12} />
                    RETOUR_AUX_PROJETS
                </button>
            </div>
        </div>
    );
};

export default ProjectValidator;
