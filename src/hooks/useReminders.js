import { useEffect, useRef } from 'react';

export const useReminders = ({
    data,
    todayData,
    coreScore,
    totalInstability,
    activeSkin
}) => {
    const lastNotifiedRef = useRef({});

    const sendNotification = (id, title, body) => {
        if (Notification.permission !== 'granted') return;

        // Avoid duplicate notifications within a short period (e.g., 5 minutes)
        const now = Date.now();
        if (lastNotifiedRef.current[id] && now - lastNotifiedRef.current[id] < 5 * 60 * 1000) {
            return;
        }

        new Notification(title, {
            body,
            icon: '/icons/icon-192x192.png', // We'll add this later
            tag: id,
            silent: false
        });

        lastNotifiedRef.current[id] = now;
    };

    useEffect(() => {
        if (Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }, []);

    useEffect(() => {
        const interval = setInterval(() => {
            const now = new Date();
            const hour = now.getHours();
            const minute = now.getMinutes();

            // 1. Daily Closure Reminder (1h before lastHour)
            const lastHour = data.settings.lastHour || 23;
            if (hour === lastHour - 1 && minute === 0) {
                sendNotification(
                    'daily-closure',
                    'PROTOCOLE_DE_CLÔTURE',
                    'ATTENTION : CLÔTURE_DE_JOURNÉE_DANS_60_MINUTES. SYNCHRONISEZ_VOS_DONNÉES.'
                );
            }

            // 2. Midnight Protocol Reminder
            if (hour === 0 && minute === 0) {
                sendNotification(
                    'midnight-protocol',
                    'PROTOCOLE_MINUIT_EXÉCUTÉ',
                    'SYSTÈME_RÉINITIALISÉ. NOUVELLE_MISSION_DISPONIBLE.'
                );
            }

            // 3. Procrastination Alert (> 70%)
            const dilationRate = totalInstability;
            if (dilationRate > 70) {
                sendNotification(
                    'procrastination-alert',
                    'ALERTE_DÉRIVE_CRITIQUE',
                    `DÉRIVE_DÉTECTÉE : ${dilationRate}%. REPRISE_DES_OPÉRATIONS_IMMÉDIATE_RECOMMANDÉE.`
                );
            }

        }, 60000); // Check every minute

        return () => clearInterval(interval);
    }, [data.settings.lastHour, totalInstability]);

    return null;
};

