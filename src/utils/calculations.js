/**
 * Pure utility functions for ISHIMURA Protocol calculations.
 */

export const formatDate = (date) => {
    if (!(date instanceof Date)) date = new Date(date);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export const getDayName = (dateStr) => {
    const days = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    const d = new Date(dateStr + 'T00:00:00');
    return days[d.getDay()];
};

export const isSlotActive = (slot, date) => {
    const dayName = getDayName(date);

    // Check days
    if (slot.days && slot.days.length > 0) {
        if (!slot.days.includes(dayName)) {
            return false;
        }
    }

    // Check recurrence
    if (slot.recurrence === 'WEEK') {
        const currentWeek = getWeekNumber(new Date(date));
        const slotWeek = getWeekNumber(new Date(slot.date));
        if (currentWeek !== slotWeek) {
            return false;
        }
    } else if (slot.recurrence === 'MONTH') {
        const currentDate = new Date(date);
        const slotDate = new Date(slot.date);
        if (currentDate.getMonth() !== slotDate.getMonth() || currentDate.getFullYear() !== slotDate.getFullYear()) {
            return false;
        }
    }

    return true;
}

export const isHabitActive = (habit, date, hour) => {
    console.log(`[HABIT_CHECK] Checking habit ${habit.text} for ${date} at ${hour}h`);
    console.log('Habit days:', habit.days);
    console.log('Habit hours:', habit.hours);

    // Check hours
    if (habit.hours && habit.hours.length > 0) {
        if (!habit.hours.includes(hour)) {
            console.log(`-> Failed hour check (${hour}h not in ${habit.hours})`);
            return false;
        }
    }

    // Check days
    if (habit.days && habit.days.length > 0) {
        const dayName = getDayName(date);
        if (!habit.days.includes(dayName)) {
            console.log(`-> Failed day check (${dayName} not in ${habit.days})`);
            return false;
        }
    }

    // Check recurrence
    if (habit.recurrence === 'WEEK') {
        const currentWeek = getWeekNumber(new Date(date));
        const habitWeek = getWeekNumber(new Date(habit.date || date)); // Fallback to current date if missing
        if (currentWeek !== habitWeek) {
            console.log(`-> Failed week check (current week ${currentWeek} != habit week ${habitWeek})`);
            return false;
        }
    } else if (habit.recurrence === 'MONTH') {
        const currentDate = new Date(date);
        const habitDate = new Date(habit.date || date); // Fallback to current date if missing
        if (currentDate.getMonth() !== habitDate.getMonth() || currentDate.getFullYear() !== habitDate.getFullYear()) {
            console.log(`-> Failed month check (current month ${currentDate.getMonth()} != habit month ${habitDate.getMonth()})`);
            return false;
        }
    }

    console.log('-> Habit is active');
    return true;
};

export const getWeekNumber = (d) => {
    d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return weekNo;
};

/**
 * Calculates the recency factor based on hours since last update.
 * < 48h → 1.0 (100%)
 * >= 48h et < 96h → 0.8 (80%)
 * >= 96h et < 144h → 0.5 (50%)
 * >= 144h → 0.0 (0%)
 */
export const getRecencyFactor = (hoursSinceLastUpdate) => {
    if (hoursSinceLastUpdate < 48) return 1.0;
    if (hoursSinceLastUpdate < 96) return 0.8;
    if (hoursSinceLastUpdate < 144) return 0.5;
    return 0.0;
};



/**
 * Returns the marker influence value of a status.
 * STABLE = -5
 * BOF = +1 (Updated from +2)
 * ÉCHEC = +15
 */
export const getValeurSignal = (statusId) => {
    switch (statusId) {
        case 'STABLE': return -5;
        case 'BOF': return 1; // Updated from +2
        case 'ÉCHEC': return 15;
        default: return 0;
    }
};

/**
 * Calculates the global success rate (% of days with stability > 80%).
 */
export const calculateGlobalSuccessRate = (history) => {
    const entries = Object.values(history);
    if (entries.length === 0) return 0;
    const successDays = entries.filter(day => {
        let total = 0;
        let stable = 0;
        day.slots.forEach(slot => {
            total += slot.objectives.length + Object.keys(slot.parameterStatuses || {}).length;
            stable += slot.objectives.filter(o => o.status === 'STABLE').length + Object.values(slot.parameterStatuses || {}).filter(st => st === 'STABLE').length;
        });
        return total > 0 ? (stable / total) >= 0.8 : false;
    }).length;
    return Math.round((successDays / entries.length) * 100);
};

/**
 * Calculates the momentum trend for the last X days.
 */
export const calculateMomentumTrend = (history, days = 30) => {
    const now = new Date();
    const trend = [];
    for (let i = days - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const key = formatDate(d);
        const day = history[key];
        if (!day) {
            trend.push(0);
            continue;
        }
        let total = 0;
        let stable = 0;
        day.slots.forEach(slot => {
            total += slot.objectives.length + Object.keys(slot.parameterStatuses || {}).length;
            stable += slot.objectives.filter(o => o.status === 'STABLE').length + Object.values(slot.parameterStatuses || {}).filter(st => st === 'STABLE').length;
        });
        trend.push(total > 0 ? Math.round((stable / total) * 100) : 0);
    }
    return trend;
};

/**
 * Calculates the current streak of successful days.
 */
export const calculateCurrentSerie = (history) => {
    let streak = 0;
    const now = new Date();
    for (let i = 0; i < 365; i++) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const key = formatDate(d);
        const day = history[key];
        if (!day) {
            if (i === 0) continue; // Allow today to be empty
            break;
        }
        let total = 0;
        let stable = 0;
        day.slots.forEach(slot => {
            total += slot.objectives.length + Object.keys(slot.parameterStatuses || {}).length;
            stable += slot.objectives.filter(o => o.status === 'STABLE').length + Object.values(slot.parameterStatuses || {}).filter(st => st === 'STABLE').length;
        });
        if (total > 0 && (stable / total) >= 0.8) {
            streak++;
        } else if (i > 0) {
            break;
        }
    }
    return streak;
};

