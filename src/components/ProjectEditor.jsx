import React, { useState, useEffect } from 'react';
import {
    X, Trash2, Save, ChevronDown, ChevronUp, List,
    CheckCircle, Target, Zap, Shield, Orbit, Brain,
    Construction, Flame, Satellite, Biohazard, Diamond
} from 'lucide-react';

const ProjectEditor = ({
    project, onSave, onClose, onDelete, colors, icons,
    activeSkin, importances
}) => {
    const [formData, setFormData] = useState(project);

    useEffect(() => {
        console.log("Composant ProjectEditor monté");
    }, []);

    return (
        <div className="fixed inset-0 z-[1000] backdrop-blur-xl flex items-center justify-center p-8 pointer-events-auto" style={{ backgroundColor: 'var(--theme-bg-modal)' }}>
            <div className={`w-full max-w-4xl industrial-border ${activeSkin === 'cyan' ? 'border-ishimura-cyan' : 'border-ishimura-amber'} p-8 relative max-h-[90vh] overflow-y-auto`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                <div className="flex justify-between items-start mb-8">
                    <h2 className="text-2xl font-bold tracking-[0.2em] uppercase">ÉDITEUR_C.O.R.E</h2>
                    <div className="flex gap-4">
                        <button onClick={onClose} className="p-2 hover:bg-current/10">
                            <X size={24} />
                        </button>
                    </div>
                </div>

                {/* Contenu de l'éditeur */}
                <div className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Section gauche */}
                        <div className="space-y-6">
                            {/* Nom du projet */}
                            <div className="mb-6">
                                <label className="block text-[10px] uppercase tracking-widest mb-2">
                                    NOM_DU_PROJET
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full border border-current px-4 py-2 font-bold tracking-wider mb-6"
                                    style={{ backgroundColor: 'var(--theme-bg-input)' }}
                                />

                                {/* Liste ordonnable des objectifs */}
                                <div>
                                    <label className="block text-[10px] uppercase tracking-widest mb-2">
                                        ORDONNER_OBJECTIFS (GLISSER_DÉPLACER)
                                    </label>
                                    <div className="space-y-2">
                                        {formData.mainObjectives.map((obj, index) => (
                                            <div
                                                key={obj.id}
                                                className="flex items-center gap-4 px-4 py-3 border border-current/20"
                                                style={{ backgroundColor: 'var(--theme-bg-secondary)' }}
                                                draggable
                                                onDragStart={(e) => e.dataTransfer.setData('text/plain', index)}
                                                onDragOver={(e) => e.preventDefault()}
                                                onDrop={(e) => {
                                                    e.preventDefault();
                                                    const fromIndex = Number(e.dataTransfer.getData('text/plain'));
                                                    const toIndex = index;
                                                    if (fromIndex !== toIndex) {
                                                        const newObjectives = [...formData.mainObjectives];
                                                        const [moved] = newObjectives.splice(fromIndex, 1);
                                                        newObjectives.splice(toIndex, 0, moved);
                                                        setFormData({ ...formData, mainObjectives: newObjectives });
                                                    }
                                                }}
                                            >
                                                <span className="text-[10px] font-bold tracking-widest opacity-30">{index + 1}</span>
                                                <div className="flex-1 text-sm">{obj.text}</div>
                                                <button
                                                    onClick={() => {
                                                        const newObjectives = [...formData.mainObjectives];
                                                        newObjectives.splice(index, 1);
                                                        setFormData({ ...formData, mainObjectives: newObjectives });
                                                    }}
                                                    className="text-ishimura-red/40 hover:text-ishimura-red"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                    <button
                                        onClick={() => {
                                            const newObj = {
                                                id: Date.now(),
                                                text: "NOUVEL_OBJECTIF",
                                                status: "TODO"
                                            };
                                            setFormData({
                                                ...formData,
                                                mainObjectives: [...(formData.mainObjectives || []), newObj]
                                            });
                                        }}
                                        className="mt-2 w-full py-2 border border-dashed border-current/40 text-[10px] font-bold tracking-wide hover:bg-current/5"
                                    >
                                        + AJOUTER_OBJECTIF
                                    </button>
                                </div>
                            </div>

                            {/* Importance */}
                            <div>
                                <label className="block text-[10px] uppercase tracking-widest mb-2">
                                    NIVEAU_DE_PRIORITÉ
                                </label>
                                <div className="grid grid-cols-3 gap-2">
                                    {importances.map(imp => (
                                        <button
                                            key={imp.id}
                                            onClick={() => setFormData({ ...formData, importance: imp.id })}
                                            className={`text-[10px] px-2 py-1 border transition-all ${formData.importance === imp.id
                                                    ? 'bg-current text-black'
                                                    : 'border-current/10 hover:border-current'
                                                }`}
                                        >
                                            {imp.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Section droite (boutons d'action) */}
                        <div className="flex flex-col gap-4">
                            <button
                                onClick={() => {
                                    onSave(formData);
                                    onClose();
                                }}
                                className={`flex items-center justify-center gap-2 px-4 py-3 ${activeSkin === 'cyan'
                                        ? 'bg-ishimura-cyan text-black'
                                        : 'bg-ishimura-amber text-black'
                                    } font-bold tracking-widest`}
                            >
                                <Save size={18} /> SAUVEGARDER
                            </button>
                            <button
                                onClick={onDelete}
                                className="flex items-center justify-center gap-2 px-4 py-3 border border-ishimura-red text-ishimura-red hover:bg-ishimura-red/10 transition-all font-bold tracking-widest"
                            >
                                <Trash2 size={18} /> SUPPRIMER
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProjectEditor;
