import React from 'react';
import { Book } from 'lucide-react';

const ArchivesView = ({ data, logView, setLogView, setActivePage, setCurrentDate }) => {
    const getJournalData = () => {
        const history = Object.entries(data.history).sort((a, b) => b[0].localeCompare(a[0]));
        if (logView === 'jours') return history;

        const groups = {};
        history.forEach(([date, day]) => {
            const key = logView === 'semaines'
                ? `SEMAINE_${getWeekNumber(new Date(date))}`
                : new Date(date).toLocaleString('default', { month: 'long', year: 'numeric' }).toUpperCase();
            if (!groups[key]) groups[key] = [];
            groups[key].push({ date, day });
        });
        return Object.entries(groups);
    };

    const getWeekNumber = (d) => {
        d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
        d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
        var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        var weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
        return weekNo;
    };

    const journalData = getJournalData();

    return (
        <div className="p-4 md:p-8 space-y-8 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
                <h3 className="text-xl font-bold tracking-[0.3em] uppercase">ARCHIVES_DE_MISSION</h3>
                <div className="flex border border-ishimura-cyan/30 overflow-hidden">
                    {['jours', 'semaines', 'mois'].map(v => (
                        <button
                            key={v}
                            onClick={() => setLogView(v)}
                            className={`px-6 py-2 text-[10px] font-bold tracking-widest transition-all text-center ${logView === v ? 'bg-ishimura-cyan text-black' : 'opacity-40 hover:opacity-100 hover:bg-ishimura-cyan/10'}`}
                        >
                            {v.toUpperCase()}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
                {journalData.map(([key, value]) => {
                    if (logView === 'jours') {
                        const date = key;
                        const day = value;
                        const allStatuses = [];
                        day.slots.forEach(s => {
                            s.objectives.forEach(o => allStatuses.push(o.status));
                            Object.values(s.parameterStatuses || {}).forEach(st => allStatuses.push(st));
                        });
                        const total = allStatuses.length;
                        const stable = allStatuses.filter(s => s === 'STABLE').length;
                        const percent = total > 0 ? Math.round((stable / total) * 100) : 0;
                        const hasFailures = allStatuses.some(s => s === 'ÉCHEC');
                        const isPerfect = allStatuses.every(s => s === 'STABLE') && allStatuses.length > 0;
                        const statusColor = isPerfect ? 'bg-ishimura-green glow-green' : hasFailures ? 'bg-ishimura-red glow-red' : 'bg-ishimura-amber glow-amber';
                        const statusText = isPerfect ? 'text-ishimura-green' : hasFailures ? 'text-ishimura-red' : 'text-ishimura-amber';

                        return (
                            <div key={date} onClick={() => { setCurrentDate(new Date(date + 'T12:00:00')); setActivePage('journee'); }} className="industrial-border p-4 md:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between cursor-pointer hover:bg-current/5 transition-all group gap-4">
                                <div className="flex items-center gap-6">
                                    <div className={`w-1 h-8 ${statusColor}`}></div>
                                    <div className="text-lg font-bold tracking-widest">{date}</div>
                                </div>
                                <div className="flex items-center gap-6">
                                    <div className="text-right">
                                        <div className="text-[8px] opacity-40 uppercase">EFFICACITÉ</div>
                                        <div className={`font-bold text-xl ${statusText}`}>{percent}%</div>
                                    </div>
                                </div>
                            </div>
                        );
                    } else {
                        const groupName = key;
                        const items = value;
                        const avg = Math.round(items.reduce((acc, item) => {
                            const d = item.day;
                            const t = d.slots.reduce((a, s) => a + s.objectives.length + Object.keys(s.parameterStatuses || {}).length, 0);
                            const s = d.slots.reduce((a, s) => a + s.objectives.filter(o => o.status === 'STABLE').length + Object.values(s.parameterStatuses || {}).filter(st => st === 'STABLE').length, 0);
                            return acc + (t > 0 ? (s / t) : 0);
                        }, 0) / items.length * 100);

                        const statusText = avg === 100 ? 'text-ishimura-green' : avg < 50 ? 'text-ishimura-red' : 'text-ishimura-amber';

                        return (
                            <div key={groupName} className="industrial-border p-6 flex justify-between items-center">
                                <div>
                                    <div className="text-lg font-bold tracking-[0.2em]">{groupName}</div>
                                    <div className="text-[8px] opacity-30 uppercase mt-1">{items.length} ARCHIVES_SYNCHRONISÉES</div>
                                </div>
                                <div className={`text-2xl font-bold italic ${statusText}`}>{avg}%</div>
                            </div>
                        );
                    }
                })}
            </div>
        </div>
    );
};

export default ArchivesView;
