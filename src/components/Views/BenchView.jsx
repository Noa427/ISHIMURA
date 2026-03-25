import React from 'react';
import { Cpu, Zap, CheckCircle2 } from 'lucide-react';

const BenchView = ({ data, setData, setAlertConfig }) => {
    const buySkin = (skinId, cost) => {
        if ((data.settings.nodes || 0) >= cost) {
            setData(prev => ({
                ...prev,
                settings: {
                    ...prev.settings,
                    nodes: prev.settings.nodes - cost,
                    activeSkin: skinId
                }
            }));
            setAlertConfig({ isOpen: true, title: "CONFIGURATION_APPLIQUÉE", message: `INTERFACE_MISE_À_JOUR : PROTOCOLE_${skinId.toUpperCase()}_ACTIF.` });
        } else {
            setAlertConfig({ isOpen: true, title: "RESSOURCES_INSUFFISANTES", message: "NŒUDS_D'ÉNERGIE_REQUIS_POUR_CETTE_OPÉRATION." });
        }
    };

    return (
        <div className="p-8 space-y-8 animate-in slide-in-from-left-4 duration-500">
            <div className="flex items-center gap-4 mb-8">
                <div className="p-3 border border-current" style={{ backgroundColor: 'var(--theme-bg-secondary)' }}>
                    <Cpu size={24} />
                </div>
                <div>
                    <h3 className="text-2xl font-bold tracking-[0.3em] uppercase">ÉTABLI_DE_MAINTENANCE</h3>
                    <div className="text-[10px] opacity-40 tracking-widest">MODIFICATION_DES_SYSTÈMES_VISUELS_ET_LOGIQUES</div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="industrial-border p-8">
                    <h4 className="text-sm font-bold tracking-[0.2em] mb-6 flex items-center gap-2 uppercase">
                        <Zap size={16} /> PROTOCOLES_D'INTERFACE
                    </h4>
                    <div className="space-y-4">
                        {[
                            { id: 'amber', name: 'AMBRE_INDUSTRIEL', desc: 'INTERFACE_STANDARD_DE_L_ISHIMURA', cost: 0 },
                            { id: 'cyan', name: 'CYAN_HOLOGRAPHIQUE', desc: 'INTERFACE_AVANCÉE_DE_PONT', cost: 0 }
                        ].map(skin => (
                            <div key={skin.id} className={`p-6 border-2 transition-all ${data.settings.activeSkin === skin.id ? 'border-current bg-current/10' : 'border-current/10 opacity-60'}`} style={{ backgroundColor: data.settings.activeSkin === skin.id ? 'transparent' : 'var(--theme-bg-card)' }}>
                                <div className="flex justify-between items-start mb-2">
                                    <div>
                                        <div className="font-bold tracking-widest">{skin.name}</div>
                                        <div className="text-[10px] opacity-40 mt-1">{skin.desc}</div>
                                    </div>
                                    <div className="text-xs font-bold">{skin.cost} NŒUDS</div>
                                </div>
                                {data.settings.activeSkin === skin.id ? (
                                    <div className="mt-4 flex items-center gap-2 text-[10px] font-bold text-ishimura-green uppercase">
                                        <CheckCircle2 size={12} /> SYSTÈME_ACTIF
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => buySkin(skin.id, skin.cost)}
                                        className="mt-4 w-full py-2 border border-current/30 hover:bg-current/10 text-[10px] font-bold tracking-widest transition-all uppercase"
                                    >
                                        INITIALISER_PROTOCOLE
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="industrial-border p-8 opacity-40">
                    <h4 className="text-sm font-bold tracking-[0.2em] mb-6 flex items-center gap-2 uppercase">
                        <Cpu size={16} /> AMÉLIORATIONS_MATÉRIELLES
                    </h4>
                    <div className="flex flex-col items-center justify-center h-48 border border-dashed border-current/20">
                        <div className="text-[10px] tracking-widest uppercase">SECTION_VERROUILLÉE</div>
                        <div className="text-[8px] opacity-40 mt-2 uppercase">REQUIS : AUTORISATION_NIVEAU_3</div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BenchView;
