import React from 'react';
import { CheckCircle2 } from 'lucide-react';

const AlertModal = ({ isOpen, onClose, title, message, activeSkin }) => {
    if (!isOpen) return null;

    const skinColor = activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber';
    const skinBorder = activeSkin === 'cyan' ? 'border-ishimura-cyan' : 'border-ishimura-amber';
    const skinBg = activeSkin === 'cyan' ? 'bg-ishimura-cyan' : 'bg-ishimura-amber';

    return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-300">
            <div className={`w-full max-w-md industrial-border bg-black/90 shadow-2xl ${skinBorder} p-8 relative overflow-hidden pointer-events-auto`}>
                <h3 className={`text-xl font-bold mb-4 tracking-widest ${skinColor} uppercase`}>{title}</h3>
                <p className="text-xs font-mono opacity-60 leading-relaxed mb-8 uppercase">{message}</p>
                <button
                    onClick={onClose}
                    className={`w-full py-3 ${skinBg} text-black font-bold text-xs tracking-widest hover:opacity-80 transition-all shadow-neon-amber uppercase`}
                >
                    ACCEPTER_ET_CONTINUER
                </button>
                <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-50 opacity-[0.05] scanline-move"></div>
            </div>
        </div>
    );
};

export default AlertModal;
