import React from 'react';
import { Lock, CheckCircle2, MoreVertical, X, ArrowLeft } from 'lucide-react';

const ProjectValidator = ({ project, onValidate, onClose, onBack, activeSkin }) => {
    // Support both onClose and onBack for backwards compatibility
    const handleClose = onClose || onBack || (() => { });

    if (!project) return null;

    const mainObjectives = project.mainObjectives || [];
    const primarySteps = project.primarySteps || [];
    const secondarySteps = project.secondarySteps || [];

    // Calculate locked status based on parallel tracks rule (only for main objectives)
    const objectivesWithStatus = mainObjectives.map((obj, i) => ({
        ...obj,
        isLocked: i > 1 && (mainObjectives[i - 2].status !== 'done' && mainObjectives[i - 2].status !== 'DONE')
    }));

    const allSteps = [
        ...mainObjectives,
        ...primarySteps,
        ...secondarySteps
    ];

    const doneCount = allSteps.filter(o => o.status === 'done' || o.status === 'DONE').length;
    const total = allSteps.length;
    const progress = total > 0 ? Math.round((doneCount / total) * 100) : 0;

    const renderStepSection = (title, steps, type, showLock = false) => {
        if (!steps || steps.length === 0) return null;

        const hoverBg = activeSkin === 'cyan' ? 'hover:bg-ishimura-cyan' : 'hover:bg-ishimura-amber';
        const hoverBorder = activeSkin === 'cyan' ? 'hover:border-ishimura-cyan' : 'hover:border-ishimura-amber';

        return (
            <div className="mb-8">
                <div className="text-[10px] font-bold tracking-[0.2em] opacity-40 mb-4 uppercase border-b border-current/10 pb-2">
                    {title}
                </div>
                <div className="grid grid-cols-1 gap-3">
                    {steps.map((obj, i) => {
                        const isDone = obj.status === 'done' || obj.status === 'DONE';
                        const isLocked = showLock && i > 1 && (steps[i - 2].status !== 'done' && steps[i - 2].status !== 'DONE');

                        return (
                            <div
                                key={obj.id}
                                className={`p-3 sm:p-4 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-300 ${isDone
                                    ? 'border-ishimura-green bg-ishimura-green/10 text-ishimura-green shadow-[inset_0_0_20px_rgba(0,255,100,0.05)]'
                                    : isLocked
                                        ? 'border-ishimura-gray/30 bg-black/20 text-ishimura-gray/40'
                                        : 'border-current/30 hover:border-current/60 bg-black/30'
                                    }`}
                            >
                                <div className="flex items-center gap-4">
                                    {isLocked ? (
                                        <Lock size={18} className="flex-shrink-0" />
                                    ) : isDone ? (
                                        <CheckCircle2 size={18} className="flex-shrink-0" />
                                    ) : (
                                        <MoreVertical size={18} className="flex-shrink-0" />
                                    )}
                                    <div>
                                        <span className={`font-bold tracking-wide transition-all ${isDone ? 'line-through opacity-60' : ''}`}>
                                            {obj.text || "SANS_NOM"}
                                        </span>
                                        {isLocked && (
                                            <div className="text-[8px] opacity-40 tracking-widest mt-1">
                                                VERROUILLÉ — COMPLÉTER_L'OBJECTIF_PRÉCÉDENT_D'ABORD
                                            </div>
                                        )}
                                    </div>
                                </div>
                                {!isLocked && (
                                    <button
                                        onClick={() => onValidate(type, obj.id)}
                                        className={`w-full sm:w-auto px-4 py-2 text-[10px] font-bold tracking-widest border transition-all duration-300 ${isDone
                                            ? 'border-ishimura-green/50 text-ishimura-green hover:bg-ishimura-red hover:border-ishimura-red hover:text-black'
                                            : `border-current text-current ${hoverBg} ${hoverBorder} hover:text-black`
                                            }`}
                                    >
                                        {isDone ? 'ANNULER' : 'VALIDER'}
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-[1000] backdrop-blur-xl flex items-center justify-center p-4 sm:p-8 pointer-events-auto" style={{ backgroundColor: 'var(--theme-bg-modal)' }}>
            <div className="w-full max-w-4xl industrial-border p-4 sm:p-8 relative max-h-[90vh] overflow-y-auto custom-scrollbar shadow-2xl" style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                {/* Top accent line in project color */}
                <div className="absolute inset-x-0 top-0 h-[2px] animate-pulse" style={{ backgroundColor: project.color || 'currentColor' }} />

                {/* Header */}
                <div className="flex justify-between items-start mb-8 gap-4">
                    <div className="min-w-0 flex-1">
                        <h2 className="text-xl sm:text-3xl font-bold tracking-[0.2em] uppercase mb-2 truncate" style={{ color: project.color, textShadow: `0 0 20px ${project.color}44` }}>
                            {project.name}
                        </h2>
                        <div className="text-[9px] sm:text-[10px] opacity-60 tracking-[0.3em] uppercase">SYNCHRONISEUR_SYSTÈME — {doneCount}/{total} UNITÉS_SYNCHRONISÉES</div>
                    </div>
                    <button
                        onClick={handleClose}
                        className="p-3 hover:bg-ishimura-red hover:text-black border border-current/20 transition-all group"
                    >
                        <X size={24} className="group-hover:rotate-90 transition-transform duration-300" />
                    </button>
                </div>

                {/* Progress bar */}
                <div className="mb-10">
                    <div className="flex justify-between text-[10px] font-bold tracking-widest mb-2 opacity-40">
                        <span>PROGRESSION_GLOBALE</span>
                        <span>{progress}%</span>
                    </div>
                    <div className="w-full bg-current/5 h-2 border border-current/10 p-[2px]">
                        <div
                            className="h-full transition-all duration-1000 ease-out shadow-[0_0_15px_rgba(current,0.5)]"
                            style={{ width: `${progress}%`, backgroundColor: project.color || 'currentColor' }}
                        />
                    </div>
                </div>

                {/* Sections */}
                <div className="space-y-4">
                    {renderStepSection("OBJECTIFS_CRITIQUES", mainObjectives, "mainObjectives", true)}
                    {renderStepSection("ÉTAPES_MAJEURES", primarySteps, "primarySteps")}
                    {renderStepSection("ÉTAPES_MINEURES", secondarySteps, "secondarySteps")}
                </div>

                {/* Footer */}
                <div className="mt-12 pt-8 border-t border-current/10 flex flex-col sm:flex-row justify-between items-center gap-6">
                    <button
                        onClick={handleClose}
                        className="flex items-center gap-3 text-[10px] font-bold tracking-[0.3em] opacity-40 hover:opacity-100 hover:text-ishimura-amber transition-all uppercase"
                    >
                        <ArrowLeft size={16} />
                        RETOUR_AUX_MISSIONS
                    </button>
                    <div className="text-[9px] sm:text-[10px] font-bold tracking-widest opacity-20 animate-pulse text-center sm:text-right">
                        PROTOCOLE_ISHIMURA_V2.4 // VALIDATION_TRACKER
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProjectValidator;
