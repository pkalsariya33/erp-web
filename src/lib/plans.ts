import { z } from 'zod';

export const features = [
    'customers',
    'invoices',
    'print',
    'backup',
    'tax',
    'payments',
    'charts',
    'cashbook',
] as const;
export const planSchema = z.object({
    tier: z.number().int().min(0).max(2),
    monthly: z.number().int().min(1).max(999999),
    features: z
        .array(z.enum(features))
        .min(1)
        .max(features.length)
        .refine((items) => new Set(items).size === items.length),
    revision: z.number().int().nonnegative(),
});
export type Plan = z.infer<typeof planSchema>;
export const defaultPlans: Plan[] = [49, 99, 149].map((monthly, tier) => ({
    tier,
    monthly,
    revision: 0,
    features: features.slice(0, 4 + tier * 2),
}));
