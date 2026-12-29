export type Role = 'admin' | 'user';
export type Identity = {
    tier?: number | null;
    features?: import('./plans').Plan['features'] | null;
    phone?: string | null;
    managed?: boolean;
    locked?: boolean;
    trialUntil?: string;
    trialActive?: boolean;
    paidUntil?: string;
    paidActive?: boolean;
    requestedTier?: number | null;
    requestedPrice?: number;
    role: Role;
    login: string;
    name: string;
    id: string;
};
export type UserSession = {
    id: string;
    userId: string;
    started: number;
    ended: number;
    reason: 'logout' | 'replaced' | 'reset' | 'expired';
};
export type UserChange =
    | { action: 'reviewPlan'; user: Identity; tier: number; price: number; approve: boolean }
    | {
          action: 'add';
          name: string;
          email: string;
          password: string;
          phone: string;
          emailProof: string;
          phoneProof: string;
      }
    | { action: 'assignPlan'; user: Identity; tier: number | null }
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
export const signIn = (login: string, password: string) =>
    request<boolean>({ action: 'signin', login, password });
export const signUp = (name: string, login: string, phone: string, password: string) =>
    request<boolean>({ action: 'signup', name, login, phone, password });
export const saveUser = (change: UserChange) => request<string>(change);
export type ListedUser = Identity & { phone: string | null; tier: number | null };
export type DirectoryRow = (
    ListedUser | { id: null; name: null; login: null; phone: string; role: null }
) & { requestedAt: string | null; verifiedAt: string | null };
export const listUsers = () => request<DirectoryRow[]>({ action: 'users' });
export const trackingData = () =>
    request<{ users: Identity[]; sessions: UserSession[] }>({ action: 'tracking' });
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
        location.replace('/login');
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

import type { Plan } from './plans';
export const getPlans = () => request<Plan[]>({ action: 'plans' });
export const savePlan = (plan: Plan) => request<Plan>({ action: 'savePlan', plan });

export type PlanCounts = { tier: number; total: number; active: number; deleted: number };
export const dashboardCounts = () => request<PlanCounts[]>({ action: 'dashboard' });

export type Offers = { days: number; removed: number[] };
export const getOffers = () => request<Offers>({ action: 'offers' });
export const changeOffer = (
    body:
        | { action: 'trialDays'; days: number }
        | { action: 'togglePlan'; tier: number; removed: boolean },
) => request<boolean>(body);
export const startTrial = () => request<boolean>({ action: 'trial' });

export type ContactProofs = { emailProof: string; phoneProof: string };
export const contactOtp = (destination: string, customer: boolean, code?: string, lookup = false) =>
    request<string>({ action: 'contactOtp', destination, customer, code, lookup });

export const contactMode = () =>
    request<{ manual: boolean; customerManual: boolean; sms: boolean; reset: boolean }>({
        action: 'contactMode',
    });
export type ContactReview = { reference: string; email: string; phone?: string; customer: boolean };
export const pendingContacts = () => request<ContactReview[]>({ action: 'pendingContacts' });
export const reviewContacts = (reference: string, approve: boolean) =>
    request<boolean>({ action: 'reviewContacts', reference, approve });
export type ManualContact = {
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
