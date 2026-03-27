import React, { useState } from 'react';
import { AlertTriangle, X, Send } from 'lucide-react';

const PactReviewModal = ({ isOpen, onClose, onSubmit, activeSkin }) => {
    const [reviewText, setReviewText] = useState('');

    if (!isOpen) return null;

    const skinColor = activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber';
    const skinBorder = activeSkin === 'cyan' ? 'border-ishimura-cyan' : 'border-ishimura-amber';

    const handleSubmit = () => {
        if (!reviewText.trim()) return;
        onSubmit(reviewText.trim());
        setReviewText('');
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ backgroundColor: 'var(--theme-bg-modal)' }}>
            <div className={`w-full max-w-lg border ${skinBorder}/30 relative`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                {/* Header glitch overlay */}
                <div className="absolute inset-x-0 top-0 h-[2px] bg-ishimura-red animate-pulse" />

                <div className="p-4 md:p-8">
                    {/* Title */}
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                            <AlertTriangle size={20} className="text-ishimura-red animate-pulse" />
                            <span className="text-sm font-bold tracking-[0.3em] text-ishimura-red">REVUE_DE_CONTRAT_HEBDOMADAIRE</span>
                        </div>
                        <button onClick={onClose} className="opacity-30 hover:opacity-80 transition-all">
                            <X size={18} />
                        </button>
                    </div>

                    {/* Message */}
                    <div className="border-l-2 border-ishimura-red/50 pl-4 mb-6 space-y-2">
                        <div className="text-[10px] text-ishimura-red/80 tracking-widest font-bold">
                            PROTOCOLE_OMBRE_NON_RESPECTÉ
                        </div>
                        <div className="text-[11px] opacity-50 leading-relaxed">
                            Pour débloquer un nouveau contrat hebdomadaire, tu dois analyser ce qui t'a empêché de tenir tes engagements.
                            Cette réflexion est une partie intégrante du protocole de survie.
                        </div>
                    </div>

                    {/* Textarea */}
                    <div className="mb-6">
                        <label className="text-[9px] opacity-40 tracking-widest mb-2 block">
                            CE_QUI_M'A_EMPÊCHÉ →
                        </label>
                        <textarea
                            autoFocus
                            value={reviewText}
                            onChange={e => setReviewText(e.target.value)}
                            placeholder="Analyse honnête de ce qui s'est passé..."
                            rows={6}
                            className={`w-full border border-current/20 p-4 text-[11px] font-mono focus:outline-none focus:border-current/50 resize-none placeholder:opacity-20 transition-all ${skinColor}`}
                            style={{ backgroundColor: 'var(--theme-bg-input)' }}
                        />
                        <div className="flex justify-end mt-1">
                            <span className="text-[8px] opacity-20">{reviewText.length} caractères</span>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col sm:flex-row gap-3">
                        <button
                            onClick={onClose}
                            className="flex-1 border border-current/20 text-[10px] font-bold tracking-widest py-3 opacity-40 hover:opacity-70 transition-all"
                        >
                            ANNULER
                        </button>
                        <button
                            onClick={handleSubmit}
                            disabled={!reviewText.trim()}
                            className={`flex-1 sm:flex-2 border border-ishimura-red/50 bg-ishimura-red/10 text-ishimura-red text-[10px] font-bold tracking-widest py-3 px-6 transition-all flex items-center justify-center gap-2 ${!reviewText.trim() ? 'opacity-30 cursor-not-allowed' : 'hover:bg-ishimura-red/20'}`}
                        >
                            <Send size={12} />
                            SOUMETTRE_LA_REVUE
                        </button>
                    </div>
                </div>

                <div className="absolute inset-x-0 bottom-0 h-[1px] bg-ishimura-red/30" />
            </div>
        </div>
    );
};

export default PactReviewModal;
