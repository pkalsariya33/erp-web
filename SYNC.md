# ઑફલાઇન રોજમેળ અને PostgreSQL

## હાલના કમ્પ્યુટર પર

1. તમારી હાલની ખાતાવહી જે બ્રાઉઝરમાં છે એમાં જ [localhost:3000](http://localhost:3000) ખોલો. 127.0.0.1, બીજો પોર્ટ અને નવું ડોમેન અલગ IndexedDB વાપરે છે. જૂના ટૅબ ખુલ્લા હોય તો બંધ કરો જેથી ડેટાબેઝ આવૃત્તિ 2માં અપગ્રેડ થઈ શકે.
2. પહેલાં Backup પેજથી JSON સાચવો. પછી પ્રોજેક્ટની `.env.local` ફાઇલમાંથી ફક્ત `SYNC_KEY=` પછીનું મૂલ્ય કૉપી કરો. [Settings](http://localhost:3000/settings) → સર્વર સિંક → સિંક કીમાં પેસ્ટ કરીને **સર્વર જોડો** દબાવો. આખી ફાઇલ શેર કરશો નહીં.
3. પ્રથમ સિંકમાં બધાં વર્ષોની નોંધો સામેલ છે. હેડરમાં બાકી સંખ્યામાં ઓડિટ નોંધો પણ ગણાય છે. કી આપ્યા પહેલાં કામ સ્થાનિક રહે છે. સત્ર 30 દિવસ પછી સમાપ્ત થાય તો કી ફરી આપો.
4. પહેલી વખત ઇન્ટરનેટ સાથે production પેજ લોડ થવા દો. Chromeમાં ઇચ્છો તો Install app વાપરો. Service worker તૈયાર થયા પછી પેજ ઑફલાઇન ફરી ખોલી શકાય છે.
5. એપ ખુલ્લી હોય ત્યારે ફેરફાર, ઇન્ટરનેટ પાછું આવવું, વિન્ડો focus અને દર 15 સેકન્ડે સિંકનો પ્રયત્ન થાય છે. બંધ એપ ફરી ખોલતાં બાકી ફેરફારો મોકલાય છે. Settingsમાં **હમણાં સિંક કરો** પણ છે.
6. બે જગ્યાએ એક રેકોર્ડ બદલાયો હોય તો **ફેરફાર તપાસો** ખોલો. રકમ પૈસામાં છે, null એટલે નોંધ હાજર નથી. સરખામણી પછી આવૃત્તિ પસંદ કરો. ડુપ્લિકેટ પહોંચ નંબર રોજમેળમાં સુધારો.

## કમ્પ્યુટર ફરી શરૂ થાય ત્યારે

પ્રોજેક્ટ ફોલ્ડરમાં નીચેના આદેશો ચલાવો.

```sh
npm run db:start
npm start -- -H 127.0.0.1
```

PostgreSQL ફક્ત 127.0.0.1:55432 પર ચાલે છે. બંધ કરવા `npm run db:stop` વાપરો. `.local/data` માં વાસ્તવિક ડેટા અને `.env.local` માં રહસ્યો છે. બંને ખાનગી રાખો. નિયમિત અલગ બેકઅપ લો. સિંકથી ડિલીટ પણ ફેલાય છે.

નવા Windows checkout માટે Node 22.12+ સાથે `npm ci` પછી `npm install --prefix .local @embedded-postgres/windows-x64@17.12.0-beta.19 --ignore-scripts` અને `npm run db:start` ચલાવો. હાલના અલગ PostgreSQL માટે `.env.example` પ્રમાણે `.env.local` બનાવો.

કોડ બદલ્યા પછી ચાલુ Next server બંધ કરી `npm run build` પછી `npm start` ચલાવો. જૂના PWA ટૅબ બંધ કરીને ફરી ખોલો. Development માટે અલગ પોર્ટ પર `npm run dev -- -p 3001` વાપરો.

## Live સર્વર અને બીજું ડિવાઇસ

- એક PostgreSQL schema દીઠ એક શેર કરેલી ખાતાવહી છે. કી ધરાવતા દરેક ડિવાઇસને વાંચવા અને બદલવા બંનેની સત્તા છે. વ્યક્તિગત user roles નથી. સિંક બંધ કરવાથી સ્થાનિક ડેટા ભૂંસાતો નથી.
- Node.js હોસ્ટ પર સોર્સ મૂકો. સ્થાનિક `.env.local`, `.local`, `.next` કે JSON બેકઅપ અપલોડ ન કરો. અલગ ખાનગી PostgreSQL અને ફક્ત તે schema માટે જરૂરી પરવાનગી ધરાવતો role વાપરો. પ્રથમ જોડાણમાં tables અને indexes બને છે.
- હોસ્ટના secretsમાં `DATABASE_URL` અને random `SYNC_KEY` મૂકો. નવી કી બનાવવા `node -p "require('node:crypto').randomBytes(32).toString('hex')"` ચલાવો. `NEXT_PUBLIC_` ન વાપરો. HTTPS અને PostgreSQL માટે પ્રમાણિત TLS વાપરો. Reverse proxyમાંથી સાચું HTTPS protocol મોકલો.
- `npm ci`, `npm run build` અને `npm start` વાપરો. `public/sw.js` સહિત public અને .next/static deploy કરો. API cache ન કરો. Static-only hosting ચાલશે નહીં.
- હાલની બધી નોંધો તપાસી સ્થાનિક JSON export કરો. નવા HTTPS સરનામે ખાલી ખાતાવહીમાં એક જ વાર restore કરો, ડેટા તપાસો અને live કીથી જોડો. બીજા ઉપકરણમાં એ જ HTTPS સરનામું અને કી વાપરો. અલગ server book ID સાથે જૂનું જોડાણ આપમેળે ભળતું નથી.
- કી જાહેર થાય તો server પર બદલો. આથી જૂનાં sync sessions અમાન્ય થાય છે.

### Netlify પર

- `DATABASE_URL` ન હોય તો એપ આપોઆપ Netlify Database વાપરે છે. Tables `netlify/database/migrations` માંથી deploy વખતે બને છે. Table બદલવા નવી migration ફાઇલ ઉમેરો, જૂની ન બદલો.
- પહેલો એડમિન બનાવવા environment variable `ERP_SETUP_KEY` જરૂરી છે. Login પેજ પર **એડમિન બનાવો** માં એ જ કી આપો. સિંક માટે `SYNC_KEY` (ઓછામાં ઓછા 32 અક્ષર) અલગથી મૂકો.
- Deploy preview નો ડેટાબેઝ અલગ નકલ છે. ત્યાં બનાવેલો એડમિન live site પર નથી આવતો.

## કોડ અને ટેસ્ટ

- `src/lib/db.ts` માં ડેટા અને `markPending` એક જ IndexedDB transactionમાં સાચવો.
- `src/lib/sync/client.ts` બાકી રેકોર્ડ મોકલે છે અને નવી revisions વાંચે છે. ખાતાવહીની નકલ રોજમેળ પરથી બને છે. બેકઅપ બનાવ્યાનો સમય ફક્ત એ ડિવાઇસનો છે.
- `src/app/api/sync/route.ts` કી અને HttpOnly cookie ચકાસે છે. `src/lib/sync/server.ts` PostgreSQLમાં version, duplicate અને deletion નોંધ સંભાળે છે.
- `scripts/worker.js` એપની ફાઇલો cache કરે છે. નવા URL માટે આ ફાઇલ અને `next.config.ts` બંનેમાં path ઉમેરો.
- `npm run check` પછી production build બનાવો. સ્થાનિક PostgreSQL અને Chrome સાથે `npm run test:sync` પોર્ટ 3282 પર અલગ schema અને બે ખાલી browser contextsમાં પરીક્ષણ કરે છે.
