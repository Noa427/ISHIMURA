import React, { useState, useRef, useEffect, memo } from 'react';

const UncontrolledInput = ({ initialValue, onCommit, className, style, placeholder, autoFocus, as = 'input', disabled }) => {
    const [value, setValue] = useState(initialValue || '');
    const inputRef = useRef(null);

    useEffect(() => {
        // Ne met à jour que si le champ n'a pas le focus
        if (document.activeElement !== inputRef.current) {
            setValue(initialValue || '');
        }
    }, [initialValue]);

    const handleBlur = () => {
        const final = value.toUpperCase();
        setValue(final);
        onCommit?.(final);
    };

    const Component = as;
    return (
        <Component
            ref={inputRef}
            type={as === 'input' ? 'text' : undefined}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={(e) => e.key === 'Enter' && handleBlur()}
            className={className}
            style={style}
            placeholder={placeholder}
            autoFocus={autoFocus}
            disabled={disabled}
        />
    );
};

export default memo(UncontrolledInput);
