export const tasks = [
  {
    id: "task-1", category: "Mini Apps", title: "Нужен разработчик для Telegram Mini App доставки",
    budget: "$600", minBudget: 600, deadline: "до 10 дней", created: "2ч назад", responses: 4,
    stack: ["TypeScript", "React", "Telegram API", "Node.js"], client: "Михаил",
    clientUsername: "mikhail_products", clientInitials: "МП", clientMeta: "На DevLink с 2026",
    description: "Ищем разработчика для MVP мини-приложения доставки еды. Нужны каталог ресторанов, корзина и оформление заказа. Дизайн и API уже готовы — покажем после знакомства.\n\nВажно: опыт с Telegram Web Apps и аккуратная работа с мобильной вёрсткой. Оплата по этапам, общаемся напрямую в Telegram."
  },
  {
    id: "task-2", category: "Бэкенд", title: "Настроить API и интеграцию платежей для SaaS",
    budget: "$450", minBudget: 450, deadline: "до 7 дней", created: "4ч назад", responses: 7,
    stack: ["Python", "FastAPI", "PostgreSQL", "Docker"], client: "Анна",
    clientUsername: "anna_builds", clientInitials: "АС", clientMeta: "На DevLink с 2026",
    description: "Нужно закончить серверную часть небольшого SaaS: несколько REST endpoints, Stripe webhooks и миграции базы данных. Есть подробное ТЗ и существующий репозиторий.\n\nИщем самостоятельного backend-разработчика, который может начать на этой неделе."
  },
  {
    id: "task-3", category: "Боты", title: "Telegram-бот для записи клиентов в студию",
    budget: "$300", minBudget: 300, deadline: "до 5 дней", created: "6ч назад", responses: 2,
    stack: ["Python", "aiogram", "SQLite"], client: "Денис",
    clientUsername: "denis_makes", clientInitials: "ДВ", clientMeta: "На DevLink с 2026",
    description: "Бот для записи на услуги: расписание, напоминания и панель администратора. Нужен простой, понятный диалог и возможность менять свободные слоты.\n\nМакеты сценариев уже есть. Бюджет фиксированный, задачи можно расширить после запуска."
  },
  {
    id: "task-4", category: "Сайты", title: "Верстка лендинга продукта с анимациями",
    budget: "$200", minBudget: 200, deadline: "до 3 дней", created: "вчера", responses: 5,
    stack: ["Next.js", "React", "CSS", "Framer Motion"], client: "Екатерина",
    clientUsername: "kate_designs", clientInitials: "ЕК", clientMeta: "На DevLink с 2026",
    description: "Ищем внимательного frontend-разработчика для адаптивного лендинга из 5 блоков. Есть Figma, нужно максимально точно перенести дизайн и добавить лёгкие анимации.\n\nСрок — несколько дней. Код передаём в наш GitHub."
  },
  {
    id: "task-5", category: "Аудит", title: "Аудит безопасности смарт-контрактов и API",
    budget: "Договорная", minBudget: 0, deadline: "до 2 недель", created: "вчера", responses: 3,
    stack: ["Solidity", "Web3", "Node.js"], client: "Роман",
    clientUsername: "roman_web3", clientInitials: "РК", clientMeta: "На DevLink с 2026",
    description: "Независимый аудит контракта и связанного API перед публичным запуском. Нужен отчёт с описанием рисков и приоритетов исправлений.\n\nПришлите короткое описание релевантного опыта и примеры предыдущих аудитов."
  },
  {
    id: "task-6", category: "Приложения", title: "Исправить баги и улучшить экран авторизации",
    budget: "$150", minBudget: 150, deadline: "до 2 дней", created: "2 дня назад", responses: 9,
    stack: ["React Native", "TypeScript", "Firebase"], client: "Игорь",
    clientUsername: "igor_mobile", clientInitials: "ИМ", clientMeta: "На DevLink с 2026",
    description: "Небольшая задача в приложении на React Native: исправить пару проблем с авторизацией и обновить экран восстановления пароля. Кодовая база стабильная, проект в Expo.\n\nМожно взять отдельные задачи и договориться напрямую."
  }
];

