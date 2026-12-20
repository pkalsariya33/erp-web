export const formatMoney = (amountInPaise: number): string =>
    new Intl.NumberFormat('gu-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
    }).format(amountInPaise / 100);
