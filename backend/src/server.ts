import "dotenv/config";
import express, { type ErrorRequestHandler, type Request, type Response } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./db.js";
import { notifyTaskAuthor, startBotPolling } from "./bot.js";
import { validateTelegramInitData, type TelegramUser } from "./telegram-auth.js";

declare global {
  namespace Express {
    interface Request {
      telegramUser?: TelegramUser;
    }
  }
}

type AsyncHandler = (request: Request, response: Response) => Promise<void>;
const app = express();
const configuredPort = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(configuredPort) || configuredPort < 1 || configuredPort > 65_535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}
const port = configuredPort;
const botToken = process.env.BOT_TOKEN ?? "";
const miniAppUrl = process.env.MINI_APP_URL ?? "";
const corsOrigins = new Set<string>();
for (const configuredOrigin of (process.env.CORS_ORIGIN ?? "").split(",")) {
  const origin = configuredOrigin.trim();
  if (!origin) continue;
  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(origin);
  } catch {
    throw new Error(`CORS_ORIGIN contains an invalid URL: ${origin}`);
  }
  if (!["http:", "https:"].includes(parsedOrigin.protocol) || parsedOrigin.origin !== origin) {
    throw new Error(`CORS_ORIGIN entries must be plain http(s) origins without a path: ${origin}`);
  }
  corsOrigins.add(origin);
}
if (botToken) {
  let parsedMiniAppUrl: URL;
  try {
    parsedMiniAppUrl = new URL(miniAppUrl);
  } catch {
    throw new Error("MINI_APP_URL must be an absolute URL when BOT_TOKEN is set.");
  }
  if (!["http:", "https:"].includes(parsedMiniAppUrl.protocol) ||
      (parsedMiniAppUrl.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(parsedMiniAppUrl.hostname))) {
    throw new Error("MINI_APP_URL must use HTTPS except for localhost development.");
  }
}
const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../");
const rateCounters = new Map<string, { day: string; tasks: number; responses: number }>();
let serviceUnavailable = false;

function route(handler: AsyncHandler): express.RequestHandler {
  return (request, response, next) => {
    void handler(request, response).catch(next);
  };
}

function publicError(response: Response, status: number, message: string): void {
  response.status(status).json({ error: message });
}

function initials(firstName: string): string {
  return firstName.trim().slice(0, 2).toLocaleUpperCase("ru");
}

