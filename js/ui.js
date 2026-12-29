import * as api from "./api.js";
import { getUser, haptic, hapticSuccess, initTelegram, openTelegram, setBackButton } from "./tg.js";

const $ = (selector, root = document) => root.querySelector(selector);
const view = $("#app-view");
const header = $("#app-header");
const tabBar = $("#tab-bar");
const overlayRoot = $("#overlay-root");
const toastRoot = $("#toast-root");
const categories = ["Все", "Mini Apps", "Бэкенд", "Приложения", "Сайты", "Боты", "Аудит"];
const developerCategories = ["Все", "Backend", "Mobile", "Frontend", "Full-stack", "DevOps"];
const popularSkills = ["TypeScript", "React", "Python", "Node.js", "Telegram API", "PostgreSQL", "Flutter", "Docker", "Next.js", "aiogram"];
const tabs = [
  { id: "tasks", label: "Задачи", icon: "briefcase" },
  { id: "developers", label: "Кодеры", icon: "code" },
  { id: "create", label: "Создать", icon: "plus", create: true },
  { id: "activity", label: "Отклики", icon: "inbox" },
  { id: "profile", label: "Профиль", icon: "user" }
];
const icons = {
  search: '<circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path>',
  filter: '<path d="M4 7h16M7 12h10m-7 5h4"></path>',
  briefcase: '<rect x="3" y="7" width="18" height="14" rx="2"></rect><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18m-11 0v2h4v-2"></path>',
  code: '<path d="m8 17-5-5 5-5m8 0 5 5-5 5m-3-12-2 14"></path>',
  plus: '<path d="M12 5v14m-7-7h14"></path>',
  inbox: '<path d="M4 4h16v16H4z"></path><path d="M4 13h4l2 3h4l2-3h4"></path>',
  user: '<circle cx="12" cy="8" r="4"></circle><path d="M5 21v-2a7 7 0 0 1 14 0v2"></path>',
  bookmark: '<path d="M6 4h12v17l-6-4-6 4z"></path>',
  message: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"></path>',
  arrow: '<path d="M7 17 17 7M7 7h10v10"></path>',
  back: '<path d="m15 18-6-6 6-6M9 12h12"></path>',
  share: '<circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><path d="m8.6 10.5 6.8-4m-6.8 9 6.8 4"></path>',
  close: '<path d="m18 6-12 12M6 6l12 12"></path>',
  github: '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.9a3.4 3.4 0 0 0-.9-2.7c3-.3 6.2-1.5 6.2-6.7a5.2 5.2 0 0 0-1.4-3.6 4.8 4.8 0 0 0-.1-3.6s-1.2-.4-4 1.5a13.8 13.8 0 0 0-7.2 0C5.8 1.1 4.6 1.5 4.6 1.5a4.8 4.8 0 0 0-.1 3.6A5.2 5.2 0 0 0 3.1 8.7c0 5.2 3.2 6.4 6.2 6.7a3.4 3.4 0 0 0-.9 2.7V22"></path>',
  globe: '<circle cx="12" cy="12" r="10"></circle><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>',
  bookmarkFill: '<path d="M6 4h12v17l-6-4-6 4z" fill="currentColor"></path>',
  edit: '<path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"></path>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"></path><path d="M22 2 11 13"></path>',
  shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11"></path><path d="m9 12 2 2 4-4"></path>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7"></path><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7"></path>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4"></path>'
};

function icon(name, extra = "") {
  return `<svg ${extra} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] ?? icons.code}</svg>`;
}

function linkify(text) {
  return escapeHTML(text).replace(/https?:\/\/[^\s<]+/g, (url) => {
    const href = safeUrl(url.replace(/[.,!?)]*$/, ""));
    return `<a href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer">${escapeHTML(url)}</a>`;
  });
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function responseCount(count) {
  const remainder = count % 10;
  const lastTwo = count % 100;
  if (lastTwo >= 11 && lastTwo <= 14) return `${count} откликов`;
  if (remainder === 1) return `${count} отклик`;
  if (remainder >= 2 && remainder <= 4) return `${count} отклика`;
  return `${count} откликов`;
}

function taskCount(count) {
  const remainder = count % 10;
  const lastTwo = count % 100;
  if (lastTwo >= 11 && lastTwo <= 14) return `${count} задач`;
  if (remainder === 1) return `${count} задача`;
  if (remainder >= 2 && remainder <= 4) return `${count} задачи`;
  return `${count} задач`;
}

function safeUrl(url) {
  try {
    const parsed = new URL(url);
    return ["https:", "http:"].includes(parsed.protocol) ? parsed.href : "#";
  } catch {
    return "#";
  }
}

function readSet(key) {
  const value = JSON.parse(localStorage.getItem(key) ?? "[]");
  return new Set(Array.isArray(value) ? value : []);
}

const state = {
  screen: "tasks", detailType: "", detailId: "", history: [], taskCategory: "Все",
  developerCategory: "Все", search: "", createMode: "task",
  activityMode: "responses", expandedTask: "", filterStacks: new Set(),
  budgetMin: "", budgetMax: "", bookmarked: readSet("devlink-bookmarks"),
  openForWork: localStorage.getItem("devlink-open-for-work") !== "false",
  user: getUser(), resume: null, skillSelection: new Set()
};

