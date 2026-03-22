import React, { useState, useEffect, useCallback } from 'react';
import {
    Home, Calendar, Book, Clock, Settings,
    Plus, Trash2, ChevronLeft, ChevronRight, ChevronUp, ChevronDown,
    AlertTriangle, CheckCircle2, Activity, Zap, Shield, Orbit, Menu,
    Timer, Command, Cpu, MessageSquare, Ghost, Layers, Target, Brain, Construction, Flame, Satellite, Biohazard, Diamond,
    Frown, Meh, Smile
} from 'lucide-react';

// --- COMPONENTS ---
import Sidebar from './components/Sidebar';
import SystemHeader from './components/SystemHeader';
import DashboardView from './components/Views/DashboardView';
import DailyLogView from './components/Views/DailyLogView';
import ProjectsView from './components/Views/ProjectsView';
import CalendarView from './components/Views/CalendarView';
import JournalView from './components/Views/JournalView';
import StatsView from './components/Views/StatsView';
import BenchView from './components/Views/BenchView';
import ArchiveView from './components/Views/ArchiveView';
import PreferencesView from './components/Views/PreferencesView';
import ProjectEditor from './components/Views/ProjectEditor';
import ProjectValidator from './components/ProjectValidator';
import ProjectValidator from './components/ProjectValidator';
import Modal from './components/Modals/Modal';
import ConfirmModal from './components/Modals/ConfirmModal';
import AlertModal from './components/Modals/AlertModal';

// --- CONSTANTS ---
const STATUSES = [
    { id: 'TODO', label: 'À_FAIRE', color: 'text-ishimura-gray brightness-150', glow: '', border: 'border-ishimura-gray/50', weight: 0, marker: 0 },
    { id: 'PROCESS', label: 'EN_COURS', color: 'text-ishimura-amber brightness-125', glow: 'glow-amber shadow-neon-amber', border: 'border-ishimura-amber/70', weight: 0, marker: 0 },
    { id: 'STABLE', label: 'STABLE', color: 'text-ishimura-green', glow: 'glow-green shadow-neon-green', border: 'border-ishimura-green/50', weight: 1.0, marker: -5 },
    { id: 'BOF', label: 'BOF', color: 'text-ishimura-amber', glow: 'glow-amber shadow-neon-amber', border: 'border-ishimura-amber/50', weight: 0.2, marker: 2 },
    { id: 'ÉCHEC', label: 'ÉCHEC', color: 'text-ishimura-red', glow: 'glow-red shadow-neon-red', border: 'border-ishimura-red/50', weight: -0.5, marker: 15 },
];

const DEFAULT_SLOTS = ["09:00", "12:00", "17:00", "22:00"];

// --- UTILS ---
const formatDate = (date) => date.toISOString().split('T')[0];

