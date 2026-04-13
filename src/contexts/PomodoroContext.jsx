import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';

const PomodoroContext = createContext();

const DURATIONS = {
    WORK: 25 * 60,
    SHORT_BREAK: 5 * 60,
    LONG_BREAK: 15 * 60
};

export const PomodoroProvider = ({ children, addPomodoroLog }) => {
    const [status, setStatus] = useState('idle'); // idle, running, paused
    const [type, setType] = useState('WORK'); // WORK, SHORT_BREAK, LONG_BREAK
    const [timeLeft, setTimeLeft] = useState(DURATIONS.WORK);
    const [cyclesCompleted, setCyclesCompleted] = useState(0);
    const [notificationsEnabled, setNotificationsEnabled] = useState(false);
    const [currentSession, setCurrentSession] = useState(null);
    const [lastSessionEndTime, setLastSessionEndTime] = useState(null);
    const [isPausing, setIsPausing] = useState(false); // Lock for double pause

    const timerRef = useRef(null);

    const sendNotification = useCallback((title, body) => {
        if (notificationsEnabled && Notification.permission === "granted") {
            new Notification(title, { body, icon: '/favicon.ico' });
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

        const now = Date.now();
        const sessionData = {
            type,
            startTime: currentSession?.startTime,
            endTime: now,
            pauses: currentSession?.pauses || [],
            idleTimeBefore: currentSession?.idleTimeBefore || 0,
            completed: true
        };

        if (addPomodoroLog) {
            addPomodoroLog(sessionData);
        }

        setLastSessionEndTime(now);
        setCurrentSession(null);

        if (type === 'WORK') {
            const newCycles = cyclesCompleted + 1;
            setCyclesCompleted(newCycles);

            if (newCycles % 4 === 0) {
                setType('LONG_BREAK');
                setTimeLeft(DURATIONS.LONG_BREAK);
                sendNotification("CYCLE_DE_TRAVAIL_TERMINÉ", "PASSEZ_EN_PAUSE_LONGUE (15 MIN).");
            } else {
                setType('SHORT_BREAK');
                setTimeLeft(DURATIONS.SHORT_BREAK);
                sendNotification("CYCLE_DE_TRAVAIL_TERMINÉ", "PASSEZ_EN_PAUSE (5 MIN).");
            }
        } else {
            setType('WORK');
            setTimeLeft(DURATIONS.WORK);
            sendNotification("PAUSE_TERMINÉE", "PRÊT_POUR_UN_NOUVEAU_CYCLE_DE_TRAVAIL.");
        }
    }, [type, cyclesCompleted, sendNotification, currentSession, addPomodoroLog]);

    const startTimer = useCallback(() => {
        if (status === 'running') return;

        const now = Date.now();
        if (status === 'idle') {
            let idleTime = 0;
            if (lastSessionEndTime) {
                idleTime = Math.min(now - lastSessionEndTime, 30 * 60 * 1000);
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
        timerRef.current = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    handleTimerEnd();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    }, [status, type, lastSessionEndTime, currentSession, handleTimerEnd]);

    const pauseTimer = useCallback(() => {
        if (type !== 'WORK' || status !== 'running' || isPausing) return;

        setIsPausing(true);
        clearInterval(timerRef.current);
        setStatus('paused');

        const now = Date.now();
        setCurrentSession(prev => ({
            ...prev,
            pauses: [...prev.pauses, { start: now }]
        }));

        // Brief lock to prevent double-pause
        setTimeout(() => setIsPausing(false), 300);
    }, [type, status, isPausing]);

    const resetTimer = useCallback(() => {
        clearInterval(timerRef.current);
        if (status !== 'idle' && currentSession) {
            if (addPomodoroLog) {
                addPomodoroLog({
                    ...currentSession,
                    endTime: Date.now(),
                    completed: false,
                    stopped: true
                });
            }
        }
        setStatus('idle');
        setTimeLeft(DURATIONS[type]);
        setCurrentSession(null);
    }, [status, currentSession, type, addPomodoroLog]);

    useEffect(() => {
        return () => clearInterval(timerRef.current);
    }, []);

    const contextValue = useMemo(() => ({
        status, type, timeLeft, cyclesCompleted, notificationsEnabled,
        setNotificationsEnabled, startTimer, pauseTimer, resetTimer, setType, setTimeLeft
    }), [status, type, timeLeft, cyclesCompleted, notificationsEnabled, startTimer, pauseTimer, resetTimer]);

    return (
        <PomodoroContext.Provider value={contextValue}>
            {children}
        </PomodoroContext.Provider>
    );
};

export const usePomodoro = () => {
    const context = useContext(PomodoroContext);
    if (!context) {
        throw new Error('usePomodoro must be used within a PomodoroProvider');
    }
    return context;
};
