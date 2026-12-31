import type { Language } from '@/components/layout/language';
export type Role = 'admin' | 'user';
export type Preferences = {
    language: Language;
    darkMode: boolean;
    font: 'inter' | 'system' | 'arial' | 'georgia';
};
export type Identity = Preferences & {
    phone?: string | null;
    role: Role;
    login: string;
    name: string;
    id: string;
};
type UserChange =
    | {
          action: 'add';
          name: string;
          email: string;
          password: string;
          phone: string;
          emailProof: string;
          phoneProof: string;
      }
    | { action: 'delete'; user: Identity }
    | { action: 'email'; user: Identity; email: string; emailProof: string }
    | { action: 'password'; user: Identity; password: string };

async function request<T>(body: object): Promise<T> {
    const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-erp': 'auth' },
        body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
}
export const hasAdmin = () => request<boolean>({ action: 'status' });
export const registeredLogin = () => request<string | null>({ action: 'registration' });
export const currentIdentity = () => request<Identity | null>({ action: 'identity' });
export const signIn = (login: string, password: string, rememberLogin?: boolean) =>
    request<boolean>({ action: 'signin', login, password, rememberLogin });
export const savePreferences = (preferences: Preferences) =>
    request<boolean>({ ...preferences, action: 'preferences' });
export const saveLanguage = (language: Language) =>
    request<boolean>({ action: 'language', language });
export const signUp = (
    name: string,
    login: string,
    phone: string,
    password: string,
    language: Language,
    proofs: ContactProofs,
    industry?: string,
) =>
    request<boolean>({
        action: 'signup',
        industry,
        name,
        login,
        phone,
        password,
        language,
        ...proofs,
    });
export const saveUser = (change: UserChange) => request<string>(change);
export type ListedUser = Identity & { phone: string | null };
export type DirectoryRow = (
    ListedUser | { id: null; name: null; login: null; phone: string; role: null }
) & {
    createdTime: string | null;
    createdDate: string | null;
    requestedAt: string | null;
    verifiedAt: string | null;
};
export const listUsers = () => request<DirectoryRow[]>({ action: 'users' });
export function setupAdmin(
    login: string,
    password: string,
    code: string,
    includeUsers: boolean,
    phone: string,
    proofs: ContactProofs,
) {
    const users = includeUsers
        ? Object.keys(localStorage)
              .filter((k) => k.startsWith('rojmel.auth.v1.user.'))
              .map((k) => JSON.parse(localStorage.getItem(k)!))
        : [];
    return request<boolean>({ action: 'setup', login, password, code, users, phone, ...proofs });
}
export async function signOut(_identity: Identity) {
    try {
        await request({ action: 'logout' });
        location.replace('/admin/login');
    } catch {
        alert('Sign out failed. Check the connection and retry.');
    }
}

export const smsAuth = (body: {
    action: 'otpSignin' | 'otpSignup' | 'linkPhone';
    emailProof?: string;
    phoneProof?: string;
    phone: string;
    code?: string;
    name?: string;
    login?: string;
    password?: string;
}) => request<boolean | 'sent'>(body);

export const recoverPassword = (destination: string, reset?: { code: string; password: string }) =>
    request<'sent' | true>({ action: 'recover', destination, reset });

export type UserCounts = { total: number; active: number; deleted: number };
export const dashboardCounts = () => request<UserCounts>({ action: 'dashboard' });

export type ContactProofs = { emailProof: string; phoneProof: string };
export const contactOtp = (
    destination: string,
    customer: boolean,
    code?: string,
    lookup = false,
    signup = false,
) =>
    request<string | { demoCode: string }>({
        action: 'contactOtp',
        destination,
        customer,
        code,
        lookup,
        signup,
    });

export const contactMode = () =>
    request<{ manual: boolean; customerManual: boolean; sms: boolean; reset: boolean }>({
        action: 'contactMode',
    });
export type ContactReview = { reference: string; email: string; phone?: string; customer: boolean };
export const pendingContacts = () => request<ContactReview[]>({ action: 'pendingContacts' });
export const reviewContacts = (reference: string, approve: boolean) =>
    request<boolean>({ action: 'reviewContacts', reference, approve });
type ManualContact = {
    email: string;
    phone?: string;
    customer: boolean;
    ticket: string;
    setup: boolean;
};
export const manualContacts = (contact: ManualContact, poll = false, confirm = false) =>
    request<
        | { status: 'pending'; reference: string }
        | { status: 'verified'; emailProof?: string; phoneProof?: string }
        | { status: 'confirm' | 'declined' }
    >({ action: 'manualContacts', ...contact, poll, confirm });
