# ડિજિટલ રોજમેળ અને ખાતાવહી

**ઑફલાઇન PWA અને PostgreSQL** માટે [સિંક ગાઇડ](./SYNC.md) જુઓ. ઑફલાઇન ઉપયોગ માટે `npm run build` પછી `npm start` ચલાવો.

## પહેલી વાર પ્રોજેક્ટ ચલાવો

પ્રોજેક્ટના મુખ્ય ફોલ્ડરમાં ટર્મિનલ ખોલો. Node.js અને npm ઇન્સ્ટોલ હોવાં જોઈએ.

```sh
npm install
npm run dev
```

બ્રાઉઝરમાં [localhost:3000](http://localhost:3000) ખોલો. PowerShell માં npm માટે script policy error આવે તો `npm.cmd run dev` વાપરો.

**ડેટા આ બ્રાઉઝરના IndexedDB માં રહે છે.** બ્રાઉઝરનો ડેટા સાફ કરતાં પહેલાં Backup પેજ પરથી JSON ડાઉનલોડ કરો. ટેસ્ટ માટે અલગ બ્રાઉઝર પ્રોફાઇલ વાપરો. સોર્સ ફાઇલો `src` માં છે. `.next` આપોઆપ બને છે.

## કયા ફેરફાર માટે કઈ ફાઇલ ખોલવી?

નીચેના પાથ `src/` થી શરૂ થાય છે. કોડમાં `@/` પણ એ જ ફોલ્ડર બતાવે છે.

| કામ | ફાઇલ |
| --- | --- |
| મુખ્ય પેજ અને layout | `app/page.tsx`, `app/layout.tsx` |
| સાઇડબારનાં નામ, ક્રમ અને icon | `components/layout/menu.ts` |
| હેડર, સાઇડબાર અને startup | `components/layout/AppShell.tsx` |
| કયા URL પર કયું પેજ દેખાય | `components/AppContent.tsx` |
| હોમ પેજનાં કાર્ડ | `components/dashboard/DashboardPage.tsx` |
| રોજમેળનું ફોર્મ | `components/cash-book/EntryForm.tsx` |
| સાચવવું, ફેરફાર કરવો, શોધવું | `components/cash-book/CashBookPage.tsx` |
| જમા અને ઉપાડના કૉલમ | `components/cash-book/CashBookTables.tsx` |
| ખાતાં અને ખાતાવહી | `components/accounts/AccountsPage.tsx`, `components/ledger/LedgerPage.tsx` |
| રિપોર્ટ ફિલ્ટર અને Excel | `components/reports/ReportsPage.tsx`, `components/reports/exportReport.ts` |
| હોમ, રિપોર્ટ અને પ્રિન્ટના કૉલમ | `components/common/EntryTable.tsx` |
| બધા ટેબલનું માળખું અને sorting | `components/common/DataTable.tsx` |
| પેજનાં બટન અને રોની સંખ્યા | `components/common/TablePagination.tsx`, `components/common/tableSettings.ts` |
| સ્ક્રોલની ઊંચાઈ અને પ્રિન્ટમાં બધી રો | `components/common/useTableViewport.ts` |
| ડેટા વાંચવો અને ચાલુ વર્ષ પસંદ કરવું | `hooks/useBookData.ts` |
| રેકોર્ડના ફીલ્ડ અને પ્રકાર | `types/records.ts` |
| ડેટાબેઝ, વ્યવહાર અને ઓડિટ નોંધ | `lib/db.ts` |
| જમા, ઉપાડ, સિલક અને નાણાકીય વર્ષ | `lib/accounting.ts` |
| રકમનું ફૉર્મેટ | `lib/utils/format.ts` |

બાકીનાં પેજ `components/backup`, `financial-years`, `audit-history`, `settings` અને `auth` ફોલ્ડરમાં છે.

## ડિઝાઇન બદલવી

`app/globals.css` બધી સ્ટાઇલ ક્રમમાં લોડ કરે છે. નીચેની ફાઇલો `app/styles/` માં છે.

- `base.css` માં રંગ અને ફોન્ટ, `layout.css` માં કાર્ડ અને પેનલ.
- `navigation.css` માં સાઇડબાર અને હેડર, `forms.css` માં બટન, ઇનપુટ અને focus.
- `tables.css` માં ટેબલ, sticky header અને pagination. `cash-book.css` માં રોજમેળનાં બે પાનાં.
- `responsive.css` માં મોબાઇલ, `print.css` માં PDF અને પ્રિન્ટ.
- `auth.css` માં લૉગિન અને OTP, `startup.css` માં લોડિંગ સ્ક્રીન.

## નાના ફેરફાર કરીને શીખો

**પેજ દીઠ 50 નોંધ બતાવવી હોય** તો `tableSettings.ts` માં `defaultPageSize = 50` કરો. આ આંકડો `pageSizes` માં પણ રાખો. સ્ક્રોલ પહેલાં કેટલી રો દેખાય તે `visibleRows` નક્કી કરે છે.

**નોંધનો કૉલમ ઉમેરવો હોય** તો `EntryTable.tsx` ના `columns` માં નીચેની લાઇન ઉમેરો.

```tsx
{ header: 'નોંધ', render: (entry) => entry.remarks || '—' },
```

દરેક header અલગ રાખો. ફૉર્મેટ કરેલી રકમ માટે `sortValue: (entry) => entry.amount` આપો. Excelમાં પણ નવો કૉલમ જોઈએ તો `exportReport.ts` માં ઉમેરો.

**નવું પેજ બનાવવું હોય** તો `components` માં અલગ ફોલ્ડર બનાવી પેજ export કરો. `AppContent.tsx` માં import કરીને route ઉમેરો. મેનુમાં દેખાડવા `menu.ts` માં એ જ path સાથે icon અને label ઉમેરો. હાલનું navigation બ્રાઉઝરમાં થાય છે. સીધી URL ખોલવા માટે Next.js route પણ ચકાસો.

## ડેટા કેવી રીતે વહે છે?

1. `AppShell` ડેટાબેઝ શરૂ કરે છે. `useBookData` Dexie મારફતે ફેરફારો વાંચે છે.
2. `AppContent` પેજને જરૂરી ડેટા આપે છે. `yearEntries` ચાલુ વર્ષની નોંધો છે અને `entries` બધાં વર્ષોની છે.
3. રકમ પૈસામાં સંગ્રહાય છે. ₹12.50 માટે 1250 સાચવાય છે. સ્ક્રીન પર `formatMoney` વાપરો.
4. કૅશબુકમાં શોધ પ્રમાણે આવક અને જાવક બદલાય છે. સિલક આખા વર્ષની રહે છે. ખાતાવહીમાં દોડતી સિલક તારીખ પ્રમાણે ગણાય છે.
5. વ્યવહાર સાચવતી કે કાઢતી વખતે `saveEntry` અને `deleteEntry` વાપરો જેથી રોજમેળ, ખાતાવહી અને ઓડિટ સાથે અપડેટ થાય.

## ફેરફાર પછી ચકાસણી

- `npm run check` TypeScript, ગણતરીના ટેસ્ટ અને formatting ચકાસે છે.
- `npm test` ફક્ત `tests/accounting.test.cjs` ના ટેસ્ટ ચલાવે છે.
- `npm run format` સોર્સ ફાઇલોનું formatting કરે છે.
- `npm run build` production build બનાવે છે. સમાન ફોલ્ડરમાં ચાલુ dev server પહેલાં બંધ કરો.

બ્રાઉઝરમાં નમૂનાનું ખાતું બનાવી ₹100 જમા અને ₹25 ઉપાડ અજમાવો. શૂન્ય પ્રારંભિક સિલક હોય તો ₹75 દેખાવા જોઈએ. રિપોર્ટમાં માસ પસંદ કરીને Excel અને પ્રિન્ટ તપાસો. પ્રિન્ટમાં ફિલ્ટર કરેલી બધી નોંધો દેખાવી જોઈએ.
