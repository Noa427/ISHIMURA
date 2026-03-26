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

export const isHabitActive = (habit, date, hour) => {
    if (!habit.hours || habit.hours.length === 0) return false;
    if (!habit.hours.includes(hour)) return false;

    if (!habit.days || habit.days.length === 0) return false;
    const dayName = getDayName(date);
    if (!habit.days.includes(dayName)) return false;

    // Recurrence check (simplified for now as requested)
    if (habit.recurrence === 'week') {
        // Could add week number check here if needed
    } else if (habit.recurrence === 'month') {
        // Could add month check here if needed
    }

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
export const getMarkerValue = (statusId) => {
    switch (statusId) {
        case 'STABLE': return -5;
        case 'BOF': return 1; // Updated from +2
        case 'ÉCHEC': return 15;
        default: return 0;
    }
};
