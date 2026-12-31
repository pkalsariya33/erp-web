import { useState, type ComponentProps } from 'react';

export function OtpField({ className, value, ...props }: ComponentProps<'input'>) {
    const [entered, setEntered] = useState('');
    const digits = String(value ?? entered);
    const long = digits.length > 6;
    return (
        <span className={long ? 'otp-entry expanded' : 'otp-entry'}>
            {!long && (
                <span className="otp-slots" aria-hidden="true">
                    {Array.from({ length: 6 }, (_, i) => (
                        <span key={i}>{digits[i]}</span>
                    ))}
                </span>
            )}
            <input
                {...props}
                value={value}
                className={className}
                maxLength={10}
                onInput={(e) => setEntered(e.currentTarget.value)}
            />
        </span>
    );
}
