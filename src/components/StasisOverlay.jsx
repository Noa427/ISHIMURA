import React from 'react';
import { usePomodoro } from '../contexts/PomodoroContext';

const StasisOverlay = () => {
    const { status } = usePomodoro();

    if (status !== 'running') return null;

    return (
        <div className="fixed inset-0 z-[80] pointer-events-none select-none border-[40px] border-ishimura-cyan/20 animate-pulse"></div>
    );
};

export default StasisOverlay;
