export const blankLine = () => ({ description: '', hsn: '', qty: '1', rate: '', amount: '' });
export type Line = ReturnType<typeof blankLine>;
export const sample = {
    title: 'TAX INVOICE',
    number: '1234',
    date: '2024-07-05',
    company: 'RZ ELECTRONICS',
    address: '132 Street, City, State, PIN',
    gstin: 'AAA213465',
    email: '122@gmail.com',
    pan: 'AAA132456',
    billTo: 'XYM',
    party: 'PARTY’S NAME -',
    buyerAddress: '132 STREET, CITY, STATE - 132456',
    buyerEmail: 'abc@gmail.com',
    buyerGstin: '07AAFDB457JU3',
    due: '',
    mode: '',
    terms: '1.\n2.\n3.\n4.\n5.',
    tax: 'CGST',
    percent: '18',
    received: '0',
    words: '',
    signature: 'For : RZ Electronics',
    signer: 'Authorised Signatory',
    items: [{ description: 'Laptop', hsn: '', qty: '1', rate: '10000', amount: '' }],
};
export type Invoice = typeof sample & { buyerPhone?: string };
export function newInvoice(base: Invoice, number: string): Invoice {
    const now = new Date();
    return {
        ...base,
        ...(base === sample
            ? {
                  company: '',
                  address: '',
                  gstin: '',
                  pan: '',
                  email: '',
                  signature: '',
                  percent: '0',
              }
            : {}),
        number,
        date: new Date(+now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10),
        billTo: '',
        party: '',
        buyerAddress: '',
        buyerEmail: '',
        buyerPhone: '',
        buyerGstin: '',
        due: '',
        mode: '',
        received: '0',
        words: '',
        items: [blankLine()],
    };
}
export const money = (paise: number) =>
    (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const paise = (v: string) => Math.round(Number(v) * 100);
export const lineAmount = (l: Line) =>
    l.amount !== ''
        ? paise(l.amount)
        : Math.round((paise(l.rate) * Math.round(Number(l.qty) * 1000)) / 1000);
export function totals(d: Invoice) {
    const subtotal = d.items.reduce((n, l) => n + lineAmount(l), 0);
    const tax = Math.round((subtotal * Math.round(Number(d.percent) * 100)) / 10000);
    const grand = subtotal + tax;
    return { subtotal, tax, grand, balance: grand - paise(d.received) };
}
const small =
    'Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen'.split(
        ' ',
    );
function count(n: number): string {
    if (!Number.isSafeInteger(n) || n < 0) return '';
    if (n < 20) return small[n];
    if (n < 100)
        return (
            ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'][
                Math.floor(n / 10)
            ] + (n % 10 ? ' ' + small[n % 10] : '')
        );
    for (const [unit, label] of [
        [10000000, 'Crore'],
        [100000, 'Lakh'],
        [1000, 'Thousand'],
        [100, 'Hundred'],
    ] as const) {
        if (n >= unit)
            return (
                count(Math.floor(n / unit)) + ' ' + label + (n % unit ? ' ' + count(n % unit) : '')
            );
    }
    return '';
}
export const inWords = (n: number) =>
    count(Math.floor(n / 100)) +
    ' Rupees' +
    (n % 100 ? ' and ' + count(n % 100) + ' Paise' : '') +
    ' Only';
