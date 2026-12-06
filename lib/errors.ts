// Ошибки базы и входа — на языке интерфейса: что случилось и что делать дальше.
// Сырые тексты (violates…, duplicate key, PGRST…) пользователю не показываем.
export interface FriendlyError {
  title: string;
  hint: string;
}

export interface DbErrorLike {
  code?: string;
  message?: string;
  details?: string | null;
}

const NETWORK: FriendlyError = {
  title: "Не получилось связаться с сервером",
  hint: "Проверь интернет и попробуй ещё раз через минуту.",
};

export function friendlyDbError(error: DbErrorLike | null | undefined): FriendlyError {
  if (!error) return NETWORK;
  const message = error.message ?? "";
  if (message.startsWith("HOUMI_PAST")) {
    return { title: "Это время уже прошло", hint: "Выбери время позже, чем сейчас." };
  }
  if (message.startsWith("HOUMI_CLOSED")) {
    const hours = error.details ? `Он работает ${error.details}. ` : "";
    return {
      title: "Спот в это время закрыт",
      hint: `${hours}Выбери время, когда он открыт.`,
    };
  }
  if (message.startsWith("HOUMI_DAY_LIMIT")) {
    return {
      title: "На этот день уже три плана",
      hint: "Хоуми бережёт силы: перенеси или отмени один из планов этого дня.",
    };
  }
  if (message.startsWith("HOUMI_SAME_SPOT")) {
    const at = error.details ? ` в ${error.details}` : "";
    return {
      title: "Этот спот уже в планах на этот день",
      hint: `Ты уже идёшь туда${at}. Выбери другой день или перенеси тот план.`,
    };
  }
  if (message.startsWith("HOUMI_NO_SPOT")) {
    return { title: "Такого спота больше нет", hint: "Вернись на главную и выбери другой." };
  }
  switch (error.code) {
    case "23503":
      return {
        title: "Спот нельзя удалить — на него есть планы",
        hint: "Пока новички собираются туда, спот можно только изменить.",
      };
    case "23505":
      return { title: "Такая запись уже есть", hint: "Проверь список — возможно, она уже добавлена." };
    case "23514":
    case "22P02":
    case "22007":
    case "22008":
      return { title: "Данные не прошли проверку", hint: "Проверь поля формы и попробуй ещё раз." };
    case "42501":
    case "P0001":
      return {
        title: "Нет прав на это действие",
        hint: "Это может сделать только владелец записи или куратор района.",
      };
    case "PGRST116":
      return { title: "Запись не найдена", hint: "Возможно, её уже удалили. Обнови страницу." };
    default:
      return NETWORK;
  }
}

export interface AuthErrorLike {
  code?: string;
  message?: string;
  status?: number;
}

export function friendlyAuthError(error: AuthErrorLike | null | undefined): FriendlyError {
  switch (error?.code) {
    case "invalid_credentials":
      return { title: "Неверная почта или пароль", hint: "Проверь раскладку и попробуй ещё раз." };
    case "email_not_confirmed":
      return { title: "Почта не подтверждена", hint: "Открой письмо от Хоуми и перейди по ссылке." };
    case "user_already_exists":
    case "email_exists":
      return { title: "Такая почта уже зарегистрирована", hint: "Войди с ней на вкладке «Войти»." };
    case "weak_password":
      return { title: "Пароль слишком простой", hint: "Нужно не меньше 8 знаков, лучше с цифрами." };
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return { title: "Слишком много попыток", hint: "Подожди пару минут и попробуй снова." };
    default:
      return NETWORK;
  }
}
