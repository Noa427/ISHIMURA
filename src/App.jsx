import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Target, Zap, Shield, Brain, Construction, Flame, Orbit, Satellite, Biohazard, Diamond, XCircle, Clock, Coffee, AlertTriangle } from 'lucide-react';
import UncontrolledInput from './components/Common/UncontrolledInput';

// --- COMPONENTS ---
import Sidebar from './components/Sidebar';
import SystemHeader from './components/SystemHeader';
import DashboardView from './components/Views/DashboardView';
import DailyLogView from './components/Views/DailyLogView';
import ProjectsView from './components/Views/ProjectsView';
import CalendarView from './components/Views/CalendarView';
import JournalView from './components/Views/JournalView';
import StatsView from './components/Views/StatsView';
import PreferencesView from './components/Views/PreferencesView';
import ProjectEditor from './components/Views/ProjectEditor';
import ProjectValidator from './components/ProjectValidator';
import Modal from './components/Modals/Modal';
import SlotModal from './components/Modals/SlotModal';
import ConfirmModal from './components/Modals/ConfirmModal';
import AlertModal from './components/Modals/AlertModal';
import PactReviewModal from './components/Modals/PactReviewModal';
import WeeklyPactCard from './components/WeeklyPactCard';
import FeedbackModal from './components/Modals/FeedbackModal';
import { PomodoroProvider } from './contexts/PomodoroContext';
import StasisOverlay from './components/StasisOverlay';
import { migrateFromLocalStorage } from './lib/migrate-localstorage';



// --- HOOKS & UTILS ---
import { useGameMechanics } from './hooks/useGameMechanics';
import { useReminders } from './hooks/useReminders';
import { formatDate, getWeekNumber, isHabitActive } from './utils/calculations';

// --- CONSTANTS ---
const STATUSES = [
    { id: 'TODO', label: 'À_FAIRE', color: 'text-ishimura-gray brightness-150', glow: '', border: 'border-ishimura-gray/50', weight: 0, marker: 0 },
    { id: 'PROCESS', label: 'EN_COURS', color: 'text-ishimura-amber brightness-125', glow: 'glow-amber shadow-neon-amber', border: 'border-ishimura-amber/70', weight: 0, marker: 0 },
    { id: 'STABLE', label: 'STABLE', color: 'text-ishimura-green', glow: 'glow-green shadow-neon-green', border: 'border-ishimura-green/50', weight: 1.0, marker: -5 },
    { id: 'BOF', label: 'BOF', color: 'text-ishimura-amber', glow: 'glow-amber shadow-neon-amber', border: 'border-ishimura-amber/50', weight: 0.2, marker: 1 },
    { id: 'ÉCHEC', label: 'ÉCHEC', color: 'text-ishimura-red', glow: 'glow-red shadow-neon-red', border: 'border-ishimura-red/50', weight: -0.5, marker: 15 },
];



const KinesisModal = ({ isOpen, onClose, onSubmit }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/95 p-4">
            <div className="w-full max-w-2xl text-center">
                <div className="text-[10px] tracking-[0.5em] opacity-40 mb-4 animate-flicker">SAISIE_RAPIDE_ACTIVE</div>
                <UncontrolledInput
                    autoFocus
                    placeholder="ENTRER_COMMANDE (+TÂCHE...)"
                    className="w-full bg-transparent border-b-2 border-ishimura-amber text-4xl font-bold text-ishimura-amber focus:outline-none kinesis-text text-center placeholder:opacity-10 uppercase"
                    onCommit={(val) => {
                        if (val.trim()) {
                            onSubmit(val);
                            onClose();
                        }
                    }}
                />
            </div>
        </div>
    );
};

