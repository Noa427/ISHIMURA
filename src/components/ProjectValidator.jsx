import React from 'react';
import { Lock, CheckCircle2, MoreVertical } from 'lucide-react';

const ProjectValidator = ({ project, onValidate, onClose }) => {
    // Calculate locked status based on parallel tracks rule
    const objectivesWithStatus = (project.mainObjectives || []).map((obj, i) => ({
        ...obj,
        isLocked: i > 1 && project.mainObjectives[i-2].status !== 'done'
    }));

    return (
        <div className="fixed inset-0 z-[1000] bg-black/90 backdrop-blur-xl flex items-center justify-center p-8 pointer-events-auto">
            <div className={`w-full max-w-3xl industrial-border bg-black p-8 relative max-h-[90vh] overflow-y-auto ${project.color ? 'border-' + project.color : 'border-current'}`}>
                <div className="flex justify-between items-start mb-8">
                    <h2 className="text-2xl font-bold tracking-wide uppercase" style={{ color: project.color }}>
                        VALIDATEUR_PARALLEL_TRACKS
                    </h2>
                    <div className="flex gap-4">
                        <button onClick={onClose} className="p-2 hover:bg-current/10">
                            <X size={24} />
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                    {objectivesWithStatus.map((obj, i) => (
                        <div 
                            key={obj.id}
                            className={`p-4 border-2 flex items-center justify-between transition-all ${
                                obj.status === 'done' 
                                    ? 'border-ishimura-green bg-ishimura-green/10 text-ishimura-green' 
                                    : obj.isLocked
                                        ? 'border-ishimura-gray/30 bg-black/20 text-ishimura-gray/40'
                                        : 'border-current/50 hover:border-current bg-black/30'
                            }`}
                        >
                            <div className="flex items-center gap-4">
                                {obj.isLocked ? (
                                    <Lock size={18} className="flex-shrink-0" />
                                ) : obj.status === 'done' ? (
                                    <CheckCircle2 size={18} className="flex-shrink-0" />
                                ) : (
                                    <MoreVertical size={18} className="flex-shrink-0" />
                                )}
                                <span className={`font-bold tracking-wide ${
                                    obj.status === 'done' ? 'line-through' : ''
                                }`}>
                                    {obj.text}
                                </span>
                            </div>
                            {!obj.isLocked && obj.status !== 'done' && (
                                <button
                                    onClick={() => onValidate(obj.id)}
                                    className="px-3 py-1 text-[10px] font-bold tracking-widest border border-current hover:bg-current/10 transition-all"
                                >
                                    VALIDER
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default ProjectValidator;
