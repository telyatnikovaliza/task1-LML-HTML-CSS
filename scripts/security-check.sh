#!/usr/bin/env bash
# Проверка доступа в обход интерфейса: прямые запросы к API Supabase (REST).
# Запуск: bash scripts/security-check.sh — спросит почты и пароли двух новичков (А и Б).
# Адрес и publishable key берёт из .env.local. Токены и ключи в отчёт не пишет:
# в docs/security-checks.md они заменены на <TOKEN_A>, <TOKEN_B>, <PUBLISHABLE_KEY>.
set -euo pipefail
cd "$(dirname "$0")/.."

set -a
# shellcheck disable=SC1091
source .env.local
set +a
URL="${NEXT_PUBLIC_SUPABASE_URL:?нет NEXT_PUBLIC_SUPABASE_URL в .env.local}"
KEY="${NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:?нет NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY в .env.local}"
OUT="docs/security-checks.md"

json() { node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const v=JSON.parse(s);console.log(process.argv[1].split(".").reduce((o,k)=>o?.[k],v)??"")})' "$1"; }

login() {
  local email="$1" password="$2"
  curl -s "$URL/auth/v1/token?grant_type=password" \
    -H "apikey: $KEY" -H "Content-Type: application/json" \
    -d "{\"email\":\"$email\",\"password\":\"$password\"}"
}

read -r -p "Почта новичка А: " EMAIL_A
read -r -s -p "Пароль новичка А: " PASS_A; echo
read -r -p "Почта новичка Б: " EMAIL_B
read -r -s -p "Пароль новичка Б: " PASS_B; echo

RESP_A="$(login "$EMAIL_A" "$PASS_A")"
RESP_B="$(login "$EMAIL_B" "$PASS_B")"
TOKEN_A="$(printf '%s' "$RESP_A" | json access_token)"
TOKEN_B="$(printf '%s' "$RESP_B" | json access_token)"
USER_B="$(printf '%s' "$RESP_B" | json user.id)"
[ -n "$TOKEN_A" ] && [ -n "$TOKEN_B" ] || { echo "Не получилось войти — проверь почты и пароли"; exit 1; }

TOMORROW="$(node -e 'console.log(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Moscow"}).format(new Date(Date.now()+864e5)))')"

# Прячет секреты и адрес проекта перед записью в отчёт.
redact() {
  sed -e "s#$TOKEN_A#<TOKEN_A>#g" -e "s#$TOKEN_B#<TOKEN_B>#g" -e "s#$KEY#<PUBLISHABLE_KEY>#g" -e "s#$URL#<SUPABASE_URL>#g"
}

# check "Название" "ожидание" METHOD PATH TOKEN [BODY] [PREFER]
check() {
  local title="$1" expect="$2" method="$3" path="$4" token="$5" body="${6:-}" prefer="${7:-return=representation}"
  local auth=() shown_auth="без токена"
  if [ -n "$token" ]; then
    auth=(-H "Authorization: Bearer $token")
    [ "$token" = "$TOKEN_A" ] && shown_auth="Authorization: Bearer <TOKEN_A>"
    [ "$token" = "$TOKEN_B" ] && shown_auth="Authorization: Bearer <TOKEN_B>"
  fi
  local args=(-s -o /tmp/houmi-body -w "%{http_code}" -X "$method" "$URL$path"
    -H "apikey: $KEY" -H "Content-Type: application/json" -H "Prefer: $prefer" "${auth[@]}")
  [ -n "$body" ] && args+=(-d "$body")
  local code
  code="$(curl "${args[@]}")"
  {
    echo "### $title"
    echo
    echo "Ожидание: $expect"
    echo
    echo '```'
    echo "$method <SUPABASE_URL>$path"
    echo "apikey: <PUBLISHABLE_KEY>; $shown_auth"
    [ -n "$body" ] && echo "body: $body"
    echo "→ HTTP $code"
    cat /tmp/houmi-body; echo
    echo '```'
    echo
  } | redact >> "$OUT"
  echo "$title → HTTP $code"
}

