import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Play, Pause, RotateCcw, Coffee, Zap, Bell, BellOff } from 'lucide-react';

const DURATIONS = {
    WORK: 25 * 60,
    SHORT_BREAK: 5 * 60,
    LONG_BREAK: 15 * 60
};

const PomodoroTimer = ({ stasisTimer, setStasisTimer, setIsStasisActive, activeSkin, addPomodoroLog }) => {
    const [status, setStatus] = useState('idle'); // idle, running, paused
    const [type, setType] = useState('WORK'); // WORK, SHORT_BREAK, LONG_BREAK
    const [cyclesCompleted, setCyclesCompleted] = useState(0);
    const [notificationsEnabled, setNotificationsEnabled] = useState(false);

    // Logging state
    const [currentSession, setCurrentSession] = useState(null);
    const [lastSessionEndTime, setLastSessionEndTime] = useState(null);

    const timerRef = useRef(null);

    // Sync with global stasisTimer if it's 0 (reset case)
    useEffect(() => {
        if (stasisTimer === 0 && status === 'idle') {
            setStasisTimer(DURATIONS[type]);
        }
    }, [type, stasisTimer, status, setStasisTimer]);

    const requestNotificationPermission = useCallback(async () => {
        if (!("Notification" in window)) {
            console.log("This browser does not support desktop notification");
            return;
        }

        if (Notification.permission === "granted") {
            setNotificationsEnabled(true);
        } else if (Notification.permission !== "denied") {
            const permission = await Notification.requestPermission();
            if (permission === "granted") {
                setNotificationsEnabled(true);
            }
        }
    }, []);

    useEffect(() => {
        requestNotificationPermission();
    }, [requestNotificationPermission]);

    const sendNotification = useCallback((title, body) => {
        if (notificationsEnabled && Notification.permission === "granted") {
            new Notification(title, { body, icon: '/favicon.ico' });
            // Play a simple beep
            try {
                const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                const oscillator = audioCtx.createOscillator();
                const gainNode = audioCtx.createGain();
                oscillator.connect(gainNode);
                gainNode.connect(audioCtx.destination);
                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(440, audioCtx.currentTime);
                gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
                oscillator.start();
                oscillator.stop(audioCtx.currentTime + 0.5);
            } catch (e) {
                console.error("Audio error", e);
            }
        }
    }, [notificationsEnabled]);

    const handleTimerEnd = useCallback(() => {
        clearInterval(timerRef.current);
        setStatus('idle');
        setIsStasisActive(false);

        const now = Date.now();
        const sessionData = {
            type,
            startTime: currentSession?.startTime,
            endTime: now,
            pauses: currentSession?.pauses || [],
            idleTimeBefore: currentSession?.idleTimeBefore || 0,
            completed: true
        };
        addPomodoroLog(sessionData);
        setLastSessionEndTime(now);
        setCurrentSession(null);

        if (type === 'WORK') {
            const newCycles = cyclesCompleted + 1;
            setCyclesCompleted(newCycles);

            if (newCycles % 4 === 0) {
                setType('LONG_BREAK');
                setStasisTimer(DURATIONS.LONG_BREAK);
                sendNotification("CYCLE_DE_TRAVAIL_TERMINÉ", "PASSEZ_EN_PAUSE_LONGUE (15 MIN).");
            } else {
                setType('SHORT_BREAK');
                setStasisTimer(DURATIONS.SHORT_BREAK);
                sendNotification("CYCLE_DE_TRAVAIL_TERMINÉ", "PASSEZ_EN_PAUSE (5 MIN).");
            }
        } else {
            setType('WORK');
            setStasisTimer(DURATIONS.WORK);
            sendNotification("PAUSE_TERMINÉE", "PRÊT_POUR_UN_NOUVEAU_CYCLE_DE_TRAVAIL.");
        }
    }, [type, cyclesCompleted, setStasisTimer, setIsStasisActive, sendNotification, currentSession, addPomodoroLog]);

    const startTimer = () => {
        const now = Date.now();
        if (status === 'idle') {
            let idleTime = 0;
            if (lastSessionEndTime) {
                idleTime = Math.min(now - lastSessionEndTime, 30 * 60 * 1000); // Max 30 min
            }
            setCurrentSession({
                type,
                startTime: now,
                idleTimeBefore: idleTime,
                pauses: []
            });
        } else if (status === 'paused') {
            const updatedPauses = [...currentSession.pauses];
            if (updatedPauses.length > 0) {
                updatedPauses[updatedPauses.length - 1].end = now;
            }
            setCurrentSession({ ...currentSession, pauses: updatedPauses });
        }

        setStatus('running');
        setIsStasisActive(true);
        timerRef.current = setInterval(() => {
            setStasisTimer(prev => {
                if (prev <= 1) {
                    handleTimerEnd();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    const pauseTimer = () => {
        if (type !== 'WORK') return; // Cannot pause during breaks
        clearInterval(timerRef.current);
        setStatus('paused');
        setIsStasisActive(false);

        const now = Date.now();
        setCurrentSession({
            ...currentSession,
            pauses: [...currentSession.pauses, { start: now }]
        });
    };

    const resetTimer = () => {
        clearInterval(timerRef.current);
        if (status !== 'idle' && currentSession) {
            addPomodoroLog({
                ...currentSession,
                endTime: Date.now(),
                completed: false,
                stopped: true
            });
        }
        setStatus('idle');
        setIsStasisActive(false);
        setStasisTimer(DURATIONS[type]);
        setCurrentSession(null);
    };

    useEffect(() => {
        return () => clearInterval(timerRef.current);
    }, []);

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const skinColor = activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber';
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
                {formatTime(stasisTimer)}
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
