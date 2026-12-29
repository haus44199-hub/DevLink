const webApp = window.Telegram?.WebApp;
let backButtonCallback = null;

export function initTelegram() {
  if (!webApp) return;
  webApp.ready();
  webApp.expand();
  webApp.setHeaderColor?.("#09090B");
  webApp.setBackgroundColor?.("#09090B");
}

export function getUser() {
  const user = webApp?.initDataUnsafe?.user;
  if (user) {
    return {
      id: user.id,
      name: [user.first_name, user.last_name].filter(Boolean).join(" "),
      username: user.username ?? "",
      photoUrl: user.photo_url ?? ""
    };
  }
  return { id: 0, name: "Александр Смирнов", username: "", photoUrl: "" };
}

export function getInitData() {
  return webApp?.initData ?? "";
}

export function hasUsername() {
  return Boolean(getUser().username);
}

export function haptic(style = "light") {
  webApp?.HapticFeedback?.impactOccurred(style);
}

export function hapticSuccess() {
  webApp?.HapticFeedback?.notificationOccurred("success");
}

export function setBackButton(visible, callback) {
  const backButton = webApp?.BackButton;
  if (!backButton) return;
  if (backButtonCallback) backButton.offClick?.(backButtonCallback);
  backButtonCallback = null;
  if (visible && callback) {
    backButtonCallback = callback;
    backButton.onClick(callback);
    backButton.show();
  } else {
    backButton.hide();
  }
}

export function openTelegram(username) {
  const cleanUsername = username.replace(/^@/, "");
  if (!cleanUsername) return false;
  const url = `https://t.me/${encodeURIComponent(cleanUsername)}`;
  if (webApp?.openTelegramLink) webApp.openTelegramLink(url);
  else window.open(url, "_blank", "noopener,noreferrer");
  return true;
}