function relativeDate(value: Date | string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60_000));
  if (minutes < 1) return "только что";
  if (minutes < 60) return `${minutes} мин. назад`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ч. назад`;
  return `${Math.floor(hours / 24)} дн. назад`;
}

function userFrom(request: Request): TelegramUser {
  if (!request.telegramUser) throw new Error("Telegram authorization context is missing.");
  return request.telegramUser;
}

function requiredText(value: unknown, field: string, maxLength: number): string {
  if (typeof value !== "string" || value.trim().length === 0 || value.trim().length > maxLength) {
    throw Object.assign(new Error(`Поле «${field}» обязательно (до ${maxLength} символов).`), { status: 400 });
  }
  return value.trim();
}

function stringArray(value: unknown, field: string): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 20 || value.some((item) => typeof item !== "string" || item.length > 40)) {
    throw Object.assign(new Error(`Поле «${field}» должно содержать список коротких строк.`), { status: 400 });
  }
  return [...new Set(value.map((item: string) => item.trim()).filter(Boolean))];
}

function validateUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function rateLimit(userId: string, key: "tasks" | "responses", limit: number): void {
  const day = new Date().toISOString().slice(0, 10);
  const counter = rateCounters.get(userId);
  if (!counter || counter.day !== day) {
    rateCounters.set(userId, { day, tasks: 0, responses: 0 });
  }
  const activeCounter = rateCounters.get(userId)!;
  if (activeCounter[key] >= limit) {
    throw Object.assign(new Error("Достигнут дневной лимит. Попробуйте завтра."), { status: 429 });
  }
  activeCounter[key] += 1;
}

function rollbackRateLimit(userId: string, key: "tasks" | "responses"): void {
  const counter = rateCounters.get(userId);
  if (counter) counter[key] = Math.max(0, counter[key] - 1);
}

function taskFrom(row: Record<string, unknown>) {
  const createdAt = row.created_at as Date | string;
  const firstName = String(row.author_first_name ?? row.first_name ?? "");
  const username = (row.author_username ?? row.username ?? null) as string | null;
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    description: row.description,
    budget: row.budget,
    minBudget: Number.parseInt(String(row.budget).replace(/[^\d]/g, ""), 10) || 0,
    deadline: row.deadline,
    created: relativeDate(createdAt),
    createdAt,
    responses: Number(row.response_count ?? 0),
    stack: row.stack,
    status: row.status,
    closed: row.status === "closed",
    authorId: String(row.author_id),
    client: firstName,
    clientUsername: username ?? "",
    clientInitials: initials(firstName),
    clientMeta: `На DevLink с ${new Date(createdAt).getFullYear()}${username ? " · @username подтверждён" : ""}`
  };
}

function developerFrom(row: Record<string, unknown>) {
  const createdAt = row.created_at as Date | string;
  const links = Array.isArray(row.portfolio_links) ? row.portfolio_links as Array<{ label?: string; url?: string }> : [];
  const firstName = String(row.first_name);
  const tenureMonths = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / (30 * 24 * 60 * 60 * 1000)));
  return {
    id: String(row.user_id),
    name: firstName,
    username: row.username,
    initials: initials(firstName),
    role: row.title,
    rate: row.rate ? `от ${row.rate}` : "Договорная",
    bio: row.bio,
    about: row.bio,
    stack: row.stack,
    category: String(row.title).toLocaleLowerCase("ru").includes("backend") ? "Backend"
      : String(row.title).toLocaleLowerCase("ru").includes("mobile") ? "Mobile"
        : String(row.title).toLocaleLowerCase("ru").includes("devops") ? "DevOps"
          : String(row.title).toLocaleLowerCase("ru").includes("frontend") ? "Frontend" : "Full-stack",
    github: links.find((item) => item.label?.toLocaleLowerCase() === "github")?.url ?? links[0]?.url ?? "",
    portfolio: links.find((item) => item.label?.toLocaleLowerCase() !== "github")?.url ?? links[0]?.url ?? "",
    responses: Number(row.response_count ?? 0),
    tenure: tenureMonths < 1 ? "меньше месяца" : tenureMonths < 12 ? `${tenureMonths} мес.` : `${Math.floor(tenureMonths / 12)} г.`,
    openForWork: Boolean(row.role_open)
  };
}

app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));

app.use("/api", (request, response, next) => {
  const origin = request.get("Origin");
  if (origin && corsOrigins.has(origin)) {
    response.setHeader("Access-Control-Allow-Origin", origin);
    response.setHeader("Vary", "Origin");
  } else if (origin && corsOrigins.size > 0) {
    publicError(response, 403, "Этот origin не разрешён.");
    return;
  }
  if (request.method === "OPTIONS") {
    response.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, PUT, OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Telegram-Init-Data");
    response.sendStatus(204);
    return;
  }
  next();
});

app.get("/api/health", route(async (_request, response) => {
  if (serviceUnavailable) {
    publicError(response, 503, "Сервер временно недоступен.");
    return;
  }
  try {
    await pool.query("SELECT 1");
    response.json({ status: "ok" });
  } catch (error) {
    console.error("Health check failed:", error);
    publicError(response, 503, "База данных временно недоступна.");
  }
}));

app.use("/api", (request, response, next) => {
  if (serviceUnavailable) {
    publicError(response, 503, "Сервер временно недоступен.");
    return;
  }
  if (!botToken) {
    publicError(response, 503, "Telegram авторизация не настроена.");
    return;
  }
  const initData = request.get("X-Telegram-Init-Data");
  if (!initData) {
    publicError(response, 401, "Откройте приложение через Telegram.");
    return;
  }
  try {
    const telegramUser = validateTelegramInitData(initData, botToken);
    request.telegramUser = telegramUser;
    void pool.query(
      `INSERT INTO users (telegram_id, username, first_name)
       VALUES ($1, $2, $3)
       ON CONFLICT (telegram_id) DO UPDATE
       SET username = EXCLUDED.username, first_name = EXCLUDED.first_name`,
      [telegramUser.id, telegramUser.username, telegramUser.first_name]
    ).then(() => next()).catch(next);
  } catch (error) {
    console.warn("Rejected Telegram initData:", error instanceof Error ? error.message : error);
    publicError(response, 401, "Не удалось проверить авторизацию Telegram. Перезапустите приложение.");
  }
});

app.get("/api/me", route(async (request, response) => {
  const user = userFrom(request);
  const result = await pool.query(
    `SELECT u.telegram_id, u.username, u.first_name, u.role_open, u.created_at,
            EXISTS (SELECT 1 FROM resumes r WHERE r.user_id = u.telegram_id) AS has_resume,
            r.title, r.bio, r.rate, r.stack, r.portfolio_links
     FROM users u LEFT JOIN resumes r ON r.user_id = u.telegram_id
     WHERE u.telegram_id = $1`,
    [user.id]
  );
  const row = result.rows[0];
  if (!row) throw new Error("Authenticated user was not persisted.");
  response.json({
    id: String(row.telegram_id),
    username: row.username,
    first_name: row.first_name,
    firstName: row.first_name,
    role_open: row.role_open,
    roleOpen: row.role_open,
    created_at: row.created_at,
    has_resume: row.has_resume,
    hasResume: row.has_resume,
    resume: row.title ? {
      title: row.title,
      bio: row.bio,
      rate: row.rate,
      stack: row.stack,
      portfolioLinks: row.portfolio_links
    } : null
  });
}));

app.patch("/api/me/status", route(async (request, response) => {
  const user = userFrom(request);
  if (typeof request.body?.role_open !== "boolean") {
    publicError(response, 400, "role_open должен быть логическим значением.");
    return;
  }
  const result = await pool.query(
    "UPDATE users SET role_open = $2 WHERE telegram_id = $1 RETURNING role_open",
    [user.id, request.body.role_open]
  );
  response.json({ role_open: result.rows[0].role_open });
}));

app.put("/api/me/resume", route(async (request, response) => {
  const user = userFrom(request);
  const title = requiredText(request.body?.title, "специализация", 100);
  const bio = requiredText(request.body?.bio, "описание", 2000);
  const rate = typeof request.body?.rate === "string" ? request.body.rate.trim().slice(0, 100) : "";
  const stack = stringArray(request.body?.stack, "стек");
  const portfolioLinks = Array.isArray(request.body?.portfolio_links) ? request.body.portfolio_links : [];
  if (portfolioLinks.length > 10 || portfolioLinks.some((item: unknown) =>
    !item || typeof item !== "object" || !("url" in item) || typeof item.url !== "string" ||
    !/^https?:\/\//i.test(item.url) || ("label" in item && typeof item.label !== "string")
  )) {
    publicError(response, 400, "Ссылки портфолио должны содержать корректные http(s) URL.");
    return;
  }
  const result = await pool.query(
    `INSERT INTO resumes (user_id, title, bio, rate, stack, portfolio_links, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, NOW())
     ON CONFLICT (user_id) DO UPDATE
     SET title = EXCLUDED.title, bio = EXCLUDED.bio, rate = EXCLUDED.rate,
         stack = EXCLUDED.stack, portfolio_links = EXCLUDED.portfolio_links, updated_at = NOW()
     RETURNING id, user_id, title, bio, rate, stack, portfolio_links, updated_at`,
    [user.id, title, bio, rate, stack, JSON.stringify(portfolioLinks)]
  );
  response.json(result.rows[0]);
}));

app.get("/api/tasks", route(async (request, response) => {
  const clauses = ["t.status = 'open'"];
  const values: unknown[] = [];
  const addValue = (value: unknown) => { values.push(value); return `$${values.length}`; };
  if (typeof request.query.category === "string" && request.query.category !== "Все") {
    clauses.push(`t.category = ${addValue(request.query.category)}`);
  }
  if (typeof request.query.search === "string" && request.query.search.trim()) {
    const search = addValue(`%${request.query.search.trim()}%`);
    clauses.push(`(t.title ILIKE ${search} OR t.description ILIKE ${search} OR array_to_string(t.stack, ' ') ILIKE ${search})`);
  }
  const stack = typeof request.query.stack === "string"
    ? request.query.stack.split(",").map((item) => item.trim()).filter(Boolean)
    : [];
  if (stack.length) clauses.push(`t.stack @> ${addValue(stack)}::text[]`);
  const result = await pool.query(
    `SELECT t.*, u.first_name AS author_first_name, u.username AS author_username,
            COUNT(r.id)::int AS response_count
     FROM tasks t JOIN users u ON u.telegram_id = t.author_id
     LEFT JOIN responses r ON r.task_id = t.id
     WHERE ${clauses.join(" AND ")}
     GROUP BY t.id, u.telegram_id
     ORDER BY t.created_at DESC`,
    values
  );
  response.json(result.rows.map(taskFrom));
}));

app.get("/api/tasks/:id", route(async (request, response) => {
  const taskId = request.params.id;
  if (typeof taskId !== "string" || !validateUuid(taskId)) { publicError(response, 400, "Некорректный ID задачи."); return; }
  const result = await pool.query(
    `SELECT t.*, u.first_name AS author_first_name, u.username AS author_username,
            COUNT(r.id)::int AS response_count
     FROM tasks t JOIN users u ON u.telegram_id = t.author_id
     LEFT JOIN responses r ON r.task_id = t.id
     WHERE t.id = $1
     GROUP BY t.id, u.telegram_id`,
    [taskId]
  );
  if (!result.rows[0]) { publicError(response, 404, "Задача не найдена."); return; }
  response.json(taskFrom(result.rows[0]));
}));

app.post("/api/tasks", route(async (request, response) => {
  const user = userFrom(request);
  if (!user.username) { publicError(response, 400, "Добавьте @username в Telegram, чтобы заказчики могли с вами связаться."); return; }
  const title = requiredText(request.body?.title, "название", 120);
  const description = requiredText(request.body?.description, "описание", 4000);
  const budget = requiredText(request.body?.budget, "бюджет", 100);
  const deadline = requiredText(request.body?.deadline, "срок", 100);
  const category = requiredText(request.body?.category, "категория", 50);
  const stack = stringArray(request.body?.stack, "стек");
  rateLimit(user.id, "tasks", 3);
  try {
    const result = await pool.query(
      `INSERT INTO tasks (author_id, title, description, budget, deadline, category, stack)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [user.id, title, description, budget, deadline, category, stack]
    );
    response.status(201).json(taskFrom({ ...result.rows[0], author_first_name: user.first_name, author_username: user.username }));
  } catch (error) {
    rollbackRateLimit(user.id, "tasks");
    throw error;
  }
}));

