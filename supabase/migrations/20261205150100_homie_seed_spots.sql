-- Начальные споты района (те же, что были в моках КТ-2).
insert into public.spots
  (id, name, category, tags, opens_at, closes_at, price_rub, walk_minutes, features, art, photo_path, photo_alt)
values
  ('skver-shevchenko', 'Сквер Шевченко', 'сквер', '{тихо,бесплатно}', '08:00', '21:00', 0, 7,
   '{тихо,лавочки,"можно с кофе"}', 'park', '/spots/skver-shevchenko.jpg',
   'Сквер Шевченко: деревья и памятник посреди сквера'),
  ('rynok-sytninsky', 'Рынок на Сытнинской', 'рынок', '{людно}', '08:00', '20:00', 400, 5,
   '{людно,еда,"можно одной"}', 'market', '/spots/rynok-sytninsky.jpg',
   'Сытнинский рынок: прилавки с овощами под стеклянной крышей'),
  ('chitalnya-na-bolshom', 'Читальня на Большом', 'библиотека', '{тихо,розетки}', '10:00', '21:00', 0, 7,
   '{тихо,розетки,wi-fi,"можно надолго"}', 'books', '/spots/chitalnya-na-bolshom.jpg',
   'Читальня на Большом: зал с книжными полками');
