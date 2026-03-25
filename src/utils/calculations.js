/**
 * Pure utility functions for ISHIMURA Protocol calculations.
 */

export const formatDate = (date) => {
    if (!(date instanceof Date)) date = new Date(date);
    return date.toISOString().split('T')[0];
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
 * Returns the weight of a status for entropy/score calculations.
 * STABLE = 1.0
 * BOF = 0.2
 * ÉCHEC = -0.5
 */
export const getStatusWeight = (statusId) => {
    switch (statusId) {
        case 'STABLE': return 1.0;
        case 'BOF': return 0.2;
        case 'ÉCHEC': return -0.5;
        default: return 0;
    }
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
