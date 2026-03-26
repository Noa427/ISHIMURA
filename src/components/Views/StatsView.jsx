import React from 'react';
import { Activity, Shield, CheckCircle2, XCircle } from 'lucide-react';

const StatsView = ({ data, statsView, setStatsView, STATUSES, pactHistory = [] }) => {
    const STATUS_BG_MAP = {
        'text-ishimura-green': 'bg-ishimura-green',
        'text-ishimura-amber': 'bg-ishimura-amber',
        'text-ishimura-red': 'bg-ishimura-red',
        'text-ishimura-gray brightness-150': 'bg-ishimura-gray',
        'text-ishimura-amber brightness-125': 'bg-ishimura-amber'
    };

    const getStatsData = () => {
        const historyEntries = Object.entries(data.history);
        let relevantDays = [];
        const now = new Date();

        if (statsView === 'semaine') {
            const weekAgo = new Date();
            weekAgo.setDate(now.getDate() - 7);
            relevantDays = historyEntries.filter(([date]) => new Date(date) >= weekAgo).map(([_, day]) => day);
        } else if (statsView === 'mois') {
            const monthAgo = new Date();
            monthAgo.setMonth(now.getMonth() - 1);
            relevantDays = historyEntries.filter(([date]) => new Date(date) >= monthAgo).map(([_, day]) => day);
        } else {
            relevantDays = historyEntries.map(([_, day]) => day);
        }

        const counts = { STABLE: 0, BOF: 0, ÉCHEC: 0, TODO: 0 };
        relevantDays.forEach(day => {
            day.slots.forEach(slot => {
                slot.objectives.forEach(obj => counts[obj.status] = (counts[obj.status] || 0) + 1);
                Object.values(slot.parameterStatuses || {}).forEach(st => counts[st] = (counts[st] || 0) + 1);
            });
        });

        const total = Object.entries(counts)
            .filter(([id]) => id !== 'TODO' && id !== 'PROCESS')
            .reduce((a, [_, b]) => a + b, 0);
        return { counts, total };
    };

    const { counts, total } = getStatsData();
    const recentPacts = pactHistory.slice(0, 8);

    return (
        <div className="p-8 space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-center mb-8">
                <h3 className="text-xl font-bold tracking-[0.3em] uppercase">ANALYSE_DE_PERFORMANCE_SYSTÈME</h3>
                <div className="flex border border-current/20">
                    {['semaine', 'mois', 'global'].map(v => (
                        <button
                            key={v}
                            onClick={() => setStatsView(v)}
                            className={`px-4 py-2 text-[10px] font-bold tracking-widest transition-all ${statsView === v ? 'bg-current text-[var(--theme-bg)]' : 'opacity-40 hover:opacity-100'}`}
                        >
                            {v.toUpperCase()}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="industrial-border p-8">
                    <h4 className="text-sm font-bold tracking-[0.2em] mb-8 flex items-center gap-2 uppercase">
                        <Activity size={16} /> RÉPARTITION_DES_ÉTATS
                    </h4>
                    <div className="flex items-center justify-center h-64 relative">
                        <div className="flex items-end gap-4 h-full w-full px-8">
                            {STATUSES.filter(s => s.id !== 'TODO' && s.id !== 'PROCESS').map(s => {
                                const percentage = total > 0 ? (counts[s.id] / total) * 100 : 0;
                                return (
                                    <div key={s.id} className="flex-1 flex flex-col items-center justify-end h-full gap-2">
                                        <div className="text-[10px] font-bold opacity-40">{Math.round(percentage)}%</div>
                                        <div
                                            className={`w-full transition-all duration-1000 ${STATUS_BG_MAP[s.color] || 'bg-current'} ${s.glow}`}
                                            style={{ height: `${Math.max(5, percentage)}%`, minHeight: '4px' }}
                                        ></div>
                                        <div className="text-[8px] font-bold tracking-tighter rotate-45 mt-4 origin-left uppercase whitespace-nowrap">{s.label}</div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="industrial-border p-8">
                    <h4 className="text-sm font-bold tracking-[0.2em] mb-6 uppercase">LOGS_D'ACTIVITÉ_RÉCENTS</h4>
                    <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-4">
                        {Object.entries(data.history).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 10).map(([date, day]) => {
                            const dayTotal = day.slots.reduce((acc, s) => acc + s.objectives.length + Object.keys(s.parameterStatuses || {}).length, 0);
                            const dayStable = day.slots.reduce((acc, s) => acc + s.objectives.filter(o => o.status === 'STABLE').length + Object.values(s.parameterStatuses || {}).filter(st => st === 'STABLE').length, 0);
                            const percent = dayTotal > 0 ? Math.round((dayStable / dayTotal) * 100) : 0;
                            const statusColor = percent === 100 ? 'bg-ishimura-green glow-green' : percent < 50 ? 'bg-ishimura-red glow-red' : 'bg-ishimura-amber glow-amber';

                            return (
                                <div key={date} className="flex items-center justify-between py-2 border-b border-current/5 text-[10px]">
                                    <span className="font-bold opacity-60">{date}</span>
                                    <div className="flex items-center gap-4">
                                        <div className="w-24 bg-current/5 h-1 relative">
                                            <div className={`h-full ${statusColor}`} style={{ width: `${percent}%` }}></div>
                                        </div>
                                        <span className={`font-bold w-8 text-right ${statusColor.replace('bg-', 'text-')}`}>{percent}%</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Pact History Section */}
            <div className="industrial-border p-8">
                <h4 className="text-sm font-bold tracking-[0.2em] mb-6 flex items-center gap-2 uppercase">
                    <Shield size={16} /> CONTRATS_TENUS — HISTORIQUE
                </h4>
                {recentPacts.length === 0 ? (
                    <div className="text-[10px] opacity-20 text-center py-8 tracking-wider">
                        AUCUN_CONTRAT_ARCHIVÉ — COMMENCEZ_VOTRE_PREMIER_CONTRAT_D'ÉQUIPAGE
                    </div>
                ) : (
                    <div className="space-y-3">
                        {recentPacts.map((pact, idx) => {
                            const weekDate = new Date((pact.weekStart || '') + 'T00:00:00');
                            const weekLabel = isNaN(weekDate) ? '??/??/??'
                                : weekDate.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit' });
                            return (
                                <div
                                    key={pact.weekStart || idx}
                                    className={`flex items-center justify-between p-3 border ${pact.allCompleted ? 'border-ishimura-green/30 bg-ishimura-green/5' : 'border-ishimura-red/30 bg-ishimura-red/5'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        {pact.allCompleted
                                            ? <CheckCircle2 size={14} className="text-ishimura-green flex-shrink-0" />
                                            : <XCircle size={14} className="text-ishimura-red flex-shrink-0" />
                                        }
                                        <div>
                                            <div className="text-[10px] font-bold tracking-wider opacity-60">SEMAINE_DU_{weekLabel}</div>
                                            <div className="text-[9px] opacity-30 mt-[2px]">
                                                {pact.completedCount}/{pact.total} engagement{pact.total > 1 ? 's' : ''} tenu{pact.completedCount > 1 ? 's' : ''}
                                            </div>
                                        </div>
                                    </div>
                                    <div className={`text-[9px] font-bold tracking-widest px-2 py-1 border ${pact.allCompleted ? 'border-ishimura-green/40 text-ishimura-green' : 'border-ishimura-red/40 text-ishimura-red'}`}>
                                        {pact.allCompleted ? 'RÉUSSI' : 'ÉCHOUÉ'}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default StatsView;
