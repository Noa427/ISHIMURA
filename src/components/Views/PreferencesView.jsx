import React from 'react';
import { Settings, Monitor, Palette, Shield, Zap } from 'lucide-react';

const PreferencesView = ({ settings, updateSettings }) => {
    const themes = [
        {
            id: 'brennan',
            name: 'SÉRIE_300 (BRENNAN)',
            description: 'INTERFACE_SOBRE_ET_FONCTIONNELLE. LIGNES_RIG_FINES (3PX). ZÉRO_OVERLAY.',
            previewColor: 'bg-ishimura-amber/20',
            borderColor: 'border-ishimura-amber/40'
        },
        {
            id: 'clarke',
            name: 'SÉRIE_500 (CLARKE)',
            description: 'IMMERSION_SENSORIELLE_TOTALE. JAUGES_RIG_SEGMENTÉES. GLOW_INTENSE.',
            previewColor: 'bg-ishimura-cyan/20',
            borderColor: 'border-ishimura-cyan/40'
        }
    ];

    const skins = [
        { id: 'amber', name: 'AMBRE_INGÉNIEUR', color: 'text-ishimura-amber', border: 'border-ishimura-amber/50', bg: 'bg-ishimura-amber/10' },
        { id: 'cyan', name: 'BLEU_STASE', color: 'text-ishimura-cyan', border: 'border-ishimura-cyan/50', bg: 'bg-ishimura-cyan/10' }
    ];

    return (
        <div className="p-8 space-y-12 animate-in fade-in duration-700">
            <div className="flex items-center gap-4 border-b border-current/20 pb-6">
                <Settings size={32} className="animate-spin-slow" />
                <div>
                    <h2 className="text-3xl font-bold tracking-[0.3em] uppercase">SYSTEM_CONFIGURATION</h2>
                    <p className="text-[10px] opacity-40 tracking-widest mt-1 uppercase">ACCÈS_INGÉNIEUR_SÉNIOR_REQUIS</p>
                </div>
            </div>

            <section className="space-y-8">
                <div className="flex items-center gap-3 text-sm font-bold tracking-[0.2em] opacity-60 uppercase">
                    <Palette size={18} /> SKIN_DU_RIG
                </div>
                <div className="flex gap-6">
                    {skins.map(s => (
                        <button
                            key={s.id}
                            onClick={() => updateSettings({ activeSkin: s.id })}
                            className={`flex-1 flex flex-col items-center gap-3 p-4 border-2 transition-all ${settings.activeSkin === s.id
                                ? `${s.border} ${s.bg} ${s.color}`
                                : 'border-current/20 opacity-40 hover:opacity-100'
                                }`}
                        >
                            <div className={`w-4 h-4 rounded-full ${s.bg.replace('/10', '')} ${settings.activeSkin === s.id ? 'ring-2 ring-current ring-offset-2 ring-offset-black' : ''}`} />
                            <span className="text-[10px] font-bold tracking-widest">{s.name}</span>
                        </button>
                    ))}
                </div>
            </section>

            <section className="space-y-8">
                <div className="flex items-center gap-3 text-sm font-bold tracking-[0.2em] opacity-60 uppercase">
                    <Monitor size={18} /> VISUAL_INTERFACE
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {themes.map((theme) => (
                        <button
                            key={theme.id}
                            onClick={() => updateSettings({ selectedTheme: theme.id })}
                            className={`flex flex-col text-left p-6 border-2 transition-all duration-500 group relative overflow-hidden ${settings.selectedTheme === theme.id
                                ? `${theme.borderColor} bg-current/5 shadow-[0_0_30px_rgba(0,0,0,0.5)]`
                                : 'border-current/10 opacity-40 hover:opacity-80 hover:border-current/30'
                                }`}
                        >
                            {settings.selectedTheme === theme.id && (
                                <div className="absolute top-0 right-0 bg-current text-black px-3 py-1 text-[8px] font-bold tracking-widest uppercase">ACTIF</div>
                            )}

                            <div className="flex items-center gap-4 mb-4">
                                <div className={`w-12 h-12 flex items-center justify-center border border-current/20 ${theme.previewColor}`}>
                                    <Palette size={24} />
                                </div>
                                <div className="text-xl font-bold tracking-widest">{theme.name}</div>
                            </div>

                            <p className="text-[10px] leading-relaxed opacity-60 font-mono mb-6">
                                {theme.description}
                            </p>

                            <div className="mt-auto flex gap-2">
                                <div className={`h-1 flex-1 ${theme.id === 'clarke' ? 'bg-ishimura-cyan' : 'bg-ishimura-amber'}`}></div>
                                <div className={`h-1 flex-1 ${theme.id === 'clarke' ? 'bg-ishimura-cyan/40' : 'bg-ishimura-amber/40'}`}></div>
                                <div className={`h-1 flex-1 ${theme.id === 'clarke' ? 'bg-ishimura-cyan/10' : 'bg-ishimura-amber/10'}`}></div>
                            </div>
                        </button>
                    ))}
                </div>
            </section>

            <section className="p-6 border border-current/20 space-y-4">
                <div className="flex items-center gap-3 font-bold tracking-widest text-xs uppercase">
                    <Shield size={16} /> CONTRAT_D'ÉQUIPAGE
                </div>
                <p className="text-[10px] opacity-50 leading-relaxed uppercase">
                    ACTIVE_LE_SYSTÈME_D'ENGAGEMENT_HEBDOMADAIRE. DÉSACTIVER_SUPPRIME_LA_CARTE_DU_DASHBOARD.
                </p>
                <button
                    onClick={() => updateSettings({ pactEnabled: settings.pactEnabled === false })}
                    className={`flex items-center gap-3 px-4 py-2 border text-[10px] font-bold tracking-widest transition-all ${settings.pactEnabled !== false
                        ? 'border-ishimura-green/40 text-ishimura-green bg-ishimura-green/10'
                        : 'border-current/20 opacity-40'
                        }`}
                >
                    <div className={`w-2 h-2 rounded-full ${settings.pactEnabled !== false ? 'bg-ishimura-green glow-green' : 'bg-current/30'}`} />
                    {settings.pactEnabled !== false ? 'ACTIVÉ' : 'DÉSACTIVÉ'}
                </button>
            </section>

            <section className="p-8 border border-ishimura-red/20 bg-ishimura-red/5 space-y-4">
                <div className="flex items-center gap-3 text-ishimura-red font-bold tracking-widest text-xs uppercase">
                    <Shield size={16} /> PROTOCOLE_DE_SÉCURITÉ
                </div>
                <p className="text-[10px] opacity-60 leading-relaxed uppercase">
                    LA_MODIFICATION_DES_PARAMÈTRES_VISUELS_PEUT_AFFECTER_LA_PERCEPTION_DES_DONNÉES_CRITIQUES.
                    ASSUREZ-VOUS_QUE_VOTRE_RIG_EST_CORRECTEMENT_CALIBRÉ_AVANT_TOUTE_OPÉRATION_DE_MAINTENANCE.
                </p>
            </section>
        </div>
    );
};

export default PreferencesView;
