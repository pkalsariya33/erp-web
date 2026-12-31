'use client';
import { createContext, useContext } from 'react';

export type Language = 'gu' | 'hi' | 'en';
export const LanguageContext = createContext<Language>('en');

export function useLanguage() {
    return useContext(LanguageContext);
}
const translations: Record<string, [string, string]> = {
    'ગ્રાહક અથવા સંપર્ક વ્યક્તિ': ['ग्राहक या संपर्क व्यक्ति', 'Customer or contact person'],
    'વ્યવસાયનો પ્રકાર': ['व्यवसाय का प्रकार', 'Business type'],
    'છૂટક દુકાન': ['खुदरा दुकान', 'Retail shop'],
    'જથ્થાબંધ વેપાર': ['थोक व्यापार', 'Wholesale'],
    'ઓફિસ અને સેવાઓ': ['कार्यालय और सेवाएँ', 'Office and services'],
    'કપાસ જિનિંગ અને પ્રેસિંગ': ['कपास जिनिंग और प्रेसिंग', 'Cotton ginning and pressing'],
    'ખેતી અને કૃષિ વેપાર': ['खेती और कृषि व्यापार', 'Farming and agricultural trade'],
    'ઉત્પાદન અને ફેક્ટરી': ['विनिर्माण और कारखाना', 'Manufacturing'],
    બાંધકામ: ['निर्माण', 'Construction'],
    પરિવહન: ['परिवहन', 'Transport'],
    'હોટેલ અને રેસ્ટોરન્ટ': ['होटल और रेस्तरां', 'Hotel and restaurant'],
    'વ્યક્તિગત ગ્રાહક': ['व्यक्तिगत ग्राहक', 'Individual customer'],
    'માલ અથવા સેવા': ['सामान या सेवा', 'Product or service'],
    'માલ અને સેવાઓ': ['सामान और सेवाएँ', 'Goods and services'],
    જથ્થો: ['मात्रा', 'Quantity'],
    એકમ: ['इकाई', 'Unit'],
    'એકમ દીઠ દર (₹)': ['प्रति इकाई दर (₹)', 'Rate per unit (₹)'],
    'એકમ પસંદ કરો': ['इकाई चुनें', 'Select unit'],
    'એકમ લખો': ['इकाई लिखें', 'Enter unit'],
    'વ્યવસાય પસંદ કરો': ['व्यवसाय चुनें', 'Select business type'],
    અન્ય: ['अन्य', 'Other'],
    'વ્યવસાયનો પ્રકાર લખો': ['व्यवसाय का प्रकार लिखें', 'Enter business type'],
    નંગ: ['नग', 'Piece'],
    કિલો: ['किलो', 'kg'],
    ક્વિન્ટલ: ['क्विंटल', 'Quintal'],
    ટન: ['टन', 'Tonne'],
    ગાંસડી: ['गांठ', 'Bale'],
    થેલી: ['बैग', 'Bag'],
    બોક્સ: ['बॉक्स', 'Box'],
    લીટર: ['लीटर', 'Litre'],
    મીટર: ['मीटर', 'Metre'],
    કલાક: ['घंटा', 'Hour'],
    દિવસ: ['दिन', 'Day'],
    મહિનો: ['महीना', 'Month'],
    સેવા: ['सेवा', 'Service'],
    'સંપર્ક વિગતો': ['संपर्क विवरण', 'Contact details'],
    'પ્રોડક્ટ વિગતો': ['उत्पाद विवरण', 'Product details'],
    'હજુ કોઈ નોંધ નથી': ['अभी कोई रिकॉर्ड नहीं है', 'No customer records yet'],
    'ફોર્મ સાફ કરો': ['फ़ॉर्म साफ़ करें', 'Clear form'],
    બંધ: ['बंद करें', 'Close'],
    'નવા ગ્રાહક': ['नया ग्राहक', 'Add customer'],
    ગ્રાહકો: ['ग्राहक', 'Customers'],
    'ગ્રાહક વિગતો': ['ग्राहक विवरण', 'Customer Details'],
    'તારીખ અને સમય': ['दिनांक और समय', 'Date & time'],
    'પ્રોડક્ટનું નામ': ['उत्पाद का नाम', 'Product name'],
    'ગ્રાહક વિગતો સાચવી છે': ['ग्राहक विवरण सहेजा गया', 'Customer details saved'],
    'ફેરફાર સાચવી શકાયો નથી': ['बदलाव सहेजा नहीं जा सका', 'Could not save changes'],
    'આ નોંધ કાઢવી છે?': ['यह रिकॉर्ड हटाएँ?', 'Delete this record?'],
    'આ બ્રાઉઝરમાં સાચવેલી નોંધો': ['इस ब्राउज़र में सहेजे रिकॉर्ड', 'Records saved in this browser'],
    યુઝર્સ: ['यूज़र्स', 'Users'],
    'સાચવેલા ઇન્વૉઇસ': ['सहेजे गए इनवॉइस', 'Saved invoices'],
    ઇન્વૉઇસ: ['इनवॉइस', 'Invoice'],
    ડેશબોર્ડ: ['डैशबोर्ड', 'Dashboard'],

    'બેકઅપ અને પુનઃસ્થાપન': ['बैकअप और पुनर्स्थापना', 'Backup and Restore'],

    'અંતિમ સિલક': ['अंतिम शेष', 'Closing Balance'],
    ખાતા: ['खाते', 'Accounts'],
    'રેકોર્ડિંગ સ્થિતિ': ['रिकॉर्डिंग की स्थिति', 'Recording Status'],
    ચાલુ: ['चालू', 'Active'],

    તારીખ: ['तारीख', 'Date'],

    ખાતું: ['खाता', 'Account'],
    વિગત: ['विवरण', 'Description'],
    રકમ: ['राशि', 'Amount'],

    'મેનુ ખોલો': ['मेन्यू खोलें', 'Open menu'],
    'મેનુ બંધ કરો': ['मेन्यू बंद करें', 'Close menu'],
    ભાષા: ['भाषा', 'Language'],
    'પૃષ્ઠ મળ્યું નથી': ['पृष्ठ नहीं मिला', 'Page not found'],
    'ડેશબોર્ડ પર પાછા જાઓ': ['डैशबोर्ड पर लौटें', 'Back to dashboard'],
    'ખાતું બનાવ્યું': ['खाता बनाया गया', 'Account created'],

    'પાસવર્ડ ભૂલી ગયા?': ['पासवर्ड भूल गए?', 'Forgot password?'],
    'OTP દ્વારા ખાતું પુનઃપ્રાપ્ત કરવાની વિનંતી': [
        'OTP से खाता वापस पाने का अनुरोध करें',
        'Request account recovery by OTP',
    ],
    'મોબાઇલ નંબર અથવા ઈમેલ દાખલ કરો': [
        'मोबाइल नंबर या ईमेल दर्ज करें',
        'Enter your mobile number or email',
    ],
    'રજિસ્ટર થયેલો મોબાઇલ નંબર અથવા ઈમેલ': [
        'पंजीकृत मोबाइल नंबर या ईमेल',
        'Registered mobile number or email',
    ],
    'મોબાઇલ નંબર / ઈમેલ': ['मोबाइल नंबर / ईमेल', 'Mobile number / email'],
    'OTP સ્ક્રીન પર જાઓ': ['OTP स्क्रीन पर जाएँ', 'Go to OTP screen'],
    'OTP મોકલવા માટે SMS અથવા ઈમેલ સેવા જોડાયેલી નથી. અહીંથી કોઈ OTP મોકલાશે નહીં.': [
        'SMS या ईमेल सेवा जुड़ी नहीं है। कोई OTP नहीं भेजा जाएगा।',
        'No SMS or email service is connected. No OTP will be sent.',
    ],
    '← પ્રવેશ પૃષ્ઠ પર પાછા જાઓ': ['← लॉगिन पर लौटें', '← Back to login'],
    'સ્વાગત છે': ['स्वागत है', 'Welcome'],
    'આ એપ્લિકેશનનો ડેટા આ ઉપકરણના browserમાં જ સંગ્રહાય છે.': [
        'इस ऐप का डेटा केवल इस डिवाइस के ब्राउज़र में रहता है।',
        'This app stores data only in the browser on this device.',
    ],
    'સ્થાનિક ડેશબોર્ડ ખોલો': ['स्थानीय डैशबोर्ड खोलें', 'Open local dashboard'],
    'OTP ચકાસણી': ['OTP सत्यापन', 'OTP verification'],
    'તમારા 6 અંકના OTP દાખલ કરો': ['अपना 6 अंकों का OTP दर्ज करें', 'Enter your 6-digit OTP'],
    'આ એપ્લિકેશન OTP મોકલતી કે ચકાસતી નથી. આ સ્ક્રીન માત્ર UI નમૂનો છે.': [
        'यह ऐप OTP भेजता या जाँचता नहीं है। यह स्क्रीन केवल एक नमूना है।',
        'This app does not send or verify OTPs. This screen is a demo.',
    ],
    'OTP ચકાસણી માટે સુરક્ષિત backend સેવા જરૂરી છે': [
        'OTP सत्यापन के लिए सुरक्षित बैकएंड सेवा चाहिए',
        'OTP verification requires a secure backend service',
    ],
    '6 અંકનો OTP': ['6 अंकों का OTP', '6-digit OTP'],
    '૦ ૦ ૦ ૦ ૦ ૦': ['० ० ० ० ० ०', '0 0 0 0 0 0'],
    'OTP ચકાસો': ['OTP जाँचें', 'Verify OTP'],
    'OTP મોકલવાની સેવા જોડાયેલી નથી': [
        'OTP भेजने की सेवा जुड़ी नहीं है',
        'OTP delivery service is not connected',
    ],
    'OTP ફરી મોકલો': ['OTP फिर भेजें', 'Resend OTP'],
    'નંબર / ઈમેલ બદલો': ['नंबर / ईमेल बदलें', 'Change number / email'],
    'બેકઅપ બન્યું, પણ તેની તારીખ સાચવી શકાઈ નથી.': [
        'बैकअप बना, लेकिन तारीख सहेजी नहीं जा सकी।',
        'Backup created, but its date could not be saved.',
    ],
    'અમાન્ય બેકઅપ': ['अमान्य बैकअप', 'Invalid backup'],
    'બેકઅપના રેકોર્ડ ઉમેરવા માટે પુષ્ટિ કરો. સમાન IDના રેકોર્ડ બદલાઈ શકે છે.': [
        'बैकअप से रिकॉर्ड जोड़ें? समान ID वाले रिकॉर्ड बदले जा सकते हैं।',
        'Add records from this backup? Records with matching IDs may be replaced.',
    ],
    'બેકઅપ પુનઃસ્થાપન': ['बैकअप बहाली', 'Backup restore'],
    'બેકઅપ પુનઃસ્થાપિત થયું': ['बैकअप बहाल हुआ', 'Backup restored'],
    'પુનઃસ્થાપન નિષ્ફળ': ['बहाली विफल', 'Restore failed'],
    'JSON બેકઅપ ડાઉનલોડ': ['JSON बैकअप डाउनलोड करें', 'Download JSON backup'],
    'JSON પુનઃસ્થાપિત કરો': ['JSON बहाल करें', 'Restore JSON'],
    'પુનઃસ્થાપન પહેલાં JSON નું માળખું અને આવૃત્તિ તપાસાય છે. સમાન IDના રેકોર્ડ બદલાય શકે છે; પુષ્ટિ જરૂરી છે.': [
        'बहाली से पहले JSON की संरचना और संस्करण जाँचे जाते हैं। समान ID वाले रिकॉर्ड बदल सकते हैं। पुष्टि ज़रूरी है।',
        'The JSON structure and version are checked before restoring. Matching IDs may be overwritten. Confirmation is required.',
    ],
    'સાચવી શકાયું નહીં': ['सहेजा नहीं जा सका', 'Could not save'],
    'ફેરફાર સાચવો': ['बदलाव सहेजें', 'Save changes'],
    'PDF ડાઉનલોડ નિષ્ફળ': ['PDF डाउनलोड विफल', 'PDF download failed'],

    એક્શન: ['कार्रवाई', 'Actions'],
    ફેરફાર: ['संपादित करें', 'Edit'],
    કાઢો: ['हटाएँ', 'Delete'],

    'રદ કરો': ['रद्द करें', 'Cancel'],
    'ગુજરાત પાણી પુરવઠા વિભાગ': ['गुजरात जल आपूर्ति विभाग', 'Gujarat Water Supply Department'],
    'આ સ્થાનિક એપ્લિકેશનમાં login/OTP સેવા જોડાયેલી નથી. આ સ્ક્રીન સુરક્ષિત પ્રમાણિકરણ આપતી નથી.': [
        'इस स्थानीय ऐप में लॉगिन या OTP सेवा नहीं है। यह स्क्रीन सुरक्षित प्रमाणीकरण नहीं देती।',
        'This local app has no login or OTP service. This screen does not provide secure authentication.',
    ],

    'ડેટાબેઝ શરૂ થઈ શક્યું નથી.': ['डेटाबेस शुरू नहीं हो सका।', 'Could not start the database.'],
    'ડેટાબેઝ શરૂ થઈ રહ્યું છે…': ['डेटाबेस शुरू हो रहा है…', 'Starting database…'],
    'ડેટા ખોલી શકાયા નથી': ['डेटा नहीं खुल सका', 'Could not open data'],
    'Browserમાં આ site માટે IndexedDB ચાલુ છે તેની ખાતરી કરીને ફરી પ્રયત્ન કરો.': [
        'ब्राउज़र में इस साइट के लिए IndexedDB चालू करके फिर कोशिश करें।',
        'Enable IndexedDB for this site in your browser and try again.',
    ],
    'ફરી પ્રયત્ન કરો': ['फिर कोशिश करें', 'Try again'],

    સાચવો: ['सहेजें', 'Save'],
    'આ સાઇટ માટે બ્રાઉઝરે આપેલી સ્ટોરેજ મર્યાદા અને વપરાશ અંદાજિત છે. બેકઅપનો સમય ફાઇલ બનાવ્યાનો છે. ડાઉનલોડ પૂર્ણ થયું છે કે નહીં તે તપાસો.':
        [
            'स्टोरेज सीमा और उपयोग ब्राउज़र के अनुमान हैं। बैकअप का समय फ़ाइल बनने का है। जाँचें कि डाउनलोड पूरा हुआ है।',
            'Storage limits and usage are estimates from your browser. The backup time shows when the file was created. Check that the download finished.',
        ],
    'જોડવાથી આ બ્રાઉઝરનાં બધાં વર્ષોની નોંધો સર્વર સાથે વહેંચાશે. પહેલાં JSON બેકઅપ લો. દરેક ખાતાવહી માટે અલગ બ્રાઉઝર પ્રોફાઇલ વાપરો.':
        [
            'जोड़ने पर इस ब्राउज़र के सभी वर्षों के रिकॉर्ड सर्वर से साझा होंगे। पहले JSON बैकअप लें। हर खाता बही के लिए अलग ब्राउज़र प्रोफ़ाइल रखें।',
            'Connecting shares records for all years in this browser with the server. Make a JSON backup first. Use a separate browser profile for each ledger.',
        ],
    બેકઅપ: ['बैकअप', 'Backup'],

    'ડેટાબેઝ શરૂ થવામાં ઘણો સમય લાગ્યો. Browserમાં IndexedDB તપાસો.': [
        'डेटाबेस शुरू होने में बहुत समय लगा। ब्राउज़र में IndexedDB जाँचें।',
        'Database startup timed out. Check IndexedDB in your browser.',
    ],
    'આ browserમાં IndexedDB ઉપલબ્ધ નથી. સામાન્ય browser windowમાં app ખોલો.': [
        'IndexedDB उपलब्ध नहीं है। ऐप सामान्य ब्राउज़र विंडो में खोलें।',
        'IndexedDB is unavailable. Open the app in a regular browser window.',
    ],
    નોંધણી: ['नई प्रविष्टि', 'Created'],
    'સિંક કી ફરી આપો': ['सिंक कुंजी फिर दर्ज करें', 'Re-enter the sync key'],
    'આ અલગ ખાતાવહી છે. અલગ બ્રાઉઝર પ્રોફાઇલ વાપરો.': [
        'यह अलग खाता बही है। अलग ब्राउज़र प्रोफ़ाइल इस्तेमाल करें।',
        'This is a different ledger. Use a separate browser profile.',
    ],
    'રેકોર્ડનું માળખું અથવા કદ તપાસો': [
        'रिकॉर्ड की संरचना या आकार जाँचें',
        'Check the record structure or size',
    ],
    'સર્વર સાથે જોડાણ થયું નથી': ['सर्वर से कनेक्शन नहीं हुआ', 'Could not connect to the server'],
    'રેકોર્ડનો ID તપાસો': ['रिकॉर्ड की ID जाँचें', 'Check the record ID'],
    'ખાતાવહી બદલાઈ છે': ['खाता बही बदल गई है', 'The ledger has changed'],
    'ગ્રાહક નોંધો': ['ग्राहक रिकॉर्ड', 'Customer records'],
    'વિકલ્પ શોધો': ['विकल्प खोजें', 'Search options'],
    'નોંધો શોધો': ['रिकॉर्ड खोजें', 'Search records'],
    'કોઈ મેળ મળ્યો નથી': ['कोई मिलान नहीं मिला', 'No matching records'],
    ડેટાબેઝ: ['डेटाबेस', 'Database'],
    હોમ: ['होम', 'Home'],
    નામ: ['नाम', 'Name'],
    સરનામું: ['पता', 'Address'],
    'મોબાઇલ નંબર': ['मोबाइल नंबर', 'Mobile number'],
    ઈમેલ: ['ईमेल', 'Email'],
    'કંપનીનું નામ': ['कंपनी का नाम', 'Company Name'],
};

export function translator(language: Language) {
    return (label: string) =>
        label === 'એક નોંધ' && language === 'gu'
            ? 'નોંધ'
            : language === 'gu' || !Object.hasOwn(translations, label)
              ? label
              : (translations[label]?.[language === 'hi' ? 0 : 1] ?? label);
}

export function useTranslation() {
    return translator(useContext(LanguageContext));
}
