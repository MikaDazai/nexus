import { readFile, writeFile } from "node:fs/promises";

const additions = {
  en: {
    scraperInfo: "WebScraper sends public-page requests through the configured backend. It does not follow redirects or bypass site controls.",
    navOpen: "Open navigation", navClose: "Close navigation", navMain: "Main navigation", actions: "Actions",
    finance: "Personal finance", moneyEntry: "MoneyFlow / Entry", ledger: "MoneyFlow / Ledger", monthlyPlan: "Monthly plan",
    workEarnings: "Work / Earnings", shiftEntry: "WorkTracker / Shift", shiftHistory: "WorkTracker / History",
    utilities: "Small utilities", quickMath: "Quick math", privateDesign: "Private by design", liveSource: "Live source",
    yourSpace: "Your space", referenceShelf: "Reference shelf", informationMonitoring: "Information monitoring",
    sourceEntry: "WebScraper / New source", watchlist: "WebScraper / Watchlist", preferences: "Preferences", localFirst: "NEXUS / Local first",
    liveModules: "Live from your modules", chooseTheme: "Choose the surface that works best for you.",
    languageFormat: "Interface language and number formatting.", chooseWidgets: "Choose what appears on the dashboard.",
    dataExportHint: "Download a portable JSON copy of this browser workspace.", dataDeleteHint: "This only clears NEXUS data saved in this browser.",
    calculatorHint: "Supports one arithmetic operation at a time.", passwordHint: "Generated locally with the browser cryptographic random number generator.",
    scraperEndpoint: "Scraper API endpoint", arithmeticHelp: "Use two numbers and + − × ÷", divideError: "Cannot divide by zero",
    legalStorageTitle: "Local data storage", legalLaunchTitle: "Before public launch",
    legalBrowserDetails: "Browser storage is device-local and is not encrypted by NEXUS. Anyone with access to this browser profile may be able to access it. Use Settings to export or delete it.",
    legalLaunchDetails: "These draft terms need jurisdiction-specific review before public launch.", workIncomeCategory: "Work",
    quickDescription: "Practical tools, kept close to your workspace.", scraperDescription: "Collect public page titles and a short text excerpt through the optional server-side scraper.", draft: "Draft",
    importTitle: "Import workspace data", importAction: "Import file", importSubtitle: "Parse finance and work records on this device, review every row, then choose what to add.", importTooLarge: "Choose a file smaller than 5 MB.", importParseError: "This file could not be parsed. Check its format and try again.", importReading: "Reading file…", importDrop: "Drop a file here", importFormats: "CSV, JSON, TXT or Markdown · up to 5 MB", importBrowse: "Choose a file", importSampleTitle: "See the expected structure", importSampleHint: "Download an example to use as a starting point.", importItemsDetected: "items found", importChooseAnother: "Choose another", importAccounts: "Accounts / balances", importAllocations: "Budgets / goals", importNoRows: "No supported records were found in this file.", importMode: "How to apply this import", importMerge: "Merge / add to existing", importReplace: "Replace financial and work data", importIncluded: "included", importApply: "Apply import", importDone: "Imported {count} records.", importLocalNotice: "Files are parsed locally in your browser. Nothing is uploaded to a server.", importIncludeRow: "Include row", importAccountName: "Account", importBalance: "Balance", importGoalTarget: "Goal target", importCurrent: "Already saved", importLimit: "Limit", paymentMethod: "Payment method", period: "Period",
  },
  ru: {
    scraperInfo: "WebScraper отправляет запросы к публичным страницам через сервер. Он не следует перенаправлениям и не обходит ограничения сайтов.",
    navOpen: "Открыть навигацию", navClose: "Закрыть навигацию", navMain: "Главная навигация", actions: "Действия",
    finance: "Личные финансы", moneyEntry: "MoneyFlow / Операция", ledger: "MoneyFlow / История", monthlyPlan: "План на месяц",
    workEarnings: "Работа / Заработок", shiftEntry: "WorkTracker / Смена", shiftHistory: "WorkTracker / История",
    utilities: "Полезные инструменты", quickMath: "Быстрые расчёты", privateDesign: "Локальная генерация", liveSource: "Актуальный источник",
    yourSpace: "Ваше пространство", referenceShelf: "Сохранённые материалы", informationMonitoring: "Мониторинг информации",
    sourceEntry: "WebScraper / Новый источник", watchlist: "WebScraper / Источники", preferences: "Настройки", localFirst: "NEXUS / Локально",
    liveModules: "Активность модулей", chooseTheme: "Выберите удобное оформление.",
    languageFormat: "Язык интерфейса и формат чисел.", chooseWidgets: "Выберите разделы для обзора.",
    dataExportHint: "Скачайте копию данных пространства в формате JSON.", dataDeleteHint: "Будут удалены только данные NEXUS из этого браузера.",
    calculatorHint: "Поддерживается одна арифметическая операция.", passwordHint: "Пароль создаётся в браузере криптографическим генератором случайных чисел.",
    scraperEndpoint: "Адрес API сервиса сбора", arithmeticHelp: "Введите два числа и оператор + − × ÷", divideError: "На ноль делить нельзя",
    legalStorageTitle: "Локальное хранение", legalLaunchTitle: "Перед публикацией",
    legalBrowserDetails: "Данные хранятся в браузере на устройстве и не шифруются NEXUS. К ним может получить доступ любой, кто пользуется этим профилем браузера. Экспорт и удаление доступны в настройках.",
    legalLaunchDetails: "Перед публичным запуском эти условия нужно проверить с учётом вашей юрисдикции.", workIncomeCategory: "Работа",
    quickDescription: "Практичные инструменты всегда под рукой.", scraperDescription: "Сбор заголовков и коротких фрагментов публичных страниц с помощью дополнительного серверного сервиса.", draft: "Черновик",
    importTitle: "Импорт данных", importAction: "Импорт файла", importSubtitle: "Данные финансов и смен обрабатываются на устройстве. Проверьте строки перед добавлением.", importTooLarge: "Выберите файл меньше 5 МБ.", importParseError: "Не удалось разобрать файл. Проверьте формат и попробуйте ещё раз.", importReading: "Чтение файла…", importDrop: "Перетащите файл сюда", importFormats: "CSV, JSON, TXT или Markdown · до 5 МБ", importBrowse: "Выбрать файл", importSampleTitle: "Пример структуры файла", importSampleHint: "Скачайте образец и используйте его как шаблон.", importItemsDetected: "записей найдено", importChooseAnother: "Выбрать другой", importAccounts: "Счета / балансы", importAllocations: "Бюджеты / цели", importNoRows: "В файле не найдено поддерживаемых записей.", importMode: "Как применить импорт", importMerge: "Объединить / добавить", importReplace: "Заменить финансовые и рабочие данные", importIncluded: "включено", importApply: "Импортировать", importDone: "Импортировано записей: {count}.", importLocalNotice: "Файлы обрабатываются локально в браузере. На сервер они не отправляются.", importIncludeRow: "Включить строку", importAccountName: "Счёт", importBalance: "Баланс", importGoalTarget: "Цель накоплений", importCurrent: "Уже накоплено", importLimit: "Лимит", paymentMethod: "Способ оплаты", period: "Период",
  },
  pl: {
    scraperInfo: "WebScraper wysyła żądania do publicznych stron przez skonfigurowany backend. Nie podąża za przekierowaniami ani nie omija zabezpieczeń.",
    navOpen: "Otwórz nawigację", navClose: "Zamknij nawigację", navMain: "Nawigacja główna", actions: "Działania",
    finance: "Finanse osobiste", moneyEntry: "MoneyFlow / Wpis", ledger: "MoneyFlow / Historia", monthlyPlan: "Plan miesięczny",
    workEarnings: "Praca / Zarobki", shiftEntry: "WorkTracker / Zmiana", shiftHistory: "WorkTracker / Historia",
    utilities: "Przydatne narzędzia", quickMath: "Szybkie obliczenia", privateDesign: "Generowanie lokalne", liveSource: "Bieżące źródło",
    yourSpace: "Twoja przestrzeń", referenceShelf: "Zapisane materiały", informationMonitoring: "Monitorowanie informacji",
    sourceEntry: "WebScraper / Nowe źródło", watchlist: "WebScraper / Źródła", preferences: "Preferencje", localFirst: "NEXUS / Lokalnie",
    liveModules: "Aktywność modułów", chooseTheme: "Wybierz wygodny wygląd.",
    languageFormat: "Język interfejsu i format liczb.", chooseWidgets: "Wybierz sekcje pulpitu.",
    dataExportHint: "Pobierz kopię danych tej przestrzeni w formacie JSON.", dataDeleteHint: "Usunie to tylko dane NEXUS z tej przeglądarki.",
    calculatorHint: "Obsługuje jedno działanie arytmetyczne naraz.", passwordHint: "Hasło jest generowane lokalnie przez kryptograficzny generator przeglądarki.",
    scraperEndpoint: "Adres API scrapera", arithmeticHelp: "Wpisz dwie liczby i operator + − × ÷", divideError: "Nie można dzielić przez zero",
    legalStorageTitle: "Lokalne przechowywanie", legalLaunchTitle: "Przed publikacją",
    legalBrowserDetails: "Dane są przechowywane lokalnie w przeglądarce i nie są szyfrowane przez NEXUS. Dostęp do nich może mieć każda osoba korzystająca z tego profilu. Eksport i usuwanie znajdziesz w ustawieniach.",
    legalLaunchDetails: "Przed publikacją te warunki wymagają oceny prawnej właściwej dla Twojej jurysdykcji.", workIncomeCategory: "Praca",
    quickDescription: "Przydatne narzędzia zawsze pod ręką.", scraperDescription: "Pobieranie tytułów i krótkich fragmentów publicznych stron przez opcjonalny serwer.", draft: "Projekt",
    importTitle: "Import danych", importAction: "Importuj plik", importSubtitle: "Dane finansowe i zmiany są analizowane na urządzeniu. Sprawdź każdy wiersz przed dodaniem.", importTooLarge: "Wybierz plik mniejszy niż 5 MB.", importParseError: "Nie udało się odczytać pliku. Sprawdź format i spróbuj ponownie.", importReading: "Odczytywanie pliku…", importDrop: "Upuść plik tutaj", importFormats: "CSV, JSON, TXT lub Markdown · do 5 MB", importBrowse: "Wybierz plik", importSampleTitle: "Zobacz przykładową strukturę", importSampleHint: "Pobierz przykład i użyj go jako szablonu.", importItemsDetected: "znalezionych wpisów", importChooseAnother: "Wybierz inny", importAccounts: "Konta / salda", importAllocations: "Budżety / cele", importNoRows: "Nie znaleziono obsługiwanych wpisów.", importMode: "Jak zastosować import", importMerge: "Połącz / dodaj do danych", importReplace: "Zastąp dane finansowe i pracę", importIncluded: "uwzględniono", importApply: "Zastosuj import", importDone: "Zaimportowano wpisów: {count}.", importLocalNotice: "Pliki są analizowane lokalnie w przeglądarce. Nie są wysyłane na serwer.", importIncludeRow: "Uwzględnij wiersz", importAccountName: "Konto", importBalance: "Saldo", importGoalTarget: "Cel oszczędnościowy", importCurrent: "Zebrano", importLimit: "Limit", paymentMethod: "Metoda płatności", period: "Okres",
  },
  uk: {
    scraperInfo: "WebScraper надсилає запити до публічних сторінок через сервер. Він не переходить за перенаправленнями й не обходить обмеження сайтів.",
    navOpen: "Відкрити навігацію", navClose: "Закрити навігацію", navMain: "Головна навігація", actions: "Дії",
    finance: "Особисті фінанси", moneyEntry: "MoneyFlow / Операція", ledger: "MoneyFlow / Історія", monthlyPlan: "План на місяць",
    workEarnings: "Робота / Заробіток", shiftEntry: "WorkTracker / Зміна", shiftHistory: "WorkTracker / Історія",
    utilities: "Корисні інструменти", quickMath: "Швидкі обчислення", privateDesign: "Локальна генерація", liveSource: "Актуальне джерело",
    yourSpace: "Ваш простір", referenceShelf: "Збережені матеріали", informationMonitoring: "Моніторинг інформації",
    sourceEntry: "WebScraper / Нове джерело", watchlist: "WebScraper / Джерела", preferences: "Налаштування", localFirst: "NEXUS / Локально",
    liveModules: "Активність модулів", chooseTheme: "Оберіть зручне оформлення.",
    languageFormat: "Мова інтерфейсу та формат чисел.", chooseWidgets: "Оберіть розділи для огляду.",
    dataExportHint: "Завантажте копію даних простору у форматі JSON.", dataDeleteHint: "Буде видалено лише дані NEXUS із цього браузера.",
    calculatorHint: "Підтримується одна арифметична дія за раз.", passwordHint: "Пароль створюється локально криптографічним генератором випадкових чисел браузера.",
    scraperEndpoint: "Адреса API сервісу збору", arithmeticHelp: "Введіть два числа й оператор + − × ÷", divideError: "Ділити на нуль не можна",
    legalStorageTitle: "Локальне зберігання", legalLaunchTitle: "Перед публікацією",
    legalBrowserDetails: "Дані зберігаються локально в браузері й не шифруються NEXUS. До них може мати доступ будь-хто, хто користується цим профілем браузера. Експорт і видалення доступні в налаштуваннях.",
    legalLaunchDetails: "Перед публічним запуском ці умови потрібно перевірити з урахуванням вашої юрисдикції.", workIncomeCategory: "Робота",
    quickDescription: "Корисні інструменти завжди поруч.", scraperDescription: "Збір заголовків і коротких фрагментів публічних сторінок через додатковий серверний сервіс.", draft: "Чернетка",
    importTitle: "Імпорт даних", importAction: "Імпорт файлу", importSubtitle: "Фінансові записи та зміни обробляються на пристрої. Перевірте рядки перед додаванням.", importTooLarge: "Оберіть файл менший за 5 МБ.", importParseError: "Не вдалося розібрати файл. Перевірте формат і спробуйте ще раз.", importReading: "Читання файлу…", importDrop: "Перетягніть файл сюди", importFormats: "CSV, JSON, TXT або Markdown · до 5 МБ", importBrowse: "Обрати файл", importSampleTitle: "Приклад структури файлу", importSampleHint: "Завантажте зразок і використайте його як шаблон.", importItemsDetected: "записів знайдено", importChooseAnother: "Обрати інший", importAccounts: "Рахунки / баланси", importAllocations: "Бюджети / цілі", importNoRows: "У файлі не знайдено підтримуваних записів.", importMode: "Як застосувати імпорт", importMerge: "Об’єднати / додати", importReplace: "Замінити фінансові та робочі дані", importIncluded: "включено", importApply: "Застосувати імпорт", importDone: "Імпортовано записів: {count}.", importLocalNotice: "Файли обробляються локально у браузері. На сервер їх не надсилають.", importIncludeRow: "Додати рядок", importAccountName: "Рахунок", importBalance: "Баланс", importGoalTarget: "Ціль заощаджень", importCurrent: "Вже заощаджено", importLimit: "Ліміт", paymentMethod: "Спосіб оплати", period: "Період",
  },
};

const dictionaries = {};
for (const language of Object.keys(additions)) {
  const path = new URL(`../messages/${language}.json`, import.meta.url);
  const dictionary = JSON.parse(await readFile(path, "utf8"));
  for (const [key, value] of Object.entries(additions[language])) dictionary[key] ??= value;
  await writeFile(path, `${JSON.stringify(dictionary, null, 2)}\n`);
  dictionaries[language] = dictionary;
}

const referenceKeys = Object.keys(dictionaries.en).sort();
const mismatches = Object.values(dictionaries).filter((dictionary) =>
  JSON.stringify(Object.keys(dictionary).sort()) !== JSON.stringify(referenceKeys),
);
if (mismatches.length) {
  console.error("Translation keys differ from messages/en.json.");
  process.exitCode = 1;
} else {
  console.log(`All ${referenceKeys.length} translation keys exist in all four languages.`);
}
