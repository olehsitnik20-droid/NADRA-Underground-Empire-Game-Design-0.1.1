export const tg = window.Telegram?.WebApp;

export function initTelegram() {
  if (tg) {
    tg.ready();
    tg.expand();
  }
}

export function getTelegramUser() {
  return tg?.initDataUnsafe?.user ?? null;
}

export function haptic(type: "light" | "medium" | "heavy" = "light") {
  tg?.HapticFeedback?.impactOccurred(type);
}

export function hapticSuccess() {
  tg?.HapticFeedback?.notificationOccurred("success");
}

export function hapticError() {
  tg?.HapticFeedback?.notificationOccurred("error");
}

export function isTelegramContext() {
  return Boolean(window.Telegram?.WebApp?.initDataUnsafe?.user);
}

export function getMockTelegramUser() {
  return {
    id: 999999999,
    first_name: "Overseer",
    last_name: "Prime",
    username: "nadra_overseer",
    photo_url: undefined,
  };
}