function showToast(message) {
  toastRoot.innerHTML = `<div class="toast">${escapeHTML(message)}</div>`;
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => { toastRoot.innerHTML = ""; }, 2400);
}

function navigate(screen, detailType = "", detailId = "") {
  state.history.push({ screen: state.screen, detailType: state.detailType, detailId: state.detailId });
  state.screen = screen;
  state.detailType = detailType;
  state.detailId = detailId;
  state.search = "";
  render();
  view.scrollTo({ top: 0, behavior: "smooth" });
}

function goBack() {
  const previous = state.history.pop() ?? { screen: "tasks", detailType: "", detailId: "" };
  state.screen = previous.screen;
  state.detailType = previous.detailType;
  state.detailId = previous.detailId;
  render();
}

function renderHeader() {
  const isDetail = ["task-detail", "developer-detail"].includes(state.screen);
  const showBrowse = ["tasks", "developers"].includes(state.screen);
  const brand = `<a class="brand" href="#" data-action="home" aria-label="DevLink — главная"><img class="brand-logo" src="./resource/logo/logo.png" alt="" /><span class="brand-name">DevLink</span></a>`;
  const actions = `<div class="header-actions"><button class="icon-button" type="button" data-action="search" aria-label="Поиск">${icon("search")}</button><button class="icon-button" type="button" data-action="filters" aria-label="Фильтры">${icon("filter")}${state.filterStacks.size || state.budgetMin || state.budgetMax ? '<i class="filter-dot"></i>' : ""}</button></div>`;
  const rightSlot = showBrowse
    ? actions
    : isDetail
      ? `<button class="icon-button" type="button" data-action="back" aria-label="Назад">${icon("back")}</button>`
      : '<span class="header-slot" aria-hidden="true"></span>';
  header.innerHTML = `<div class="header-row">${brand}${rightSlot}</div>${showBrowse ? `<div class="search-wrap">${icon("search")}<input class="search-input" id="search-field" type="search" placeholder="Поиск по задачам и стеку..." value="${escapeHTML(state.search)}" autocomplete="off" /></div>` : ""}${showBrowse ? renderChips() : ""}`;
  const search = $("#search-field");
  if (search) {
    search.addEventListener("input", () => {
      state.search = search.value;
      void renderContent().catch(handleLoadError);
    });
  }
}

function renderChips() {
  if (state.screen === "tasks") {
    return `<div class="chips">${categories.map((item) => `<button type="button" class="chip ${state.taskCategory === item ? "active" : ""}" data-action="category" data-value="${escapeHTML(item)}">${escapeHTML(item)}</button>`).join("")}</div>`;
  }
  return `<div class="chips">${developerCategories.map((item) => `<button type="button" class="chip ${state.developerCategory === item ? "active" : ""}" data-action="developer-category" data-value="${escapeHTML(item)}">${escapeHTML(item)}</button>`).join("")}</div>`;
}

function renderTabs() {
  tabBar.hidden = ["task-detail", "developer-detail"].includes(state.screen);
  tabBar.innerHTML = tabs.map((tab) => {
    const active = state.screen === tab.id || (tab.id === "create" && state.screen === "create");
    return `<button class="tab-item ${active ? "active" : ""} ${tab.create ? "create-tab" : ""}" type="button" data-tab="${tab.id}" aria-current="${active ? "page" : "false"}"><span class="tab-icon">${icon(tab.icon)}</span><span>${tab.label}</span></button>`;
  }).join("");
}

function taskCard(task) {
  const saved = state.bookmarked.has(task.id);
  return `<article class="task-card" data-action="open-task" data-id="${escapeHTML(task.id)}" tabindex="0" role="button" aria-label="Открыть задачу: ${escapeHTML(task.title)}">
    <div class="card-top"><span class="budget">${escapeHTML(task.budget)}</span><span class="deadline">${escapeHTML(task.deadline)}</span></div>
    <h2 class="task-title">${escapeHTML(task.title)}</h2>
    <div class="tag-row">${task.stack.slice(0, 4).map((item) => `<span class="tag">${escapeHTML(item)}</span>`).join("")}</div>
    <div class="card-footer"><div class="footer-meta"><span>${escapeHTML(task.created)}</span><span>${icon("message")} ${responseCount(task.responses)}</span></div><button class="bookmark-button ${saved ? "saved" : ""}" type="button" data-action="bookmark" data-id="${escapeHTML(task.id)}" aria-label="${saved ? "Убрать из закладок" : "Сохранить задачу"}">${icon(saved ? "bookmarkFill" : "bookmark")}</button></div>
  </article>`;
}

