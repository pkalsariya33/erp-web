# VeparSutra

**ઑફલાઇન PWA અને PostgreSQL** માટે [સિંક ગાઇડ](./SYNC.md) જુઓ. ઑફલાઇન ઉપયોગ માટે `npm run build` પછી `npm start` ચલાવો.

## પહેલી વાર પ્રોજેક્ટ ચલાવો

પ્રોજેક્ટના મુખ્ય ફોલ્ડરમાં ટર્મિનલ ખોલો. Node.js અને npm ઇન્સ્ટોલ હોવાં જોઈએ.

```sh
npm install
npm run dev
```

બ્રાઉઝરમાં [localhost:3000](http://localhost:3000) ખોલો. PowerShell માં npm માટે script policy error આવે તો `npm.cmd run dev` વાપરો.

**ડેટા આ બ્રાઉઝરના IndexedDB માં રહે છે.** Backup પેજ પરથી ગ્રાહકોની PDF મળે છે. આ PDFમાંથી ડેટા પુનઃસ્થાપિત કરી શકાતો નથી. ટેસ્ટ માટે અલગ બ્રાઉઝર પ્રોફાઇલ વાપરો. સોર્સ ફાઇલો `src` માં છે. `.next` આપોઆપ બને છે.

## કયા ફેરફાર માટે કઈ ફાઇલ ખોલવી?

નીચેના પાથ `src/` થી શરૂ થાય છે. કોડમાં `@/` પણ એ જ ફોલ્ડર બતાવે છે.

| કામ | ફાઇલ |
| --- | --- |
| મુખ્ય પેજ અને layout | `app/page.tsx`, `app/layout.tsx` |
| સાઇડબારનાં નામ, ક્રમ અને icon | `components/layout/menu.ts` |
| હેડર, સાઇડબાર અને startup | `components/layout/AppShell.tsx` |
| કયા URL પર કયું પેજ દેખાય | `components/AppContent.tsx` |
| હોમ પેજનાં કાર્ડ | `components/dashboard/DashboardPage.tsx` |
| ગ્રાહક વિગતો | `components/CustomersPage.tsx` |
| ઇન્વૉઇસ અને પ્રિન્ટ | `components/invoice/InvoicePage.tsx`, `components/invoice/paper.ts` |
| ગ્રાહકોની PDF | `components/backup/customerPdf.ts` |
| ડેટાબેઝ | `lib/db.ts` |
| ડિઝાઇન | `app/globals.css` |

## ફેરફાર પછી ચકાસણી

- `npm run check` TypeScript, ગણતરીના ટેસ્ટ અને formatting ચકાસે છે.
- `npm test` ફક્ત `tests/invoice.test.cjs` ના ટેસ્ટ ચલાવે છે.
- `npm run format` સોર્સ ફાઇલોનું formatting કરે છે.
- `npm run build` production build બનાવે છે. સમાન ફોલ્ડરમાં ચાલુ dev server પહેલાં બંધ કરો.
