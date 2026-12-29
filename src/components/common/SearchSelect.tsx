'use client';

import { useId, useLayoutEffect, useRef, useState, type SelectHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { Search, Check } from 'lucide-react';
import { useTranslation } from '../layout/language';

// Keep the native control for form submission, validation, reset and React change events.
export function SearchSelect({
    triggerId,
    className = '',
    children,
    ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { triggerId?: string }) {
    const native = useRef<HTMLSelectElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const [label, setLabel] = useState('');
    const [open, setOpen] = useState(false);
    const id = useId();
    function sync() {
        setLabel(native.current?.selectedOptions[0]?.label ?? '');
    }
    useLayoutEffect(sync);
    useLayoutEffect(() => {
        const form = native.current?.form;
        function reset() {
            setOpen(false);
            queueMicrotask(sync);
        }
        form?.addEventListener('reset', reset);
        return () => form?.removeEventListener('reset', reset);
    }, []);
    const button = trigger.current;
    const select = native.current;
    return (
        <>
            <button
                id={triggerId}
                type="button"
                ref={trigger}
                disabled={props.disabled}
                className={`dropdown form-select search-select picker-trigger ${className}`}
                aria-label={props['aria-label']}
                title={label}
                aria-expanded={open}
                aria-haspopup="listbox"
                aria-controls={open ? id : undefined}
                onClick={() => setOpen(!open)}
                onKeyDown={(e) => {
                    if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
                        e.preventDefault();
                        setOpen(true);
                    }
                }}
            >
                {label || '—'}
            </button>
            <select
                {...props}
                ref={native}
                tabIndex={-1}
                aria-hidden="true"
                className="visually-hidden pe-none"
                onInvalid={(e) => {
                    e.preventDefault();
                    trigger.current?.focus();
                    setOpen(true);
                }}
                onChange={(e) => {
                    sync();
                    props.onChange?.(e);
                }}
            >
                {children}
            </select>
            {open &&
                button &&
                select &&
                createPortal(
                    <Options
                        id={id}
                        button={button}
                        select={select}
                        close={() => setOpen(false)}
                    />,
                    button.closest('dialog') ?? document.body,
                )}
        </>
    );
}

function Options({
    id,
    button,
    select,
    close,
}: {
    id: string;
    button: HTMLButtonElement;
    select: HTMLSelectElement;
    close: () => void;
}) {
    const t = useTranslation();
    const menu = useRef<HTMLDivElement>(null);
    const [query, setQuery] = useState('');
    const [index, setIndex] = useState(Math.max(0, select.selectedIndex));
    const options = Array.from(select.options).filter(
        (o) =>
            !o.hidden &&
            !o.disabled &&
            [o.label, o.dataset.search].some((value) =>
                value?.toLowerCase().includes(query.trim().toLowerCase()),
            ),
    );
    const active = Math.min(index, options.length - 1);
    function choose(option: HTMLOptionElement) {
        if (!select.matches(':disabled') && !option.disabled && !option.selected) {
            select.selectedIndex = option.index;
            select.dispatchEvent(new Event('change', { bubbles: true }));
        }
        close();
        button.focus({ preventScroll: true });
    }
    useLayoutEffect(() => {
        const panel = menu.current!;
        function position() {
            const rect = button.getBoundingClientRect();
            const width = Math.min(Math.max(232, rect.width), window.innerWidth - 16);
            const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
            const parent = panel.offsetParent;
            const origin =
                parent && parent !== document.body ? parent.getBoundingClientRect() : null;
            Object.assign(panel.style, {
                width: width + 'px',
                left: left + (origin ? parent!.scrollLeft - origin.left : window.scrollX) + 'px',
                top:
                    rect.bottom +
                    5 +
                    (origin ? parent!.scrollTop - origin.top : window.scrollY) +
                    'px',
            });
        }
        position();
        panel.querySelector('input')?.focus({ preventScroll: true });
        panel.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        window.addEventListener('resize', position);
        window.addEventListener('scroll', position, true);
        return () => {
            window.removeEventListener('resize', position);
            window.removeEventListener('scroll', position, true);
        };
    }, [button]);
    useLayoutEffect(() => {
        function outside(e: Event) {
            if (!menu.current?.contains(e.target as Node) && !button.contains(e.target as Node))
                close();
        }
        document.addEventListener('pointerdown', outside, true);
        document.addEventListener('focusin', outside, true);
        return () => {
            document.removeEventListener('pointerdown', outside, true);
            document.removeEventListener('focusin', outside, true);
        };
    }, [button, close]);
    useLayoutEffect(() => {
        menu.current
            ?.querySelector('[data-active=true]')
            ?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }, [active, query]);
    return (
        <div
            ref={menu}
            className="dropdown-menu show picker-menu"
            onClick={(e) => e.stopPropagation()}
        >
            <div className="picker-search">
                <Search size={17} />
                <input
                    type="search"
                    role="combobox"
                    aria-expanded="true"
                    aria-controls={id}
                    aria-activedescendant={active >= 0 ? id + '-' + active : undefined}
                    aria-label={t('વિકલ્પ શોધો')}
                    placeholder={t('વિકલ્પ શોધો')}
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setIndex(0);
                    }}
                    onKeyDown={(e) => {
                        if (e.key === 'Tab') {
                            close();
                            button.focus();
                            return;
                        }
                        if (!['ArrowUp', 'ArrowDown', 'Enter', 'Escape'].includes(e.key)) return;
                        e.preventDefault();
                        e.stopPropagation();
                        if (e.key === 'Escape') {
                            close();
                            button.focus();
                        } else if (e.key === 'Enter') {
                            if (options[active]) choose(options[active]);
                        } else if (options.length)
                            setIndex(
                                (active + (e.key === 'ArrowDown' ? 1 : -1) + options.length) %
                                    options.length,
                            );
                    }}
                />
            </div>
            <div
                role="listbox"
                id={id}
                aria-label={select.getAttribute('aria-label') || t('વિકલ્પ શોધો')}
                className="picker-list"
            >
                {options.map((o, i) => (
                    <button
                        key={o.index}
                        type="button"
                        role="option"
                        tabIndex={-1}
                        id={id + '-' + i}
                        aria-selected={o.selected}
                        data-active={i === active}
                        className="dropdown-item"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => choose(o)}
                    >
                        {o.label}
                        {o.selected && <Check size={16} />}
                    </button>
                ))}
                {!options.length && (
                    <div className="px-2 py-3 text-muted" role="status">
                        {t('કોઈ મેળ મળ્યો નથી')}
                    </div>
                )}
            </div>
        </div>
    );
}
