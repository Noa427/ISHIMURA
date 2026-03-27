import React, { useMemo } from 'react';
import { AlertTriangle, Wifi, WifiOff, Bell } from 'lucide-react';

const SystemHeader = ({ title, activeSkin, todayData, data }) => {
    const skinColor = activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber';
    const skinGlow = activeSkin === 'cyan' ? 'glow-cyan' : 'glow-amber';
    const skinBg = activeSkin === 'cyan' ? 'bg-ishimura-cyan' : 'bg-ishimura-amber';

    const notifications = useMemo(() => {
        const list = [];
        const now = new Date();
        const currentHour = now.getHours();

        // CRÉNEAU_INCOMPLET
        todayData.slots.forEach(slot => {
            const slotHour = parseInt(slot.time.split(':')[0]);
            if (slotHour < currentHour && slot.objectives.length === 0) {
                list.push({ id: `CRÉNEAU_INCOMPLET_${slot.time}`, message: `CRÉNEAU_${slot.time}_INCOMPLET` });
            }
        });

        // STAGNATION_PROJET
        const stagnantProjects = (data.projects || []).filter(p => p.status === 'active' && (Date.now() - (p.lastModified || 0)) > 48 * 60 * 60 * 1000);
        if (stagnantProjects.length > 0) {
            list.push({ id: 'STAGNATION_PROJET', message: "STAGNATION_DÉTECTÉE" });
        }

        // SURCHARGE_SIGNAL
        const markerInfluence = todayData.slots.reduce((acc, slot) => {
            const slotMultiplier = slot.importance === 'CRITIQUE' ? 3 : slot.importance === 'MENACE' ? 2 : 1;
            const objMarker = slot.objectives.reduce((s, o) => s + (o.status === 'ÉCHEC' ? 15 : o.status === 'BOF' ? 2 : -5), 0);
            return acc + (objMarker * slotMultiplier);
        }, 0);
        if (markerInfluence > 50) {
            list.push({ id: 'SURCHARGE_SIGNAL', message: "SURCHARGE_SIGNAL_CRITIQUE" });
        }

        return list;
    }, [todayData, data.projects]);

    return (
        <header className={`h-16 border-b border-current/20 flex items-center justify-between px-4 sticky top-0 z-20 ${skinColor}`} style={{ backgroundColor: 'var(--theme-bg-header)' }}>
            <div className="flex items-center gap-4 pl-16 lg:pl-0">
                <div className={`w-1 h-6 ${skinBg} ${skinGlow}`}></div>
                <h2 className={`text-lg font-bold tracking-[0.3em] uppercase ${skinGlow}`}>{title}</h2>
            </div>

            <div className="hidden md:flex flex-1 justify-center px-8 overflow-hidden">
                <div className="flex gap-4">
                    {notifications.map(n => (
                        <div key={n.id} className="flex items-center gap-2 px-3 py-1 border border-ishimura-red bg-ishimura-red/10 animate-pulse">
                            <AlertTriangle size={12} className="text-ishimura-red" />
                            <span className="text-[10px] font-bold text-ishimura-red tracking-widest">{n.message}</span>
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex items-center gap-6 text-[10px] tracking-widest opacity-50">
                <div className="hidden sm:flex items-center gap-2">
                    <span className="w-2 h-2 bg-ishimura-green rounded-full glow-green"></span>
                    <span>LIAISON_COMMUNICATIONS : OK</span>
                </div>
                <div className="font-bold">{new Date().toLocaleTimeString()}</div>
            </div>
        </header>
    );
};

export default SystemHeader;
