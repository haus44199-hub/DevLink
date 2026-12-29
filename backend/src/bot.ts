import { setTimeout as delay } from "node:timers/promises";

const telegramApi = "https://api.telegram.org";

export async function notifyTaskAuthor(
  botToken: string,
  chatId: string,
  message: string,
  developerUsername: string
): Promise<void> {
  const response = await fetch(`${telegramApi}/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: `Новый отклик на вашу задачу:\n\n${message}`,
      reply_markup: {
        inline_keyboard: [[{
          text: "Написать разработчику",
          url: `https://t.me/${encodeURIComponent(developerUsername)}`
        }]]
      }
    }),
    signal: AbortSignal.timeout(10_000)
  });
  if (!response.ok) {
    throw new Error(`Telegram notification failed (${response.status}): ${await response.text()}`);
  }
}

export async function startBotPolling(botToken: string, webAppUrl: string): Promise<void> {
  let offset = 0;
  console.info("Telegram bot polling started.");
  while (true) {
    try {
      const response = await fetch(`${telegramApi}/bot${botToken}/getUpdates`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ offset, timeout: 25, allowed_updates: ["message"] }),
        signal: AbortSignal.timeout(35_000)
      });
      if (!response.ok) throw new Error(`Telegram polling failed (${response.status}): ${await response.text()}`);
      const payload = await response.json() as {
        ok: boolean;
        result?: Array<{ update_id: number; message?: { chat: { id: number }; text?: string } }>;
      };
      if (!payload.ok) throw new Error("Telegram polling returned an unsuccessful response.");
      for (const update of payload.result ?? []) {
        offset = update.update_id + 1;
        if (!update.message?.text || !/^\/start(?:@\w+)?(?:\s|$)/.test(update.message.text)) continue;
        const sent = await fetch(`${telegramApi}/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            chat_id: update.message.chat.id,
            text: "Добро пожаловать в DevLink — задачи и разработчики без комиссии.",
            reply_markup: {
              inline_keyboard: [[{ text: "Открыть DevLink", web_app: { url: webAppUrl } }]]
            }
          }),
          signal: AbortSignal.timeout(10_000)
        });
        if (!sent.ok) throw new Error(`Telegram /start reply failed (${sent.status}): ${await sent.text()}`);
      }
    } catch (error) {
      console.error("Telegram bot polling error:", error);
      await delay(3_000);
    }
  }
}
