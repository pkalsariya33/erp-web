import type { Audit, Entry } from '../types/records';

export function auditRecordLabel(
    log: Audit,
    names: ReadonlyMap<string, string>,
    entries: ReadonlyMap<string, Entry>,
): string {
    if (log.recordId === 'backup') return 'બેકઅપ';

    // Prefer the saved version so later edits don't rewrite the displayed history.
    const record = log.next ?? log.previous;
    if (record && typeof record === 'object') {
        if ('name' in record && typeof record.name === 'string' && record.name.trim())
            return record.name;
        if ('accountId' in record && typeof record.accountId === 'string') {
            return entryLabel(record as Partial<Entry>, names.get(record.accountId));
        }
    }

    const current = entries.get(log.recordId);
    if (current) return 'હાલની નોંધ: ' + entryLabel(current, names.get(current.accountId));

    return names.get(log.recordId) || 'વિગત ઉપલબ્ધ નથી';
}

function entryLabel(entry: Partial<Entry>, name?: string) {
    const receipt = entry.type === 'receipt';
    const type = receipt ? 'જમા' : entry.type === 'payment' ? 'ઉપાડ' : 'વ્યવહાર';
    const description = typeof entry.description === 'string' ? entry.description.trim() : '';
    const ref = typeof entry.ref === 'string' ? entry.ref.trim() : '';
    const number = ref && (receipt ? 'પહોંચ નં. ' : 'વાઉચર નં. ') + ref;

    return [name, type, description, number].filter(Boolean).join(' · ');
}
