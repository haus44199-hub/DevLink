import { getInitData, getUser } from "./tg.js";

const hostname = location.hostname.replace(/^\[|\]$/g, "");
const developmentHost = ["localhost", "127.0.0.1", "::1"].includes(hostname);
const configuredApiBase = typeof window.DEVLINK_API_BASE === "string"
  ? window.DEVLINK_API_BASE.trim()
  : "";
export const API_BASE_URL = (configuredApiBase || (
  developmentHost
    ? "http://localhost:3000"
    : "https://devlink-ksp0.onrender.com"
)).replace(/\/+$/, "");
const requestTimeout = 90_000;
const demoMode = developmentHost && new URLSearchParams(location.search).get("demo") === "1";
let localData;

async function getLocalData() {
  if (!localData) {
    const mock = await import("./mock.js");
    localData = {
      tasks: mock.tasks.map((task) => ({ ...task, stack: [...task.stack] })),
      developers: mock.developers.map((developer) => ({ ...developer, stack: [...developer.stack] })),
      responses: mock.responses.map((response) => ({ ...response })),
      incomingResponses: mock.incomingResponses.map((response) => ({ ...response })),
      taskAuthors: new Map()
    };
  }
  return localData;
}

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiRequest(path, options = {}) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), options.timeout ?? requestTimeout);
  try {
    const normalizedPath = path.replace(/^\/+|\/+$/g, "");
    const response = await fetch(new URL(normalizedPath, `${API_BASE_URL}/`), {
      method: options.method ?? "GET",
      headers: {
        "content-type": "application/json",
        "X-Telegram-Init-Data": getInitData(),
        ...options.headers
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal
    });
    const contentType = response.headers.get("content-type") ?? "";
    let payload;
    if (contentType.includes("application/json")) {
      try {
        payload = await response.json();
      } catch (error) {
        if (error instanceof SyntaxError) {
          throw new ApiError("Сервер вернул некорректный ответ.", response.status);
        }
        throw error;
      }
    } else {
      throw new ApiError("Сервер временно недоступен. Попробуйте ещё раз.", response.status);
    }
    if (!response.ok) {
      throw new ApiError(payload?.error || "Не удалось выполнить запрос.", response.status);
    }
    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error?.name === "AbortError") throw new ApiError("Превышено время ожидания ответа сервера.");
    if (error instanceof TypeError) {
      throw new ApiError("Нет соединения с сервером. Проверьте интернет и попробуйте ещё раз.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

function useLocalDemo() {
  return demoMode || (developmentHost && !getInitData() && new URLSearchParams(location.search).get("api") !== "1");
}

function taskMatches(task, filters) {
  if (filters.category && filters.category !== "Все" && task.category !== filters.category) return false;
  if (filters.search && !`${task.title} ${task.description} ${task.stack.join(" ")} ${task.category}`.toLocaleLowerCase("ru").includes(filters.search.toLocaleLowerCase("ru"))) return false;
  if (filters.stack?.length && !filters.stack.every((tag) => task.stack.includes(tag))) return false;
  return true;
}

function mapResponse(response) {
  return {
    ...response,
    status: response.status === "viewed" ? "Просмотрен" : response.status === "sent" ? "Отправлен" : response.status,
    sentAt: response.sentAt ?? (response.created_at ? relativeDate(response.created_at) : "только что")
  };
}

function relativeDate(value) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60_000));
  if (minutes < 1) return "только что";
  if (minutes < 60) return `${minutes} мин. назад`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} ч. назад`;
  return `${Math.floor(minutes / 1440)} дн. назад`;
}

export async function getMe() {
  if (useLocalDemo()) {
    const user = getUser();
    return {
      id: String(user.id || "demo"),
      first_name: user.name,
      firstName: user.name,
      username: user.username || null,
      role_open: localStorage.getItem("devlink-open-for-work") !== "false",
      has_resume: false,
      hasResume: false,
      resume: null
    };
  }
  return apiRequest("/api/me");
}

export async function updateOpenForWork(roleOpen) {
  if (useLocalDemo()) return { role_open: roleOpen };
  return apiRequest("/api/me/status", { method: "PATCH", body: { role_open: roleOpen } });
}

export async function getTasks(filters = {}) {
  if (useLocalDemo()) {
    const { tasks } = await getLocalData();
    return tasks.filter((task) => !task.closed && taskMatches(task, filters));
  }
  const params = new URLSearchParams();
  if (filters.category && filters.category !== "Все") params.set("category", filters.category);
  if (filters.search) params.set("search", filters.search);
  if (filters.stack?.length) params.set("stack", filters.stack.join(","));
  const query = params.size ? `?${params}` : "";
  return apiRequest(`/api/tasks${query}`);
}

export async function getDevelopers() {
  if (useLocalDemo()) {
    const { developers } = await getLocalData();
    return developers.map((developer) => ({ ...developer, stack: [...developer.stack] }));
  }
  return apiRequest("/api/developers");
}

export async function getTask(id) {
  if (useLocalDemo()) {
    const { tasks } = await getLocalData();
    return tasks.find((task) => task.id === id) ?? null;
  }
  return apiRequest(`/api/tasks/${encodeURIComponent(id)}`);
}

export async function getDeveloper(id) {
  if (useLocalDemo()) {
    const { developers } = await getLocalData();
    return developers.find((developer) => developer.id === id) ?? null;
  }
  return apiRequest(`/api/developers/${encodeURIComponent(id)}`);
}

export async function getActivity() {
  if (!useLocalDemo()) return apiRequest("/api/me/activity");
  const { tasks, responses, incomingResponses, taskAuthors } = await getLocalData();
  const myTasks = tasks.slice(0, 2);
  const authoredTasks = tasks.filter((task) => taskAuthors.has(task.id));
  return {
    responses: responses.map((response) => ({
      ...mapResponse(response),
      taskTitle: tasks.find((task) => task.id === response.taskId)?.title ?? "Задача"
    })),
    tasks: [...myTasks, ...authoredTasks].filter((task, index, all) => all.findIndex((item) => item.id === task.id) === index).map((task) => ({
      ...task,
      responses: incomingResponses.map((response) => ({ ...response }))
    }))
  };
}

export async function getResponses() {
  return (await getActivity()).responses;
}

export async function getIncomingResponses() {
  return (await getActivity()).tasks.flatMap((task) => task.responses);
}

export async function createTask(input) {
  if (!useLocalDemo()) {
    return apiRequest("/api/tasks", {
      method: "POST",
      body: {
        title: input.title,
        description: input.description,
        budget: input.budget,
        deadline: input.deadline,
        category: input.category,
        stack: input.stack
      }
    });
  }
  const { tasks, taskAuthors } = await getLocalData();
  const task = {
    ...input,
    id: `task-${Date.now()}`,
    created: "только что",
    responses: 0,
    status: "open",
    closed: false,
    client: input.client ?? "Вы",
    clientUsername: input.clientUsername ?? "",
    clientInitials: input.clientInitials ?? "В",
    clientMeta: input.clientUsername
      ? "Только что на DevLink"
      : "У заказчика не указан @username в Telegram",
    stack: [...input.stack]
  };
  tasks.unshift(task);
  taskAuthors.set(task.id, "demo");
  return task;
}

export async function createResume(input) {
  if (!useLocalDemo()) {
    const portfolioLinks = [
      input.github && { label: "GitHub", url: input.github },
      input.portfolio && { label: "Портфолио", url: input.portfolio }
    ].filter(Boolean);
    return apiRequest("/api/me/resume", {
      method: "PUT",
      body: {
        title: input.role,
        bio: input.bio,
        rate: input.rate,
        stack: input.stack,
        portfolio_links: portfolioLinks
      }
    });
  }
  const { developers } = await getLocalData();
  const developer = {
    ...input,
    id: `dev-${Date.now()}`,
    responses: 0,
    tenure: "только что",
    background: "#27272A",
    stack: [...input.stack],
    about: input.bio,
    portfolio: input.portfolio || "https://github.com",
    github: input.github || "https://github.com"
  };
  developers.unshift(developer);
  return developer;
}

export async function sendResponse(taskId, message) {
  if (!useLocalDemo()) {
    return apiRequest(`/api/tasks/${encodeURIComponent(taskId)}/responses`, {
      method: "POST",
      body: { message }
    });
  }
  const { tasks, responses } = await getLocalData();
  const task = tasks.find((item) => item.id === taskId);
  if (!task) throw new ApiError("Не удалось найти задачу для отклика.", 404);
  const response = {
    id: `response-${Date.now()}`,
    taskId,
    status: "Отправлен",
    sentAt: "только что",
    message,
  };
  responses.unshift(response);
  task.responses += 1;
  return response;
}

export async function closeTask(taskId) {
  if (!useLocalDemo()) {
    return apiRequest(`/api/tasks/${encodeURIComponent(taskId)}/close`, { method: "PATCH" });
  }
  const { tasks } = await getLocalData();
  const task = tasks.find((item) => item.id === taskId);
  if (!task) throw new ApiError("Не удалось найти задачу.", 404);
  task.closed = true;
  task.status = "closed";
  return task;
}