app.patch("/api/tasks/:id/close", route(async (request, response) => {
  const user = userFrom(request);
  const taskId = request.params.id;
  if (typeof taskId !== "string" || !validateUuid(taskId)) { publicError(response, 400, "Некорректный ID задачи."); return; }
  const result = await pool.query(
    "UPDATE tasks SET status = 'closed' WHERE id = $1 AND author_id = $2 AND status = 'open' RETURNING id, status",
    [taskId, user.id]
  );
  if (!result.rows[0]) { publicError(response, 404, "Открытая задача не найдена."); return; }
  response.json(result.rows[0]);
}));

const developerQuery = `
  SELECT u.telegram_id AS user_id, u.username, u.first_name, u.role_open, u.created_at,
         r.title, r.bio, r.rate, r.stack, r.portfolio_links,
         COUNT(DISTINCT resp.id)::int AS response_count
  FROM users u JOIN resumes r ON r.user_id = u.telegram_id
  LEFT JOIN responses resp ON resp.developer_id = u.telegram_id
`;

app.get("/api/developers", route(async (_request, response) => {
  const result = await pool.query(
    `${developerQuery} WHERE u.role_open = TRUE
     GROUP BY u.telegram_id, r.id ORDER BY r.updated_at DESC`
  );
  response.json(result.rows.map(developerFrom));
}));