async function renderTasks() {
  let tasks = await api.getTasks({
    category: state.screen === "tasks" ? state.taskCategory : "",
    search: state.search,
    stack: [...state.filterStacks]
  });
  if (state.screen === "tasks") tasks = tasks.filter((task) => !task.closed);
  if (state.screen === "saved") tasks = tasks.filter((task) => state.bookmarked.has(task.id));
  if (state.taskCategory !== "Все" && state.screen !== "saved") tasks = tasks.filter((task) => task.category === state.taskCategory);
  const query = state.search.trim().toLocaleLowerCase("ru");
  if (query) tasks = tasks.filter((task) => `${task.title} ${task.stack.join(" ")} ${task.category}`.toLocaleLowerCase("ru").includes(query));
  if (state.filterStacks.size) tasks = tasks.filter((task) => [...state.filterStacks].every((stack) => task.stack.includes(stack)));
  if (state.budgetMin) tasks = tasks.filter((task) => task.minBudget >= Number(state.budgetMin));
  if (state.budgetMax) tasks = tasks.filter((task) => task.minBudget <= Number(state.budgetMax));
  if (state.screen === "saved") {
    view.innerHTML = `<div class="screen-title-row"><div><span class="eyebrow">Ваша коллекция</span><h1 class="screen-title" style="margin-top:7px">Сохранённые задачи</h1></div><span class="results-count">${taskCount(tasks.length)}</span></div>${tasks.length ? `<div class="task-list">${tasks.map(taskCard).join("")}</div>` : emptyState("bookmark", "Пока нет закладок", "Сохраняйте интересные задачи, и они появятся здесь.")}`;
    return;
  }
  view.innerHTML = tasks.length ? `<div class="task-list">${tasks.map(taskCard).join("")}</div>` : emptyState("search", "Ничего не найдено", "Попробуйте изменить категорию или запрос.");
}

