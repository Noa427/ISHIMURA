import React, { useState, useEffect } from 'react';
import { CheckSquare, Square, Plus, Trash2, Edit3, Save, Shield, AlertTriangle, Star } from 'lucide-react';

const ContratHebdomadaireCard = ({
    contratHebdomadaire,
    onSaveCommitments,
    onToggleCommitment,
    onOpenReview,
    activeSkin
}) => {
    // Local draft text for each commitment — only for editing, not for toggle/delete
    const [draftTexts, setDraftTexts] = useState({});
    const [draftNotes, setDraftNotes] = useState({});
    const [editingNote, setEditingNote] = useState(null);
    const [pendingNewIds, setPendingNewIds] = useState([]); // tracks uncommitted new items

    const skinColor = activeSkin === 'cyan' ? 'text-ishimura-cyan' : 'text-ishimura-amber';
    const skinBorder = activeSkin === 'cyan' ? 'border-ishimura-cyan/40' : 'border-ishimura-amber/40';
    const skinBg = activeSkin === 'cyan' ? 'bg-ishimura-cyan/10' : 'bg-ishimura-amber/10';

    // Source of truth = contratHebdomadaire.commitments
    const commitments = contratHebdomadaire?.commitments || [];
    const completedCount = commitments.filter(c => c.completed).length;
    const totalCount = commitments.length;

    // isDirty = any draft text differs from committed, or there are unsaved new items
    const isDirty =
        pendingNewIds.length > 0 ||
        commitments.some(c => draftTexts[c.id] !== undefined && draftTexts[c.id] !== c.text) ||
        Object.keys(draftNotes).some(id => {
            const c = commitments.find(x => x.id === id);
            return c && draftNotes[id] !== c.note;
        });

    // Sync drafts when weekStart changes (new week)
    useEffect(() => {
        setDraftTexts({});
        setDraftNotes({});
        setPendingNewIds([]);
        setEditingNote(null);
    }, [contratHebdomadaire?.weekStart]);

    // --- State helpers ---
    const getDisplayText = (c) => draftTexts[c.id] !== undefined ? draftTexts[c.id] : c.text;
    const getDisplayNote = (c) => draftNotes[c.id] !== undefined ? draftNotes[c.id] : (c.note || '');

    // Determine card mode
    const isBlocked = contratHebdomadaire && !contratHebdomadaire.reviewSubmitted && contratHebdomadaire.pendingReview;
    const isSuccess = contratHebdomadaire?.weekClosed && contratHebdomadaire?.allCompleted;

    const getWeekLabel = (weekStart) => {
        if (!weekStart) return 'SEMAINE_ACTUELLE';
        const date = new Date(weekStart + 'T00:00:00');
        return `SEMAINE_DU_${date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}`;
    };

    // --- Handlers ---
    const handleAddCommitment = () => {
        if (commitments.length + pendingNewIds.length >= 3) return;
        const tempId = `new_${Date.now()}`;
        setPendingNewIds(prev => [...prev, tempId]);
        setDraftTexts(prev => ({ ...prev, [tempId]: '' }));
        setDraftNotes(prev => ({ ...prev, [tempId]: '' }));
    };

    const handleSave = () => {
        // Merge committed + new into a clean list
        const existing = commitments.map(c => ({
            ...c,
            text: draftTexts[c.id] !== undefined ? draftTexts[c.id] : c.text,
            note: draftNotes[c.id] !== undefined ? draftNotes[c.id] : (c.note || '')
        }));
        const newItems = pendingNewIds.map(id => ({
            id: id.replace('new_', 'c'),
            text: draftTexts[id] || '',
            note: draftNotes[id] || '',
            completed: false
        }));
        const all = [...existing, ...newItems].filter(c => c.text.trim());

        onSaveCommitments(all);

        // Clear drafts after save
        setDraftTexts({});
        setDraftNotes({});
        setPendingNewIds([]);
    };

    const removeCommitment = (e, id) => {
        e.stopPropagation();
        const idStr = String(id);
        if (idStr.startsWith('new_')) {
            // It's an unsaved item, just remove locally
            setPendingNewIds(prev => prev.filter(x => String(x) !== idStr));
            setDraftTexts(prev => { const n = { ...prev }; delete n[id]; return n; });
            setDraftNotes(prev => { const n = { ...prev }; delete n[id]; return n; });
        } else {
            // Remove from global state immediately
            const updated = commitments.filter(c => String(c.id) !== idStr);
            onSaveCommitments(updated);
        }
    };

    const toggleCommitmentCompletion = (e, id) => {
        e.stopPropagation();
        onToggleCommitment(id);
    };

    // --- BLOCKED STATE ---
    if (isBlocked) {
        return (
            <div className="industrial-border border-ishimura-red/60 p-6 bg-ishimura-red/5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-ishimura-red/5 rounded-full blur-3xl" />
                <div className="flex items-center gap-3 mb-4">
                    <AlertTriangle size={18} className="text-ishimura-red animate-pulse" />
                    <span className="text-xs font-bold tracking-[0.3em] text-ishimura-red">CONTRAT_HEBDOMADAIRE</span>
                </div>
                <div className="text-[10px] opacity-60 mb-4 tracking-wider">
                    CONTRAT_NON_HONORÉ — REVUE_OBLIGATOIRE_AVANT_NOUVEAU_CONTRAT
                </div>
                <button
                    onClick={onOpenReview}
                    className="w-full border border-ishimura-red/50 bg-ishimura-red/10 text-ishimura-red text-[10px] font-bold tracking-widest py-3 hover:bg-ishimura-red/20 transition-all"
                >
                    SOUMETTRE_LA_REVUE →
                </button>
            </div>
        );
    }

    // --- SUCCESS STATE ---
    if (isSuccess) {
        return (
            <div className="industrial-border border-ishimura-green/60 p-6 bg-ishimura-green/5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-ishimura-green/5 rounded-full blur-3xl" />
                <div className="flex items-center gap-3 mb-3">
                    <Star size={18} className="text-ishimura-green glow-green" />
                    <span className="text-xs font-bold tracking-[0.3em] text-ishimura-green">CONTRAT_HONORÉ</span>
                </div>
                <div className="text-2xl font-bold text-ishimura-green glow-green mb-1">+2 POINTS</div>
                <div className="text-[10px] opacity-50 tracking-wider">PROTOCOLE_OMBRE_VALIDÉ — {totalCount}/{totalCount} ENGAGEMENTS</div>
            </div>
        );
    }

    // All displayed items = committed + pending new
    const allDisplayItems = [
        ...commitments.map(c => ({ ...c, isNew: false })),
        ...pendingNewIds.map(id => ({ id, text: '', completed: false, note: '', isNew: true }))
    ];

    // --- ACTIVE STATE ---
    return (
        <div className="industrial-border p-6 relative overflow-hidden">
            <div className={`absolute top-0 right-0 w-40 h-40 ${skinBg} rounded-full blur-3xl opacity-30`} />

            {/* Header */}
            <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                    <Shield size={16} className={skinColor} />
                    <span className={`text-xs font-bold tracking-[0.3em] ${skinColor}`}>CONTRAT_HEBDOMADAIRE</span>
                </div>
                <div className="text-[9px] opacity-40 tracking-widest">
                    {getWeekLabel(contratHebdomadaire?.weekStart)}
                </div>
            </div>

            {/* Progress */}
            {totalCount > 0 && (
                <div className="mb-4">
                    <div className="flex items-center justify-between text-[9px] opacity-40 mb-1">
                        <span>PROGRESSION</span>
                        <span>{completedCount}/{totalCount}</span>
                    </div>
                    <div className="w-full bg-current/10 h-[2px]">
                        <div
                            className={`h-full transition-all duration-700 ${completedCount === totalCount && totalCount > 0 ? 'bg-ishimura-green' : skinColor.replace('text-', 'bg-')}`}
                            style={{ width: totalCount > 0 ? `${(completedCount / totalCount) * 100}%` : '0%' }}
                        />
                    </div>
                </div>
            )}

            {/* Commitment list */}
            <div className="space-y-3 mb-4">
                {allDisplayItems.map((c) => {
                    const displayText = draftTexts[c.id] !== undefined ? draftTexts[c.id] : c.text;
                    const displayNote = draftNotes[c.id] !== undefined ? draftNotes[c.id] : (c.note || '');

                    return (
                        <div key={c.id} className={`border ${skinBorder} p-3 transition-all`} style={{ backgroundColor: 'var(--theme-bg-card)' }}>
                            <div className="flex items-start gap-3">
                                {/* Checkbox — only works for committed items */}
                                <button
                                    type="button"
                                    onClick={(e) => !c.isNew && toggleCommitmentCompletion(e, c.id)}
                                    className={`mt-[2px] flex-shrink-0 transition-all ${c.isNew ? 'opacity-10 cursor-default' : c.completed ? 'text-ishimura-green' : 'opacity-30 hover:opacity-60'}`}
                                >
                                    {c.completed ? <CheckSquare size={14} /> : <Square size={14} />}
                                </button>

                                {/* Text input */}
                                <div className="flex-1 min-w-0">
                                    <input
                                        type="text"
                                        value={displayText}
                                        onChange={e => setDraftTexts(prev => ({ ...prev, [c.id]: e.target.value }))}
                                        placeholder="DÉFINIR_L'ENGAGEMENT..."
                                        maxLength={80}
                                        className={`w-full bg-transparent text-[11px] font-bold tracking-widest focus:outline-none placeholder:opacity-20 ${c.completed && !c.isNew ? 'line-through opacity-40' : ''}`}
                                    />
                                    {/* Note */}
                                    {editingNote === c.id ? (
                                        <textarea
                                            autoFocus
                                            value={displayNote}
                                            onChange={e => setDraftNotes(prev => ({ ...prev, [c.id]: e.target.value }))}
                                            onBlur={() => setEditingNote(null)}
                                            placeholder="NOTE_OPTIONNELLE..."
                                            rows={2}
                                            className="w-full bg-transparent text-[9px] opacity-50 focus:outline-none mt-1 resize-none placeholder:opacity-20"
                                        />
                                    ) : displayNote ? (
                                        <div
                                            className="text-[9px] opacity-30 mt-1 italic cursor-pointer hover:opacity-50 truncate"
                                            onClick={() => setEditingNote(c.id)}
                                        >
                                            {displayNote}
                                        </div>
                                    ) : null}
                                </div>

                                {/* Actions */}
                                <div className="flex items-center gap-1 flex-shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setEditingNote(editingNote === c.id ? null : c.id)}
                                        className="opacity-20 hover:opacity-60 transition-all"
                                    >
                                        <Edit3 size={10} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={(e) => removeCommitment(e, c.id)}
                                        className="opacity-20 hover:opacity-60 text-ishimura-red transition-all"
                                    >
                                        <Trash2 size={10} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    );
                })}

                {/* Add button */}
                {allDisplayItems.length < 3 && (
                    <button
                        type="button"
                        onClick={handleAddCommitment}
                        className="w-full border border-dashed border-current/20 p-3 text-[9px] opacity-30 hover:opacity-60 transition-all flex items-center justify-center gap-2"
                    >
                        <Plus size={10} />
                        AJOUTER_UN_ENGAGEMENT ({allDisplayItems.length}/3)
                    </button>
                )}
            </div>

            {/* Save button */}
            {isDirty && (
                <button
                    type="button"
                    onClick={handleSave}
                    className={`w-full border ${skinBorder} ${skinBg} text-[10px] font-bold tracking-widest py-2 hover:brightness-125 transition-all flex items-center justify-center gap-2`}
                >
                    <Save size={12} />
                    SAUVEGARDER_LE_CONTRAT
                </button>
            )}

            {/* Empty state */}
            {allDisplayItems.length === 0 && (
                <div className="text-[9px] opacity-20 text-center py-2 tracking-wider">
                    AUCUN_ENGAGEMENT_DÉFINI — DÉFINISSEZ_JUSQU'À_3_PROTOCOLES
                </div>
            )}
        </div>
    );
};

export default ContratHebdomadaireCard;