const App = () => {
    const [activePage, setActivePage] = useState('accueil');
    const [currentDate, setCurrentDate] = useState(new Date());
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [logView, setLogView] = useState('jours');

    // --- STATES ---
    const [isKinesisOpen, setIsKinesisOpen] = useState(false);

    const [glitchIntensity, setGlitchIntensity] = useState(0);
    const [isCreatingProject, setIsCreatingProject] = useState(false);
    const [editingProject, setEditingProject] = useState(null);
    const [editingSlot, setEditingSlot] = useState(null);
    const [trackingProject, setTrackingProject] = useState(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [projectToDelete, setProjectToDelete] = useState(null);
    const [showArchived, setShowArchived] = useState(false);
    const [addingParamToSlot, setAddingParamToSlot] = useState(null);
    const [alertConfig, setAlertConfig] = useState({ isOpen: false, title: '', message: '' });
    const [statsView, setStatsView] = useState('semaine');
    const [stasisFocus, setStasisFocus] = useState(null); // { type: 'obj' | 'param', id: number }
    const [isPactReviewOpen, setIsPactReviewOpen] = useState(false);
    const [fromJournal, setFromJournal] = useState(false);
    const [pendingFeedbacks, setPendingFeedbacks] = useState([]);
    const [selectedFeedback, setSelectedFeedback] = useState(null);
    const [selectedPomodoroDay, setSelectedPomodoroDay] = useState(null);
    const [isForceValidateModalOpen, setIsForceValidateModalOpen] = useState(false);
    const [pendingValidateDate, setPendingValidateDate] = useState(null);




    const [data, setData] = useState(() => {
        const saved = localStorage.getItem('ishimura_v2_data');
        const parsed = saved ? JSON.parse(saved) : null;

        // --- AGGRESSIVE CLEANUP OF FAKE DATA ---
        const FAKE_PARAM_TEXTS = [
            "INTÉGRITÉ_CORPORELLE", "COHÉRENCE_PSY", "RÉSERVE_AIR",
            "SANTÉ_PHYSIQUE", "STABILITÉ_MENTALE", "RÉSERVES_O2",
            "RÉSERVE_O2"
        ];

        let cleanedSettings = parsed?.settings || {};
        let cleanedHistory = parsed?.history || {};

        if (cleanedSettings.globalParameters) {
            const fakeIds = cleanedSettings.globalParameters
                .filter(p => FAKE_PARAM_TEXTS.includes(p.text.toUpperCase()))
                .map(p => p.id);

            if (fakeIds.length > 0) {
                console.log("[INIT_CLEANUP] Removing fake parameters:", fakeIds);
                cleanedSettings.globalParameters = cleanedSettings.globalParameters.filter(p => !fakeIds.includes(p.id));

                // Clean history
                Object.keys(cleanedHistory).forEach(date => {
                    if (cleanedHistory[date].slots) {
                        cleanedHistory[date].slots = cleanedHistory[date].slots.map(slot => {
                            const newParams = { ...(slot.parameterStatuses || {}) };
                            fakeIds.forEach(id => delete newParams[id]);
                            return { ...slot, parameterStatuses: newParams };
                        });
                    }
                });
            }
        }

        // Clear default objectives if they exist (user wants them gone)
        if (cleanedSettings.defaultObjectives && cleanedSettings.defaultObjectives.length > 0) {
            cleanedSettings.defaultObjectives = [];
        }

        const initial = {
            settings: {
                nodes: 0,
                activeSkin: 'amber',
                stasisStreak: 0,
                defaultSlots: [
                    { time: "09:00", days: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'], recurrence: 'ALWAYS' },
                    { time: "12:00", days: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'], recurrence: 'ALWAYS' },
                    { time: "17:00", days: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'], recurrence: 'ALWAYS' },
                    { time: "22:00", days: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'], recurrence: 'ALWAYS' }
                ],
                defaultObjectives: [],
                globalParameters: [],
                selectedTheme: 'clarke',
                pactEnabled: true,
                ...cleanedSettings
            },
            history: cleanedHistory,
            projects: parsed?.projects || [],
            weeklyPact: parsed?.weeklyPact || null,
            pactHistory: parsed?.pactHistory || []
        };
        return initial;
    });

    useEffect(() => {
        localStorage.setItem('ishimura_v2_data', JSON.stringify(data));
    }, [data]);

    // --- MIGRATE LOCALSTORAGE → SQLITE (one-time) ---
    useEffect(() => {
        migrateFromLocalStorage().catch(console.error);
    }, []);

    const { calculateCoreScore, calculateMarkerInfluence, calculateRigHealth, calculateNodeRewards, calculateRigTrend } = useGameMechanics(data);

    // --- AUTOMATIC CLOSURE AT MIDNIGHT ---
    useEffect(() => {
        const checkMidnight = () => {
            const now = new Date();
            const todayStr = formatDate(now);
            const lastCheck = localStorage.getItem('ishimura_last_check_date');

            if (lastCheck && lastCheck !== todayStr) {
                console.log(`[AUTO_CLOSE] Date changed from ${lastCheck} to ${todayStr}. Closing previous day.`);
                // Close all unvalidated days before today
                setData(prev => {
                    const updatedHistory = { ...prev.history };
                    let changed = false;
                    Object.keys(updatedHistory).forEach(date => {
                        if (date < todayStr && !updatedHistory[date].validated) {
                            console.log(`-> Auto-closing ${date}`);
                            const dayData = updatedHistory[date];
                            const allStatuses = [];
                            const newSlots = dayData.slots.map(slot => {
                                const updatedObjectives = slot.objectives.map(obj => {
                                    const status = (obj.status === 'TODO' || obj.status === 'PROCESS') ? 'ÉCHEC' : obj.status;
                                    allStatuses.push(status);
                                    return { ...obj, status };
                                });
                                const updatedParams = Object.fromEntries(
                                    Object.entries(slot.parameterStatuses || {}).map(([id, status]) => {
                                        const nextStatus = (status === 'TODO' || status === 'PROCESS') ? 'ÉCHEC' : status;
                                        allStatuses.push(nextStatus);
                                        return [id, nextStatus];
                                    })
                                );
                                return { ...slot, objectives: updatedObjectives, parameterStatuses: updatedParams };
                            });

                            const isPerfect = allStatuses.every(s => s === 'STABLE') && allStatuses.length > 0;
                            const { nodesToAdd, newStreak } = calculateNodeRewards(prev.settings.stasisStreak || 0, isPerfect);

                            updatedHistory[date] = {
                                ...dayData,
                                slots: newSlots,
                                validated: true,
                                nodeAwarded: nodesToAdd > 0,
                                feedback: {
                                    required: !isPerfect,
                                    text: '',
                                    filledAt: null,
                                    auto: true
                                }
                            };
                            changed = true;
                        }
                    });
                    return changed ? { ...prev, history: updatedHistory } : prev;
                });
            }
            localStorage.setItem('ishimura_last_check_date', todayStr);
        };

        checkMidnight();
        const interval = setInterval(checkMidnight, 60000); // Check every minute
        return () => clearInterval(interval);
    }, [calculateNodeRewards]);

    // --- FEEDBACK SCANNER ---
    useEffect(() => {
        const scanForFeedbacks = () => {
            const history = data.history || {};
            const pending = Object.entries(history)
                .filter(([date, day]) => day.validated && day.feedback?.required && !day.feedback?.text)
                .map(([date]) => date);

            if (pending.length > 0) {
                setPendingFeedbacks(prev => {
                    const combined = [...new Set([...prev, ...pending])];
                    return combined.sort((a, b) => a.localeCompare(b));
                });
            }
        };
        scanForFeedbacks();
    }, [data.history]);

    const handleFeedbackSubmit = (date, text) => {
        setData(prev => {
            const dayData = prev.history[date];
            if (!dayData) return prev;

            const updatedHistory = {
                ...prev.history,
                [date]: {
                    ...dayData,
                    feedback: {
                        ...(dayData.feedback || {}),
                        text,
                        filledAt: new Date().toISOString()
                    }
                }
            };

            return { ...prev, history: updatedHistory };
        });

        setPendingFeedbacks(prev => prev.filter(d => d !== date));

        if (pendingFeedbacks.length <= 1) {
            setAlertConfig({ isOpen: true, title: "RAPPORT_ENREGISTRÉ", message: "SYNCHRONISATION_DU_LOG_TERMINÉE." });
        }
    };

    // --- THEME APPLICATION ---
    useEffect(() => {
        if (data.settings.selectedTheme === 'brennan') {
            document.documentElement.classList.add('theme-brennan');
        } else {
            document.documentElement.classList.remove('theme-brennan');
        }
    }, [data.settings.selectedTheme]);

    // --- HELPER: Get the Monday of any given date ---
    const getMondayDate = (date) => {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        d.setDate(diff);
        return formatDate(d);
    };

    // --- WEEKLY PACT: Check for week transition ---
    useEffect(() => {
        const todayMonday = getMondayDate(new Date());
        const pact = data.weeklyPact;

        if (data.settings.pactEnabled === false) return;

        if (!pact) {
            // No pact yet – initialize one
            setData(prev => ({
                ...prev,
                weeklyPact: { weekStart: todayMonday, commitments: [], reviewSubmitted: true, pendingReview: false, weekClosed: false, reviewText: '' }
            }));
            return;
        }

        if (pact.weekStart !== todayMonday) {
            // New week! Finalize old pact
            const commitments = pact.commitments || [];
            const completedCount = commitments.filter(c => c.completed).length;
            const allCompleted = commitments.length > 0 && completedCount === commitments.length;

            // Archive old pact
            const archivedPact = {
                weekStart: pact.weekStart,
                commitments,
                reviewText: pact.reviewText || '',
                completedCount,
                total: commitments.length,
                allCompleted
            };

            // Reward nodes if all completed
            const nodesToAdd = allCompleted ? 2 : 0;

            // New pact for this week (blocked if review needed)
            const newPact = {
                weekStart: todayMonday,
                commitments: [],
                reviewSubmitted: allCompleted, // only not submitted if failed
                pendingReview: !allCompleted && commitments.length > 0,
                weekClosed: false,
                reviewText: ''
            };

            setData(prev => ({
                ...prev,
                settings: { ...prev.settings, nodes: (prev.settings.nodes || 0) + nodesToAdd },
                weeklyPact: newPact,
                pactHistory: [archivedPact, ...(prev.pactHistory || [])]
            }));

            if (nodesToAdd > 0) {
                setAlertConfig({ isOpen: true, title: 'CONTRAT_HONORÉ', message: `PROTOCOLE_OMBRE_VALIDÉ — +2 POINTS_ACQUIS` });
            } else if (!allCompleted && commitments.length > 0) {
                setIsPactReviewOpen(true);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data.weeklyPact?.weekStart]);

    // --- PACT HANDLERS ---
    const handleSavePactCommitments = (commitments) => {
        setData(prev => ({
            ...prev,
            weeklyPact: { ...prev.weeklyPact, commitments }
        }));
    };

    const handleTogglePactCommitment = (id) => {
        setData(prev => ({
            ...prev,
            weeklyPact: {
                ...prev.weeklyPact,
                commitments: (prev.weeklyPact?.commitments || []).map(c =>
                    String(c.id) === String(id) ? { ...c, completed: !c.completed } : c
                )
            }
        }));
    };

    const handleSubmitPactReview = (reviewText) => {
        setData(prev => ({
            ...prev,
            weeklyPact: { ...prev.weeklyPact, reviewSubmitted: true, pendingReview: false, reviewText }
        }));
        setIsPactReviewOpen(false);
    };

    // Legacy useEffect removed as per V7 plan

    // --- LOGIC FUNCTIONS ---
    const dateKey = formatDate(currentDate);

    const injectHabits = useCallback((date, slots) => {
        const habits = data.settings.globalParameters || [];

        console.log(`[INJECT_V10] Traitement du ${date}`);

        // 1. Filter slots based on their own conditions
        const activeSlots = slots.filter(slot => {
            const slotHour = typeof slot.time === 'number' ? slot.time : parseInt(slot.time.split(':')[0]);
            // If slot has conditions, check them. If not (legacy), keep it.
            if (slot.days || slot.recurrence) {
                const isActive = isHabitActive(slot, date, slotHour);
                if (!isActive) console.log(`  -> Slot ${slot.time} filtré pour le ${date}`);
                return isActive;
            }
            return true;
        });

        // 2. Inject habits into active slots
        return activeSlots.map(slot => {
            const slotHour = typeof slot.time === 'number' ? slot.time : parseInt(slot.time.split(':')[0]);
            const newParams = { ...(slot.parameterStatuses || {}) };

            habits.forEach(habit => {
                if (isHabitActive(habit, date, slotHour)) {
                    if (!newParams[habit.id]) {
                        console.log(`  -> Injection de "${habit.text}" à ${slotHour}h`);
                        newParams[habit.id] = 'TODO';
                    }
                }
            });

            return { ...slot, parameterStatuses: newParams };
        });
    }, [data.settings.globalParameters]);

    const todayData = data.history[dateKey] || {
        slots: injectHabits(dateKey, data.settings.defaultSlots.map(s => ({
            time: typeof s === 'string' ? s : s.time,
            days: s.days,
            recurrence: s.recurrence,
            date: s.date || dateKey, // Use s.date if available, otherwise fallback to dateKey
            objectives: [],
            parameterStatuses: {},
            mood: 'neutral'
        }))),
        writtenLog: '',
        validated: false
    };

    const updateTodayData = useCallback((newData) => {
        // Autoriser la sauvegarde si le jour n'est pas encore validé
        if (todayData.validated) return;

        setData(prev => ({
            ...prev,
            history: { ...prev.history, [dateKey]: newData }
        }));
    }, [dateKey, todayData.validated]);

    const updateSettings = (newSettings) => {
        setData(prev => ({
            ...prev,
            settings: { ...prev.settings, ...newSettings }
        }));
    };

    const addSlot = () => {
        setEditingSlot(null);
        setIsModalOpen(true);
    };

    const editSlot = (slot) => {
        setEditingSlot(slot);
        setIsModalOpen(true);
    };

    const handleConfirmSlot = (slotData, scope = 'GLOBAL') => {
        const { time, days, recurrence } = slotData;
        if (!time) return;

        if (!editingSlot && todayData.slots.some(s => s.time === time)) {
            setAlertConfig({ isOpen: true, title: "ERREUR_DE_SYNCHRONISATION", message: `LE_CRÉNEAU_${time}_EXISTE_DÉJÀ_DANS_LE_LOG_ACTUEL.` });
            return;
        }

        const newSlot = editingSlot ? { ...editingSlot, time, days, recurrence } : {
            time,
            days,
            recurrence,
            date: dateKey, // Reference date for recurrence
            objectives: [],
            parameterStatuses: {},
            mood: 'neutral',
            importance: 'STANDARD'
        };

        setData(prev => {
            const updatedSettings = { ...prev.settings };
            const updatedHistory = { ...prev.history };

            if (scope === 'GLOBAL') {
                // 1. Update/Add to defaultSlots
                if (recurrence && recurrence !== 'NONE') {
                    if (editingSlot) {
                        updatedSettings.defaultSlots = updatedSettings.defaultSlots.map(s =>
                            s.time === editingSlot.time ? { ...s, time, days, recurrence } : s
                        ).sort((a, b) => a.time.localeCompare(b.time));
                    } else {
                        const alreadyInDefault = updatedSettings.defaultSlots.some(s => s.time === time);
                        if (!alreadyInDefault) {
                            updatedSettings.defaultSlots = [...updatedSettings.defaultSlots, {
                                time, days, recurrence, date: dateKey
                            }].sort((a, b) => a.time.localeCompare(b.time));
                        }
                    }
                } else if (editingSlot) {
                    updatedSettings.defaultSlots = updatedSettings.defaultSlots.filter(s => s.time !== editingSlot.time);
                }

                // 2. Propagate to all future dates
                Object.keys(updatedHistory).forEach(date => {
                    if (date >= dateKey) {
                        const dayData = updatedHistory[date];
                        if (editingSlot) {
                            updatedHistory[date] = {
                                ...dayData,
                                slots: dayData.slots.map(s =>
                                    s.time === editingSlot.time ? { ...s, time, days, recurrence } : s
                                ).sort((a, b) => a.time.localeCompare(b.time))
                            };
                        } else {
                            const slotHour = parseInt(time.split(':')[0]);
                            if (isHabitActive(newSlot, date, slotHour)) {
                                if (!dayData.slots.some(s => s.time === time)) {
                                    const daySlots = injectHabits(date, [...dayData.slots, newSlot]).sort((a, b) => a.time.localeCompare(b.time));
                                    updatedHistory[date] = { ...dayData, slots: daySlots };
                                }
                            }
                        }
                    }
                });
            } else {
                // LOCAL SCOPE: Only update current day
                const currentDayData = updatedHistory[dateKey] || todayData;
                if (editingSlot) {
                    const currentDaySlots = currentDayData.slots.map(s =>
                        s.time === editingSlot.time ? { ...s, time, days, recurrence } : s
                    ).sort((a, b) => a.time.localeCompare(b.time));
                    updatedHistory[dateKey] = { ...currentDayData, slots: currentDaySlots };
                } else {
                    const currentDaySlots = injectHabits(dateKey, [...currentDayData.slots, newSlot]).sort((a, b) => a.time.localeCompare(b.time));
                    updatedHistory[dateKey] = { ...currentDayData, slots: currentDaySlots };
                }
            }

            return {
                ...prev,
                settings: updatedSettings,
                history: updatedHistory
            };
        });

        setIsModalOpen(false);
        setEditingSlot(null);
    };

    const addObjective = (slotIdx, text, importance = 'STANDARD', type = 'manual', projectId = null, projectName = null) => {
        if (!text.trim()) return;
        const newSlots = todayData.slots.map((slot, idx) => {
            if (idx === slotIdx) {
                return {
                    ...slot,
                    objectives: [...(slot.objectives || []), {
                        id: Date.now(),
                        text: text,
                        status: 'TODO',
                        importance,
                        type,
                        projectId,
                        projectName
                    }]
                };
            }
            return slot;
        });
        updateTodayData({ ...todayData, slots: newSlots });
    };


    const setObjectiveStatus = (slotIdx, objId, status) => {
        const newSlots = todayData.slots.map((slot, idx) => {
            if (idx === slotIdx) {
                return {
                    ...slot,
                    objectives: slot.objectives.map(obj => {
                        if (obj.id === objId) {
                            if (status === 'ÉCHEC') {
                                setGlitchIntensity(50);
                                setTimeout(() => setGlitchIntensity(0), 400);
                            }
                            return { ...obj, status };
                        }
                        return obj;
                    })
                };
            }
            return slot;
        });
        updateTodayData({ ...todayData, slots: newSlots });
    };

    const deleteObjective = (slotIdx, objId) => {
        const newSlots = todayData.slots.map((slot, idx) => {
            if (idx === slotIdx) {
                return {
                    ...slot,
                    objectives: slot.objectives.filter(o => o.id !== objId)
                };
            }
            return slot;
        });
        updateTodayData({ ...todayData, slots: newSlots });
    };

    const syncHabitToHistory = (habitId, history, settings) => {
        const habit = settings.globalParameters.find(h => h.id === habitId);
        if (!habit) return history;

        const todayStr = formatDate(new Date());
        const updatedHistory = { ...history };

        Object.keys(updatedHistory).forEach(date => {
            if (date >= todayStr && !updatedHistory[date].validated) {
                const d = new Date(date + 'T00:00:00');
                const dayOfWeek = d.getDay();

                // Check recurrence range
                let inRange = true;
                if (habit.recurrence === 'WEEK') {
                    const habitDate = new Date(habit.date + 'T00:00:00');
                    const diff = (d - habitDate) / (1000 * 60 * 60 * 24);
                    if (diff < 0 || diff > 7) inRange = false;
                } else if (habit.recurrence === 'MONTH') {
                    const habitDate = new Date(habit.date + 'T00:00:00');
                    const diff = (d - habitDate) / (1000 * 60 * 60 * 24);
                    if (diff < 0 || diff > 30) inRange = false;
                }

                if (inRange && ((habit.days || []).length === 0 || habit.days.includes(dayOfWeek))) {
                    updatedHistory[date] = {
                        ...updatedHistory[date],
                        slots: updatedHistory[date].slots.map(slot => {
                            const slotHour = typeof slot.time === 'number' ? slot.time : parseInt(slot.time.split(':')[0]);
                            const matchesHour = (habit.hours || []).length === 0 || habit.hours.includes(slotHour);

                            if (matchesHour && !slot.parameterStatuses[habitId]) {
                                return {
                                    ...slot,
                                    parameterStatuses: { ...slot.parameterStatuses, [habitId]: 'TODO' }
                                };
                            }
                            return slot;
                        })
                    };
                }
            }
        });
        return updatedHistory;
    };

    const cleanObsoleteHabits = (history, settings) => {
        const todayStr = formatDate(new Date());
        const updatedHistory = { ...history };
        const habits = settings.globalParameters;

        console.log(`[CLEAN_V7] Nettoyage des habitudes obsolètes à partir de ${todayStr}`);

        Object.keys(updatedHistory).forEach(date => {
            if (date >= todayStr && !updatedHistory[date].validated) {
                updatedHistory[date] = {
                    ...updatedHistory[date],
                    slots: updatedHistory[date].slots.map(slot => {
                        const slotHour = typeof slot.time === 'number' ? slot.time : parseInt(slot.time.split(':')[0]);
                        const newParams = { ...slot.parameterStatuses };
                        let changed = false;

                        Object.keys(newParams).forEach(habitId => {
                            // Only clean if status is TODO
                            if (newParams[habitId] !== 'TODO') return;

                            const habit = habits.find(h => h.id.toString() === habitId.toString());
                            if (!habit) {
                                console.log(`  -> Retrait de l'habitude supprimée (${habitId}) de ${date} ${slotHour}h`);
                                delete newParams[habitId];
                                changed = true;
                                return;
                            }

                            if (!isHabitActive(habit, date, slotHour)) {
                                console.log(`  -> Retrait de "${habit.text}" de ${date} ${slotHour}h (critères non remplis)`);
                                delete newParams[habitId];
                                changed = true;
                            }
                        });

                        return changed ? { ...slot, parameterStatuses: newParams } : slot;
                    })
                };
            }
        });
        return updatedHistory;
    };

    const addParameter = (slotIdx, text, scope, hours = [], days = [], recurrence = 'ALWAYS') => {
        const newParam = {
            id: Date.now(),
            text: text,
            scope,
            hours,
            days,
            recurrence,
            date: dateKey  // Important pour le calcul de récurrence
        };
        console.log(`[NEW_PARAM] Creating param with recurrence: ${recurrence}`);

        setData(prev => {
            const updatedSettings = {
                ...prev.settings,
                globalParameters: [...(prev.settings.globalParameters || []), newParam]
            };

            // 1. Clean first (optional for add, but good for consistency)
            let updatedHistory = cleanObsoleteHabits(prev.history, updatedSettings);
            // 2. Sync the new habit
            updatedHistory = syncHabitToHistory(newParam.id, updatedHistory, updatedSettings);

            return {
                ...prev,
                settings: updatedSettings,
                history: updatedHistory
            };
        });
        setAddingParamToSlot(null);
        setParamInputText('');
    };

    const updateParameter = (paramId, updates) => {
        setData(prev => {
            const updatedSettings = {
                ...prev.settings,
                globalParameters: prev.settings.globalParameters.map(p =>
                    p.id === paramId ? { ...p, ...updates } : p
                )
            };

            let updatedHistory = cleanObsoleteHabits(prev.history, updatedSettings);
            updatedHistory = syncHabitToHistory(paramId, updatedHistory, updatedSettings);

            return {
                ...prev,
                settings: updatedSettings,
                history: updatedHistory
            };
        });
    };

    const updateParameterStatus = (slotIdx, paramId, status) => {
        const newSlots = todayData.slots.map((slot, idx) => {
            if (idx === slotIdx) {
                if (status === 'ÉCHEC') {
                    setGlitchIntensity(50);
                    setTimeout(() => setGlitchIntensity(0), 400);
                }
                return {
                    ...slot,
                    parameterStatuses: { ...(slot.parameterStatuses || {}), [paramId]: status }
                };
            }
            return slot;
        });
        updateTodayData({ ...todayData, slots: newSlots });
    };

    const deleteParameter = (paramId) => {
        setData(prev => ({
            ...prev,
            settings: { ...prev.settings, globalParameters: prev.settings.globalParameters.filter(p => p.id !== paramId) }
        }));
    };

    const updateMood = (slotIdx, mood) => {
        const newSlots = todayData.slots.map((slot, idx) =>
            idx === slotIdx ? { ...slot, mood } : slot
        );
        updateTodayData({ ...todayData, slots: newSlots });
    };

    const updateSlotImportance = (slotIdx, importance) => {
        const newSlots = todayData.slots.map((slot, idx) =>
            idx === slotIdx ? { ...slot, importance } : slot
        );
        updateTodayData({ ...todayData, slots: newSlots });
    };

    const addPomodoroLog = (log) => {
        setData(prev => {
            const dayData = prev.history[dateKey] || todayData;
            const updatedHistory = {
                ...prev.history,
                [dateKey]: {
                    ...dayData,
                    pomodoroLogs: [...(dayData.pomodoroLogs || []), { ...log, timestamp: new Date().toISOString() }]
                }
            };
            return { ...prev, history: updatedHistory };
        });
    };


    const closeDayManually = () => {
        const allStatuses = [];
        const newSlots = todayData.slots.map(slot => {
            const updatedObjectives = slot.objectives.map(obj => {
                const status = (obj.status === 'TODO' || obj.status === 'PROCESS') ? 'ÉCHEC' : obj.status;
                allStatuses.push(status);
                return { ...obj, status };
            });
            const updatedParams = Object.fromEntries(
                Object.entries(slot.parameterStatuses || {}).map(([id, status]) => {
                    const nextStatus = (status === 'TODO' || status === 'PROCESS') ? 'ÉCHEC' : status;
                    allStatuses.push(nextStatus);
                    return [id, nextStatus];
                })
            );
            return { ...slot, objectives: updatedObjectives, parameterStatuses: updatedParams };
        });

        const isPerfect = allStatuses.every(s => s === 'STABLE') && allStatuses.length > 0;
        const { nodesToAdd, newStreak } = calculateNodeRewards(data.settings.stasisStreak || 0, isPerfect);

        setData(prev => ({
            ...prev,
            settings: { ...prev.settings, stasisStreak: newStreak, nodes: (prev.settings.nodes || 0) + nodesToAdd },
            history: { ...prev.history, [dateKey]: { ...todayData, slots: newSlots, nodeAwarded: nodesToAdd > 0 } }
        }));

        const message = isPerfect
            ? `MISSION_RÉUSSIE : ${nodesToAdd} POINTS_ACQUIS. MOMENTUM_FOCUS: ${newStreak}`
            : `MISSION_CLÔTURÉE : ÉCHECS_DÉTECTÉS. MOMENTUM_RÉINITIALISÉ.`;
        setAlertConfig({ isOpen: true, title: 'RAPPORT_DE_MISSION', message });
    };

    const validateDay = (date) => {
        console.log(`[VALIDATE_DAY] Validating day ${date}`);
        let dayData = data.history[date];

        // If day is not in history, initialize it from todayData fallback
        if (!dayData) {
            console.log('-> Day not in history, initializing...');
            dayData = {
                slots: injectHabits(date, data.settings.defaultSlots.map(s => ({
                    time: typeof s === 'string' ? s : s.time,
                    days: s.days,
                    recurrence: s.recurrence,
                    date: s.date || date,
                    objectives: [],
                    parameterStatuses: {},
                    mood: 'neutral'
                }))),
                writtenLog: '',
                validated: false
            };
        }

        const allStatuses = [];
        dayData.slots.forEach(s => {
            console.log(`Checking slot ${s.time}`);

            // Check objectives
            s.objectives.forEach(o => {
                console.log(`Objective ${o.text}: ${o.status}`);
                allStatuses.push(o.status);
            });

            // Check parameters
            (data.settings.globalParameters || []).forEach(p => {
                const slotHour = parseInt(s.time.split(':')[0]);
                if (isHabitActive(p, date, slotHour)) {
                    const status = s.parameterStatuses?.[p.id] || 'TODO';
                    console.log(`Parameter ${p.text}: ${status}`);
                    allStatuses.push(status);
                }
            });
        });

        const hasActive = allStatuses.some(status => status === 'TODO' || status === 'PROCESS');
        if (hasActive) {
            setPendingValidateDate(date);
            setIsForceValidateModalOpen(true);
            return;
        }

        // Check if current time is after last slot
        const now = new Date();
        const lastSlot = dayData.slots[dayData.slots.length - 1];
        if (lastSlot) {
            const [lastHour, lastMin] = lastSlot.time.split(':').map(Number);
            const lastSlotDate = new Date(now);
            lastSlotDate.setHours(lastHour, lastMin, 0, 0);

            if (now < lastSlotDate && date === formatDate(now)) {
                setAlertConfig({ isOpen: true, title: "SYNCHRONISATION_INTERROMPUE", message: `LOG_PRÉMATURÉ : ATTENDEZ_LA_FIN_DU_DERNIER_CRÉNEAU (${lastSlot.time})` });
                return;
            }
        }

        const isPerfect = allStatuses.every(s => s === 'STABLE') && allStatuses.length > 0;
        const { nodesToAdd, newStreak } = calculateNodeRewards(data.settings.stasisStreak || 0, isPerfect);

        if (!isPerfect) {
            // Mark as validated but require feedback
            setData(prev => ({
                ...prev,
                settings: { ...prev.settings, stasisStreak: newStreak, nodes: (prev.settings.nodes || 0) + nodesToAdd },
                history: {
                    ...prev.history,
                    [date]: {
                        ...dayData,
                        validated: true,
                        nodeAwarded: nodesToAdd > 0,
                        feedback: { required: true, text: '', filledAt: null, auto: false }
                    }
                }
            }));
            // The scanner useEffect will pick this up and show the modal
            return;
        }

        setData(prev => ({
            ...prev,
            settings: { ...prev.settings, stasisStreak: newStreak, nodes: (prev.settings.nodes || 0) + nodesToAdd },
            history: { ...prev.history, [date]: { ...dayData, validated: true, nodeAwarded: nodesToAdd > 0 } }
        }));

        const title = isPerfect ? "SYNCHRONISATION_RÉUSSIE" : "SYNCHRONISATION_PARTIELLE";
        const message = isPerfect
            ? `AMÉLIORATION_SYSTÈME : ${nodesToAdd} POINTS_ACQUIS. MOMENTUM_FOCUS: ${newStreak}`
            : "LOG_TERMINÉ : RÉCUPÉRATION_DE_DONNÉES_PARTIELLE (ÉCHECS_DÉTECTÉS). MOMENTUM_RÉINITIALISÉ.";
        setAlertConfig({ isOpen: true, title, message });
    };

    const confirmForceValidate = () => {
        if (!pendingValidateDate) return;

        setData(prev => {
            const dayData = prev.history[pendingValidateDate] || {
                slots: injectHabits(pendingValidateDate, prev.settings.defaultSlots.map(s => ({
                    time: typeof s === 'string' ? s : s.time,
                    days: s.days,
                    recurrence: s.recurrence,
                    date: s.date || pendingValidateDate,
                    objectives: [],
                    parameterStatuses: {},
                    mood: 'neutral'
                }))),
                writtenLog: '',
                validated: false
            };

            const updatedSlots = dayData.slots.map(slot => {
                const updatedObjectives = (slot.objectives || []).map(obj => {
                    if (obj.status === 'TODO' || obj.status === 'PROCESS') {
                        return { ...obj, status: 'ÉCHEC' };
                    }
                    return obj;
                });

                const updatedParams = { ...(slot.parameterStatuses || {}) };
                (prev.settings.globalParameters || []).forEach(p => {
                    const slotHour = parseInt(slot.time.split(':')[0]);
                    if (isHabitActive(p, pendingValidateDate, slotHour)) {
                        if (!updatedParams[p.id] || updatedParams[p.id] === 'TODO' || updatedParams[p.id] === 'PROCESS') {
                            updatedParams[p.id] = 'ÉCHEC';
                        }
                    }
                });

                return { ...slot, objectives: updatedObjectives, parameterStatuses: updatedParams };
            });

            return {
                ...prev,
                history: {
                    ...prev.history,
                    [pendingValidateDate]: { ...dayData, slots: updatedSlots }
                }
            };
        });

        setIsForceValidateModalOpen(false);
        setTimeout(() => validateDay(pendingValidateDate), 100);
    };

    const closeLog = () => validateDay(dateKey);

    // --- PROJECT FUNCTIONS ---
    const handleAddProject = () => {
        const newProject = { id: Date.now(), name: "NOUVEAU_PROJET", importance: 'STANDARD', color: '#ff9d00', logoId: 0, status: 'active', mainObjectives: [], primarySteps: [], secondarySteps: [], lastModified: Date.now() };
        setData(prev => ({ ...prev, projects: [...prev.projects, newProject] }));
        setEditingProject(newProject);
    };

    const saveProject = useCallback((project) => {
        const updatedProject = { ...project, lastModified: Date.now() };
        setData(prev => ({ ...prev, projects: prev.projects.map(p => p.id === project.id ? updatedProject : p) }));
        setEditingProject(null);
    }, []);

    const deleteProject = useCallback((id) => {
        setProjectToDelete(id);
        setIsDeleteModalOpen(true);
    }, []);

    const confirmDeleteProject = () => {
        setData(prev => ({ ...prev, projects: prev.projects.filter(p => p.id !== projectToDelete) }));
        setIsDeleteModalOpen(false);
        setEditingProject(null);
    };

    const archiveProject = (id, shouldArchive = true) => {
        setData(prev => ({ ...prev, projects: prev.projects.map(p => p.id === id ? { ...p, status: shouldArchive ? 'archived' : 'active' } : p) }));
    };

    // --- CALCULATIONS ---
    const coreScore = calculateCoreScore();
    const markerInfluence = calculateMarkerInfluence(todayData);
    const monthlyHealth = calculateRigHealth(data.history);
    const rigTrend = calculateRigTrend(data.history);
    const totalInstability = Math.max(0, Math.min(100, markerInfluence + glitchIntensity));

    useReminders({
        data,
        todayData,
        coreScore,
        totalInstability,
        activeSkin: data.settings.activeSkin
    });


    // --- EFFECTS ---
    // Legacy stasis timer logic removed - now handled by PomodoroTimer component

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.altKey && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                if (totalInstability >= 80) {
                    setAlertConfig({ isOpen: true, title: "ERREUR_SYSTÈME", message: "MODULE_RAPIDE_DÉSACTIVÉ : DÉRIVE_TROP_ÉLEVÉE." });
                } else {
                    setIsKinesisOpen(prev => !prev);
                }
            }
            if (e.key === 'Escape') {
                setIsKinesisOpen(false);
                setIsModalOpen(false);
                setEditingProject(null);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [totalInstability]);


    const icons = useMemo(() => [Target, Zap, Shield, Brain, Construction, Flame, Orbit, Satellite, Biohazard, Diamond], []);
    const palette = useMemo(() => Array.from({ length: 20 }).map((_, i) => `hsl(${i * 18}, 80%, 50%)`), []);
    const importances = useMemo(() => [
        { id: 'STANDARD', label: 'PROTOCOLE_NORMAL', impact: 1 },
        { id: 'INFESTATION', label: 'ALERTE_INFESTATION', impact: 2 },
        { id: 'CONVERGENCE', label: 'CONVERGENCE_CONVERGENCE', impact: 3 },
    ], []);



    useEffect(() => {
        const hasCleaned = localStorage.getItem('ishimura_fake_data_cleaned_v1');
        if (!hasCleaned) {
            console.log("--- NETTOYAGE_DES_DONNÉES_DE_DÉMONSTRATION ---");
            setData(prev => ({
                ...prev,
                history: {},
                projects: [],
                weeklyPact: null,
                pactHistory: []
            }));
            localStorage.setItem('ishimura_fake_data_cleaned_v1', 'true');
        }
    }, []);

    useEffect(() => {
        const hasMigratedV10 = localStorage.getItem('ishimura_data_migrated_v10');
        if (!hasMigratedV10 && data.settings.defaultSlots) {
            console.log("--- MIGRATION_V10_DÉMARRÉE : CRÉNEAUX_CONDITIONNELS ---");
            setData(prev => {
                const newDefaultSlots = prev.settings.defaultSlots.map(s => {
                    if (typeof s === 'string') {
                        return { time: s, days: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'], recurrence: 'ALWAYS' };
                    }
                    return s;
                });
                return {
                    ...prev,
                    settings: { ...prev.settings, defaultSlots: newDefaultSlots }
                };
            });
            localStorage.setItem('ishimura_data_migrated_v10', 'true');
            console.log("--- MIGRATION_V10_TERMINÉE ---");
        }
    }, [data.settings.defaultSlots]);

    useEffect(() => {
        const hasPurged = localStorage.getItem('ishimura_history_purged_v7');
        if (!hasPurged && data.history && data.settings.globalParameters) {
            console.log("--- PURGE_ET_RESYNC_V7_DÉMARRÉE ---");
            setData(prev => {
                let updatedHistory = cleanObsoleteHabits(prev.history, prev.settings);
                // Re-sync all habits
                prev.settings.globalParameters.forEach(habit => {
                    updatedHistory = syncHabitToHistory(habit.id, updatedHistory, prev.settings);
                });
                return { ...prev, history: updatedHistory };
            });
            localStorage.setItem('ishimura_history_purged_v7', 'true');
            console.log("--- PURGE_ET_RESYNC_V7_TERMINÉE ---");
        }
    }, [data.history, data.settings]);

    const renderContent = () => {
        switch (activePage) {
            case 'accueil': return (
                <DashboardView
                    todayData={todayData}
                    coreScore={coreScore}
                    monthlyHealth={monthlyHealth}
                    weeklyPact={data.settings.pactEnabled !== false ? data.weeklyPact : null}
                    onSavePactCommitments={handleSavePactCommitments}
                    onTogglePactCommitment={handleTogglePactCommitment}
                    onOpenPactReview={() => setIsPactReviewOpen(true)}
                    activeSkin={data.settings.activeSkin}
                    validateDay={validateDay}
                    dateKey={dateKey}
                    data={data}
                    setObjectiveStatus={setObjectiveStatus}
                    updateParameterStatus={updateParameterStatus}
                    STATUSES={STATUSES}
                    addPomodoroLog={addPomodoroLog}
                />
            );
            case 'journee': return (
                <DailyLogView
                    dateKey={dateKey} isPastDate={(new Date(dateKey) < new Date(formatDate(new Date()))) || fromJournal} currentDate={currentDate} setCurrentDate={setCurrentDate}
                    todayData={todayData} updateTodayData={updateTodayData} addSlot={addSlot} editSlot={editSlot} closeLog={closeLog} closeDayManually={closeDayManually}
                    canCloseDay={new Date() >= new Date(currentDate.setHours(parseInt(todayData.slots[todayData.slots.length - 1]?.time || "00"), 0, 0, 0))}
                    lastSlotTime={todayData.slots[todayData.slots.length - 1]?.time} updateMood={updateMood} updateParameterStatus={updateParameterStatus}
                    deleteParameter={deleteParameter} updateParameter={updateParameter} setObjectiveStatus={setObjectiveStatus} deleteObjective={deleteObjective} addObjective={addObjective}
                    addingParamToSlot={addingParamToSlot} setAddingParamToSlot={setAddingParamToSlot}
                    addParameter={addParameter} STATUSES={STATUSES} data={data} currentWeek={getWeekNumber(currentDate)} totalInstability={totalInstability}
                    updateSlotImportance={updateSlotImportance} stasisFocus={stasisFocus} setStasisFocus={setStasisFocus}
                    projects={data.projects} setData={setData}
                />
            );

            case 'projets': return <ProjectsView data={data} showArchived={showArchived} setShowArchived={setShowArchived} handleAddProject={handleAddProject} setEditingProject={setEditingProject} archiveProject={archiveProject} icons={icons} palette={palette} importances={importances} setTrackingProject={setTrackingProject} setActivePage={(page) => { setActivePage(page); setFromJournal(false); }} />;

            case 'validation': {
                const currentProject = data.projects.find(p => p.id === trackingProject?.id);
                return <ProjectValidator
                    project={currentProject}
                    onValidate={(type, objId) => {
                        const project = data.projects.find(p => p.id === trackingProject.id);
                        if (!project) return;

                        const newSteps = [...(project[type] || [])];
                        const stepIndex = newSteps.findIndex(s => s.id === objId);
                        if (stepIndex === -1) return;

                        // Toggle status
                        const currentStatus = newSteps[stepIndex].status;
                        const isDone = currentStatus === 'done' || currentStatus === 'DONE';
                        newSteps[stepIndex] = {
                            ...newSteps[stepIndex],
                            status: isDone ? 'todo' : 'done'
                        };

                        setData(prev => ({
                            ...prev,
                            projects: prev.projects.map(p =>
                                p.id === project.id
                                    ? { ...p, [type]: newSteps, lastModified: Date.now() }
                                    : p
                            )
                        }));
                    }}
                    onBack={() => { setActivePage('projets'); setFromJournal(false); }}
                    activeSkin={data.settings.activeSkin}
                />;
            }
            case 'calendrier': return <CalendarView currentDate={currentDate} setCurrentDate={setCurrentDate} data={data} formatDate={formatDate} setActivePage={(page) => { setActivePage(page); setFromJournal(false); }} />;
            case 'journal': return <JournalView data={data} logView={logView} setLogView={setLogView} setActivePage={(page) => { setActivePage(page); setFromJournal(page === 'journee'); }} setCurrentDate={setCurrentDate} />;
            case 'stats': return <StatsView data={data} statsView={statsView} setStatsView={setStatsView} STATUSES={STATUSES} pactHistory={data.pactHistory || []} activeSkin={data.settings.activeSkin} setSelectedFeedback={setSelectedFeedback} setSelectedPomodoroDay={setSelectedPomodoroDay} />;

            case 'preferences': return <PreferencesView settings={data.settings} updateSettings={updateSettings} />;
            default: return null;
        }
    };

    return (
        <PomodoroProvider>
            <div className={`flex h-screen bg-[var(--theme-bg)] font-mono overflow-hidden relative ${data.settings.activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber'}`}>

                <div className={`flex flex-col lg:grid lg:grid-cols-[auto_1fr] h-full w-full overflow-x-hidden ${glitchIntensity > 0 ? 'marker-instability' : ''}`} style={{ '--shake-intensity': `${glitchIntensity / 10}px` }}>
                    <Sidebar
                        activePage={activePage} setActivePage={setActivePage} nodes={data.settings.nodes}
                        activeSkin={data.settings.activeSkin} totalInstability={totalInstability}
                        todayData={todayData} monthlyHealth={monthlyHealth}
                        selectedTheme={data.settings.selectedTheme} rigTrend={rigTrend}
                    />

                    <div className="flex flex-col overflow-hidden relative z-10 w-full">
                        <SystemHeader title={activePage} activeSkin={data.settings.activeSkin} todayData={todayData} data={data} />
                        <main className="flex-1 overflow-y-auto custom-scrollbar">
                            {renderContent()}
                        </main>
                    </div>
                </div>

                <StasisOverlay />

                <div className="fixed inset-0 z-[50] pointer-events-none select-none crt-overlay"></div>

                {editingProject && (
                    <ProjectEditor
                        editingProject={editingProject}
                        setEditingProject={setEditingProject}
                        saveProject={saveProject}
                        deleteProject={deleteProject}
                        icons={icons}
                        palette={palette}
                        importances={importances}
                        activeSkin={data.settings.activeSkin}
                    />
                )}
                <SlotModal isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); setEditingSlot(null); }} onConfirm={handleConfirmSlot} activeSkin={data.settings.activeSkin} editingSlot={editingSlot} />
                <ConfirmModal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} onConfirm={confirmDeleteProject} title="ALERTE_DE_TERMINATION" message="ÊTES-VOUS_SÛR_DE_VOULOIR_SUPPRIMER_CE_PROJET ? CETTE_ACTION_EST_IRRÉVERSIBLE." activeSkin={data.settings.activeSkin} />
                <ConfirmModal
                    isOpen={isForceValidateModalOpen}
                    onClose={() => setIsForceValidateModalOpen(false)}
                    onConfirm={confirmForceValidate}
                    title="SYNCHRONISATION_FORCÉE"
                    message="LOG_INCOMPLET : CERTAINS_OBJECTIFS_OU_INDICATEURS_SONT_ENCORE_ACTIFS. VOULEZ-VOUS_LES_MARQUER_COMME_ÉCHEC_ET_VALIDER_LA_JOURNÉE ?"
                    activeSkin={data.settings.activeSkin}
                />
                <AlertModal isOpen={alertConfig.isOpen} onClose={() => setAlertConfig({ ...alertConfig, isOpen: false })} title={alertConfig.title} message={alertConfig.message} activeSkin={data.settings.activeSkin} />
                <PactReviewModal isOpen={isPactReviewOpen} onClose={() => setIsPactReviewOpen(false)} onSubmit={handleSubmitPactReview} activeSkin={data.settings.activeSkin} />
                <FeedbackModal
                    isOpen={pendingFeedbacks.length > 0}
                    date={pendingFeedbacks[0]}
                    onSubmit={handleFeedbackSubmit}
                    onClose={() => setPendingFeedbacks(prev => prev.slice(1))}
                    activeSkin={data.settings.activeSkin}
                />


                <KinesisModal
                    isOpen={isKinesisOpen}
                    onClose={() => setIsKinesisOpen(false)}
                    onSubmit={(cmd) => {
                        const cleanCmd = cmd.trim().toUpperCase();
                        if (cleanCmd.startsWith('+')) {
                            const newSlots = todayData.slots.map((slot, idx) => {
                                if (idx === 0) {
                                    return {
                                        ...slot,
                                        objectives: [...(slot.objectives || []), { id: Date.now(), text: cleanCmd.slice(1), status: 'TODO' }]
                                    };
                                }
                                return slot;
                            });
                            updateTodayData({ ...todayData, slots: newSlots });
                        }
                        setIsKinesisOpen(false);
                    }}
                />

                {/* --- STATS VIEW MODALS (Moved to root for full-screen backdrop) --- */}
                {selectedFeedback && (
                    <div className="fixed inset-0 z-[4000] flex items-center justify-center backdrop-blur-md p-4 animate-in fade-in duration-300" style={{ backgroundColor: 'var(--theme-bg-modal)' }}>
                        <div className={`industrial-border max-w-2xl w-[95%] md:w-full relative overflow-hidden border-current/20 shadow-xl`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                            <div className="flex justify-between items-center p-6 border-b border-current/10 bg-current/5">
                                <h3 className={`text-xl font-bold tracking-widest uppercase ${data.settings.activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber'}`}>ARCHIVE_D_OPÉRATION : {selectedFeedback.date}</h3>
                                <button onClick={() => setSelectedFeedback(null)} className="text-current/40 hover:text-current transition-colors"><XCircle size={20} /></button>
                            </div>
                            <div className="p-8 space-y-6">
                                <div className="bg-black/40 p-6 border border-current/10 max-h-[60vh] overflow-y-auto custom-scrollbar">
                                    <p className="text-sm leading-relaxed whitespace-pre-wrap font-mono uppercase opacity-80">
                                        {selectedFeedback.text}
                                    </p>
                                </div>
                                <div className="flex justify-end">
                                    <button
                                        onClick={() => setSelectedFeedback(null)}
                                        className={`px-8 py-2 border ${data.settings.activeSkin === 'cyan' ? 'border-ishimura-cyan' : 'border-ishimura-amber'}/40 text-[10px] font-bold hover:bg-current/5 transition-all uppercase ${data.settings.activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber'}`}
                                    >
                                        FERMER_TERMINAL
                                    </button>
                                </div>
                            </div>
                            <div className="absolute inset-0 pointer-events-none opacity-[0.03] scanline-move"></div>
                        </div>
                    </div>
                )}

                {selectedPomodoroDay && (
                    <div className="fixed inset-0 z-[4000] flex items-center justify-center backdrop-blur-md p-4 animate-in fade-in duration-300" style={{ backgroundColor: 'var(--theme-bg-modal)' }}>
                        <div className={`industrial-border max-w-3xl w-[95%] md:w-full relative overflow-hidden border-current/20 shadow-xl max-h-[90vh] flex flex-col`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                            <div className="flex justify-between items-center p-6 border-b border-current/10 bg-current/5">
                                <h3 className={`text-xl font-bold tracking-widest uppercase ${data.settings.activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber'}`}>LOG_POMODORO : {selectedPomodoroDay.date}</h3>
                                <button onClick={() => setSelectedPomodoroDay(null)} className="text-current/40 hover:text-current transition-colors"><XCircle size={20} /></button>
                            </div>

                            <div className="p-8 space-y-6 overflow-y-auto custom-scrollbar">
                                {/* Summary Section */}
                                {(() => {
                                    const workSessions = selectedPomodoroDay.logs.filter(l => l.type === 'WORK');
                                    const totalWorkMs = workSessions.length * 25 * 60000;
                                    const totalInterruptions = selectedPomodoroDay.logs.reduce((acc, l) => acc + l.pauses.length, 0);
                                    return (
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                                            <div className="industrial-border p-4 bg-ishimura-cyan/5 border-ishimura-cyan/20">
                                                <div className="text-[8px] font-bold opacity-40 uppercase mb-1 tracking-widest">TOTAL_TRAVAIL</div>
                                                <div className="text-2xl font-black text-ishimura-cyan">{Math.round(totalWorkMs / 60000)} MIN</div>
                                            </div>
                                            <div className="industrial-border p-4 bg-ishimura-amber/5 border-ishimura-amber/20">
                                                <div className="text-[8px] font-bold opacity-40 uppercase mb-1 tracking-widest">SESSIONS_COMPLÉTÉES</div>
                                                <div className="text-2xl font-black text-ishimura-amber">{workSessions.length}</div>
                                            </div>
                                            <div className="industrial-border p-4 bg-ishimura-red/5 border-ishimura-red/20">
                                                <div className="text-[8px] font-bold opacity-40 uppercase mb-1 tracking-widest">INTERRUPTIONS_TOTALES</div>
                                                <div className="text-2xl font-black text-ishimura-red">{totalInterruptions}</div>
                                            </div>
                                        </div>
                                    );
                                })()}

                                <div className="space-y-4">
                                    {selectedPomodoroDay.logs.map((log, idx) => {
                                        const startTime = new Date(log.startTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                                        const endTime = log.endTime ? new Date(log.endTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '??:??';
                                        const totalPauseMs = log.pauses.reduce((acc, p) => acc + (p.end ? p.end - p.start : 0), 0);
                                        const pauseMins = Math.round(totalPauseMs / 60000);
                                        const idleMins = Math.round(log.idleTimeBefore / 60000);

                                        const itemBorder = log.type === 'WORK' ? 'border-ishimura-cyan/30' : 'border-ishimura-amber/30';
                                        const itemBg = log.type === 'WORK' ? 'bg-ishimura-cyan/5' : 'bg-ishimura-amber/5';

                                        return (
                                            <div key={idx} className={`flex border ${itemBorder} ${itemBg} relative overflow-hidden group`}>
                                                {/* Left Accent Bar */}
                                                <div className={`w-1.5 ${log.type === 'WORK' ? 'bg-ishimura-cyan' : 'bg-ishimura-amber'} shrink-0`}></div>

                                                <div className="flex-1 p-5">
                                                    <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-6">
                                                        <div className="space-y-1">
                                                            <div className="flex items-center gap-3">
                                                                <span className={`text-[10px] font-black tracking-[0.2em] uppercase ${log.type === 'WORK' ? 'text-ishimura-cyan' : 'text-ishimura-amber'}`}>
                                                                    {log.type === 'WORK' ? 'SÉQUENCE_TRAVAIL' : 'SÉQUENCE_RÉCUPÉRATION'}
                                                                </span>
                                                                <div className={`h-px w-8 ${log.type === 'WORK' ? 'bg-ishimura-cyan/30' : 'bg-ishimura-amber/30'}`}></div>
                                                            </div>
                                                            <div className="text-2xl font-black tracking-tighter">
                                                                {startTime} <span className="opacity-20 mx-2">—</span> {endTime}
                                                            </div>
                                                        </div>
                                                        <div className={`text-[10px] font-bold px-3 py-1 border ${log.completed ? 'border-ishimura-green text-ishimura-green bg-ishimura-green/5' : 'border-ishimura-red text-ishimura-red bg-ishimura-red/5'} uppercase tracking-widest`}>
                                                            {log.completed ? 'OPÉRATION_TERMINÉE' : log.stopped ? 'OPÉRATION_INTERROMPUE' : 'EN_COURS'}
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-8 pt-4 border-t border-current/5">
                                                        {log.type === 'WORK' && (
                                                            <div className="space-y-1">
                                                                <div className="flex items-center gap-2 text-[8px] font-bold opacity-40 uppercase tracking-widest">
                                                                    <Coffee size={10} /> TEMPS_DE_PAUSE
                                                                </div>
                                                                <div className={`text-lg font-bold ${pauseMins > 0 ? 'text-ishimura-red' : ''}`}>{pauseMins} <span className="text-[10px] opacity-40">MIN</span></div>
                                                            </div>
                                                        )}
                                                        <div className="space-y-1">
                                                            <div className="flex items-center gap-2 text-[8px] font-bold opacity-40 uppercase tracking-widest">
                                                                <Clock size={10} /> DÉLAI_ACTIVATION
                                                            </div>
                                                            <div className={`text-lg font-bold ${idleMins > 5 ? 'text-ishimura-amber' : ''}`}>{idleMins} <span className="text-[10px] opacity-40">MIN</span></div>
                                                        </div>
                                                        {log.pauses.length > 0 && (
                                                            <div className="space-y-1">
                                                                <div className="flex items-center gap-2 text-[8px] font-bold opacity-40 uppercase tracking-widest">
                                                                    <AlertTriangle size={10} /> INTERRUPTIONS
                                                                </div>
                                                                <div className="text-lg font-bold text-ishimura-red">{log.pauses.length} <span className="text-[10px] opacity-40">UNITÉS</span></div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="p-6 border-t border-current/10 bg-current/5 flex justify-end">
                                <button
                                    onClick={() => setSelectedPomodoroDay(null)}
                                    className={`px-10 py-3 border ${data.settings.activeSkin === 'cyan' ? 'border-ishimura-cyan' : 'border-ishimura-amber'}/40 text-[10px] font-bold hover:bg-current/5 transition-all uppercase ${data.settings.activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber'}`}
                                >
                                    FERMER_LOG
                                </button>
                            </div>
                            <div className="absolute inset-0 pointer-events-none opacity-[0.03] scanline-move"></div>
                        </div>
                    </div>
                )}
            </div>
        </PomodoroProvider>
    );
};


export default App;
