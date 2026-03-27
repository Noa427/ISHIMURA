import React, { useState, useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';

const SlotModal = ({ isOpen, onClose, onConfirm, activeSkin, editingSlot }) => {
    const [time, setTime] = useState("08:00");
    const [selectedDays, setSelectedDays] = useState(['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi']);
    const [recurrence, setRecurrence] = useState('ALWAYS');
    const [scope, setScope] = useState('GLOBAL');

    useEffect(() => {
        if (editingSlot) {
            setTime(editingSlot.time);
            setSelectedDays(editingSlot.days || []);
            setRecurrence(editingSlot.recurrence || 'ALWAYS');
            setScope('GLOBAL'); // Reset scope to GLOBAL when opening for edit
        } else {
            setTime("08:00");
            setSelectedDays(['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi']);
            setRecurrence('ALWAYS');
            setScope('GLOBAL');
        }
    }, [editingSlot, isOpen]);

    if (!isOpen) return null;

    const skinColor = activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber';
    const skinBorder = activeSkin === 'cyan' ? 'border-ishimura-cyan' : 'border-ishimura-amber';
    const skinBg = activeSkin === 'cyan' ? 'bg-ishimura-cyan' : 'bg-ishimura-amber';

    const days = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

    return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center backdrop-blur-md p-4 animate-in fade-in duration-300" style={{ backgroundColor: 'var(--theme-bg-modal)' }}>
            <div className={`w-full max-w-2xl industrial-border shadow-2xl ${skinBorder} p-4 md:p-8 relative overflow-hidden pointer-events-auto`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                <div className="flex justify-between items-center mb-8">
                    <h3 className={`text-xl font-bold tracking-widest ${skinColor} uppercase`}>
                        {editingSlot ? 'MODIFIER_CRÉNEAU_HORAIRE' : 'CONFIG_CRÉNEAU_HORAIRE'}
                    </h3>
                    <button onClick={onClose} className="opacity-40 hover:opacity-100 transition-all"><X size={20} /></button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* TIME & RECURRENCE */}
                    <div className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold opacity-40 uppercase">HEURE_DU_CRÉNEAU</label>
                            <input
                                type="time"
                                value={time}
                                onChange={(e) => setTime(e.target.value)}
                                className={`w-full bg-transparent border-b-2 ${skinBorder} p-3 text-2xl font-bold ${skinColor} focus:outline-none`}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-bold opacity-40 uppercase">RÉCURRENCE</label>
                            <div className="flex gap-2">
                                {[
                                    { id: 'WEEK', label: 'CETTE_SEMAINE' },
                                    { id: 'MONTH', label: 'CE_MOIS' },
                                    { id: 'ALWAYS', label: 'TOUJOURS' }
                                ].map(rec => (
                                    <button
                                        key={rec.id}
                                        onClick={() => setRecurrence(rec.id)}
                                        className={`flex-1 text-[8px] font-bold py-3 border transition-all ${recurrence === rec.id ? `${skinBorder} ${skinBg} text-black` : 'border-current/10 opacity-40 hover:opacity-100'}`}
                                    >
                                        {rec.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* DAYS */}
                    <div className="space-y-4">
                        <label className="text-[10px] font-bold opacity-40 uppercase">JOURS_D'ACTIVATION</label>
                        <div className="grid grid-cols-2 gap-2">
                            {days.map((day) => (
                                <button
                                    key={day}
                                    onClick={() => {
                                        const newDays = selectedDays.includes(day)
                                            ? selectedDays.filter(d => d !== day)
                                            : [...selectedDays, day];
                                        setSelectedDays(newDays);
                                    }}
                                    className={`text-[8px] font-bold py-2 border transition-all ${selectedDays.includes(day) ? `${skinBorder} ${skinBg}/10 ${skinColor}` : 'border-current/10 opacity-40'}`}
                                >
                                    {day.toUpperCase()}
                                </button>
                            ))}
                            <button
                                onClick={() => setSelectedDays(days)}
                                className="col-span-2 text-[8px] font-bold py-2 border border-current/30 hover:bg-current/10 uppercase"
                            >
                                TOUTE_LA_SEMAINE
                            </button>
                        </div>
                        <div className="text-[8px] opacity-30 italic uppercase">VIDE = AUCUN_JOUR (CRÉNEAU_INACTIF)</div>
                    </div>
                </div>

                {/* SCOPE SELECTION (Only for editing) */}
                {editingSlot && (
                    <div className="mt-8 pt-6 border-t border-current/10 space-y-4">
                        <label className="text-[10px] font-bold opacity-40 uppercase tracking-widest flex items-center gap-2">
                            <span className={`w-1 h-3 ${skinBg}`}></span> PORTÉE_DE_LA_MODIFICATION
                        </label>
                        <div className="grid grid-cols-2 gap-4">
                            <button
                                onClick={() => setScope('LOCAL')}
                                className={`p-4 border transition-all flex flex-col items-start gap-1 ${scope === 'LOCAL' ? `${skinBorder} ${skinBg}/10 ${skinColor}` : 'border-current/10 opacity-40 hover:opacity-100'}`}
                            >
                                <span className="text-[10px] font-bold tracking-widest">CETTE_JOURNÉE_UNIQUEMENT</span>
                                <span className="text-[8px] opacity-50">MODIFICATION_LOCALE_SANS_IMPACT_SUR_LE_MODÈLE</span>
                            </button>
                            <button
                                onClick={() => setScope('GLOBAL')}
                                className={`p-4 border transition-all flex flex-col items-start gap-1 ${scope === 'GLOBAL' ? `${skinBorder} ${skinBg}/10 ${skinColor}` : 'border-current/10 opacity-40 hover:opacity-100'}`}
                            >
                                <span className="text-[10px] font-bold tracking-widest">TOUS_LES_JOURS_À_VENIR</span>
                                <span className="text-[8px] opacity-50">MISE_À_JOUR_DU_MODÈLE_ET_DE_L_HISTORIQUE_FUTUR</span>
                            </button>
                        </div>
                    </div>
                )}

                <div className="flex justify-end gap-4 mt-8 pt-8 border-t border-current/10">
                    <button onClick={onClose} className="px-6 py-2 text-[10px] font-bold tracking-widest opacity-40 hover:opacity-100 uppercase">ANNULER</button>
                    <button
                        onClick={() => onConfirm({ time, days: selectedDays, recurrence }, scope)}
                        className={`px-8 py-3 ${skinBg} text-black font-bold text-xs tracking-widest hover:opacity-80 transition-all flex items-center gap-2 shadow-neon-amber`}
                    >
                        <CheckCircle2 size={16} /> {editingSlot ? 'METTRE_À_JOUR_CRÉNEAU' : 'ENREGISTRER_CRÉNEAU'}
                    </button>
                </div>
                <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-50 opacity-[0.05] scanline-move"></div>
            </div>
        </div>
    );
};

export default SlotModal;
