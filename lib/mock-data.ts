// Моки, которые остаются после подключения базы: витрина соцблоков главной
// и отзывы «Новички говорят» (см. PRODUCT.md). Споты и планы — в Supabase.

export interface Review {
  author: string;
  since: string;
  text: string;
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

export const district = { name: "Петроградская", weekInDistrict: 1 };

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

export const spotReviews: Record<string, Review[]> = {
  "skver-shevchenko": [
    { author: "Маша", since: "2 нед. в районе", text: "Утром почти никого, можно читать на лавке" },
  ],
  "rynok-sytninsky": [
    { author: "Дима", since: "1 мес.", text: "По вечерам у входа играют музыканты" },
  ],
  "chitalnya-na-bolshom": [
    { author: "Маша", since: "3 нед. в районе", text: "Тихо, розетки у окна, можно до закрытия" },
    { author: "Дима", since: "1 мес.", text: "После 19 почти пусто" },
  ],
};
