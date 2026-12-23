'use client';
import { SearchSelect } from '@/components/common/SearchSelect';
import { useEffect, useState, createContext, useContext, type ReactNode } from 'react';
import { roles, type User } from '@/lib/access';
import { useTranslation } from '../layout/language';
import { toast } from 'sonner';
type Status = { active: boolean; user: User | null };
export const AccessContext = createContext<Status>({ active: false, user: null });
export function useRole() {
    return useContext(AccessContext).user?.role ?? 'Admin';
}
export async function requestAccess(action: string, data = {}) {
    const response = await fetch('/api/access', {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json', 'X-Khata': 'access' },
        body: JSON.stringify({ ...data, action }),
    });
    if (!response.ok)
        throw Error(
            response.status === 409
                ? 'Duplicate email'
                : response.status === 429
                  ? 'Try again later'
                  : 'Check credentials or permissions',
        );
    return response.json();
}
export function Gate({
    status,
    children,
    picker,
    login,
}: {
    status: Status;
    children: ReactNode;
    picker: ReactNode;
    login: boolean;
}) {
    return (
        <AccessContext.Provider value={status}>
            {(status.active && !status.user) || (login && !status.user) ? (
                <>
                    <div className="d-flex justify-content-end p-2">{picker}</div>
                    <div className="auth-wrap d-grid">
                        <section className="auth-card">
                            <AccessForm login={status.active} />
                        </section>
                    </div>
                </>
            ) : (
                children
            )}
        </AccessContext.Provider>
    );
}
export function AccessForm({ login = false }: { login?: boolean }) {
    const { active } = useContext(AccessContext);
    const t = useTranslation();
    const [list, setList] = useState<User[]>([]);
    const [role, setRole] = useState('');
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        if (active && !login)
            requestAccess('list')
                .then(setList)
                .catch(() => toast.error(t('Check credentials or permissions')));
    }, [active, login]);
    return (
        <section className="trade">
            <h1 className="title">
                {t(login ? 'Sign in' : active ? 'Users' : 'Create administrator')}
            </h1>
            <form
                className="panel trade-grid"
                onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    setBusy(true);
                    try {
                        await requestAccess(
                            login ? 'login' : 'add',
                            Object.fromEntries(new FormData(form)),
                        );
                        if (login || !active) {
                            location.replace('/');
                            return;
                        }
                        form.reset();
                        setList(await requestAccess('list'));
                        toast.success(t('Saved'));
                    } catch (e) {
                        toast.error(t((e as Error).message));
                    } finally {
                        setBusy(false);
                    }
                }}
            >
                {!login && (
                    <label>
                        {t('Name')}
                        <input name="name" required maxLength={100} />
                    </label>
                )}
                <label>
                    {t('Email')}
                    <input type="email" name="email" autoComplete="username" required />
                </label>
                <label>
                    {t('Password (12+ characters)')}
                    <input
                        name="password"
                        type="password"
                        autoComplete={login ? 'current-password' : 'new-password'}
                        minLength={12}
                        maxLength={128}
                        required
                    />
                </label>
                {!login && (
                    <label>
                        {t('Role')}
                        <SearchSelect name="role" defaultValue={active ? 'Viewer' : 'Admin'}>
                            {(active ? roles : ['Admin']).map((r) => (
                                <option key={r} value={r}>
                                    {t(r)}
                                </option>
                            ))}
                        </SearchSelect>
                    </label>
                )}
                {!active && (
                    <label>
                        {t('Setup key (SYNC_KEY)')}
                        <input type="password" name="setup" required autoComplete="off" />
                    </label>
                )}
                <button className="btn" disabled={busy}>
                    {t(login ? 'Sign in' : 'Save')}
                </button>
            </form>
            {active && !login && (
                <div className="panel">
                    <SearchSelect
                        aria-label={t('Role')}
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                    >
                        <option value="">{t('All roles')}</option>
                        {roles.map((r) => (
                            <option key={r} value={r}>
                                {t(r)}
                            </option>
                        ))}
                    </SearchSelect>
                    <div className="table-responsive">
                        <table className="table">
                            <thead>
                                <tr>
                                    {['Name', 'Email', 'Role'].map((k) => (
                                        <th key={k}>{t(k)}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {list
                                    .filter((u) => !role || u.role === role)
                                    .map((u) => (
                                        <tr key={u.email}>
                                            <td>{u.name}</td>
                                            <td>{u.email}</td>
                                            <td>{t(u.role)}</td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </section>
    );
}
