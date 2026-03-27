import { useCallback } from 'react';
import { getRecencyFactor, getValeurSignal } from '../utils/calculations';

/**
 * Hook containing the game mechanics logic for ISHIMURA Protocol.
 */
export const useGameMechanics = (data) => {

    /**
     * Calculates the Core Score based on active projects.
     * Updated recency factor thresholds:
     * < 48h → 1.0
     * 48h-96h → 0.8
     * 96h-144h → 0.5
     * > 144h → 0.0
     */
    const calculateCoreScore = useCallback(() => {
        const activeProjects = (data.projects || []).filter(p => p.status !== 'archived');
        if (activeProjects.length === 0) return 0;

        const multipliers = { STANDARD: 1, INFESTATION: 2, CONVERGENCE: 3 };
        const now = Date.now();

        const totalWeightedProgress = activeProjects.reduce((acc, p) => {
            const mainObjectives = p.mainObjectives || [];
            const primarySteps = p.primarySteps || [];
            const secondarySteps = p.secondarySteps || [];

            const doneMain = mainObjectives.filter(s => s.status === 'done' || s.status === 'DONE').length;
            const donePrimary = primarySteps.filter(s => s.status === 'done' || s.status === 'DONE').length;
            const doneSecondary = secondarySteps.filter(s => s.status === 'done' || s.status === 'DONE').length;

            const totalWeightedSteps = (mainObjectives.length * 2) + (primarySteps.length * 2) + secondarySteps.length;
            const totalWeightedDone = (doneMain * 2) + (donePrimary * 2) + doneSecondary;
            const progress = totalWeightedSteps > 0 ? (totalWeightedDone / totalWeightedSteps) : 0;

            const hoursSinceModified = (now - (p.lastModified || now)) / (1000 * 60 * 60);
            const recencyFactor = getRecencyFactor(hoursSinceModified);

            return acc + (progress * multipliers[p.importance || 'STANDARD'] * recencyFactor);
        }, 0);

        const maxPossible = activeProjects.reduce((acc, p) => acc + multipliers[p.importance || 'STANDARD'], 0);
        return Math.round((totalWeightedProgress / maxPossible) * 100);
    }, [data.projects]);

    /**
     * Calculates the Dérive for a given day.
     */
    const calculateDerive = useCallback((dayData) => {
        if (!dayData) return 0;
        let influence = 0;
        dayData.slots.forEach(slot => {
            const slotMultiplier = slot.importance === 'CONVERGENCE' ? 3 : slot.importance === 'INFESTATION' ? 2 : 1;

            // Objectives
            slot.objectives.forEach(obj => {
                influence += getValeurSignal(obj.status) * slotMultiplier;
            });

            // Parameters
            Object.values(slot.parameterStatuses || {}).forEach(status => {
                influence += getValeurSignal(status) * slotMultiplier;
            });
        });
        return Math.max(0, Math.min(100, influence));
    }, []);

    /**
     * Calculates the Santé RIG (Monthly Health) based on history.
     */
    const calculateCoreSante = useCallback((history, days = 30) => {
        if (!history) return 100;
        const historyEntries = Object.entries(history);
        const now = new Date();
        const cutoffDate = new Date();
        cutoffDate.setDate(now.getDate() - days);

        const relevantDays = historyEntries
            .filter(([date]) => new Date(date) >= cutoffDate)
            .map(([_, day]) => day);

        if (relevantDays.length === 0) return 100;

        let totalItems = 0;
        let stableItems = 0;

        relevantDays.forEach(day => {
            day.slots.forEach(slot => {
                const objectivesCount = slot.objectives.length;
                const paramsCount = Object.keys(slot.parameterStatuses || {}).length;

                totalItems += objectivesCount + paramsCount;

                stableItems += slot.objectives.filter(o => o.status === 'STABLE').length;
                stableItems += Object.values(slot.parameterStatuses || {}).filter(st => st === 'STABLE').length;
            });
        });

        return totalItems > 0 ? Math.round((stableItems / totalItems) * 100) : 100;
    }, []);

    /**
     * Calculates récompenses de points based on serie and perfection.
     */
    const calculatePointRewards = useCallback((serie, isPerfect) => {
        if (!isPerfect) return { pointsToAdd: 0, newSerie: 0 };
        const newSerie = serie + 1;
        const pointsToAdd = newSerie >= 3 ? 2 : 1;
        return { pointsToAdd, newSerie };
    }, []);

    /**
     * Calculates the Tendance RIG based on the last 7 days vs the previous 7 days.
     * Returns { trend, currentAvg, previousAvg, hasEnoughData }
     */
    const calculateTendanceCore = useCallback((history) => {
        if (!history) return { hasEnoughData: false };
        const historyEntries = Object.entries(history).sort((a, b) => b[0].localeCompare(a[0])); // Sort by date descending
        if (historyEntries.length < 7) return { hasEnoughData: false };

        const getDayHealth = (day) => {
            let total = 0;
            let stable = 0;
            day.slots.forEach(slot => {
                total += slot.objectives.length + Object.keys(slot.parameterStatuses || {}).length;
                stable += slot.objectives.filter(o => o.status === 'STABLE').length + Object.values(slot.parameterStatuses || {}).filter(st => st === 'STABLE').length;
            });
            return total > 0 ? (stable / total) * 100 : 100;
        };

        const last7Days = historyEntries.slice(0, 7).map(([_, day]) => getDayHealth(day));
        const currentAvg = last7Days.reduce((a, b) => a + b, 0) / 7;

        // If we have at least 14 days, compare with previous 7 days
        // Otherwise, compare with the average of all available days before the last 7
        let previousAvg;
        if (historyEntries.length >= 14) {
            const prev7Days = historyEntries.slice(7, 14).map(([_, day]) => getDayHealth(day));
            previousAvg = prev7Days.reduce((a, b) => a + b, 0) / 7;
        } else {
            const otherDays = historyEntries.slice(7).map(([_, day]) => getDayHealth(day));
            if (otherDays.length === 0) return { hasEnoughData: false };
            previousAvg = otherDays.reduce((a, b) => a + b, 0) / otherDays.length;
        }

        const trend = currentAvg - previousAvg;
        return { trend, currentAvg, previousAvg, hasEnoughData: true };
    }, []);

    return {
        calculateCoreScore,
        calculateMarkerInfluence: calculateDerive,
        calculateRigHealth: calculateCoreSante,
        calculateNodeRewards: calculatePointRewards,
        calculateRigTrend: calculateTendanceCore
    };
};
