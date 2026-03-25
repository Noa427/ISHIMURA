import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const CalendarView = ({ currentDate, setCurrentDate, data, formatDate, setActivePage }) => {
    const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
    const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
    const monthName = currentDate.toLocaleString('default', { month: 'long' }).toUpperCase();

    const days = [];
    for (let i = 0; i < (firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1); i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);

    return (
        <div className="p-8 space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-4">
                    <button onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() - 1)))} className="p-2 hover:bg-current/10 border border-current/20 transition-all">
                        <ChevronLeft size={20} />
                    </button>
                    <h3 className="text-2xl font-bold tracking-[0.3em] uppercase">{monthName} {currentDate.getFullYear()}</h3>
                    <button onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() + 1)))} className="p-2 hover:bg-current/10 border border-current/20 transition-all">
                        <ChevronRight size={20} />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-7 gap-4">
                {['LUN', 'MAR', 'MER', 'JEU', 'VEN', 'SAM', 'DIM'].map(d => (
                    <div key={d} className="text-center text-[10px] font-bold opacity-40 tracking-widest pb-4">{d}</div>
                ))}
                {days.map((day, idx) => {
                    if (!day) return <div key={idx} className="aspect-square opacity-0"></div>;
                    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
                    const dateStr = formatDate(date);
                    const dayData = data.history[dateStr];
                    const isToday = dateStr === formatDate(new Date());

                    let statusClasses = 'border-current/10 opacity-40';
                    let statusStyle = { backgroundColor: 'var(--theme-bg-card)' };
                    let barColor = 'bg-current';
                    let percent = 0;
                    if (dayData) {
                        const allStatuses = [];
                        dayData.slots.forEach(s => {
                            s.objectives.forEach(o => allStatuses.push(o.status));
                            Object.values(s.parameterStatuses || {}).forEach(st => allStatuses.push(st));
                        });

                        const total = allStatuses.length;
                        const stable = allStatuses.filter(s => s === 'STABLE').length;
                        const hasFailures = allStatuses.some(s => s === 'ÉCHEC');
                        percent = total > 0 ? (stable / total) : 0;

                        if (percent > 0.7) {
                            statusClasses = 'border-ishimura-green text-ishimura-green glow-green opacity-100';
                            statusStyle = { backgroundColor: 'rgba(0, 255, 159, 0.2)' };
                            barColor = 'bg-ishimura-green';
                        } else if (percent >= 0.3) {
                            statusClasses = 'border-ishimura-amber text-ishimura-amber glow-amber opacity-100';
                            statusStyle = { backgroundColor: 'rgba(255, 157, 0, 0.2)' };
                            barColor = 'bg-ishimura-amber';
                        } else if (total > 0) {
                            statusClasses = 'border-ishimura-red text-ishimura-red glow-red opacity-100';
                            statusStyle = { backgroundColor: 'rgba(255, 0, 60, 0.2)' };
                            barColor = 'bg-ishimura-red';
                        }
                    }

                    return (
                        <div
                            key={idx}
                            onClick={() => { setCurrentDate(date); setActivePage('journee'); }}
                            className={`aspect-square industrial-border p-2 cursor-pointer transition-all hover:scale-105 hover:z-10 ${statusClasses} ${isToday ? 'ring-2 ring-white' : ''}`}
                            style={statusStyle}
                        >
                            <div className="text-xs font-bold">{day}</div>
                            {dayData && (
                                <div className="mt-2 h-1 w-full relative" style={{ backgroundColor: 'var(--theme-bg-secondary)' }}>
                                    <div className={`${barColor} h-full transition-all duration-1000`} style={{ width: `${percent * 100}%` }}></div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default CalendarView;