app.get("/api/developers/:id", route(async (request, response) => {
  const developerId = request.params.id;
  if (typeof developerId !== "string" || !/^\d+$/.test(developerId)) { publicError(response, 400, "Некорректный ID разработчика."); return; }
  const user = userFrom(request);
  const result = await pool.query(
    `${developerQuery} WHERE u.telegram_id = $1 AND (u.role_open = TRUE OR u.telegram_id = $2)
     GROUP BY u.telegram_id, r.id`,
    [developerId, user.id]
  );
  if (!result.rows[0]) { publicError(response, 404, "Профиль разработчика не найден."); return; }
  response.json(developerFrom(result.rows[0]));
}));

app.post("/api/tasks/:id/responses", route(async (request, response) => {
  const user = userFrom(request);
  if (!user.username) { publicError(response, 400, "Добавьте @username в Telegram, чтобы заказчик мог с вами связаться."); return; }
  const taskId = request.params.id;
  if (typeof taskId !== "string" || !validateUuid(taskId)) { publicError(response, 400, "Некорректный ID задачи."); return; }
  const message = requiredText(request.body?.message, "сообщение", 2000);
  rateLimit(user.id, "responses", 10);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const taskResult = await client.query(
      `SELECT t.id, t.author_id, u.telegram_id::text AS author_chat_id
       FROM tasks t JOIN users u ON u.telegram_id = t.author_id
       WHERE t.id = $1 AND t.status = 'open' FOR UPDATE OF t`,
      [taskId]
    );
    const task = taskResult.rows[0];
    if (!task) { await client.query("ROLLBACK"); rollbackRateLimit(user.id, "responses"); publicError(response, 404, "Открытая задача не найдена."); return; }
    if (String(task.author_id) === user.id) {
      await client.query("ROLLBACK"); rollbackRateLimit(user.id, "responses");
      publicError(response, 400, "Нельзя откликнуться на собственную задачу."); return;
    }
    const result = await client.query(
      `INSERT INTO responses (task_id, developer_id, message)
       VALUES ($1, $2, $3)
       ON CONFLICT (task_id, developer_id) DO NOTHING
       RETURNING id, task_id, developer_id, message, status, created_at`,
      [taskId, user.id, message]
    );
    if (!result.rows[0]) {
      await client.query("ROLLBACK"); rollbackRateLimit(user.id, "responses");
      publicError(response, 409, "Вы уже откликались на эту задачу."); return;
    }
    await client.query("COMMIT");
    response.status(201).json(result.rows[0]);
    if (task.author_chat_id !== user.id && botToken && user.username) {
      void notifyTaskAuthor(botToken, task.author_chat_id, message, user.username)
        .catch((error) => console.error("Could not notify task author:", error));
    }
  } catch (error) {
    await client.query("ROLLBACK").catch((rollbackError: unknown) => console.error("Response rollback failed:", rollbackError));
    rollbackRateLimit(user.id, "responses");
    throw error;
  } finally {
    client.release();
  }
}));