const App = () => {
    const [activePage, setActivePage] = useState('accueil');
    const [currentDate, setCurrentDate] = useState(new Date());
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [logView, setLogView] = useState('jours');

    // --- STATES ---
    const [stasisTimer, setStasisTimer] = useState(0);
    const [isStasisActive, setIsStasisActive] = useState(false);
    const [isKinesisOpen, setIsKinesisOpen] = useState(false);
    const [kinesisCommand, setKinesisCommand] = useState('');
    const [glitchIntensity, setGlitchIntensity] = useState(0);
    const [isCreatingProject, setIsCreatingProject] = useState(false);
    const [editingProject, setEditingProject] = useState(null);
    const [trackingProject, setTrackingProject] = useState(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [projectToDelete, setProjectToDelete] = useState(null);
    const [showArchived, setShowArchived] = useState(false);
    const [addingParamToSlot, setAddingParamToSlot] = useState(null);
    const [paramInputText, setParamInputText] = useState('');
    const [alertConfig, setAlertConfig] = useState({ isOpen: false, title: '', message: '' });
    const [statsView, setStatsView] = useState('semaine');
    const [stasisFocus, setStasisFocus] = useState(null); // { type: 'obj' | 'param', id: number }

    useEffect(() => {
        setParamInputText('');
    }, [addingParamToSlot]);

    const [data, setData] = useState(() => {
        const saved = localStorage.getItem('ishimura_v2_data');
        const parsed = saved ? JSON.parse(saved) : null;
        const initial = {
            settings: {
                nodes: 0,
                activeSkin: 'amber',
                stasisStreak: 0,
                defaultSlots: DEFAULT_SLOTS,
                defaultObjectives: [],
                globalParameters: [
                    { id: 1, text: "SANTÉ_PHYSIQUE", scope: 'ALWAYS' },
                    { id: 2, text: "STABILITÉ_MENTALE", scope: 'ALWAYS' },
                    { id: 3, text: "RÉSERVES_O2", scope: 'ALWAYS' }
                ],
                ...(parsed?.settings || {})
            },
            history: parsed?.history || {},
            projects: parsed?.projects || []
        };
        return initial;
    });

    useEffect(() => {
        localStorage.setItem('ishimura_v2_data', JSON.stringify(data));
    }, [data]);

    // --- AUTO-SANCTION LOGIC (Midnight Protocol) ---
    useEffect(() => {
        const historyEntries = Object.entries(data.history);
        const today = formatDate(new Date());
        let hasChanges = false;
        const newHistory = { ...data.history };

        historyEntries.forEach(([date, dayData]) => {
            if (date < today) {
                let dayChanged = false;
                const updatedSlots = dayData.slots.map(slot => {
                    let slotChanged = false;
                    const updatedObjectives = (slot.objectives || []).map(obj => {
                        if (obj.status === 'TODO' || obj.status === 'PROCESS') {
                            slotChanged = true;
                            return { ...obj, status: 'ÉCHEC' };
                        }
                        return obj;
                    });
                    const updatedParams = { ...(slot.parameterStatuses || {}) };
                    (data.settings.globalParameters || []).forEach(p => {
                        if (!updatedParams[p.id] || updatedParams[p.id] === 'TODO' || updatedParams[p.id] === 'PROCESS') {
                            updatedParams[p.id] = 'ÉCHEC';
                            slotChanged = true;
                        }
                    });
                    if (slotChanged) {
                        dayChanged = true;
                        return { ...slot, objectives: updatedObjectives, parameterStatuses: updatedParams };
                    }
                    return slot;
                });
                if (dayChanged) {
                    newHistory[date] = { ...dayData, slots: updatedSlots };
                    hasChanges = true;
                }
            }
        });

        if (hasChanges) {
            setData(prev => ({ ...prev, history: newHistory }));
        }
    }, []);

    // --- LOGIC FUNCTIONS ---
    const dateKey = formatDate(currentDate);
    const todayData = data.history[dateKey] || { slots: data.settings.defaultSlots.map(time => ({ time, objectives: [], parameterStatuses: {}, mood: 'neutral' })), writtenLog: '' };

    const updateTodayData = (newData) => {
        setData(prev => ({
            ...prev,
            history: { ...prev.history, [dateKey]: newData }
        }));
    };

    const updateSettings = (newSettings) => {
        setData(prev => ({
            ...prev,
            settings: { ...prev.settings, ...newSettings }
        }));
    };

    const addSlot = () => setIsModalOpen(true);
    const handleConfirmSlot = (time) => {
        if (todayData.slots.some(s => s.time === time)) {
            setAlertConfig({ isOpen: true, title: "ERREUR_DE_SYNCHRONISATION", message: `LE_CRÉNEAU_${time}_EXISTE_DÉJÀ_DANS_LE_LOG_ACTUEL.` });
            return;
        }
        const newSlots = [...todayData.slots, { time, objectives: [], parameterStatuses: {}, mood: 'neutral', importance: 'STANDARD' }].sort((a, b) => a.time.localeCompare(b.time));
        updateTodayData({ ...todayData, slots: newSlots });
        setIsModalOpen(false);
    };

    const addObjective = (slotIdx, text) => {
        if (!text.trim()) return;
        const newSlots = todayData.slots.map((slot, idx) => {
            if (idx === slotIdx) {
                return {
                    ...slot,
                    objectives: [...(slot.objectives || []), { id: Date.now(), text: text.toUpperCase(), status: 'TODO' }]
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

    const addParameter = (slotIdx, text, scope) => {
        if (!text.trim()) return;
        const newParam = { id: Date.now(), text: text.toUpperCase(), scope, date: dateKey, time: todayData.slots[slotIdx].time, week: getWeekNumber(currentDate) };
        setData(prev => ({
            ...prev,
            settings: { ...prev.settings, globalParameters: [...(prev.settings.globalParameters || []), newParam] }
        }));
        setAddingParamToSlot(null);
        setParamInputText('');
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

    const getWeekNumber = (d) => {
        d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
        d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
        var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        var weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
        return weekNo;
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
        let nodesToAdd = 0;
        let newStreak = data.settings.stasisStreak || 0;

        if (isPerfect) {
            newStreak += 1;
            nodesToAdd = newStreak >= 3 ? 2 : 1;
        } else {
            newStreak = 0;
        }

        setData(prev => ({
            ...prev,
            settings: { ...prev.settings, stasisStreak: newStreak, nodes: (prev.settings.nodes || 0) + nodesToAdd },
            history: { ...prev.history, [dateKey]: { ...todayData, slots: newSlots, nodeAwarded: nodesToAdd > 0 } }
        }));

        const message = isPerfect
            ? `MISSION_RÉUSSIE : ${nodesToAdd} NŒUDS_ACQUIS. MOMENTUM_STASE: ${newStreak}`
            : `MISSION_CLÔTURÉE : ÉCHECS_DÉTECTÉS. MOMENTUM_RÉINITIALISÉ.`;
        setAlertConfig({ isOpen: true, title: 'RAPPORT_DE_MISSION', message });
    };

    const closeLog = () => {
        const allStatuses = [];
        todayData.slots.forEach(s => {
            s.objectives.forEach(o => allStatuses.push(o.status));
            (data.settings.globalParameters || []).forEach(p => allStatuses.push(s.parameterStatuses?.[p.id] || 'TODO'));
        });

        const hasActive = allStatuses.some(status => status === 'TODO' || status === 'PROCESS');
        if (hasActive) {
            setAlertConfig({ isOpen: true, title: "SYNCHRONISATION_INTERROMPUE", message: "LOG_INCOMPLET : DES_OBJECTIFS_SONT_ENCORE_ACTIFS" });
            return;
        }

        const isPerfect = allStatuses.every(s => s === 'STABLE') && allStatuses.length > 0;
        let nodesToAdd = 0;
        let newStreak = data.settings.stasisStreak || 0;

        if (isPerfect) {
            newStreak += 1;
            nodesToAdd = newStreak >= 3 ? 2 : 1;
        } else {
            newStreak = 0;
        }

        setData(prev => ({
            ...prev,
            settings: { ...prev.settings, stasisStreak: newStreak, nodes: (prev.settings.nodes || 0) + nodesToAdd },
            history: { ...prev.history, [dateKey]: { ...todayData, nodeAwarded: nodesToAdd > 0 } }
        }));

        const title = isPerfect ? "SYNCHRONISATION_RÉUSSIE" : "SYNCHRONISATION_PARTIELLE";
        const message = isPerfect
            ? `AMÉLIORATION_SYSTÈME : ${nodesToAdd} NŒUDS_ACQUIS. MOMENTUM_STASE: ${newStreak}`
            : "LOG_TERMINÉ : RÉCUPÉRATION_DE_DONNÉES_PARTIELLE (ÉCHECS_DÉTECTÉS). MOMENTUM_RÉINITIALISÉ.";
        setAlertConfig({ isOpen: true, title, message });
    };

    // --- PROJECT FUNCTIONS ---
    const handleAddProject = () => {
        const newProject = { id: Date.now(), name: "NOUVEAU_PROJET", importance: 'STANDARD', color: '#ff9d00', logoId: 0, status: 'active', mainObjectives: [], primarySteps: [], secondarySteps: [], lastModified: Date.now() };
        setData(prev => ({ ...prev, projects: [...prev.projects, newProject] }));
        setEditingProject(newProject);
    };

    const saveProject = (project) => {
        const updatedProject = { ...project, lastModified: Date.now() };
        setData(prev => ({ ...prev, projects: prev.projects.map(p => p.id === project.id ? updatedProject : p) }));
        setEditingProject(null);
    };

    const deleteProject = (id) => {
        setProjectToDelete(id);
        setIsDeleteModalOpen(true);
    };

    const confirmDeleteProject = () => {
        setData(prev => ({ ...prev, projects: prev.projects.filter(p => p.id !== projectToDelete) }));
        setIsDeleteModalOpen(false);
        setEditingProject(null);
    };

    const archiveProject = (id, shouldArchive = true) => {
        setData(prev => ({ ...prev, projects: prev.projects.map(p => p.id === id ? { ...p, status: shouldArchive ? 'archived' : 'active' } : p) }));
    };

    // --- CALCULATIONS ---
    const calculateCoreScore = useCallback(() => {
        const activeProjects = (data.projects || []).filter(p => p.status !== 'archived');
        if (activeProjects.length === 0) return 0;
        const multipliers = { STANDARD: 1, INFESTATION: 2, CONVERGENCE: 3 };
        const now = Date.now();

        const totalWeightedProgress = activeProjects.reduce((acc, p) => {
            const mainObjectives = p.mainObjectives || [];
            const primarySteps = p.primarySteps || [];
            const secondarySteps = p.secondarySteps || [];
            const doneMain = mainObjectives.filter(s => s.status === 'done').length;
            const donePrimary = primarySteps.filter(s => s.status === 'done').length;
            const doneSecondary = secondarySteps.filter(s => s.status === 'done').length;
            const totalWeightedSteps = (mainObjectives.length * 2) + (primarySteps.length * 2) + secondarySteps.length;
            const totalWeightedDone = (doneMain * 2) + (donePrimary * 2) + doneSecondary;
            const progress = totalWeightedSteps > 0 ? (totalWeightedDone / totalWeightedSteps) : 0;

            const hoursSinceModified = (now - (p.lastModified || now)) / (1000 * 60 * 60);
            let recencyFactor = 1.0;
            if (hoursSinceModified > 48) recencyFactor = 0.5;
            if (hoursSinceModified > 72) recencyFactor = 0.2;
            if (hoursSinceModified > 96) recencyFactor = 0;

            return acc + (progress * multipliers[p.importance || 'STANDARD'] * recencyFactor);
        }, 0);
        const maxPossible = activeProjects.reduce((acc, p) => acc + multipliers[p.importance || 'STANDARD'], 0);
        return Math.round((totalWeightedProgress / maxPossible) * 100);
    }, [data.projects]);

    const calculateMarkerInfluence = (dayData) => {
        if (!dayData) return 0;
        let influence = 0;
        dayData.slots.forEach(slot => {
            const slotMultiplier = slot.importance === 'CONVERGENCE' ? 3 : slot.importance === 'INFESTATION' ? 2 : 1;
            slot.objectives.forEach(obj => {
                const markerValue = (STATUSES.find(s => s.id === obj.status) || STATUSES[0]).marker;
                influence += markerValue * slotMultiplier;
            });
            Object.values(slot.parameterStatuses || {}).forEach(st => {
                const markerValue = (STATUSES.find(s => s.id === st) || STATUSES[0]).marker;
                influence += markerValue * slotMultiplier;
            });
        });
        return Math.max(0, Math.min(100, influence));
    };

    const calculateEntropy = (dayData) => {
        if (!dayData) return 0;
        let entropy = 0;
        dayData.slots.forEach(slot => {
            const slotMultiplier = slot.importance === 'CONVERGENCE' ? 3 : slot.importance === 'INFESTATION' ? 2 : 1;
            slot.objectives.forEach(obj => {
                const weight = (STATUSES.find(s => s.id === obj.status) || STATUSES[0]).weight;
                entropy += weight * slotMultiplier;
            });
            Object.values(slot.parameterStatuses || {}).forEach(st => {
                const weight = (STATUSES.find(s => s.id === st) || STATUSES[0]).weight;
                entropy += weight * slotMultiplier;
            });
        });
        return entropy;
    };

    const calculateMonthlyHealth = useCallback(() => {
        const historyEntries = Object.entries(data.history);
        const now = new Date();
        const monthAgo = new Date();
        monthAgo.setMonth(now.getMonth() - 1);

        const relevantDays = historyEntries.filter(([date]) => new Date(date) >= monthAgo).map(([_, day]) => day);
        if (relevantDays.length === 0) return 100;

        let totalItems = 0;
        let stableItems = 0;
        relevantDays.forEach(day => {
            day.slots.forEach(slot => {
                totalItems += slot.objectives.length + Object.keys(slot.parameterStatuses || {}).length;
                stableItems += slot.objectives.filter(o => o.status === 'STABLE').length + Object.values(slot.parameterStatuses || {}).filter(st => st === 'STABLE').length;
            });
        });

        return totalItems > 0 ? Math.round((stableItems / totalItems) * 100) : 100;
    }, [data.history]);

    const coreScore = calculateCoreScore();
    const markerInfluence = calculateMarkerInfluence(todayData);
    const monthlyHealth = calculateMonthlyHealth();
    const totalInstability = Math.max(0, Math.min(100, markerInfluence + glitchIntensity));

    // --- EFFECTS ---
    useEffect(() => {
        let interval;
        if (isStasisActive && stasisTimer > 0) {
            interval = setInterval(() => setStasisTimer(prev => prev - 1), 1000);
        } else if (stasisTimer === 0) {
            setIsStasisActive(false);
        }
        return () => clearInterval(interval);
    }, [isStasisActive, stasisTimer]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.altKey && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                if (totalInstability >= 80) {
                    setAlertConfig({ isOpen: true, title: "ERREUR_SYSTÈME", message: "MODULE_KINÉSIE_DÉSACTIVÉ : INFLUENCE_DU_MARQUEUR_TROP_ÉLEVÉE." });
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

    const handleKinesisSubmit = (e) => {
        if (e.key === 'Enter') {
            const cmd = kinesisCommand.trim().toUpperCase();
            if (cmd.startsWith('+')) {
                const newSlots = todayData.slots.map((slot, idx) => {
                    if (idx === 0) {
                        return {
                            ...slot,
                            objectives: [...(slot.objectives || []), { id: Date.now(), text: cmd.slice(1), status: 'TODO' }]
                        };
                    }
                    return slot;
                });
                updateTodayData({ ...todayData, slots: newSlots });
            }
            setKinesisCommand('');
            setIsKinesisOpen(false);
        }
    };

    const icons = [Target, Zap, Shield, Brain, Construction, Flame, Orbit, Satellite, Biohazard, Diamond];
    const palette = Array.from({ length: 20 }).map((_, i) => `hsl(${i * 18}, 80%, 50%)`);
    const importances = [
        { id: 'STANDARD', label: 'PROTOCOLE_STANDARD', impact: 1 },
        { id: 'INFESTATION', label: 'ALERTE_INFESTATION', impact: 2 },
        { id: 'CONVERGENCE', label: 'CONVERGENCE_CRITIQUE', impact: 3 },
    ];

    const injectFakeData = useCallback(() => {
        const history = {};
        const now = new Date();
        for (let i = 1; i <= 14; i++) {
            const d = new Date();
            d.setDate(now.getDate() - i);
            const key = formatDate(d);
            const slots = DEFAULT_SLOTS.map(time => ({
                time,
                mood: ['happy', 'neutral', 'sad'][Math.floor(Math.random() * 3)],
                objectives: [
                    { id: Math.random(), text: "MAINTENANCE_SYSTÈME", status: Math.random() > 0.7 ? 'ÉCHEC' : Math.random() > 0.4 ? 'STABLE' : 'BOF' },
                    { id: Math.random(), text: "SURVEILLANCE_PONT", status: Math.random() > 0.8 ? 'ÉCHEC' : Math.random() > 0.3 ? 'STABLE' : 'BOF' }
                ],
                parameterStatuses: { 1: 'STABLE', 2: Math.random() > 0.5 ? 'STABLE' : 'BOF', 3: 'STABLE' }
            }));
            history[key] = { slots, writtenLog: "RAPPORT_DE_TEST_GÉNÉRÉ_AUTOMATIQUEMENT." };
        }
        setData(prev => ({ ...prev, history: { ...prev.history, ...history } }));
    }, []);

    useEffect(() => {
        const injected = localStorage.getItem('ishimura_test_data_injected_v2');
        if (!injected) {
            injectFakeData();
            localStorage.setItem('ishimura_test_data_injected_v2', 'true');
        }
    }, [injectFakeData]);

    const renderContent = () => {
        switch (activePage) {
            case 'accueil': return <DashboardView todayData={todayData} coreScore={coreScore} stasisTimer={stasisTimer} setStasisTimer={setStasisTimer} setIsStasisActive={setIsStasisActive} monthlyHealth={monthlyHealth} />;
            case 'journee': return (
                <DailyLogView
                    dateKey={dateKey} isPastDate={new Date(dateKey) < new Date(formatDate(new Date()))} currentDate={currentDate} setCurrentDate={setCurrentDate}
                    todayData={todayData} updateTodayData={updateTodayData} addSlot={addSlot} closeLog={closeLog} closeDayManually={closeDayManually}
                    canCloseDay={new Date() >= new Date(currentDate.setHours(parseInt(todayData.slots[todayData.slots.length - 1]?.time || "00"), 0, 0, 0))}
                    lastSlotTime={todayData.slots[todayData.slots.length - 1]?.time} updateMood={updateMood} updateParameterStatus={updateParameterStatus}
                    deleteParameter={deleteParameter} setObjectiveStatus={setObjectiveStatus} deleteObjective={deleteObjective} addObjective={addObjective}
                    addingParamToSlot={addingParamToSlot} setAddingParamToSlot={setAddingParamToSlot} paramInputText={paramInputText} setParamInputText={setParamInputText}
                    addParameter={addParameter} STATUSES={STATUSES} data={data} currentWeek={getWeekNumber(currentDate)} totalInstability={totalInstability}
                    updateSlotImportance={updateSlotImportance} stasisFocus={stasisFocus} setStasisFocus={setStasisFocus} isStasisActive={isStasisActive}
                />
            );
            case 'projets': return <ProjectsView data={data} showArchived={showArchived} setShowArchived={setShowArchived} handleAddProject={handleAddProject} setEditingProject={setEditingProject} archiveProject={archiveProject} icons={icons} palette={palette} importances={importances} />;
            case 'validation': return <ProjectValidator 
                project={trackingProject} 
                onValidate={(objId) => {
                    const project = data.projects.find(p => p.id === trackingProject.id);
                    const objIndex = project.mainObjectives.findIndex(o => o.id === objId);
                    const newObjectives = [...project.mainObjectives];
                    newObjectives[objIndex] = { ...newObjectives[objIndex], status: 'DONE' };
                    setData(prev => ({
                        ...prev,
                        projects: prev.projects.map(p => 
                            p.id === project.id 
                                ? { ...p, mainObjectives: newObjectives }
                                : p
                        )
                    }));
                }}
                onBack={() => setActivePage('projets')}
            />;
            case 'calendrier': return <CalendarView currentDate={currentDate} setCurrentDate={setCurrentDate} data={data} formatDate={formatDate} setActivePage={setActivePage} />;
            case 'journal': return <JournalView data={data} logView={logView} setLogView={setLogView} setActivePage={setActivePage} setCurrentDate={setCurrentDate} />;
            case 'stats': return <StatsView data={data} statsView={statsView} setStatsView={setStatsView} STATUSES={STATUSES} />;
            case 'bench': return <BenchView data={data} setData={setData} setAlertConfig={setAlertConfig} />;
            case 'archive': return <ArchiveView dateKey={dateKey} todayData={todayData} setActivePage={setActivePage} STATUSES={STATUSES} />;
            case 'preferences': return <PreferencesView settings={data.settings} updateSettings={updateSettings} />;
            default: return null;
        }
    };

    return (
        <div className={`flex h-screen bg-black font-mono overflow-hidden relative ${data.settings.activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber'}`}>
            <div className={`grid grid-cols-[auto_1fr] h-full w-full ${glitchIntensity > 0 ? 'marker-instability' : ''}`} style={{ '--shake-intensity': `${glitchIntensity / 10}px` }}>
                <Sidebar
                    activePage={activePage} setActivePage={setActivePage} nodes={data.settings.nodes}
                    activeSkin={data.settings.activeSkin} totalInstability={totalInstability}
                    todayData={todayData} monthlyHealth={monthlyHealth} stasisTimer={stasisTimer}
                    selectedTheme={data.settings.selectedTheme}
                />
                <div className="flex flex-col overflow-hidden relative z-10">
                    <SystemHeader title={activePage} activeSkin={data.settings.activeSkin} todayData={todayData} data={data} />
                    <main className="flex-1 overflow-y-auto custom-scrollbar">
                        {renderContent()}
                    </main>
                </div>
            </div>

            {isStasisActive && (
                <div className="fixed inset-0 z-[80] pointer-events-none select-none border-[40px] border-ishimura-cyan/20 animate-pulse"></div>
            )}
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
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onConfirm={handleConfirmSlot} title="ENTRÉE_REQUISE : CRÉNEAU_HORAIRE" defaultValue="08:00" activeSkin={data.settings.activeSkin} />
            <ConfirmModal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} onConfirm={confirmDeleteProject} title="ALERTE_DE_TERMINATION" message="ÊTES-VOUS_SÛR_DE_VOULOIR_SUPPRIMER_CE_PROJET ? CETTE_ACTION_EST_IRRÉVERSIBLE." activeSkin={data.settings.activeSkin} />
            <AlertModal isOpen={alertConfig.isOpen} onClose={() => setAlertConfig({ ...alertConfig, isOpen: false })} title={alertConfig.title} message={alertConfig.message} activeSkin={data.settings.activeSkin} />

            {isKinesisOpen && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/95 p-4">
                    <div className="w-full max-w-2xl text-center">
                        <div className="text-[10px] tracking-[0.5em] opacity-40 mb-4 animate-flicker">SAISIE_KINÉSIE_ACTIVE</div>
                        <input
                            autoFocus
                            type="text"
                            value={kinesisCommand}
                            onChange={(e) => setKinesisCommand(e.target.value)}
                            onKeyDown={handleKinesisSubmit}
                            placeholder="ENTRER_COMMANDE (+TÂCHE...)"
                            className="w-full bg-transparent border-b-2 border-ishimura-amber text-4xl font-bold text-ishimura-amber focus:outline-none kinesis-text text-center placeholder:opacity-10"
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default App;
