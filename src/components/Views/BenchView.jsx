import React from 'react';
import { Cpu } from 'lucide-react';

const BenchView = ({ data }) => {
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

