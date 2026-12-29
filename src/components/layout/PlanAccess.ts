import { createContext, useContext } from 'react';
import type { Plan } from '@/lib/plans';
export const PlanAccess = createContext<Plan['features'] | undefined>(undefined);
export function useFeature(feature: Plan['features'][number]) {
    const available = useContext(PlanAccess);
    return available === undefined || available.includes(feature);
}
