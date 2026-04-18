import React, { useState } from 'react';
import { Play, Pause, RotateCcw, Coffee, Zap, Bell, BellOff } from 'lucide-react';
import { usePomodoro } from '../hooks/usePomodoro';

const PomodoroTimer = ({ activeSkin }) => {
    const { state: pomodoroState, start: startTimer, pause: pauseTimer, reset: resetTimer } = usePomodoro();
    const status = pomodoroState?.status?.toLowerCase() ?? 'idle';
    const type = pomodoroState?.type ?? 'WORK';
    const timeLeft = pomodoroState?.time_left ?? 25 * 60;
    const cyclesCompleted = pomodoroState?.cycles_completed ?? 0;
    const [notificationsEnabled, setNotificationsEnabled] = useState(false);

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const borderColor = activeSkin === 'cyan' ? 'border-ishimura-cyan/30' : 'border-ishimura-amber/30';
    const glowClass = type === 'WORK' ? 'glow-stasis' : 'glow-amber';
    const accentColor = type === 'WORK' ? 'text-ishimura-cyan' : 'text-ishimura-amber';

    return (
        <div className="industrial-border p-6 flex flex-col justify-between min-h-[220px] relative overflow-hidden group">
            {/* Background Decoration */}
            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                {type === 'WORK' ? <Zap size={40} /> : <Coffee size={40} />}
            </div>

            <div className="flex justify-between items-start mb-4">
                <div>
                    <div className="text-[10px] opacity-50 tracking-[0.3em] uppercase mb-1">MODULE_DE_FOCUS_v2.0</div>
                    <div className={`text-xs font-bold tracking-widest uppercase ${accentColor}`}>
                        {type === 'WORK' ? 'PROTOCOLE_FOCUS' : type === 'SHORT_BREAK' ? 'PAUSE_COURTE' : 'PAUSE_LONGUE'}
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <div className="text-[8px] opacity-40 font-bold uppercase">CYCLES: {cyclesCompleted}</div>
                    <button
                        onClick={() => setNotificationsEnabled(!notificationsEnabled)}
                        className={`p-1 transition-colors ${notificationsEnabled ? 'text-ishimura-green' : 'opacity-20'}`}
                        title={notificationsEnabled ? "Notifications activées" : "Notifications désactivées"}
                    >
                        {notificationsEnabled ? <Bell size={12} /> : <BellOff size={12} />}
                    </button>
                </div>
            </div>

            <div className={`text-6xl font-bold font-mono text-center my-4 ${accentColor} ${glowClass} tracking-tighter`}>
                {formatTime(timeLeft)}
            </div>

            <div className="grid grid-cols-2 gap-2 mt-2">
                {status !== 'running' ? (
                    <button
                        onClick={startTimer}
                        className={`flex items-center justify-center gap-2 py-2 border ${borderColor} hover:bg-current/10 transition-all text-[10px] font-bold tracking-widest uppercase`}
                    >
                        <Play size={12} />
                        {status === 'paused' ? 'REPRENDRE' : 'DÉMARRER'}
                    </button>
                ) : (
                    <button
                        onClick={pauseTimer}
                        disabled={type !== 'WORK'}
                        className={`flex items-center justify-center gap-2 py-2 border ${borderColor} ${type === 'WORK' ? 'hover:bg-current/10' : 'opacity-20 cursor-not-allowed'} transition-all text-[10px] font-bold tracking-widest uppercase`}
                    >
                        <Pause size={12} />
                        PAUSE
                    </button>
                )}
                <button
                    onClick={resetTimer}
                    className={`flex items-center justify-center gap-2 py-2 border ${borderColor} hover:bg-current/10 transition-all text-[10px] font-bold tracking-widest uppercase opacity-60 hover:opacity-100`}
                >
                    <RotateCcw size={12} />
                    ARRÊTER
                </button>
            </div>

            {/* Cycle Progress Dots */}
            <div className="flex justify-center gap-1 mt-4">
                {[1, 2, 3, 4].map(i => (
                    <div
                        key={i}
                        className={`w-1.5 h-1.5 border ${borderColor} ${cyclesCompleted % 4 >= i ? 'bg-ishimura-cyan shadow-neon-cyan' : 'bg-transparent'}`}
                    ></div>
                ))}
            </div>
        </div>
    );
};

export default PomodoroTimer;

