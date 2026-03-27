import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

const ConfirmModal = ({ isOpen, onClose, onConfirm, title, message, activeSkin }) => {
    if (!isOpen) return null;

    const skinColor = activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber';
    const skinBorder = activeSkin === 'cyan' ? 'border-ishimura-cyan' : 'border-ishimura-amber';
    const skinBg = activeSkin === 'cyan' ? 'bg-ishimura-cyan' : 'bg-ishimura-amber';

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center backdrop-blur-md p-4 animate-in zoom-in-95 duration-300" style={{ backgroundColor: 'var(--theme-bg-modal)' }}>
            <div className={`w-full max-w-lg industrial-border border-ishimura-red shadow-[0_0_50px_rgba(255,0,0,0.2)] p-6 md:p-10 relative overflow-hidden pointer-events-auto`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                <div className="flex items-center gap-4 mb-6 text-ishimura-red">
                    <AlertTriangle size={32} className="animate-pulse" />
                    <h3 className="text-2xl font-bold tracking-[0.2em] uppercase">{title}</h3>
                </div>
                <p className="text-sm font-mono opacity-60 leading-relaxed mb-10 uppercase">{message}</p>
                <div className="flex flex-col sm:flex-row justify-end gap-4">
                    <button onClick={onClose} className="px-8 py-3 border border-current/20 hover:bg-current/10 text-xs font-bold tracking-widest transition-all uppercase">ANNULER_PROCÉDURE</button>
                    <button onClick={onConfirm} className="px-10 py-3 bg-ishimura-red text-black font-bold text-xs tracking-widest hover:bg-ishimura-red/80 transition-all shadow-[0_0_20px_rgba(255,0,0,0.4)] uppercase">CONFIRMER_TERMINATION</button>
                </div>
                <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-50 opacity-[0.05] scanline-move"></div>
            </div>
        </div>
    );
};

export default ConfirmModal;
