window.UnmessI18n = (() => {
  'use strict';

  const LANGS = [
    { code: 'en', short: 'EN', name: 'English' },
    { code: 'zh', short: 'ZH', name: '简体中文' },
    { code: 'ja', short: 'JA', name: '日本語' },
    { code: 'es', short: 'ES', name: 'Español' },
    { code: 'fr', short: 'FR', name: 'Français' },
    { code: 'de', short: 'DE', name: 'Deutsch' },
    { code: 'hi', short: 'HI', name: 'हिन्दी' },
    { code: 'pt', short: 'PT', name: 'Português' },
    { code: 'ru', short: 'RU', name: 'Русский' },
    { code: 'te', short: 'TE', name: 'తెలుగు' },
    { code: 'ta', short: 'TA', name: 'தமிழ்' },
    { code: 'pl', short: 'PL', name: 'Polski' },
    { code: 'nl', short: 'NL', name: 'Nederlands' },
    { code: 'kn', short: 'KN', name: 'ಕನ್ನಡ' },
    { code: 'vi', short: 'VI', name: 'Tiếng Việt' },
    { code: 'id', short: 'ID', name: 'Bahasa Indonesia' },
    { code: 'ur', short: 'UR', name: 'اردو', rtl: true },
    { code: 'bho', short: 'BHO', name: 'भोजपुरी' },
    { code: 'mai', short: 'MAI', name: 'मैथिली' },
    { code: 'ko', short: 'KO', name: '한국어' },
    { code: 'bn', short: 'BN', name: 'বাংলা' },
    { code: 'tr', short: 'TR', name: 'Türkçe' },
    { code: 'el', short: 'EL', name: 'Ελληνικά' },
    { code: 'ar', short: 'AR', name: 'العربية', rtl: true },
    { code: 'fa', short: 'FA', name: 'فارسی', rtl: true }
  ];

  const T = {
    en: { hero: 'Unmess your files in seconds.', sub: 'free, ad-free browser tools', drop: 'Drop any file here', all: 'All Tools', saved: 'Saved', search: 'Search tools...', settings: 'Settings', coffee: 'Buy me a coffee' },
    hi: { hero: 'अपनी फ़ाइलें सेकंडों में ठीक करें।', sub: 'मुफ़्त, बिना विज्ञापन ब्राउज़र टूल्स', drop: 'कोई भी फ़ाइल यहाँ छोड़ें', all: 'सभी टूल्स', saved: 'सहेजे गए', search: 'टूल्स खोजें...', settings: 'सेटिंग्स', coffee: 'कॉफ़ी पिलाएँ' },
    es: { hero: 'Ordena tus archivos en segundos.', sub: 'herramientas gratis y sin anuncios', drop: 'Suelta cualquier archivo aquí', all: 'Todas', saved: 'Guardadas', search: 'Buscar herramientas...', settings: 'Ajustes', coffee: 'Invítame un café' },
    fr: { hero: 'Organisez vos fichiers en secondes.', sub: 'outils gratuits et sans publicité', drop: 'Déposez un fichier ici', all: 'Tous les outils', saved: 'Enregistrés', search: 'Rechercher...', settings: 'Paramètres', coffee: 'Offrir un café' },
    de: { hero: 'Dateien in Sekunden aufräumen.', sub: 'kostenlose Browser-Tools ohne Werbung', drop: 'Datei hier ablegen', all: 'Alle Tools', saved: 'Gespeichert', search: 'Tools suchen...', settings: 'Einstellungen', coffee: 'Kaffee spendieren' },
    zh: { hero: '几秒钟内整理好你的文件。', sub: '免费、无广告的本地浏览器工具', drop: '将任意文件拖放到此处', all: '全部工具', saved: '已收藏', search: '搜索工具...', settings: '设置', coffee: '请我喝杯咖啡' },
    ja: { hero: 'ファイルを数秒で整理。', sub: '無料・広告なしのブラウザツール', drop: 'ここにファイルをドロップ', all: 'すべて', saved: '保存済み', search: 'ツールを検索...', settings: '設定', coffee: 'コーヒーをおごる' },
    ar: { hero: 'رتّب ملفاتك في ثوانٍ.', sub: 'أدوات متصفح مجانية وبدون إعلانات', drop: 'أسقط أي ملف هنا', all: 'كل الأدوات', saved: 'المحفوظة', search: 'ابحث عن أداة...', settings: 'الإعدادات', coffee: 'ادعمني بقهوة' },
    pt: { hero: 'Organize seus arquivos em segundos.', sub: 'ferramentas gratuitas e sem anúncios', drop: 'Solte qualquer arquivo aqui', all: 'Todas', saved: 'Salvos', search: 'Buscar ferramentas...', settings: 'Configurações', coffee: 'Pagar um café' },
    ru: { hero: 'Приведите файлы в порядок за секунды.', sub: 'бесплатные инструменты без рекламы', drop: 'Перетащите файл сюда', all: 'Все', saved: 'Сохранённые', search: 'Поиск инструментов...', settings: 'Настройки', coffee: 'Угостить кофе' },
    ko: { hero: '몇 초 만에 파일을 정리하세요.', sub: '무료·무광고 브라우저 도구', drop: '여기에 파일을 놓으세요', all: '전체 도구', saved: '저장됨', search: '도구 검색...', settings: '설정', coffee: '커피 한 잔 사기' },
    bn: { hero: 'কয়েক সেকেন্ডে ফাইল গুছিয়ে নিন।', sub: 'বিনামূল্যে, বিজ্ঞাপন-মুক্ত ব্রাউজার টুলস', drop: 'যেকোনো ফাইল এখানে দিন', all: 'সব টুলস', saved: 'সংরক্ষিত', search: 'টুল খুঁজুন...', settings: 'সেটিংস', coffee: 'কফি খাওয়ান' },
    ta: { hero: 'நொடிகளில் கோப்புகளை ஒழுங்குபடுத்துங்கள்.', sub: 'இலவச, விளம்பரமில்லா உலாவி கருவிகள்', drop: 'கோப்பை இங்கே இடவும்', all: 'அனைத்தும்', saved: 'சேமித்தவை', search: 'கருவிகளைத் தேடு...', settings: 'அமைப்புகள்', coffee: 'காபி வாங்கித் தரவும்' },
    te: { hero: 'సెకన్లలో మీ ఫైళ్లను చక్కదిద్దండి.', sub: 'ఉచిత, ప్రకటనలు లేని బ్రౌజర్ టూల్స్', drop: 'ఏదైనా ఫైల్ ఇక్కడ వదలండి', all: 'అన్ని టూల్స్', saved: 'సేవ్ చేసినవి', search: 'టూల్స్ వెతకండి...', settings: 'సెట్టింగ్స్', coffee: 'కాఫీ ఇవ్వండి' },
    kn: { hero: 'ಸೆಕೆಂಡುಗಳಲ್ಲಿ ನಿಮ್ಮ ಫೈಲ್‌ಗಳನ್ನು ಸರಿಪಡಿಸಿ.', sub: 'ಉಚಿತ, ಜಾಹೀರಾತು-ರಹಿತ ಬ್ರೌಸರ್ ಟೂಲ್‌ಗಳು', drop: 'ಯಾವುದೇ ಫೈಲ್ ಇಲ್ಲಿ ಬಿಡಿ', all: 'ಎಲ್ಲಾ ಟೂಲ್‌ಗಳು', saved: 'ಉಳಿಸಿದವು', search: 'ಟೂಲ್ ಹುಡುಕಿ...', settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು', coffee: 'ಕಾಫಿ ಕೊಡಿಸಿ' },
    ur: { hero: 'اپنی فائلیں سیکنڈوں میں منظم کریں۔', sub: 'مفت اور اشتہار سے پاک براؤزر ٹولز', drop: 'کوئی بھی فائل یہاں ڈالیں', all: 'تمام ٹولز', saved: 'محفوظ شدہ', search: 'ٹولز تلاش کریں...', settings: 'ترتیبات', coffee: 'کافی پلائیں' },
    bho: { hero: 'अपना फाइल के सेकंडन में ठीक करीं।', sub: 'मुफ्त, बिना प्रचार वाला ब्राउजर टूल्स', drop: 'कवनो फाइल इहाँ राखीं', all: 'सभे टूल्स', saved: 'सहेजल', search: 'टूल्स खोजीं...', settings: 'सेटिंग्स', coffee: 'कॉफी पिलाईं' },
    mai: { hero: 'अपन फाइल सेकंडमे ठीक करू।', sub: 'निःशुल्क, विज्ञापन-रहित ब्राउज़र टूल्स', drop: 'कोनो फाइल एतय राखू', all: 'सब टूल्स', saved: 'सहेजल', search: 'टूल्स खोजू...', settings: 'सेटिंग्स', coffee: 'कॉफी पियाउ' },
    tr: { hero: 'Dosyalarınızı saniyeler içinde düzenleyin.', sub: 'ücretsiz ve reklamsız tarayıcı araçları', drop: 'Herhangi bir dosyayı buraya bırakın', all: 'Tüm Araçlar', saved: 'Kaydedilenler', search: 'Araç ara...', settings: 'Ayarlar', coffee: 'Kahve ısmarla' },
    vi: { hero: 'Sắp xếp tệp của bạn trong vài giây.', sub: 'công cụ trình duyệt miễn phí, không quảng cáo', drop: 'Thả tệp vào đây', all: 'Tất cả', saved: 'Đã lưu', search: 'Tìm công cụ...', settings: 'Cài đặt', coffee: 'Mời cà phê' },
    id: { hero: 'Rapikan file Anda dalam hitungan detik.', sub: 'alat browser gratis & bebas iklan', drop: 'Letakkan file di sini', all: 'Semua Alat', saved: 'Tersimpan', search: 'Cari alat...', settings: 'Pengaturan', coffee: 'Traktir kopi' },
    pl: { hero: 'Uporządkuj pliki w kilka sekund.', sub: 'darmowe narzędzia bez reklam', drop: 'Upuść plik tutaj', all: 'Wszystkie', saved: 'Zapisane', search: 'Szukaj narzędzi...', settings: 'Ustawienia', coffee: 'Postaw kawę' },
    nl: { hero: 'Orden je bestanden in seconden.', sub: 'gratis browsertools zonder advertenties', drop: 'Sleep een bestand hierheen', all: 'Alle tools', saved: 'Opgeslagen', search: 'Zoek tools...', settings: 'Instellingen', coffee: 'Koop een koffie' },
    el: { hero: 'Οργανώστε τα αρχεία σας σε δευτερόλεπτα.', sub: 'δωρεάν εργαλεία χωρίς διαφημίσεις', drop: 'Αφήστε ένα αρχείο εδώ', all: 'Όλα τα εργαλεία', saved: 'Αποθηκευμένα', search: 'Αναζήτηση...', settings: 'Ρυθμίσεις', coffee: 'Κεράστε καφέ' },
    fa: { hero: 'فایل‌های خود را در چند ثانیه مرتب کنید.', sub: 'ابزارهای رایگان و بدون تبلیغات مرورگر', drop: 'فایل را اینجا رها کنید', all: 'همه ابزارها', saved: 'ذخیره‌شده', search: 'جستجوی ابزار...', settings: 'تنظیمات', coffee: 'مهمان‌کردن قهوه' }
  };

  function getPack(code) {
    return T[code] || T.en;
  }

  return { LANGS, getPack };
})();