# Б создаёт свой план, к которому потом пытается добраться А.
PLAN_B="$(curl -s -X POST "$URL/rest/v1/plans" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_B" \
  -H "Content-Type: application/json" -H "Prefer: return=representation" \
  -d "{\"spot_id\":\"skver-shevchenko\",\"starts_at\":\"${TOMORROW}T12:00:00+03:00\"}" | json 0.id)"
[ -n "$PLAN_B" ] || { echo "Не получилось создать план Б — проверь, что миграции применены"; exit 1; }

{
  echo "# Проверки в обход интерфейса — отчёт скрипта"
  echo
  echo "Создан командой \`bash scripts/security-check.sh\` $(date '+%d.%m.%Y %H:%M'). Токены и ключ заменены на метки."
  echo "А и Б — два новичка (роль newbie). У Б есть план <PLAN_B> на завтра."
  echo
} > "$OUT"

check "1. Без входа: чтение планов" "401, 42501 — роли anon таблица не выдана" \
  GET "/rest/v1/plans?select=*" ""
check "2. Новичок А читает план новичка Б" "200 и [] — RLS не показывает чужие строки" \
  GET "/rest/v1/plans?id=eq.$PLAN_B&select=*" "$TOKEN_A"
check "3. Новичок А меняет план новичка Б" "200 и [] — изменение не прошло" \
  PATCH "/rest/v1/plans?id=eq.$PLAN_B" "$TOKEN_A" '{"review":"чужой отзыв"}'
check "4. Новичок А удаляет план новичка Б" "200 и [] — удаления нет" \
  DELETE "/rest/v1/plans?id=eq.$PLAN_B" "$TOKEN_A"
check "5. Новичок А создаёт план от имени Б" "403, 42501 — нарушает политику RLS" \
  POST "/rest/v1/plans" "$TOKEN_A" "{\"user_id\":\"$USER_B\",\"spot_id\":\"skver-shevchenko\",\"starts_at\":\"${TOMORROW}T13:00:00+03:00\"}"
check "6. План в закрытое время (сквер до 21:00, план на 23:00)" "400, P0001 HOUMI_CLOSED — проверка триггера в базе" \
  POST "/rest/v1/plans" "$TOKEN_A" "{\"spot_id\":\"skver-shevchenko\",\"starts_at\":\"${TOMORROW}T23:00:00+03:00\"}"
check "7. План на прошедшее время" "400, P0001 HOUMI_PAST" \
  POST "/rest/v1/plans" "$TOKEN_A" '{"spot_id":"skver-shevchenko","starts_at":"2026-01-01T12:00:00+03:00"}'
check "8. Новичок назначает себе роль куратора" "401/403, 42501 permission denied for table profiles" \
  PATCH "/rest/v1/profiles?id=neq.00000000-0000-0000-0000-000000000000" "$TOKEN_A" '{"role":"curator"}'
check "9. Новичок добавляет спот" "403, 42501 — спот создаёт только куратор (RLS)" \
  POST "/rest/v1/spots" "$TOKEN_A" '{"name":"Мой спот","category":"кафе","walk_minutes":5}'
check "10. Новичок запрашивает счётчики куратора" "42501 HOUMI_CURATOR_ONLY" \
  POST "/rest/v1/rpc/spot_plan_counts" "$TOKEN_A" '{}'
check "11. Новичок читает профили" "200 и только своя строка" \
  GET "/rest/v1/profiles?select=id,display_name,role" "$TOKEN_A"

# Уборка: Б удаляет свой тестовый план.
curl -s -o /dev/null -X DELETE "$URL/rest/v1/plans?id=eq.$PLAN_B" -H "apikey: $KEY" -H "Authorization: Bearer $TOKEN_B"
sed -i "s#$PLAN_B#<PLAN_B>#g; s#$USER_B#<USER_B>#g" "$OUT"
echo "Готово: отчёт в $OUT (тестовый план Б удалён)"
