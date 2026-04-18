import React from 'react';
import { usePomodoro } from '../hooks/usePomodoro';

const StasisOverlay = () => {
    const { state } = usePomodoro();

    if (state?.status !== 'Running') return null;

    return (
        <div className="fixed inset-0 z-[80] pointer-events-none select-none border-[40px] border-ishimura-cyan/20 animate-pulse"></div>
    );
};

export default StasisOverlay;
