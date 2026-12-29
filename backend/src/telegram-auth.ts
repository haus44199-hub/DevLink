import { createHmac, timingSafeEqual } from "node:crypto";

export interface TelegramUser {
  id: string;
  username: string | null;
  first_name: string;
}

export function validateTelegramInitData(initData: string, botToken: string): TelegramUser {
  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash");
  const authDate = Number(params.get("auth_date"));
  const userValue = params.get("user");
  if (!receivedHash || !/^[a-f0-9]{64}$/i.test(receivedHash) || !userValue) {
    throw new Error("Invalid Telegram initData.");
  }
  if (!Number.isInteger(authDate) || Date.now() / 1000 - authDate > 86_400 || authDate > Date.now() / 1000 + 60) {
    throw new Error("Telegram initData has expired.");
  }

  const dataCheckString = [...params.entries()]
    .filter(([key]) => key !== "hash")
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  const secretKey = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expectedHash = createHmac("sha256", secretKey).update(dataCheckString).digest();
  const actualHash = Buffer.from(receivedHash, "hex");
  if (actualHash.length !== expectedHash.length || !timingSafeEqual(actualHash, expectedHash)) {
    throw new Error("Invalid Telegram initData signature.");
  }

  let user: unknown;
  try {
    user = JSON.parse(userValue);
  } catch {
    throw new Error("Invalid Telegram user data.");
  }
  if (!user || typeof user !== "object" || !("id" in user) || !("first_name" in user)) {
    throw new Error("Telegram user data is incomplete.");
  }
  const telegramUser = user as Record<string, unknown>;
  if (
    (typeof telegramUser.id !== "number" && typeof telegramUser.id !== "string") ||
    !/^\d+$/.test(String(telegramUser.id)) ||
    typeof telegramUser.first_name !== "string"
  ) {
    throw new Error("Telegram user data is invalid.");
  }
  return {
    id: String(telegramUser.id),
    username: typeof telegramUser.username === "string" && telegramUser.username.length > 0
      ? telegramUser.username
      : null,
    first_name: telegramUser.first_name
  };
}
