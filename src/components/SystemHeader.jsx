import React from 'react';

const SystemHeader = ({ title, activeSkin }) => {
    const skinColor = activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber';
    const skinGlow = activeSkin === 'cyan' ? 'glow-cyan' : 'glow-amber';
    const skinBg = activeSkin === 'cyan' ? 'bg-ishimura-cyan' : 'bg-ishimura-amber';

    return (
        <header className={`h-16 border-b border-current/20 flex items-center justify-between px-8 bg-black/30 backdrop-blur-sm sticky top-0 z-20 ${skinColor}`}>
            <div className="flex items-center gap-4">
                <div className={`w-1 h-6 ${skinBg} ${skinGlow}`}></div>
                <h2 className={`text-lg font-bold tracking-[0.3em] uppercase ${skinGlow}`}>{title}</h2>
            </div>
            <div className="flex items-center gap-6 text-[10px] tracking-widest opacity-50">
                <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-ishimura-green rounded-full glow-green"></span>
                    <span>LIAISON_COMMUNICATIONS : OK</span>
                </div>
                <div>{new Date().toLocaleTimeString()}</div>
            </div>
        </header>
    );
};

export default SystemHeader;