app.get("/api/me/activity", route(async (request, response) => {
  const user = userFrom(request);
  const sent = await pool.query(
    `SELECT r.id, r.task_id, r.message, r.status, r.created_at, t.title AS task_title,
            t.budget, t.status AS task_status
     FROM responses r JOIN tasks t ON t.id = r.task_id
     WHERE r.developer_id = $1 ORDER BY r.created_at DESC`,
    [user.id]
  );
  const authored = await pool.query(
    `SELECT t.*, COUNT(r.id)::int AS response_count
     FROM tasks t LEFT JOIN responses r ON r.task_id = t.id
     WHERE t.author_id = $1
     GROUP BY t.id ORDER BY t.created_at DESC`,
    [user.id]
  );
  const taskIds = authored.rows.map((task) => task.id);
  const incoming = taskIds.length
    ? await pool.query(
      `SELECT r.id, r.task_id, r.message, r.status, r.created_at,
              u.telegram_id, u.username, u.first_name, u.role_open,
              res.title, res.bio, res.rate, res.stack, res.portfolio_links,
              0::int AS response_count
       FROM responses r JOIN users u ON u.telegram_id = r.developer_id
       LEFT JOIN resumes res ON res.user_id = u.telegram_id
       WHERE r.task_id = ANY($1::uuid[]) ORDER BY r.created_at DESC`,
      [taskIds]
    )
    : { rows: [] };
  response.json({
    responses: sent.rows.map((row) => ({
      id: row.id,
      taskId: row.task_id,
      taskTitle: row.task_title,
      status: row.status === "viewed" ? "Просмотрен" : row.task_status === "closed" ? "Закрыта" : "Отправлен",
      sentAt: relativeDate(row.created_at),
      message: row.message
    })),
    tasks: authored.rows.map((row) => ({
      ...taskFrom({ ...row, author_first_name: user.first_name, author_username: user.username }),
      responses: incoming.rows.filter((item) => item.task_id === row.id).map((item) => ({
        id: item.id,
        message: item.message,
        username: item.username,
        name: item.first_name,
        initials: initials(item.first_name),
        status: item.status === "viewed" ? "Просмотрен" : "Отправлен"
      }))
    }))
  });
}));

