import React from 'react';
import { ChevronLeft, MessageSquare, Activity } from 'lucide-react';

const ArchiveView = ({ dateKey, todayData, setActivePage, STATUSES }) => {
    return (
        <div className="p-8 space-y-8 animate-in slide-in-from-left-4 duration-500">
            <div className="flex items-center gap-4 mb-8">
                <button onClick={() => setActivePage('journal')} className="p-2 hover:bg-current/10 border border-current/20 transition-all">
                    <ChevronLeft size={20} />
                </button>
                <h3 className="text-2xl font-bold tracking-[0.3em] uppercase">RAPPORT_DE_MISSION : {dateKey}</h3>
            </div>

            <div className="grid grid-cols-1 gap-6">
                {todayData.slots.map((slot) => (
                    <div key={slot.time} className="industrial-border p-6 opacity-80">
                        <div className="text-xl font-bold italic mb-4 border-b border-current/10 pb-2">{slot.time}</div>
                        <div className="space-y-3">
                            {slot.objectives.map((obj) => {
                                const statusInfo = STATUSES.find(s => s.id === obj.status) || STATUSES[0];
                                return (
                                    <div key={obj.id} className={`flex items-center justify-between p-3 border ${statusInfo.border}`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                                        <span className="text-xs font-bold tracking-wide uppercase">{obj.text}</span>
                                        <span className={`text-[8px] font-bold px-2 py-1 border ${statusInfo.border} ${statusInfo.color}`}>{statusInfo.label}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>

            {todayData.writtenLog && (
                <div className="industrial-border p-8" style={{ backgroundColor: 'var(--theme-bg-secondary)' }}>
                    <h4 className="text-sm font-bold tracking-[0.2em] mb-4 flex items-center gap-2 uppercase">
                        <MessageSquare size={16} /> LOG_ÉCRIT_ARCHIVÉ
                    </h4>
                    <p className="text-xs font-mono opacity-60 leading-relaxed whitespace-pre-wrap">{todayData.writtenLog}</p>
                </div>
            )}
        </div>
    );
};

export default ArchiveView;
