import React, { useRef } from 'react';
import { CheckCircle2 } from 'lucide-react';

const Modal = ({ isOpen, onClose, onConfirm, title, defaultValue = "", activeSkin }) => {
    const inputRef = useRef(null);
    if (!isOpen) return null;

    const skinColor = activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber';
    const skinBorder = activeSkin === 'cyan' ? 'border-ishimura-cyan' : 'border-ishimura-amber';
    const skinBg = activeSkin === 'cyan' ? 'bg-ishimura-cyan' : 'bg-ishimura-amber';

    return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center backdrop-blur-md p-4 animate-in fade-in duration-300" style={{ backgroundColor: 'var(--theme-bg-modal)' }}>
            <div className={`w-full max-w-md industrial-border shadow-2xl ${skinBorder} p-8 relative overflow-hidden pointer-events-auto`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                <h3 className={`text-xl font-bold mb-8 tracking-widest ${skinColor} uppercase`}>{title}</h3>
                <input
                    ref={inputRef}
                    autoFocus
                    type="text"
                    defaultValue={defaultValue}
                    className={`w-full border-b-2 ${skinBorder} p-4 text-xl focus:outline-none ${skinColor} placeholder:opacity-10 mb-8`}
                    style={{ backgroundColor: 'var(--theme-bg-input)' }}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            onConfirm(e.target.value);
                            e.target.value = '';
                        }
                        if (e.key === 'Escape') onClose();
                    }}
                />
                <div className="flex justify-end gap-4">
                    <button onClick={onClose} className="px-6 py-2 text-[10px] font-bold tracking-widest opacity-40 hover:opacity-100 uppercase">ANNULER</button>
                    <button
                        onClick={() => {
                            if (inputRef.current) {
                                onConfirm(inputRef.current.value);
                                inputRef.current.value = '';
                            }
                        }}
                        className={`px-8 py-3 ${skinBg} text-black font-bold text-xs tracking-widest hover:opacity-80 transition-all flex items-center gap-2 shadow-neon-amber`}
                    >
                        <CheckCircle2 size={16} /> CONFIRMER
                    </button>
                </div>
                <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-50 opacity-[0.05] scanline-move"></div>
            </div>
        </div>
    );
};

export default Modal;