const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  console.error("Unhandled request error:", error);
  const databaseUnavailable = typeof error?.code === "string" &&
    (/^08/.test(error.code) || ["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "57P01"].includes(error.code));
  const status = Number.isInteger(error?.status) ? error.status : databaseUnavailable ? 503 : 500;
  const message = status < 500 ? error.message : "Временная ошибка сервера. Попробуйте ещё раз.";
  if (response.headersSent) return;
  response.status(status).json({ error: message });
};
app.use("/api", (_request, response) => publicError(response, 404, "API-маршрут не найден."));
app.use(errorHandler);
app.use("/backend", (_request, response) => publicError(response, 404, "Ресурс не найден."));
app.use("/node_modules", (_request, response) => publicError(response, 404, "Ресурс не найден."));
app.use(express.static(siteRoot));
app.get("*", (_request, response) => response.sendFile(path.join(siteRoot, "index.html")));

const server = app.listen(port, () => {
  console.info(`DevLink server listening on http://localhost:${port}`);
  if (botToken && miniAppUrl) {
    void startBotPolling(botToken, miniAppUrl);
  } else {
    console.info("Telegram bot polling is disabled; set BOT_TOKEN and MINI_APP_URL to enable it.");
  }
});

function markUnavailable(source: string, error: unknown): void {
  serviceUnavailable = true;
  console.error(`${source}; the API will return HTTP 503 until restart:`, error);
}
process.on("unhandledRejection", (reason) => markUnavailable("Unhandled promise rejection", reason));
process.on("uncaughtException", (error) => markUnavailable("Uncaught exception", error));

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => {
      void pool.end().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}
