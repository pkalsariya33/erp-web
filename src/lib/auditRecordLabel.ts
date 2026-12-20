import type { Audit, Entry } from '../types/records';

export function auditRecordLabel(
    log: Audit,
    names: ReadonlyMap<string, string>,
    entries: ReadonlyMap<string, Entry>,
    t: (label: string) => string = (label) => label,
): string {
    if (log.recordId === 'backup') return t('બેકઅપ');

    // Prefer the saved version so later edits don't rewrite the displayed history.
    const record = log.next ?? log.previous;
    if (record && typeof record === 'object') {
        if ('name' in record && typeof record.name === 'string' && record.name.trim())
            return record.name;
        if ('accountId' in record && typeof record.accountId === 'string') {
            return entryLabel(record as Partial<Entry>, names.get(record.accountId), t);
        }
    }

    const current = entries.get(log.recordId);
    if (current)
        return t('હાલની નોંધ:') + ' ' + entryLabel(current, names.get(current.accountId), t);

    return names.get(log.recordId) || t('વિગત ઉપલબ્ધ નથી');
}

function entryLabel(entry: Partial<Entry>, name: string | undefined, t: (label: string) => string) {
    const receipt = entry.type === 'receipt';
    const type = receipt ? t('જમા') : entry.type === 'payment' ? t('ઉપાડ') : t('વ્યવહાર');
    const description = typeof entry.description === 'string' ? entry.description.trim() : '';
    const ref = typeof entry.ref === 'string' ? entry.ref.trim() : '';
    const number = ref && (receipt ? t('પહોંચ નં.') + ' ' : t('વાઉચર નં.') + ' ') + ref;

    return [name, type, description, number].filter(Boolean).join(' · ');
}
