import React, { useState } from 'react';
import { MessageSquare, CheckCircle2, AlertTriangle } from 'lucide-react';

const FeedbackModal = ({ isOpen, date, onSubmit, onClose, activeSkin }) => {
    const [text, setText] = useState('');
    const [error, setError] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = () => {
        if (!text.trim()) {
            setError(true);
            return;
        }
        onSubmit(date, text);
        setText('');
        setError(false);
    };

    const skinColor = activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber';
    const skinBorder = activeSkin === 'cyan' ? 'border-ishimura-cyan' : 'border-ishimura-amber';
    const skinBg = activeSkin === 'cyan' ? 'bg-ishimura-cyan' : 'bg-ishimura-amber';
    const skinGlow = activeSkin === 'cyan' ? 'glow-cyan' : 'glow-amber';
    const skinShadow = activeSkin === 'cyan' ? 'shadow-neon-cyan' : 'shadow-neon-amber';

    return (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center backdrop-blur-md p-4 animate-in fade-in duration-500" style={{ backgroundColor: 'var(--theme-bg-modal)' }}>
            <div className={`industrial-border max-w-2xl w-full relative overflow-hidden border-current/20 shadow-xl`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                {/* Header */}
                <div className={`flex items-center gap-4 p-6 border-b border-current/10 bg-current/5`}>
                    <div className={`p-3 border-2 ${skinBorder} ${skinShadow}`}>
                        <MessageSquare size={24} className={skinColor} />
                    </div>
                    <div>
                        <h2 className={`text-xl font-bold tracking-[0.3em] uppercase ${skinColor} ${skinGlow}`}>RAPPORT_D_OPÉRATION_OBLIGATOIRE</h2>
                        <div className="text-[10px] font-bold opacity-40 tracking-[0.2em] mt-1 uppercase">DATE_DU_LOG : {date}</div>
                    </div>
                </div>

                <div className="p-8 space-y-6">
                    {/* Content */}
                    <div className="space-y-4">
                        <div className="flex items-start gap-3 p-4 bg-ishimura-red/5 border border-ishimura-red/20">
                            <AlertTriangle size={16} className="text-ishimura-red flex-shrink-0 mt-0.5" />
                            <p className="text-[10px] font-bold text-ishimura-red/80 leading-relaxed uppercase">
                                DÉRIVE_DÉTECTÉE. VEUILLEZ_ENREGISTRER_UN_COMPTE_RENDU_DÉTAILLÉ_SUR_LES_CAUSES_DE_L'ÉCHEC_AVANT_DE_CLÔTURER_LE_LOG.
                            </p>
                        </div>

                        <div className="relative">
                            <textarea
                                autoFocus
                                value={text}
                                onChange={(e) => { setText(e.target.value); setError(false); }}
                                placeholder="SAISIR_RAPPORT_ICI..."
                                className={`w-full h-48 bg-black/40 border ${error ? 'border-ishimura-red' : 'border-current/20'} p-4 text-xs font-mono focus:outline-none focus:border-current transition-all placeholder:opacity-10 resize-none custom-scrollbar`}
                            />
                            {error && (
                                <div className="absolute bottom-2 right-2 text-[8px] font-bold text-ishimura-red uppercase animate-pulse">
                                    CHAMP_REQUIS
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="flex justify-between items-center pt-4">
                        <button
                            onClick={onClose}
                            className={`px-6 py-4 border border-current/20 text-[10px] font-bold hover:bg-current/5 transition-all uppercase`}
                        >
                            FERMER
                        </button>
                        <button
                            onClick={handleSubmit}
                            className={`px-10 py-4 ${skinBg} text-black font-bold text-xs tracking-[0.3em] hover:opacity-80 transition-all ${skinShadow} uppercase flex items-center gap-3`}
                        >
                            <CheckCircle2 size={18} /> ENREGISTRER_ET_VALIDER
                        </button>
                    </div>
                </div>

                {/* Scanline effect */}
                <div className="absolute inset-0 pointer-events-none opacity-[0.03] scanline-move"></div>
            </div>
        </div>
    );
};


export default FeedbackModal;
