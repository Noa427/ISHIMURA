import React, { useState, useEffect } from 'react';
import { Activity, Shield, CheckCircle2, XCircle, Zap, Target, Brain, Flame, AlertTriangle, MessageSquare } from 'lucide-react';
import { formatDate } from '../../utils/calculations';
import { tauriApi } from '../../lib/tauri';

const StatsView = ({ data, STATUSES, contratHistory = [], activeSkin, setSelectedFeedback, setSelectedPomodoroDay }) => {
    // ---------------------------------------------------------------------------
    // Unified stats fetched from Rust via single invoke()
    // ---------------------------------------------------------------------------
    const [stats, setStats] = useState(null);

    useEffect(() => {
        if (!data?.history || !data?.today) return;
        const globalParameters = data.settings?.globalParameters || [];
        tauriApi.getStatsPayload(data.history, data.today, globalParameters)
            .then(setStats)
            .catch(console.error);
    }, [data?.history, data?.today, data?.settings?.globalParameters]);

    // Destructure once available
    const habitStats    = stats?.habit_stats   ?? null;
    const paramStats    = stats?.param_stats   ?? [];

    // Convenience aliases matching old variable names
    const globalSuccessRate = habitStats?.success_rate   ?? 0;
    const momentumTrend     = habitStats?.momentum_trend ?? [];
    const currentSerie      = habitStats?.current_serie  ?? 0;
    const focusPoints       = habitStats?.points_focus   ?? 0;
    const dilationRate      = habitStats?.dilation_factor ?? 0;

    // ---------------------------------------------------------------------------
    // UI state
    // ---------------------------------------------------------------------------
    const [isFeedbackCollapsed, setIsFeedbackCollapsed] = useState(true);
    const [isPomodoroCollapsed, setIsPomodoroCollapsed] = useState(true);
    const [validationRange, setValidationRange] = useState('mois');
    const [moodRange, setMoodRange] = useState('mois');

    const activeProjects = (data.projects || []).filter(p => p.status !== 'archived');

    const skinColor = activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber';
    const skinBorder = activeSkin === 'cyan' ? 'border-ishimura-cyan' : 'border-ishimura-amber';
    const skinBg = activeSkin === 'cyan' ? 'bg-ishimura-cyan' : 'bg-ishimura-amber';
    const skinGlow = activeSkin === 'cyan' ? 'glow-cyan' : 'glow-amber';
    const skinShadow = activeSkin === 'cyan' ? 'shadow-neon-cyan' : 'shadow-neon-amber';

    // ---------------------------------------------------------------------------
    // Validation history — computed locally (depends on UI range state)
    // ---------------------------------------------------------------------------
    const getDaysCount = () => {
        if (validationRange === 'semaine') return 7;
        if (validationRange === 'mois') return 30;
        if (validationRange === 'année') return 365;
        if (validationRange === 'global') {
            const dates = Object.keys(data.history).sort();
            if (dates.length === 0) return 30;
            const firstDate = new Date(dates[0]);
            const today = new Date();
            const diffTime = Math.abs(today - firstDate);
            return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        }
        return 30;
    };

    const daysCount = getDaysCount();
    const validationHistory = Array.from({ length: daysCount }).map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (daysCount - 1 - i));
        const key = formatDate(d);
        const day = data.history[key];

        if (!day || !day.validated) return { date: key, status: 'unvalidated' };

        let total = 0;
        let stable = 0;
        day.slots.forEach(slot => {
            total += slot.objectives.length + Object.keys(slot.parameterStatuses || {}).length;
            stable += slot.objectives.filter(o => o.status === 'STABLE').length + Object.values(slot.parameterStatuses || {}).filter(st => st === 'STABLE').length;
        });

        const rate = total > 0 ? (stable / total) : 0;
        if (rate >= 0.8) return { date: key, status: 'success' };
        if (rate > 0) return { date: key, status: 'partial' };
        return { date: key, status: 'failure' };
    });

    const STATUS_COLORS = {
        success: 'bg-green-600 glow-green',
        partial: 'bg-orange-600 glow-amber',
        failure: 'bg-red-600 glow-red',
        unvalidated: 'bg-gray-600 opacity-30'
    };

    // ---------------------------------------------------------------------------
    // Mood stats — computed locally (depends on UI moodRange state)
    // ---------------------------------------------------------------------------
    const moodStats = (() => {
        const getMoodDaysCount = () => {
            if (moodRange === 'semaine') return 7;
            if (moodRange === 'mois') return 30;
            if (moodRange === 'année') return 365;
            if (moodRange === 'global') {
                const dates = Object.keys(data.history).sort();
                if (dates.length === 0) return 30;
                const firstDate = new Date(dates[0]);
                const today = new Date();
                const diffTime = Math.abs(today - firstDate);
                return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
            }
            return 30;
        };

        const days = getMoodDaysCount();
        const lastDays = Array.from({ length: days }).map((_, i) => {
            const d = new Date();
            d.setDate(d.getDate() - (days - 1 - i));
            return formatDate(d);
        });

        let happyTotal = 0, neutralTotal = 0, sadTotal = 0, totalCount = 0;
        const trend = lastDays.map(date => {
            const day = data.history[date];
            if (!day) return 50;

            let dayScore = 0;
            let daySlots = 0;
            day.slots.forEach(slot => {
                if (slot.mood === 'happy') { happyTotal++; dayScore += 100; }
                else if (slot.mood === 'neutral') { neutralTotal++; dayScore += 50; }
                else if (slot.mood === 'sad') { sadTotal++; dayScore += 0; }
                daySlots++;
                totalCount++;
            });
            return daySlots > 0 ? (dayScore / daySlots) : 50;
        });

        return {
            distribution: {
                happy: totalCount > 0 ? Math.round((happyTotal / totalCount) * 100) : 0,
                neutral: totalCount > 0 ? Math.round((neutralTotal / totalCount) * 100) : 0,
                sad: totalCount > 0 ? Math.round((sadTotal / totalCount) * 100) : 0
            },
            trend,
            days
        };
    })();

    // ---------------------------------------------------------------------------
    // Chart helpers
    // ---------------------------------------------------------------------------
    const renderMomentumChart = (trend) => {
        const maxVal = 100;
        return (
            <div className="flex items-end gap-[2px] h-24 w-full bg-current/5 p-2 border border-current/10">
                {trend.map((val, i) => {
                    const height = (val / maxVal) * 100;
                    let color = 'bg-ishimura-red';
                    if (val > 70) color = 'bg-ishimura-green';
                    else if (val > 40) color = 'bg-ishimura-amber';
                    return (
                        <div
                            key={i}
                            className={`flex-1 ${color} opacity-60 hover:opacity-100 transition-all`}
                            style={{ height: `${Math.max(2, height)}%` }}
                            title={`${val}%`}
                        ></div>
                    );
                })}
            </div>
        );
    };

    const renderMoodLineChart = (trend, theme) => {
        const width = 1000;
        const height = 150;
        const maxVal = 100;

        const points = trend.map((val, i) => ({
            x: (i / (trend.length - 1)) * width,
            y: height - (val / maxVal) * height,
            val
        }));

        const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
        const lineColor = theme === 'brennan' ? '#007a82' : '#00f3ff';
        const glowColor = theme === 'brennan' ? 'rgba(0,122,130,0.2)' : 'rgba(0,243,255,0.5)';

        return (
            <div className="flex gap-4 w-full">
                {/* Y-Axis Labels */}
                <div className="flex flex-col justify-between text-[7px] font-bold opacity-40 uppercase h-[150px] py-1">
                    <span>[JOYEUX]</span>
                    <span className="mt-auto mb-auto">[NEUTRE]</span>
                    <span>[TRISTE]</span>
                </div>

                <div className="relative flex-1 h-[150px] bg-current/5 border border-current/10 p-4">
                    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
                        {/* Zone Backgrounds */}
                        <rect x="0" y="0" width={width} height={height * 0.3} fill="currentColor" opacity="0.02" />
                        <rect x="0" y={height * 0.3} width={width} height={height * 0.4} fill="currentColor" opacity="0.05" />
                        <rect x="0" y={height * 0.7} width={width} height={height * 0.3} fill="currentColor" opacity="0.02" />

                        {/* Zone Delimitations */}
                        <line x1="0" y1={height * 0.3} x2={width} y2={height * 0.3} stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="8 4" />
                        <line x1="0" y1={height * 0.7} x2={width} y2={height * 0.7} stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="8 4" />

                        {[0, 50, 100].map(v => (
                            <line
                                key={v}
                                x1="0" y1={height - (v / 100) * height}
                                x2={width} y2={height - (v / 100) * height}
                                stroke="currentColor" strokeOpacity="0.05" strokeWidth="1"
                            />
                        ))}
                        <path d={path} fill="none" stroke={lineColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 8px ${glowColor})` }} />
                        {points.map((p, i) => (
                            <circle
                                key={i}
                                cx={p.x} cy={p.y} r={trend.length > 100 ? 1 : 3}
                                fill={lineColor}
                                className="hover:r-5 transition-all cursor-help"
                                title={`${Math.round(p.val)}%`}
                            />
                        ))}
                    </svg>
                </div>
            </div>
        );
    };

    // ---------------------------------------------------------------------------
    // Render
    // ---------------------------------------------------------------------------
    return (
        <div className="p-4 lg:p-8 space-y-8 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
                <div>
                    <h3 className="text-xl md:text-2xl font-bold tracking-[0.4em] uppercase text-ishimura-amber glow-amber">ANALYSE_DES_OPÉRATIONS</h3>
                    <div className="text-[10px] font-bold opacity-40 tracking-[0.2em] mt-1 uppercase">PROTOCOLE_DE_SURVEILLANCE_DÉPLOYÉ</div>
                </div>
            </div>

            {/* Daily Validation Chart */}
            <div className="industrial-border p-4 md:p-8 bg-current/5">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                    <h4 className="text-xs md:text-sm font-bold tracking-[0.2em] flex items-center gap-2 uppercase">
                        <Activity size={16} className="text-ishimura-amber" /> HISTORIQUE_DES_VALIDATIONS_JOURNALIÈRES
                    </h4>
                    <div className="flex border border-ishimura-amber/20 bg-ishimura-amber/5">
                        {['semaine', 'mois', 'année', 'global'].map(v => (
                            <button
                                key={v}
                                onClick={() => setValidationRange(v)}
                                className={`px-4 py-1.5 text-[8px] font-bold tracking-widest transition-all uppercase ${validationRange === v ? 'bg-ishimura-amber text-black' : 'opacity-40 hover:opacity-100 hover:bg-ishimura-amber/10'}`}
                            >
                                {v}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="flex flex-wrap gap-2 mb-6">
                    {validationHistory.map((day, i) => (
                        <div
                            key={i}
                            title={day.date}
                            className={`${daysCount > 100 ? 'w-2 h-2 md:w-3 md:h-3' : daysCount > 31 ? 'w-4 h-4 md:w-6 md:h-6' : 'w-6 h-6 md:w-8 md:h-8'} rounded-sm ${STATUS_COLORS[day.status]} transition-all hover:scale-110 cursor-help`}
                        ></div>
                    ))}
                </div>
                <div className="flex flex-wrap gap-6 pt-4 border-t border-current/10">
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-green-600 rounded-sm shadow-[0_0_5px_rgba(22,163,74,0.5)]"></div>
                        <span className="text-[8px] font-bold opacity-60 uppercase">VALIDATION_RÉUSSIE (≥80%)</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-orange-600 rounded-sm shadow-[0_0_5px_rgba(234,88,12,0.5)]"></div>
                        <span className="text-[8px] font-bold opacity-60 uppercase">VALIDATION_PARTIELLE (&lt;80%)</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-red-600 rounded-sm shadow-[0_0_5px_rgba(220,38,38,0.5)]"></div>
                        <span className="text-[8px] font-bold opacity-60 uppercase">ÉCHEC_DE_VALIDATION (0%)</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-gray-600 rounded-sm opacity-40"></div>
                        <span className="text-[8px] font-bold opacity-60 uppercase">NON_VALIDÉ</span>
                    </div>
                </div>
            </div>

            {/* Psychological State Analysis */}
            <div className="industrial-border p-4 md:p-8 bg-ishimura-cyan/5 border-ishimura-cyan/20">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                    <h4 className="text-xs md:text-sm font-bold tracking-[0.2em] flex items-center gap-2 uppercase text-ishimura-cyan">
                        <Brain size={16} /> ANALYSE_DE_L_ÉTAT_PSYCHOLOGIQUE
                    </h4>
                    <div className="flex border border-ishimura-cyan/20 bg-ishimura-cyan/5">
                        {['semaine', 'mois', 'année', 'global'].map(v => (
                            <button
                                key={v}
                                onClick={() => setMoodRange(v)}
                                className={`px-4 py-1.5 text-[8px] font-bold tracking-widest transition-all uppercase ${moodRange === v ? 'bg-ishimura-cyan text-black' : 'opacity-40 hover:opacity-100 hover:bg-ishimura-cyan/10'}`}
                            >
                                {v}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-12">
                    {/* Distribution Bar */}
                    <div className="space-y-4">
                        <div className="text-[10px] font-bold opacity-40 uppercase tracking-widest">RÉPARTITION_DES_HUMEURS</div>
                        <div className="h-4 w-full flex rounded-full overflow-hidden border border-current/10">
                            <div style={{ width: `${moodStats.distribution.happy}%` }} className="bg-ishimura-green glow-green h-full" title={`Joyeux: ${moodStats.distribution.happy}%`}></div>
                            <div style={{ width: `${moodStats.distribution.neutral}%` }} className="bg-ishimura-amber glow-amber h-full" title={`Neutre: ${moodStats.distribution.neutral}%`}></div>
                            <div style={{ width: `${moodStats.distribution.sad}%` }} className="bg-ishimura-red glow-red h-full" title={`Triste: ${moodStats.distribution.sad}%`}></div>
                        </div>
                        <div className="flex flex-col gap-2 pt-2">
                            <div className="flex justify-between text-[8px] font-bold uppercase">
                                <span className="text-ishimura-green">JOYEUX</span>
                                <span className="opacity-60">{moodStats.distribution.happy}%</span>
                            </div>
                            <div className="flex justify-between text-[8px] font-bold uppercase">
                                <span className="text-ishimura-amber">NEUTRE</span>
                                <span className="opacity-60">{moodStats.distribution.neutral}%</span>
                            </div>
                            <div className="flex justify-between text-[8px] font-bold uppercase">
                                <span className="text-ishimura-red">TRISTE</span>
                                <span className="opacity-60">{moodStats.distribution.sad}%</span>
                            </div>
                        </div>
                    </div>

                    {/* Trend Chart */}
                    <div className="lg:col-span-2 space-y-4">
                        <div className="text-[10px] font-bold opacity-40 uppercase tracking-widest flex justify-between">
                            <span>ÉVOLUTION_DE_L'ÉTAT_PSYCHOLOGIQUE</span>
                            <div className="flex gap-4">
                                <span className="text-ishimura-cyan">● SRIG_MOYEN</span>
                            </div>
                        </div>
                        {renderMoodLineChart(moodStats.trend, data.settings.theme)}
                        <div className="flex justify-between text-[8px] font-bold opacity-30 uppercase">
                            <span>J-{moodStats.days}</span>
                            <span>AUJOURD'HUI</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Pomodoro Analysis */}
            <div className="industrial-border p-4 md:p-8 bg-ishimura-amber/5 border-ishimura-amber/20">
                <button
                    onClick={() => setIsPomodoroCollapsed(!isPomodoroCollapsed)}
                    className="flex justify-between items-start w-full text-left"
                >
                    <div className="flex flex-col">
                        <h4 className="text-xs md:text-sm font-bold tracking-[0.2em] flex items-center gap-2 uppercase text-ishimura-amber">
                            <Zap size={16} /> ANALYSE_POMODORO
                        </h4>
                        <div className="text-[8px] font-bold opacity-30 uppercase mt-1 tracking-widest">PROTOCOLE_DE_SUIVI_SESSIONS</div>
                    </div>
                    <div className="flex items-center gap-4">
                        <span className="text-[10px] font-bold px-4 py-2 border border-ishimura-amber/30 bg-ishimura-amber/5 uppercase transition-all hover:bg-ishimura-amber/20 tracking-[0.2em]">
                            {isPomodoroCollapsed ? 'DÉPLOYER_ANALYSE' : 'RÉTRACTER_ANALYSE'}
                        </span>
                        <Zap size={20} className="text-ishimura-amber" />
                    </div>
                </button>

                {!isPomodoroCollapsed && (
                    <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-in slide-in-from-top-2 duration-300">
                        {Object.entries(data.history)
                            .filter(([_, day]) => day.pomodoroLogs && day.pomodoroLogs.length > 0)
                            .sort((a, b) => b[0].localeCompare(a[0]))
                            .slice(0, 8)
                            .map(([date, day]) => {
                                const workSessions = day.pomodoroLogs.filter(l => l.type === 'WORK');
                                return (
                                    <button
                                        key={date}
                                        onClick={() => setSelectedPomodoroDay({ date, logs: day.pomodoroLogs })}
                                        className="industrial-border p-4 bg-current/5 hover:bg-current/10 transition-all text-left group"
                                    >
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-[10px] font-bold opacity-60 uppercase">{date}</span>
                                            <Zap size={12} className="text-ishimura-amber opacity-40 group-hover:opacity-100 transition-opacity" />
                                        </div>
                                        <div className="text-xl font-bold text-ishimura-amber">{workSessions.length} SESSIONS</div>
                                        <div className="text-[8px] opacity-40 uppercase mt-1">CLIQUEZ_POUR_DÉTAILS</div>
                                    </button>
                                );
                            })}
                        {Object.entries(data.history).filter(([_, day]) => day.pomodoroLogs && day.pomodoroLogs.length > 0).length === 0 && (
                            <div className="col-span-full text-[10px] opacity-20 text-center py-8 tracking-wider uppercase border border-dashed border-current/10">
                                AUCUNE_DONNÉE_POMODORO_DÉTECTÉE
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Main Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Global Discipline */}
                <div className="industrial-border p-6 flex flex-col justify-between min-h-[200px] bg-ishimura-amber/5">
                    <div className="flex justify-between items-start mb-4">
                        <div className="text-[10px] font-bold tracking-widest opacity-50 uppercase">DISCIPLINE_GLOBALE</div>
                        <Shield size={16} className="text-ishimura-green" />
                    </div>
                    <div className="flex items-baseline gap-2">
                        <div className="text-4xl md:text-6xl font-bold text-ishimura-green glow-green">{globalSuccessRate}%</div>
                        <div className="text-[10px] font-bold opacity-40 uppercase">RÉUSSITE</div>
                    </div>
                    <div className="mt-4 pt-4 border-t border-current/10 flex justify-between items-center">
                        <div className="text-[10px] font-bold opacity-50 uppercase">SÉRIE_ACTUELLE</div>
                        <div className="text-xl font-bold text-ishimura-cyan glow-focus">{currentSerie} JOURS</div>
                    </div>
                </div>

                {/* Momentum Trend */}
                <div className="industrial-border p-6 flex flex-col justify-between min-h-[200px] lg:col-span-2">
                    <div className="flex justify-between items-start mb-4">
                        <div className="text-[10px] font-bold tracking-widest opacity-50 uppercase">MOMENTUM (30J)</div>
                        <Zap size={16} className="text-ishimura-amber" />
                    </div>
                    {renderMomentumChart(momentumTrend)}
                    <div className="mt-2 flex justify-between text-[8px] font-bold opacity-30 uppercase">
                        <span>J-30</span>
                        <span>AUJOURD'HUI</span>
                    </div>
                </div>

                {/* Procrastination Report */}
                <div className={`industrial-border p-6 flex flex-col justify-between min-h-[200px] ${dilationRate > 70 ? 'border-ishimura-red bg-ishimura-red/5' : ''}`}>
                    <div className="flex justify-between items-start mb-4">
                        <div className="text-[10px] font-bold tracking-widest opacity-50 uppercase">RAPPORT_DILATION</div>
                        <Flame size={16} className={dilationRate > 70 ? 'text-ishimura-red animate-pulse' : 'text-ishimura-amber'} />
                    </div>
                    <div className="flex items-baseline gap-2">
                        <div className={`text-4xl md:text-6xl font-bold ${dilationRate > 70 ? 'text-ishimura-red glow-red' : 'text-ishimura-amber'}`}>{dilationRate}%</div>
                    </div>
                    {dilationRate > 70 && (
                        <div className="mt-4 flex items-center gap-2 text-[8px] font-bold text-ishimura-red uppercase animate-flicker">
                            <AlertTriangle size={12} /> ALERTE_DÉRIVE_OPÉRATIONNELLE
                        </div>
                    )}
                    <div className="text-[8px] font-bold opacity-30 mt-2 uppercase">BASÉ_SUR_LES_7_DERNIERS_JOURS</div>
                </div>

                {/* Focus Points */}
                <div className="industrial-border p-6 flex flex-col justify-between min-h-[200px]">
                    <div className="flex justify-between items-start mb-4">
                        <div className="text-[10px] font-bold tracking-widest opacity-50 uppercase">POINTS_DE_FOCUS_TOTAL</div>
                        <Brain size={16} className="text-ishimura-cyan" />
                    </div>
                    <div className="text-4xl md:text-6xl font-bold text-ishimura-cyan glow-focus">{focusPoints}</div>
                    <div className="mt-4 pt-4 border-t border-current/10 text-[8px] font-bold opacity-40 uppercase">
                        UNITÉS_DE_CONCENTRATION_ACCUMULÉES
                    </div>
                </div>

                {/* Projects Overview */}
                <div className="industrial-border p-6 flex flex-col justify-between min-h-[200px]">
                    <div className="flex justify-between items-start mb-4">
                        <div className="text-[10px] font-bold tracking-widest opacity-50 uppercase">MISSIONS_ACTIVES</div>
                        <Target size={16} className="text-ishimura-amber" />
                    </div>
                    <div className="text-4xl md:text-6xl font-bold text-ishimura-amber">{activeProjects.length}</div>
                    <div className="mt-4 pt-4 border-t border-current/10 flex flex-col gap-1">
                        {activeProjects.slice(0, 2).map(p => (
                            <div key={p.id} className="flex justify-between items-center text-[8px] font-bold uppercase">
                                <span className="opacity-40 truncate max-w-[100px]">{p.name}</span>
                                <span style={{ color: p.color }}>{p.importance}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Habit Analysis — uses param_stats from Rust */}
                <div className="industrial-border p-6 flex flex-col lg:col-span-3 min-h-[200px]">
                    <div className="flex justify-between items-start mb-6">
                        <div className="text-[10px] font-bold tracking-widest opacity-50 uppercase">ANALYSE_DES_INDICATEURS_SYSTÈME</div>
                        <Activity size={16} className="text-ishimura-amber" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {paramStats.slice(0, 6).map((h, i) => (
                            <div key={h.id || i} className="flex items-center justify-between p-3 bg-current/5 border border-current/10">
                                <div className="flex flex-col">
                                    <span className="text-[10px] font-bold uppercase truncate max-w-[150px]">{h.text}</span>
                                    <span className="text-[8px] opacity-40 uppercase">{h.total} SESSIONS</span>
                                </div>
                                <div className={`text-sm font-bold ${h.rate > 70 ? 'text-ishimura-green' : h.rate > 40 ? 'text-ishimura-amber' : 'text-ishimura-red'}`}>
                                    {h.rate}%
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Feedback Archives */}
                <div className="industrial-border p-6 flex flex-col lg:col-span-3">
                    <button
                        onClick={() => setIsFeedbackCollapsed(!isFeedbackCollapsed)}
                        className="flex justify-between items-start w-full text-left"
                    >
                        <div className="text-[10px] font-bold tracking-widest opacity-50 uppercase">ARCHIVES_DES_OPÉRATIONS</div>
                        <div className="flex items-center gap-4">
                            <span className="text-[10px] font-bold px-4 py-2 border border-ishimura-amber/30 bg-ishimura-amber/5 uppercase transition-all hover:bg-ishimura-amber/20 tracking-[0.2em]">
                                {isFeedbackCollapsed ? 'DÉPLOYER_ARCHIVES' : 'RÉTRACTER_ARCHIVES'}
                            </span>
                            <MessageSquare size={20} className="text-ishimura-amber" />
                        </div>
                    </button>

                    {!isFeedbackCollapsed && (
                        <div className="mt-6 animate-in slide-in-from-top-2 duration-300">
                            {Object.entries(data.history).filter(([_, day]) => day.feedback?.text).length === 0 ? (
                                <div className="text-[10px] opacity-20 text-center py-8 tracking-wider uppercase">AUCUNE_ARCHIVE_DÉTECTÉE</div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {Object.entries(data.history)
                                        .filter(([_, day]) => day.feedback?.text)
                                        .sort((a, b) => b[0].localeCompare(a[0]))
                                        .map(([date, day]) => {
                                            const hasFailures = day.slots.some(s =>
                                                s.objectives.some(o => o.status === 'ÉCHEC') ||
                                                Object.values(s.parameterStatuses || {}).some(st => st === 'ÉCHEC')
                                            );
                                            return (
                                                <div key={date} className={`flex flex-col p-4 bg-current/5 border ${hasFailures ? 'border-ishimura-red/40' : 'border-current/10'} space-y-3`}>
                                                    <div className="flex justify-between items-center">
                                                        <span className="text-[10px] font-bold opacity-60 uppercase">{date}</span>
                                                        <span className={`text-[8px] font-bold px-2 py-0.5 border ${day.feedback.auto ? 'border-ishimura-red/40 text-ishimura-red' : 'border-ishimura-amber/40 text-ishimura-amber'} uppercase`}>
                                                            {day.feedback.auto ? 'AUTO_CLOSE' : 'MANUAL'}
                                                        </span>
                                                    </div>
                                                    <p className="text-[10px] opacity-40 line-clamp-2 italic uppercase">
                                                        "{day.feedback.text}"
                                                    </p>
                                                    <button
                                                        onClick={() => setSelectedFeedback({ date, text: day.feedback.text })}
                                                        className="text-[8px] font-bold text-ishimura-cyan hover:underline uppercase text-left"
                                                    >
                                                        [VOIR_ARCHIVE_COMPLÈTE]
                                                    </button>
                                                </div>
                                            );
                                        })}

                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Contrat History */}
            <div className="industrial-border p-4 md:p-8">
                <h4 className="text-xs md:text-sm font-bold tracking-[0.2em] mb-6 flex items-center gap-2 uppercase">
                    <Shield size={16} /> CONTRATS_TENUS — HISTORIQUE
                </h4>
                {contratHistory.length === 0 ? (
                    <div className="text-[10px] opacity-20 text-center py-8 tracking-wider">
                        AUCUN_CONTRAT_DÉTECTÉ — COMMENCEZ_VOTRE_PREMIER_CONTRAT_HEBDOMADAIRE
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {contratHistory.slice(0, 6).map((contrat, idx) => {
                            const weekDate = new Date((contrat.weekStart || '') + 'T00:00:00');
                            const weekLabel = isNaN(weekDate) ? '??/??/??'
                                : weekDate.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit' });
                            return (
                                <div
                                    key={contrat.weekStart || idx}
                                    className={`flex items-center justify-between p-4 border ${contrat.allCompleted ? 'border-ishimura-green/30 bg-ishimura-green/5' : 'border-ishimura-red/30 bg-ishimura-red/5'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        {contrat.allCompleted
                                            ? <CheckCircle2 size={14} className="text-ishimura-green flex-shrink-0" />
                                            : <XCircle size={14} className="text-ishimura-red flex-shrink-0" />
                                        }
                                        <div>
                                            <div className="text-[10px] font-bold tracking-wider opacity-60 uppercase">SEMAINE_DU_{weekLabel}</div>
                                            <div className="text-[8px] opacity-30 mt-[2px] uppercase">
                                                {contrat.completedCount}/{contrat.total} ENGAGEMENT{contrat.total > 1 ? 'S' : ''} TENU{contrat.completedCount > 1 ? 'S' : ''}
                                            </div>
                                        </div>
                                    </div>
                                    <div className={`text-[9px] font-bold tracking-widest px-2 py-1 border uppercase ${contrat.allCompleted ? 'border-ishimura-green/40 text-ishimura-green' : 'border-ishimura-red/40 text-ishimura-red'}`}>
                                        {contrat.allCompleted ? 'RÉUSSI' : 'ÉCHOUÉ'}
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
