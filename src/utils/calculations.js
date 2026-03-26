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
        const habitWeek = getWeekNumber(new Date(habit.date));
        if (currentWeek !== habitWeek) {
            console.log(`-> Failed week check (current week ${currentWeek} != habit week ${habitWeek})`);
            return false;
        }
    } else if (habit.recurrence === 'MONTH') {
        const currentDate = new Date(date);
        const habitDate = new Date(habit.date);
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
export const getMarkerValue = (statusId) => {
    switch (statusId) {
        case 'STABLE': return -5;
        case 'BOF': return 1; // Updated from +2
        case 'ÉCHEC': return 15;
        default: return 0;
    }
};