async function renderDevelopers() {
  let developers = await api.getDevelopers();
  if (state.developerCategory !== "Все") developers = developers.filter((developer) => developer.category === state.developerCategory);
  const query = state.search.trim().toLocaleLowerCase("ru");
  if (query) developers = developers.filter((developer) => `${developer.name} ${developer.role} ${developer.stack.join(" ")}`.toLocaleLowerCase("ru").includes(query));
  view.innerHTML = `<div class="compact-heading"><h1>Разработчики</h1><span class="results-count">${developers.length} профилей</span></div><div class="developer-list">${developers.map((developer) => `<article class="developer-card" data-action="open-developer" data-id="${escapeHTML(developer.id)}" tabindex="0" role="button"><div class="developer-head"><div class="avatar-wrap"><div class="avatar" style="--avatar-bg:${developer.background}">${escapeHTML(developer.initials)}</div><i class="online-dot"></i></div><div class="developer-info"><h2 class="developer-name">${escapeHTML(developer.name)}</h2><div class="developer-role">${escapeHTML(developer.role)}</div><span class="work-badge developer-status">Open for work</span></div><span class="rate">${escapeHTML(developer.rate)}</span></div><p class="developer-bio">${escapeHTML(developer.bio)}</p><div class="developer-bottom"><div class="tag-row">${developer.stack.slice(0,5).map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`).join("")}</div><a class="external-link" href="${safeUrl(developer.portfolio || developer.github)}" target="_blank" rel="noopener noreferrer" aria-label="Открыть портфолио ${escapeHTML(developer.name)}">${icon("arrow")}</a></div></article>`).join("")}</div>`;
  if (!developers.length) view.innerHTML += emptyState("search", "Не нашли совпадений", "Попробуйте другую специализацию или запрос.");
}

function emptyState(iconName, title, subtitle) {
  return `<div class="empty-state"><div class="empty-icon">${icon(iconName)}</div><strong>${escapeHTML(title)}</strong><br>${escapeHTML(subtitle)}</div>`;
}

async function renderTaskDetail() {
  const task = await api.getTask(state.detailId);
  if (!task) { goBack(); return; }
  const clientName = task.clientUsername
    ? `<button type="button" class="client-username" data-action="contact" data-username="${escapeHTML(task.clientUsername)}">@${escapeHTML(task.clientUsername)} · подтверждён</button>`
    : '<span class="client-username missing">@username не указан</span>';
  view.innerHTML = `${state.user.username ? "" : `<div class="warning-banner">Укажите @username в Telegram, чтобы заказчик мог ответить на отклик.</div>`}<div><span class="detail-category">${escapeHTML(task.category)}</span><h1 class="detail-title">${escapeHTML(task.title)}</h1></div><div class="stats-grid"><div class="stat-card"><span class="stat-label">Бюджет</span><span class="stat-value green">${escapeHTML(task.budget)}</span></div><div class="stat-card"><span class="stat-label">Срок</span><span class="stat-value">${escapeHTML(task.deadline)}</span></div><div class="stat-card"><span class="stat-label">Категория</span><span class="stat-value">${escapeHTML(task.category)}</span></div></div><section class="section"><div class="section-heading"><h2>Заказчик</h2></div><div class="client-card"><div class="avatar">${escapeHTML(task.clientInitials)}</div><div><h3 class="client-name">${escapeHTML(task.client)}</h3><div class="client-meta">${clientName}<span class="client-joined">${escapeHTML(task.clientMeta)}</span></div></div></div></section><section class="section"><div class="section-heading"><h2>Описание</h2></div><p class="description">${linkify(task.description)}</p></section><section class="section"><div class="section-heading"><h2>Стек</h2></div><div class="tag-row">${task.stack.map((item) => `<span class="tag">${escapeHTML(item)}</span>`).join("")}</div></section><div class="detail-actions no-tabs"><button class="share-square" type="button" data-action="share-task" aria-label="Поделиться задачей">${icon("share")}</button><button class="primary-button" type="button" data-action="respond" data-id="${escapeHTML(task.id)}" ${state.user.username ? "" : "disabled"}>Откликнуться</button></div>`;
}

async function renderDeveloperDetail() {
  const developer = await api.getDeveloper(state.detailId);
  if (!developer) { goBack(); return; }
  const username = developer.username ? `@${developer.username}` : "username не указан";
  view.innerHTML = `<div class="profile-hero"><div class="avatar avatar-large" style="--avatar-bg:${developer.background}">${escapeHTML(developer.initials)}</div><h1>${escapeHTML(developer.name)}</h1>${developer.username ? `<button class="username-button" type="button" data-action="copy" data-value="${escapeHTML(username)}">${escapeHTML(username)} · копировать</button>` : `<span class="username-button">${escapeHTML(username)}</span>`}<span class="work-badge">Open for work</span></div><div class="metrics-grid"><div class="metric-card"><strong>${developer.stack.length}</strong><span>ТЕХНОЛОГИЙ</span></div><div class="metric-card"><strong>${developer.responses}</strong><span>ОТКЛИКОВ</span></div><div class="metric-card"><strong>${escapeHTML(developer.tenure)}</strong><span>НА ПЛАТФОРМЕ</span></div></div><section class="section"><div class="section-heading"><h2>О себе</h2></div><div class="panel about-panel"><p class="about-copy">${escapeHTML(developer.about)}</p></div></section><section class="section"><div class="section-heading"><h2>Портфолио</h2></div>${developer.github ? `<a class="link-card" href="${safeUrl(developer.github)}" target="_blank" rel="noopener noreferrer"><span class="link-icon">${icon("github")}</span><span class="link-label">GitHub</span><span class="link-arrow">↗</span></a>` : ""}${developer.portfolio ? `<a class="link-card" href="${safeUrl(developer.portfolio)}" target="_blank" rel="noopener noreferrer"><span class="link-icon">${icon("globe")}</span><span class="link-label">Портфолио</span><span class="link-arrow">↗</span></a>` : '<p class="muted-note">Ссылки на портфолио пока не добавлены.</p>'}</section><div class="detail-actions no-tabs"><button class="share-square" type="button" data-action="share-profile" data-id="${escapeHTML(developer.id)}" aria-label="Поделиться профилем">${icon("share")}</button><button class="primary-button" type="button" data-action="contact" data-username="${escapeHTML(developer.username ?? "")}" ${developer.username ? "" : "disabled"}>Написать в Telegram</button></div>`;
}

function renderCreate() {
  const taskMode = state.createMode === "task";
  const skills = taskMode ? ["React", "TypeScript", "Python", "Node.js", "Telegram API", "PostgreSQL", "Docker", "Next.js"] : popularSkills;
  view.innerHTML = `<div class="screen-title-row"><div><span class="eyebrow">Быстрый старт</span><h1 class="screen-title" style="margin-top:7px">Создать публикацию</h1><p class="screen-subtitle">Найдите проект или расскажите о себе.</p></div></div><div class="segmented" role="tablist"><button type="button" class="segment-button ${taskMode ? "active" : ""}" data-action="create-mode" data-value="task">Новая задача</button><button type="button" class="segment-button ${!taskMode ? "active" : ""}" data-action="create-mode" data-value="resume">Моё резюме</button></div>${taskMode ? renderTaskForm(skills) : renderResumeForm(skills)}`;
  updateFormButton();
}

function renderSkillPicker(skills) {
  return `<div class="field"><span class="field-label">Технологии</span><div class="skill-picker">${skills.map((skill) => `<button class="chip ${state.skillSelection.has(skill) ? "active" : ""}" type="button" data-action="skill" data-value="${escapeHTML(skill)}">${escapeHTML(skill)}</button>`).join("")}</div></div>`;
}

function renderTaskForm(skills) {
  return `<form class="form-stack" id="publish-form" data-form="task">${state.user.username ? "" : `<div class="warning-banner">Добавьте @username в Telegram, чтобы заказчики могли связаться с вами, затем опубликуйте задачу.</div>`}<div class="field"><label for="task-title">Название задачи *</label><input class="input" id="task-title" name="title" required maxlength="100" placeholder="Например, разработать Telegram Mini App" /></div><div class="field"><label for="task-description">Описание *</label><textarea class="textarea" id="task-description" name="description" required maxlength="1200" placeholder="Что нужно сделать, какой опыт важен и что уже готово?"></textarea></div><div class="stacked-fields"><div class="field"><label for="task-budget">Бюджет *</label><input class="input" id="task-budget" name="budget" required placeholder="$300 или Договорная" /></div><div class="field"><label for="task-deadline">Срок *</label><input class="input" id="task-deadline" name="deadline" required placeholder="до 5 дней" /></div></div><div class="field"><label for="task-category">Категория</label><select class="select" id="task-category" name="category">${categories.slice(1).map((category) => `<option>${escapeHTML(category)}</option>`).join("")}</select></div>${renderSkillPicker(skills)}<button class="primary-button form-submit" type="submit" disabled>Опубликовать задачу</button><p class="form-hint">Публикация бесплатная. Общение с разработчиками — напрямую в Telegram.</p></form>`;
}

function renderResumeForm(skills) {
  const resume = state.resume;
  const portfolioLinks = resume?.portfolioLinks ?? [];
  const github = portfolioLinks.find((link) => link.label?.toLowerCase() === "github")?.url ?? "";
  const portfolio = portfolioLinks.find((link) => link.label?.toLowerCase() !== "github")?.url ?? "";
  return `<form class="form-stack" id="publish-form" data-form="resume"><div class="field"><label for="resume-role">Специализация *</label><input class="input" id="resume-role" name="role" required maxlength="100" value="${escapeHTML(resume?.title ?? "")}" placeholder="Например, Full-stack Developer" /></div><div class="field"><label for="resume-bio">О себе *</label><textarea class="textarea" id="resume-bio" name="bio" required maxlength="2000" placeholder="Расскажите о своём опыте, специализации и проектах">${escapeHTML(resume?.bio ?? "")}</textarea></div><div class="stacked-fields"><div class="field"><label for="resume-rate">Ставка</label><input class="input" id="resume-rate" name="rate" value="${escapeHTML(resume?.rate ?? "")}" placeholder="$20/ч" /></div><div class="field"><label for="resume-github">GitHub</label><input class="input" id="resume-github" name="github" type="url" value="${escapeHTML(github)}" placeholder="https://github.com/..." /></div></div><div class="field"><label for="resume-portfolio">Портфолио</label><input class="input" id="resume-portfolio" name="portfolio" type="url" value="${escapeHTML(portfolio)}" placeholder="https://..." /></div>${renderSkillPicker(skills)}<button class="primary-button form-submit" type="submit" disabled>Опубликовать резюме</button><p class="form-hint">Ваше резюме можно обновлять. Контакты в Telegram будут видны заказчикам.</p></form>`;
}

async function renderActivity() {
  const activity = await api.getActivity();
  if (state.activityMode === "responses") {
    const responses = activity.responses;
    view.innerHTML = `<div class="screen-title-row"><div><span class="eyebrow">Всё по делу</span><h1 class="screen-title" style="margin-top:7px">Моя активность</h1></div></div><div class="segmented"><button class="segment-button active" type="button" data-action="activity-mode" data-value="responses">Мои отклики</button><button class="segment-button" type="button" data-action="activity-mode" data-value="tasks">Мои задачи</button></div><div class="activity-list" style="margin-top:15px">${responses.map((response) => `<article class="activity-card"><div class="activity-row"><div class="activity-main"><h2 class="activity-title">${escapeHTML(response.taskTitle ?? "Задача")}</h2><div class="activity-meta">${escapeHTML(response.sentAt ?? "Недавно")} · отклик отправлен</div></div><span class="status-badge ${response.status === "Просмотрен" ? "viewed" : response.status === "Закрыта" ? "closed" : ""}">${escapeHTML(response.status)}</span></div><div class="response-preview"><p class="about-copy">${escapeHTML(response.message)}</p></div></article>`).join("") || emptyState("inbox", "Откликов пока нет", "Откликайтесь на интересные задачи — общение начнётся в Telegram.")}</div>`;
    return;
  }
  const myTasks = activity.tasks;
  view.innerHTML = `<div class="screen-title-row"><div><span class="eyebrow">Заказы под контролем</span><h1 class="screen-title" style="margin-top:7px">Моя активность</h1></div></div><div class="segmented"><button class="segment-button" type="button" data-action="activity-mode" data-value="responses">Мои отклики</button><button class="segment-button active" type="button" data-action="activity-mode" data-value="tasks">Мои задачи</button></div><div class="activity-list" style="margin-top:15px">${myTasks.map((task) => `<article class="activity-card ${task.closed ? "closed-task" : ""}"><div class="activity-row"><div class="activity-main"><h2 class="activity-title">${escapeHTML(task.title)}</h2><div class="activity-meta">${escapeHTML(task.created)} · ${responseCount(task.responses)}</div></div>${task.responses.length ? `<span class="new-badge">${task.responses.length} новых</span>` : ""}<button class="activity-expand" type="button" data-action="expand-task" data-id="${escapeHTML(task.id)}" aria-expanded="${state.expandedTask === task.id}">${state.expandedTask === task.id ? "−" : "+"}</button></div>${state.expandedTask === task.id ? `<div class="response-preview">${task.responses.map((response) => `<div class="response-person"><div class="avatar">${escapeHTML(response.initials ?? initials(response.name))}</div><div class="response-text"><strong>${escapeHTML(response.name)}</strong><br>${escapeHTML(response.message)}<div class="response-actions" style="margin-top:9px"><button class="primary-button" type="button" data-action="contact" data-username="${escapeHTML(response.username ?? "")}" ${response.username ? "" : "disabled"}>Открыть чат в Telegram ↗</button></div></div></div>`).join("") || '<p class="muted-note">Откликов пока нет.</p>'}<div class="divider"></div>${task.closed ? '<span class="status-badge closed">Задача закрыта</span>' : `<button class="secondary-button" type="button" data-action="close-task" data-id="${escapeHTML(task.id)}">Закрыть задачу</button>`}</div>` : ""}</article>`).join("") || emptyState("inbox", "Вы ещё не публиковали задачи", "Опубликуйте задачу — отклики появятся здесь.")}</div>`;
}

function renderProfile() {
  const user = state.user;
  const username = user.username ? `@${user.username}` : "Telegram username не задан";
  view.innerHTML = `<div class="screen-title-row"><div><span class="eyebrow">Ваше пространство</span><h1 class="screen-title" style="margin-top:7px">Профиль</h1></div></div><section class="panel"><div class="settings-user"><div class="avatar">${user.photoUrl ? `<img src="${escapeHTML(user.photoUrl)}" alt="" />` : escapeHTML(initials(user.name))}</div><div><h2 class="settings-name">${escapeHTML(user.name)}</h2><div class="settings-username">${escapeHTML(username)}</div></div></div></section>${user.username ? "" : `<div class="warning-banner">У вас не задан @username в Telegram — заказчики и кодеры не смогут вам написать. Добавьте имя пользователя в настройках Telegram.</div>`}<section class="panel settings-toggle"><div class="toggle-row"><div><div class="toggle-label">Ищу заказы</div><div class="toggle-caption">Статус Open for work</div></div><button class="switch" type="button" role="switch" aria-checked="${state.openForWork}" data-action="toggle-work" aria-label="Ищу заказы"></button></div></section><section class="section"><div class="section-heading"><h2>Настройки и ссылки</h2></div><div class="menu-list"><button class="menu-row" type="button" data-action="edit-resume"><span class="menu-icon">${icon("edit")}</span><span class="menu-text">${state.resume ? "Редактировать резюме" : "Создать резюме"}</span><span class="menu-chevron">›</span></button><button class="menu-row" type="button" data-action="saved"><span class="menu-icon">${icon("bookmark")}</span><span class="menu-text">Сохранённые задачи</span><span class="menu-chevron">›</span></button><button class="menu-row" type="button" data-action="share-profile"><span class="menu-icon">${icon("share")}</span><span class="menu-text">Поделиться ссылкой на мой профиль</span><span class="menu-chevron">›</span></button><a class="menu-row" href="https://t.me/devlink_jobs" target="_blank" rel="noopener noreferrer"><span class="menu-icon">${icon("bell")}</span><span class="menu-text">Канал с лентой @devlink_jobs</span><span class="menu-chevron">↗</span></a><button class="menu-row" type="button" data-action="rules"><span class="menu-icon">${icon("shield")}</span><span class="menu-text">Правила и антиспам</span><span class="menu-chevron">›</span></button><a class="menu-row" href="https://t.me/devlink_jobs" target="_blank" rel="noopener noreferrer"><span class="menu-icon">${icon("message")}</span><span class="menu-text">Написать админу</span><span class="menu-chevron">↗</span></a></div></section><p class="muted-note" style="text-align:center;margin:22px 0 0">DevLink · IT-задачи без комиссии и бюрократии</p>`;
}

function initials(name = "") {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase();
}

async function renderContent() {
  switch (state.screen) {
    case "tasks":
    case "saved": return renderTasks();
    case "developers": return renderDevelopers();
    case "task-detail": return renderTaskDetail();
    case "developer-detail": return renderDeveloperDetail();
    case "create": return renderCreate();
    case "activity": return renderActivity();
    case "profile": return renderProfile();
    default: state.screen = "tasks"; return renderTasks();
  }
}

function render() {
  renderHeader();
  renderTabs();
  setBackButton(["task-detail", "developer-detail"].includes(state.screen), goBack);
  return renderContent().catch(handleLoadError);
}

function showMaintenance() {
  overlayRoot.innerHTML = "";
  header.hidden = true;
  tabBar.hidden = true;
  setBackButton(false);
  view.innerHTML = `<section class="maintenance-screen" role="alert"><span class="eyebrow">DevLink</span><h1>Технические работы</h1><p>Сервис временно недоступен. Мы уже разбираемся с проблемой — попробуйте обновить страницу чуть позже.</p><button class="primary-button" type="button" data-action="retry">Повторить</button></section>`;
}

function handleLoadError(error) {
  if (error instanceof api.ApiError && error.status > 0 && error.status < 500) {
    showToast(error.message);
    return;
  }
  showMaintenance();
}

async function loadCurrentUser() {
  const user = await api.getMe();
  state.user = {
    id: String(user.id),
    name: user.first_name ?? user.firstName ?? getUser().name,
    username: user.username ?? "",
    photoUrl: getUser().photoUrl ?? ""
  };
  state.openForWork = Boolean(user.role_open ?? user.roleOpen);
  state.resume = user.resume ?? null;
  localStorage.setItem("devlink-open-for-work", String(state.openForWork));
  state.skillSelection = new Set(state.resume?.stack ?? []);
}

async function retryApp() {
  try {
    await loadCurrentUser();
    header.hidden = false;
    render();
  } catch (error) {
    handleLoadError(error);
  }
}

function openSheet(content) {
  overlayRoot.innerHTML = `<div class="overlay" data-action="dismiss-sheet"><section class="bottom-sheet" role="dialog" aria-modal="true">${content}</section></div>`;
  haptic();
}

async function openResponseSheet(taskId) {
  if (!state.user.username) {
    showToast("Добавьте @username в Telegram, чтобы получать ответы.");
    return;
  }
  const task = await api.getTask(taskId);
  if (!task) { showToast("Не удалось найти задачу."); return; }
  openSheet(`<div class="sheet-handle"></div><div class="sheet-heading"><div><h2>Отклик на задачу</h2><p>${escapeHTML(task.title)}</p></div><button class="sheet-close" type="button" data-action="close-sheet" aria-label="Закрыть">${icon("close")}</button></div><form id="response-form" data-task-id="${escapeHTML(task.id)}"><div class="field"><label for="response-message">Ваше сообщение</label><textarea class="textarea" id="response-message" name="message" required maxlength="2000" placeholder="Коротко опишите опыт, сроки и прикрепите ссылку на похожий проект..."></textarea></div><div class="sheet-actions"><button class="primary-button" type="submit">Отправить отклик</button></div></form>`);
}

function openFiltersSheet() {
  const skills = [...new Set((window.__taskCache ?? []).flatMap((task) => task.stack))];
  openSheet(`<div class="sheet-handle"></div><div class="sheet-heading"><div><h2>Фильтры задач</h2><p>Уточните поиск по технологиям и бюджету.</p></div><button class="sheet-close" type="button" data-action="close-sheet" aria-label="Закрыть">${icon("close")}</button></div><div class="field"><span class="field-label">Технологии</span><div class="skill-picker">${skills.map((skill) => `<button type="button" class="chip ${state.filterStacks.has(skill) ? "active" : ""}" data-action="filter-skill" data-value="${escapeHTML(skill)}">${escapeHTML(skill)}</button>`).join("")}</div></div><div class="field" style="margin-top:20px"><span class="field-label">Бюджет, $</span><div class="budget-filter"><div class="field"><label for="budget-min">От</label><input id="budget-min" class="input" type="number" min="0" placeholder="0" value="${escapeHTML(state.budgetMin)}" /></div><div class="field"><label for="budget-max">До</label><input id="budget-max" class="input" type="number" min="0" placeholder="Без лимита" value="${escapeHTML(state.budgetMax)}" /></div></div></div><div class="sheet-actions"><button class="secondary-button" type="button" data-action="clear-filters">Сбросить</button><button class="primary-button" type="button" data-action="apply-filters">Показать задачи</button></div>`);
}

function updateFormButton() {
  const form = $("#publish-form");
  const button = $(".form-submit", form);
  const required = [...form.querySelectorAll("[required]")];
  button.disabled = !required.every((field) => field.value.trim()) ||
    (form.dataset.form === "task" && !state.user.username);
}

function shareText(text, url) {
  if (navigator.share) {
    navigator.share({ title: "DevLink", text, url }).catch((error) => {
      if (error.name !== "AbortError") showToast("Не удалось открыть меню отправки.");
    });
    return;
  }
  copyText(`${text} ${url}`).then((copied) => showToast(copied ? "Ссылка скопирована" : "Не удалось скопировать ссылку"));
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the browser-compatible copy method.
    }
  }
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  return copied;
}

document.addEventListener("click", async (event) => {
  try {
  const tab = event.target.closest("[data-tab]");
  if (tab) {
    haptic();
    state.history = [];
    state.screen = tab.dataset.tab;
    state.detailType = "";
    state.detailId = "";
    if (state.screen === "activity") state.activityMode = "responses";
    if (state.screen === "create") state.createMode = "task";
    await render();
    return;
  }
  const target = event.target.closest("[data-action]");
  if (!target) return;
  const { action, id, value } = target.dataset;
  if (event.target.closest("a.external-link")) return;
  if (action === "dismiss-sheet" && event.target === target) { overlayRoot.innerHTML = ""; return; }
  if (action === "close-sheet") { overlayRoot.innerHTML = ""; return; }
  if (action === "search") {
    $("#search-field")?.focus({ preventScroll: true });
    return;
  }
  if (action === "retry") { await retryApp(); return; }
  if (action === "filters") { window.__taskCache = await api.getTasks(); openFiltersSheet(); return; }
  if (action === "category") { state.taskCategory = value; renderHeader(); await renderContent(); return; }
  if (action === "developer-category") { state.developerCategory = value; renderHeader(); await renderContent(); return; }
  if (action === "open-task") { navigate("task-detail", "task", id); return; }
  if (action === "open-developer") { navigate("developer-detail", "developer", id); return; }
  if (action === "back") { goBack(); return; }
  if (action === "home") { event.preventDefault(); state.history = []; state.screen = "tasks"; await render(); return; }
  if (action === "bookmark") {
    event.stopPropagation();
    state.bookmarked.has(id) ? state.bookmarked.delete(id) : state.bookmarked.add(id);
    localStorage.setItem("devlink-bookmarks", JSON.stringify([...state.bookmarked]));
    haptic();
    await renderContent();
    return;
  }
  if (action === "respond") { await openResponseSheet(id); return; }
  if (action === "share-task") {
    const task = await api.getTask(state.detailId);
    shareText(task.title, `${location.origin}${location.pathname}?task=${encodeURIComponent(task.id)}`);
    return;
  }
  if (action === "share-profile") { shareText("Мой профиль на DevLink", `${location.origin}${location.pathname}?profile=${encodeURIComponent(state.detailId || "me")}`); return; }
  if (action === "contact") {
    if (!openTelegram(target.dataset.username ?? "")) showToast("У пользователя не указан Telegram username.");
    return;
  }
  if (action === "copy") {
    showToast(await copyText(value) ? "Username скопирован" : "Не удалось скопировать username");
    return;
  }
  if (action === "create-mode") {
    state.createMode = value;
    state.skillSelection = new Set(value === "resume" ? state.resume?.stack ?? [] : []);
    await renderContent();
    return;
  }
  if (action === "skill") {
    state.skillSelection.has(value) ? state.skillSelection.delete(value) : state.skillSelection.add(value);
    target.classList.toggle("active", state.skillSelection.has(value));
    return;
  }
  if (action === "activity-mode") { state.activityMode = value; await renderContent(); return; }
  if (action === "expand-task") { state.expandedTask = state.expandedTask === id ? "" : id; await renderContent(); return; }
  if (action === "close-task") {
    await api.closeTask(id);
    showToast("Задача закрыта");
    await renderContent();
    return;
  }
  if (action === "toggle-work") {
    const nextState = !state.openForWork;
    await api.updateOpenForWork(nextState);
    state.openForWork = nextState;
    localStorage.setItem("devlink-open-for-work", String(nextState));
    haptic();
    await renderContent();
    return;
  }
  if (action === "saved") { navigate("saved"); return; }
  if (action === "edit-resume") { state.screen = "create"; state.createMode = "resume"; state.skillSelection = new Set(state.resume?.stack ?? []); await render(); return; }
  if (action === "rules") {
    openSheet(`<div class="sheet-handle"></div><div class="sheet-heading"><div><h2>Правила DevLink</h2><p>Площадка для честной работы над IT-проектами.</p></div><button class="sheet-close" type="button" data-action="close-sheet">${icon("close")}</button></div><p class="about-copy">Публикуйте только задачи и резюме, связанные с IT. Не отправляйте спам и не запрашивайте предоплату без договорённостей. Обсуждайте условия и оплачивайте работу напрямую — DevLink не берёт комиссию и не выступает посредником.</p><div class="sheet-actions"><button class="primary-button" type="button" data-action="close-sheet">Понятно</button></div>`);
    return;
  }
  if (action === "filter-skill") {
    state.filterStacks.has(value) ? state.filterStacks.delete(value) : state.filterStacks.add(value);
    target.classList.toggle("active", state.filterStacks.has(value));
    return;
  }
  if (action === "clear-filters") {
    state.filterStacks.clear(); state.budgetMin = ""; state.budgetMax = "";
    overlayRoot.innerHTML = ""; renderHeader(); await renderContent(); return;
  }
  if (action === "apply-filters") {
    state.budgetMin = $("#budget-min").value;
    state.budgetMax = $("#budget-max").value;
    overlayRoot.innerHTML = ""; renderHeader(); await renderContent();
  }
  } catch (error) {
    showToast(error instanceof Error ? error.message : "Не удалось выполнить запрос.");
    if (error instanceof api.ApiError && (error.status === 0 || error.status >= 500)) showMaintenance();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (overlayRoot.firstElementChild) overlayRoot.innerHTML = "";
    else if (["task-detail", "developer-detail"].includes(state.screen)) goBack();
  }
  if (event.key === "Enter" && event.target.matches('[role="button"][data-action="open-task"], [role="button"][data-action="open-developer"]')) {
    event.target.click();
  }
});

document.addEventListener("input", (event) => {
  if (event.target.closest("#publish-form")) updateFormButton();
});

document.addEventListener("submit", async (event) => {
  try {
  const form = event.target;
  if (form.id === "response-form") {
    event.preventDefault();
    const data = new FormData(form);
    try {
      await api.sendResponse(form.dataset.taskId, String(data.get("message")).trim());
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Не удалось отправить отклик.");
      return;
    }
    overlayRoot.innerHTML = "";
    hapticSuccess();
    showToast("Отклик отправлен — заказчик увидит его в DevLink");
    if (state.screen === "task-detail") await renderContent();
    return;
  }
  if (form.id !== "publish-form") return;
  event.preventDefault();
  const data = new FormData(form);
  const stack = [...state.skillSelection];
  if (form.dataset.form === "task") {
    if (!state.user.username) {
      showToast("Добавьте @username в Telegram, чтобы опубликовать задачу.");
      return;
    }
    const task = await api.createTask({
      title: String(data.get("title")).trim(),
      description: String(data.get("description")).trim(),
      budget: String(data.get("budget")).trim(),
      minBudget: Number.parseInt(String(data.get("budget")).replace(/[^\d]/g, ""), 10) || 0,
      deadline: String(data.get("deadline")).trim(),
      category: String(data.get("category")),
      client: state.user.name,
      clientUsername: state.user.username,
      clientInitials: initials(state.user.name),
      stack
    });
    state.screen = "task-detail"; state.detailId = task.id; state.detailType = "task"; state.history = [{ screen: "create", detailType: "", detailId: "" }];
    showToast("Задача опубликована");
  } else {
    await api.createResume({
      name: state.user.name,
      username: state.user.username,
      initials: initials(state.user.name),
      role: String(data.get("role")).trim(),
      bio: String(data.get("bio")).trim(),
      rate: String(data.get("rate")).trim() || "Договорная",
      github: String(data.get("github")).trim(),
      portfolio: String(data.get("portfolio") ?? "").trim(),
      stack: [...state.skillSelection],
      category: "Full-stack"
    });
    state.resume = {
      title: String(data.get("role")).trim(),
      bio: String(data.get("bio")).trim(),
      rate: String(data.get("rate")).trim(),
      stack: [...state.skillSelection],
      portfolioLinks: [
        data.get("github") && { label: "GitHub", url: String(data.get("github")).trim() },
        data.get("portfolio") && { label: "Портфолио", url: String(data.get("portfolio")).trim() }
      ].filter(Boolean)
    };
    showToast("Резюме опубликовано");
  }
  hapticSuccess();
  await render();
  } catch (error) {
    showToast(error instanceof Error ? error.message : "Не удалось сохранить данные.");
  }
});

initTelegram();
void loadCurrentUser().then(() => render()).catch(handleLoadError);
