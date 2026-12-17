# NODERA — запуск сайта

Файлы: `index.html`, `privacy.html`, `404.html`, `robots.txt`, `sitemap.xml`, `llms.txt` — статика; `worker.js` — приём заявок.

## 1. Подставьте домен
Во всех файлах замените `YOUR-DOMAIN.com` на ваш домен:
`grep -rl YOUR-DOMAIN.com . | xargs sed -i '' 's/YOUR-DOMAIN.com/ваш-домен.ru/g'` (на Linux уберите `''`).

## 2. Структура проекта (Cloudflare Workers)
```
public/   index.html privacy.html 404.html robots.txt sitemap.xml llms.txt img/ (hero.webp)
src/worker.js
wrangler.toml
```
`wrangler.toml`:
```
name = "nodera"
main = "src/worker.js"
compatibility_date = "2026-12-01"
[assets]
directory = "./public"
binding = "ASSETS"
not_found_handling = "404-page"
[vars]
MAIL_TO = "i.korchagin@me.com"
MAIL_FROM = "NODERA <lead@ваш-домен.ru>"
```
Деплой: `npx wrangler deploy`.

## 3. Почта (Resend)
1. Создайте аккаунт на resend.com, добавьте свой домен.
2. Добавьте у регистратора DNS-записи SPF и DKIM, которые покажет Resend, и дождитесь статуса Verified. Без этого письма могут попасть в спам.
3. Секрет ключа: `npx wrangler secret put RESEND_API_KEY`.
4. Отправьте тестовую заявку с сайта и проверьте, что письмо пришло на i.korchagin@me.com (включая папку «Спам»).

## 4. Защита от ботов (необязательно, рекомендуется)
1. В Cloudflare → Turnstile создайте виджет для своего домена.
2. Публичный Site Key вставьте в `index.html` в `const TS_KEY=''`.
3. Секретный ключ: `npx wrangler secret put TURNSTILE_SECRET`.

## 5. Проверки перед публикацией
Мобильная и десктопная вёрстка, отсутствие горизонтальной прокрутки, таблицы-карточки на телефоне, форма (успех и ошибка), Chrome/Safari/Firefox, Lighthouse.
