// Моковые данные до подключения базы (КТ-3).
export type PlanStatus = "planned" | "moved" | "cancelled" | "done";
export type SpotArt = "park" | "books" | "market";

export interface Review {
  author: string;
  since: string;
  text: string;
}

export interface SpotPhoto {
  src: string;
  alt: string;
}

export interface Spot {
  id: string;
  name: string;
  category: string;
  tags: string[];
  art: SpotArt;
  // Фото из public/spots. Нет фото — карточка в фирменном градиенте art.
  photo?: SpotPhoto;
  openUntil: string;
  price: string;
  walkMinutes: number;
  features: string[];
  reviews: Review[];
}

export interface Plan {
  id: string;
  spotId: string;
  startsAt: string;
  goingAlone: boolean;
  status: PlanStatus;
}

export interface Neighbour {
  name: string;
  interest: string;
}

export interface CirclePlan {
  id: string;
  author: string;
  title: string;
  when: string;
  circle: string;
  note: string;
}

// «Сегодня» в моках зафиксировано, чтобы экраны и тесты не зависели от даты запуска.
export const MOCK_TODAY = "2026-12-04";

export const currentUser = {
  name: "Лина",
  district: "Петроградская",
  weekInDistrict: 1,
};

export const spots: Spot[] = [
  {
    id: "skver-shevchenko",
    name: "Сквер Шевченко",
    category: "сквер",
    tags: ["тихо", "бесплатно", "7 мин", "открыто до 21:00"],
    art: "park",
    photo: {
      src: "/spots/skver-shevchenko.jpg",
      alt: "Сквер Шевченко: деревья и памятник посреди сквера",
    },
    openUntil: "21:00",
    price: "0 ₽",
    walkMinutes: 7,
    features: ["тихо", "лавочки", "можно с кофе"],
    reviews: [
      {
        author: "Маша",
        since: "2 нед. в районе",
        text: "Утром почти никого, можно читать на лавке",
      },
    ],
  },
  {
    id: "rynok-sytninsky",
    name: "Рынок на Сытнинской",
    category: "рынок",
    tags: ["людно", "до 400 ₽", "5 мин"],
    art: "market",
    photo: {
      src: "/spots/rynok-sytninsky.jpg",
      alt: "Сытнинский рынок: прилавки с овощами под стеклянной крышей",
    },
    openUntil: "20:00",
    price: "до 400 ₽",
    walkMinutes: 5,
    features: ["людно", "еда", "можно одной"],
    reviews: [
      {
        author: "Дима",
        since: "1 мес.",
        text: "По вечерам у входа играют музыканты",
      },
    ],
  },
  {
    id: "chitalnya-na-bolshom",
    name: "Читальня на Большом",
    category: "библиотека",
    tags: ["тихо", "розетки", "7 мин"],
    art: "books",
    photo: {
      src: "/spots/chitalnya-na-bolshom.jpg",
      alt: "Читальня на Большом: зал с книжными полками",
    },
    openUntil: "21:00",
    price: "0 ₽",
    walkMinutes: 7,
    features: ["тихо", "розетки", "wi-fi", "можно надолго"],
    reviews: [
      {
        author: "Маша",
        since: "3 нед. в районе",
        text: "Тихо, розетки у окна, можно до закрытия",
      },
      { author: "Дима", since: "1 мес.", text: "После 19 почти пусто" },
    ],
  },
];

export const spotOfDay = spots[0];

export const plans: Plan[] = [
  {
    id: "plan-1",
    spotId: "chitalnya-na-bolshom",
    startsAt: "2026-12-04T16:00:00+03:00",
    goingAlone: true,
    status: "planned",
  },
  {
    id: "plan-2",
    spotId: "rynok-sytninsky",
    startsAt: "2026-12-05T19:00:00+03:00",
    goingAlone: true,
    status: "planned",
  },
];

// Свободные окна сегодня — подсказка календаря, куда можно вписать спот.
export const todayFreeSlots = [{ from: "10:00", to: "15:00" }];

export const nearestPlan = plans[0];

// Витрина соцблоков главной: только моки, без логики (см. PRODUCT.md).
export const neighbours: Neighbour[] = [
  { name: "Маша", interest: "бассейн" },
  { name: "Дима", interest: "рынок" },
  { name: "Аня", interest: "читальня" },
  { name: "Лёша", interest: "сквер" },
];

export const circlePlans: CirclePlan[] = [
  {
    id: "circle-1",
    author: "Маша",
    title: "Маша идёт в бассейн",
    when: "сб 11:00",
    circle: "Новички Петроградской",
    note: "осталось 1 место",
  },
  {
    id: "circle-2",
    author: "Дима",
    title: "Дима идёт на рынок",
    when: "вс 12:00",
    circle: "Мой дом",
    note: "ещё 2 места",
  },
];

export function findSpot(id: string): Spot | undefined {
  return spots.find((spot) => spot.id === id);
}