export const developers = [
  {
    id: "dev-1", name: "Алексей Морозов", username: "alexey_codes", initials: "АМ", role: "Middle Backend Developer",
    rate: "от $25/ч", bio: "Собираю надёжные API и Telegram-ботов. Люблю чистую архитектуру, понятные сроки и предсказуемый результат.",
    stack: ["Python", "FastAPI", "PostgreSQL", "Docker"], category: "Backend", background: "linear-gradient(135deg,#3F3F46,#18181B)",
    about: "Backend-разработчик с опытом создания высоконагруженных сервисов и Telegram-ботов. Проектирую API, работаю с очередями и базами данных, помогаю командам запускать продукты без лишней сложности.\n\nРаботаю прозрачно: разбиваю задачу на этапы, регулярно показываю результат и заранее сообщаю о рисках.",
    github: "https://github.com", portfolio: "https://example.com", responses: 18, tenure: "8 мес"
  },
  {
    id: "dev-2", name: "Мария Волкова", username: "mvolkova_dev", initials: "МВ", role: "Frontend · Mini Apps",
    rate: "от $20/ч", bio: "Делаю быстрые веб-приложения и Mini Apps с заботой о деталях. Figma → готовый продукт без сюрпризов.",
    stack: ["React", "TypeScript", "Telegram API", "CSS"], category: "Frontend", background: "linear-gradient(135deg,#52525B,#27272A)",
    about: "Frontend-разработчик. Превращаю дизайн-макеты в адаптивные приложения, которые одинаково хорошо работают в браузере и Telegram. Есть опыт интеграции Telegram Web Apps, авторизации и платёжных сценариев.",
    github: "https://github.com", portfolio: "https://example.com", responses: 12, tenure: "4 мес"
  },
  {
    id: "dev-3", name: "Тимур Садыков", username: "timur_mobile", initials: "ТС", role: "Mobile Developer · Middle",
    rate: "от $30/ч", bio: "Кроссплатформенные приложения на Flutter. Выпустил 4 приложения, люблю быстрые прототипы и крепкие релизы.",
    stack: ["Flutter", "Dart", "Firebase", "REST API"], category: "Mobile", background: "linear-gradient(135deg,#52525B,#18181B)",
    about: "Разрабатываю мобильные приложения для iOS и Android на Flutter. Помогаю с MVP, интеграцией API и подготовкой приложений к публикации. Предпочитаю короткие итерации и раннюю обратную связь.",
    github: "https://github.com", portfolio: "https://example.com", responses: 9, tenure: "6 мес"
  },
  {
    id: "dev-4", name: "Никита Орлов", username: "nikita_fullstack", initials: "НО", role: "Full-stack · Web3",
    rate: "от $35/ч", bio: "От интерфейса до деплоя. Создаю продукты, интегрирую Web3 и помогаю быстро пройти путь от идеи до MVP.",
    stack: ["Next.js", "Node.js", "Solidity", "AWS"], category: "Full-stack", background: "linear-gradient(135deg,#3F3F46,#27272A)",
    about: "Full-stack инженер с продуктовым подходом. Могу подключиться на любом этапе: прототип, разработка, инфраструктура или технический аудит. Стараюсь выбирать простые решения, которые не мешают команде расти.",
    github: "https://github.com", portfolio: "https://example.com", responses: 23, tenure: "1 год"
  },
  {
    id: "dev-5", name: "София Ким", username: "sofia_devops", initials: "СК", role: "DevOps Engineer",
    rate: "от $40/ч", bio: "CI/CD, облака и наблюдаемость. Настраиваю инфраструктуру, которую легко сопровождать всей команде.",
    stack: ["AWS", "Kubernetes", "Terraform", "Docker"], category: "DevOps", background: "linear-gradient(135deg,#52525B,#18181B)",
    about: "Помогаю небольшим командам настроить стабильные окружения и автоматизировать релизы. Инфраструктура как код, CI/CD, мониторинг и документация — без ненужной сложности.",
    github: "https://github.com", portfolio: "https://example.com", responses: 14, tenure: "10 мес"
  }
];

export const responses = [
  { id: "response-1", taskId: "task-2", status: "Просмотрен", sentAt: "сегодня, 11:42", message: "Привет! Делал похожую интеграцию Stripe с FastAPI. Могу начать завтра и показать готовый webhook уже в первый день." },
  { id: "response-2", taskId: "task-4", status: "Отправлен", sentAt: "сегодня, 09:18", message: "Есть опыт с Next.js и анимациями на Framer Motion. Посмотрю Figma и сегодня пришлю план реализации." },
  { id: "response-3", taskId: "task-6", status: "Закрыта", sentAt: "вчера, 16:05", message: "Могу быстро разобраться в Expo-проекте и исправить авторизацию. Готов обсудить детали." }
];

export const incomingResponses = [
  { id: "incoming-1", name: "Кирилл Павлов", username: "kirill_backend", initials: "КП", message: "Привет! Запускал несколько Mini Apps на React и подключал Telegram Payments. Могу прислать похожий проект и начать на этой неделе.", background: "linear-gradient(135deg,#52525B,#27272A)" },
  { id: "incoming-2", name: "Даша Белова", username: "dasha_frontend", initials: "ДБ", message: "Делала каталог доставки с корзиной и оформлением. Могу взять интерфейс и помочь с интеграцией готового API.", background: "linear-gradient(135deg,#3F3F46,#18181B)" }
];