/**
 * Calculates the total focus points (STABLE items).
 */
export const calculatePointsFocus = (history) => {
    let totalStable = 0;
    Object.values(history).forEach(day => {
        day.slots.forEach(slot => {
            totalStable += slot.objectives.filter(o => o.status === 'STABLE').length;
            totalStable += Object.values(slot.parameterStatuses || {}).filter(st => st === 'STABLE').length;
        });
    });
    return totalStable;
};

/**
 * Calculates the procrastination rate (% of TODO/PROCESS items).
 */
export const calculateDilation = (history, days = 7) => {
    const entries = Object.entries(history)
        .sort((a, b) => b[0].localeCompare(a[0]))
        .slice(0, days)
        .map(([_, day]) => day);

    if (entries.length === 0) return 0;

    let totalItems = 0;
    let procrastinatedItems = 0;

    entries.forEach(day => {
        day.slots.forEach(slot => {
            const items = [...slot.objectives, ...Object.values(slot.parameterStatuses || {}).map(s => ({ status: s }))];
            totalItems += items.length;
            procrastinatedItems += items.filter(i => i.status === 'TODO' || i.status === 'PROCESS').length;
        });
    });

    return totalItems > 0 ? Math.round((procrastinatedItems / totalItems) * 100) : 0;
};

/**
 * Gets stats for each habit.
 */
export const getHabitStats = (history, globalParameters) => {
    const stats = {};
    globalParameters.forEach(p => {
        stats[p.id] = { text: p.text, total: 0, stable: 0 };
    });

    Object.values(history).forEach(day => {
        day.slots.forEach(slot => {
            Object.entries(slot.parameterStatuses || {}).forEach(([id, status]) => {
                if (stats[id]) {
                    stats[id].total++;
                    if (status === 'STABLE') stats[id].stable++;
                }
            });
        });
    });

    return Object.values(stats)
        .map(s => ({ ...s, rate: s.total > 0 ? Math.round((s.stable / s.total) * 100) : 0 }))
        .sort((a, b) => b.rate - a.rate);
};
