# BUILD — журнал побудови landing-claude-kit 2.0

Процес: кожен файл проходить через картку в чаті (що це → навіщо → з чим взаємодіє → що проти v1) і
створюється лише після «ок» Олександра. Нова сесія (чат або Claude Code) починається з читання цього файлу.
v1 (`D:\ClaudeSettings\landing-claude-kit`) лишається недоторканою робочою версією.

**Де живе kit і як з ним працювати (з 2026-11-17):**
- Головне місце — GitHub: `alexanderMartian/landing-claude-kit` (private). Чат-сесії працюють через GitHub:
  add_repo (access push) → clone → картка → «ок» → правка (Edit/Write) → коміт (одна картка = один коміт) → push.
  «Ок» на картку = дозвіл закомітити й запушити її. Міст до диска D: для запису kit'а не використовується.
- Зміни в `project/` автоматично йдуть PR'ом у `alexanderMartian/landing-starter` (картка №32); Олександр мерджить,
  коли група карток завершена. GitHub НЕ сповіщає Олександра про цей PR (він створюється його токеном), тому:
  після push картки, що змінила `project/`, сесія в кінці відповіді нагадує — «у landing-starter оновлено PR
  (Pull requests → kit-sync); змердж, коли група карток завершена».
- На ПК (`D:\ClaudeSettings\landing-claude-kit-2`) — `git pull` перед роботою з kit'ом; власні правки — commit + push.
- Посібник для людини — `README.md` (як зберігається kit, setup, процес замовлення, усі інструменти); синхронізація зі starter'ом — `tools/README.md`.
- Робота над лендінгом клієнта цього файлу НЕ потребує: у проєкті замовлення стан живе в його `CLAUDE.md`
  (шапка «Project status»), нова сесія там — просто `/landing`, без стартового повідомлення.

**Журнал і архів (з 2026-11-20, картка №33).** Цей файл — лише ЧИННИЙ стан: шапка, черга, чинні рішення,
живі нотатки. Повна історія — `docs/build-archive.md` (звичайна сесія його НЕ читає; лише щоб з'ясувати, чому
колись вирішили саме так). Правила, яких дотримується кожна сесія:
- картку закрито (✅) → тут статус і 1–2 рядки «що зібрано»; повна примітка (план, питання, перевірки) — в архів;
- рішення змінилося → тут лише чинна версія; стара разом із «чому змінили» — в архів;
- архів лише доповнюється: нові записи — в кінець, з датою; старе там не переписується і не видаляється;
- перенесення в архів робиться в тому самому коміті, що й закриття картки чи зміна рішення.

**Відкладене (з 2026-11-23, картка №23).** Спостереження з реальних проєктів, які ще не стали карткою, живуть у
розділі «Відкладене» нижче (окремого KIT-TODO.md у v2 немає). Нове спостереження → туди: що зламалось (проєкт,
дата) → що змінити · де · коли. Пункт узяли в роботу → він стає карткою в черзі й звідси видаляється (тим самим комітом).

**Як почати нову сесію збірки kit'а** — скопіювати в новий чат і замінити останній рядок:

```
Продовжуємо збірку landing-claude-kit 2.0 — мого набору скілів/скриптів Claude Code для верстки клієнтських
лендінгів на Next.js.

Старт:
1. Підключи репозиторій alexanderMartian/landing-claude-kit (з правом запису) і склонуй його.
2. Прочитай BUILD.md — журнал збірки: шапка, черга карток, рішення, нотатки. Також прочитай global/CLAUDE.md
   (правила, рядок стану на початку кожної відповіді).
3. Kit змінюємо ЛИШЕ через GitHub: одна картка = один коміт → push. Starter оновлюється автоматично PR'ом —
   після push картки, що змінила project/, нагадай мені змерджити PR у landing-starter, коли група карток завершена.

Процес (суворо): файл за файлом, кожен через картку в чаті — «що це → навіщо → з чим взаємодіє → що проти v1»;
створюється лише після мого «ок». Терміни й назви файлів пояснюй детально.

Відповіді українською; код, коміти й вміст файлів kit-а — англійською.

Поточна задача: <номер картки з черги або що робимо + потрібні матеріали, напр. звіт дослідження>
```

Статуси: ⬜ в черзі · 🔄 обговорюється · ⏸ чекає даних · ✅ прийнято й записано

## Черга карток

| # | Файл / блок | Статус | Примітка |
|---|---|---|---|
| 1 | `BUILD.md` | ✅ 2026-11-15 | цей файл |
| 2 | `global/CLAUDE.md` | ✅ 2026-11-15 | v1 + читати BUILD.md/CLAUDE.md на старті, виняток Figma у CLI-over-MCP, рядок стану на початку відповідей у kit-сесіях |
| 3 | `project/CLAUDE.md` (шаблон v2) | ✅ 2026-11-15 | шапка Project status (intake, шість перемикачів, гілки A/B), Stack, Commands, Structure, Conventions (зі збірки starter'а, №22, №28) |
| 4 | `packages.md` | ✅ 2026-11-16 | `project/dot-claude/skills/landing/references/packages.md`: 3 пакети, перемикачі за замовчуванням, extras; розділ Fiverr Requirements-питань — порожній, дописати пізніше |
| 5 | `project/.gitattributes` | ✅ 2026-11-15 | дослівна копія з v1 |
| 6 | `project/dot-claude/settings.json` | ✅ 2026-11-15 | v1 + дозволи git/find/нових скриптів; deny без змін |
| 7 | `scripts/section-check.mjs` | ✅ 2026-11-15 | v1 + 412, невідома властивість spec = issue, `copyUpdated`. Далі — №37 (uneven-wrap, hit-area ::after, дрібні мітки) |
| 8 | `scripts/visual-check.mjs` | ✅ 2026-11-15 | v1 + `--widths` + 412; 2560 свідомо не додано (розтяг ловить section-check) |
| 9 | `scripts/lighthouse-summary.mjs` | ✅ 2026-11-15 | дослівна копія з v1 (Lighthouse 13) |
| 10 | `scripts/spec-from-html.mjs` | ✅ 2026-11-15 | НОВИЙ: міряє HTML-референс → page.json / *.spec.json / *.png; формули = section-check; `--section`, `--force` |
| 11 | `scripts/design-compare.mjs` | ✅ 2026-11-15 | `--offsets`, `--measure`, `--shots`; працює і без референса |
| 12 | `_shared/references/` (breakpoints, responsive-patterns) | ✅ 2026-11-15 | копії з v1; «мобільний апдейт» змісту — №36 |
| 13 | `skills/landing/` (оркестратор v2) | ✅ 2026-11-15 | фази intake → scaffold → build → qa → done, перемикачі, дві дизайн-лінії; qa: visual-qa → /seo-setup → /analytics → /animate → auditor → reviewer; done → /deploy |
| 14 | `skills/figma-import/` | ✅ 2026-11-15 | v1 + `_shared`, `copyUpdated`, 412, hero через `preload` |
| 15 | `skills/html-import/` | ✅ 2026-11-15 | НОВИЙ: дзеркало figma-import для лінії B (розмітка референса, spec лише зі spec-from-html.mjs) |
| 16 | `skills/seo-setup/` | ✅ 2026-11-15 | режими hygiene / full за перемикачем `SEO:`, fail-closed індексація |
| 17 | `skills/animate/` | ✅ 2026-11-15 | v1 + tier за `Animations:`. Rich-рецепти (лічильники, progress bar) — окремою карткою перед першим rich-замовленням |
| 18 | `skills/client-copy/` | ✅ 2026-11-15 | v1 + `copyUpdated` у spec і рядок у Decisions |
| 19 | `agents/` (visual-qa, code-reviewer, landing-auditor) | ✅ 2026-11-16 | ширини +412; перевірки за перемикачами; reviewer звіряє з `## Conventions` |
| 20 | `figma/mcp.json` | ✅ 2026-11-15 | копія v1 `.mcp.json` (figma-bridge); у kit'і без крапки, scaffold лінії A кладе як `.mcp.json` |
| 21 | `landing-starter` (окремий репозиторій) | ✅ 2026-11-17 | template-репозиторій alexanderMartian/landing-starter (private): create-next-app + OpenNext, сторінки Privacy / 404 / thank-you, форми, файли kit'а всередині; перевірено (рішення «STARTER») |
| 22 | Скіл `/deploy` | ✅ 2026-11-18 | `deploy/SKILL.md` (кроки 0–9, стан у `Deploy:`), `client-messages.md`, `troubleshooting.md`; starter: правило живий/тестовий, `[PREVIEW]`, wrangler.jsonc. Справжня перевірка — на тестових проєктах Олександра (рішення «ДЕПЛОЙ») |
| 23 | KIT-TODO v1 → kit v2 (відкриті пункти) | ✅ 2026-11-23 | 27 відкритих пунктів v1 + 3 з «Next steps» звірено з v2 і перевірено другим чатом: живе → картки №34, №36, №37 і розділ «Відкладене»; окремого KIT-TODO.md у v2 немає (рішення Олександра); таблиця вердиктів — в архіві |
| 24 | `README.md` | ✅ 2026-11-24 | повний посібник v2, 14 розділів (setup, нове замовлення й фази, перемикачі, дві лінії, верстка секцій, скіли, агенти, скрипти, /redesign, робота з Claude, зміни kit'а) + поради з README v1; посилається на `tools/README.md`, `packages.md`, шаблон CLAUDE.md; під-картки й коміти — в архіві |
| 25 | Процес re-pull → скіл `/redesign` | ✅ 2026-11-23 | скіл `/redesign` (зміна дизайну в будь-якій фазі: що змінилось → список-стоп → лише змінені секції; тексти `/client-copy` лишаються, питання — лише коли клієнт змінив слова в дизайні; гілка для живого сайту; лічильник ревізій) + `design-diff.mjs`; «Re-pull» у figma-import / html-import; `spec-from-html --keep-copy`; landing / CLAUDE.md / settings.json. Перевірено на фікстурах; справжня перевірка — на першій зміні дизайну в замовленні (рішення «REDESIGN») |
| 26 | Мульти-артборд: мобільний/планшетний макет як другий вимірюваний spec | ✅ 2026-11-20 | кожна ширина-артборд → свій spec у `design/<W>/` (головна — `design/`): section-check, spec-from-html (`--probe` / `--widths`), design-compare (`--width`), figma-import (пошук і групування артбордів), html-import (зонд адаптивності, бандл), breakpoints (якорі на артбордах); starter db1ad13 (`.gitignore`); 26j — крок 7 дивиться скриншот ширини перемикання на десктопну структуру. Лінію B перевірено наскрізно в чаті на Nudge AI; лінію A — на першому замовленні з кількома артбордами (рішення «АРТБОРДИ») |
| 27 | Багатосторінковість: додаткова сторінка за макетом | ✅ 2026-11-24 | сторінка = папка `design/<slug>/` + `app/<slug>/page.tsx` + `--route <slug>` у скриптах; шаблон CLAUDE.md, packages, 5 скриптів, 7 скілів, 2 довідники, 3 агенти — посторінково; SEO — canonical у кожній сторінці (`pageMetadata()`). Справжня перевірка — на першому замовленні з додатковою сторінкою (рішення «СТОРІНКИ») |
| 28 | Скіл `/analytics` (Umami / GA4 + cookie-банер) | ✅ 2026-11-20 | `analytics/SKILL.md`, `snippets.md` (перевірений код), `troubleshooting.md`; узгоджено /landing, /deploy, project/CLAUDE.md; starter e454cfa. Перевірено в копії starter'а; справжня перевірка — на першому проєкті з Umami / GA4 (рішення «АНАЛІТИКА») |
| 29 | Оновлення landing-starter (планове) | ⬜ | раз на 1–2 місяці або перед замовленням, якщо давно не оновлювали: `pnpm up` (Next разом з @opennextjs/cloudflare), повторити перевірку збірки (рецепт — «Нотатки → Starter»: свіжий клон → typecheck/lint/build → cf:build + розмір Worker'а → workerd) → коміт у шаблон. Також звірити три README (kit, `tools/`, starter) з поточним kit'ом (рішення «README»). Оформити як скіл або чеклист. Файли kit'а в starter приходять самі (PR kit-sync, №32). Альтернативу «генерувати starter щоразу заново» відхилено: свіжі версії ламають несподівано (cacheComponents, typegen), код щоразу інший (повернулись би баги honeypot / Slack), дорого; шаблон + pnpm-lock = однакові перевірені версії |
| 30 | `tools/sync-starter.mjs` (ручна синхронізація kit → starter) | ✅ 2026-11-17 | скрипт у корені kit'а: звіт + синхронізація, `--check`; правила — масив RULES; інструкція — `tools/README.md`. Тепер запасний шлях (основний — №32) |
| 31 | Kit на GitHub | ✅ 2026-11-17 | alexanderMartian/landing-claude-kit (private); чат-сесії працюють через GitHub (рішення «GITHUB») |
| 32 | Автосинхронізація kit → starter (GitHub Actions) | ✅ 2026-11-17 | `.github/workflows/sync-starter.yml`: push зі змінами `project/**` → один PR у starter (гілка kit-sync, перебудовується з main); секрет STARTER_TOKEN у landing-claude-kit (fine-grained, лише landing-starter, ~1 рік — при auth-помилці замінити); журнали — `gh api repos/alexanderMartian/landing-claude-kit/actions/runs` |
| 33 | Стиснення `BUILD.md` (архів історії) | ✅ 2026-11-20 | повна історія — `docs/build-archive.md` (знімок 2026-11-20 дослівно); тут лише чинний стан; правило архіву — у шапці |
| 34 | Вади kit'а v2 (знайдено в №23) | ✅ 2026-11-23 | Figma line height AUTO → `normal` (токен / `leading-[normal]`) — лінії A і B тепер однакові; section-check: підказка «1.5 замість normal» (`heightHint`); landing-auditor: аналітику перевіряє code-reviewer, локальний Lighthouse її не бачить |
| 35 | Нотатка Figma MCP Bridge | ✅ 2026-11-20 | «Нотатки → Figma MCP Bridge» (сервер через npx, версія у `figma/mcp.json`; плагін — `D:\ClaudeSettings\figma-mcp-bridge\plugin`, імпорт з manifest.json; версії мають збігатися) + примітка №24; коміт 7e07186 |
| 36 | Мобільний апдейт: документи (`_shared/references/`, план кроку 4) | ✅ 2026-11-23 | responsive-patterns: правила 10–12 (`grid` замість `flex-wrap`, `svh` лише як мінімум, container queries як виняток), карусель з крапками (W3C APG / NN/g), патерн 19 «плитки категорій»; breakpoints: 412 + реальні ширини телефонів, малі плитки 2 колонки, елементи внизу екрана; план кроку 4 з 412 |
| 37 | Нові правила `scripts/section-check.mjs` | ✅ 2026-11-24 | правило 8 «uneven wrap» (3 + 1 і криві колонки однакових елементів у `flex-wrap`; `data-allow-wrap`); tap target рахує зону `::before/::after`; дрібний текст — без `aria-hidden`-макетів, `data-allow-small` для бейджів / eyebrow; `trimHint` без padding. Перевірено на тестовому сайті в браузері |
| 38 | `tools/README.md`: kit на GitHub | ✅ 2026-11-24 | схема «три місця» (оригінал — GitHub, копія на диску, копія в starter'і) замість «оригінал на диску»; ручна синхронізація починається з `git pull` kit'а (знайдено під час №24) |
| 39 | `landing-starter/README.md` (власний файл starter'а, не синхронізується) | ✅ 2026-11-24 | starter `f7ad295`: Owner = організація клієнта; живий / тестовий — лише `PRODUCTION_URL` (без `NEXT_PUBLIC_ENV` у дашборді); 64 МіБ; команди збірки — лише в `/deploy`; файли kit'а оновлює PR kit-sync |
| 40 | Скіл `/cms` (Sanity) | ⬜ | до першого Premium / «Sanity CMS setup»; тестувати на готовому третьому проєкті. Задум (2026-11-24, обговорено в чаті): `content/site.ts` лишається єдиним джерелом для компонентів — перед збіркою скрипт бере контент із Sanity звичайним `fetch` (без SDK); Studio — окремо на Sanity, не в сайті; Publish → webhook → перезбірка на Cloudflare; ліміти довжини полів у Studio. Free-план Sanity (sanity.io/pricing, 2026-11-24): 20 місць, ролі лише Administrator / Viewer, 2 датасети лише public, 10k документів, 1M CDN- / 250k звичайних API-запитів, 100 GB трафіку і 100 GB файлів на місяць, перевищення не докуповується. Відкрито: проєкт Sanity — на акаунті клієнта (як Cloudflare); картинки — з Sanity CDN чи копіювати при збірці |

| 41 | Точність до пікселя: правила верстки | ✅ 2026-11-30 | `breakpoints.md` → «Whole pixels» (лише лінія A): висота рядка `round(<ratio>em, 1px)`, плавні відступи `round(clamp(…), 1px)`, дробова висота медіа, зона натискання без зміни висоти рядка; `figma-mapping.md`: трекінг по центру → `pl`, без `tabular-nums`, гліфи й лінії 1.5 px → SVG, INSIDE-stroke → inset-тінь; figma-import кроки 2 і 6 |
| 42 | figma-import: експорт фото й пастки макета | ✅ 2026-12-01 | крок 3: «Photo checklist» (до: сховати шари над фото на кожному артборді, радіус 0, clipsContent батьків; після: відкрити файл, розмір з файлу; потім повернути шари), повторний експорт → стоп dev + очищення кешу користувачем; окремий `-<W>` файл, коли кроп не відтворити `object-position`; «Design-file traps» (обрізаний дочірній блок, NONE з порожніми рядками, фрейм без auto layout, ширина ceil); перечитати після правки у Figma; прибране з сайту ховати і в копії Figma; список «Stop and ask» |
| 43 | `scripts/section-check.mjs`: дробові пікселі | ✅ 2026-12-01 | лише лінія A (`- Design source: figma` у CLAUDE.md): lineHeight = round(spec) точно; дробова висота секції — issue, дробові блоки всередині — info, дробовий top секції → «run --page»; `--page` друкує дробовий y і називає секцію, з якої почався дріб; `img.decode()` перед знімком, «image not painted» → % не рахується. Ширину тексту (ceil) не чіпали — допуск ±2 її пропускає. Перевірено на тестовій сторінці (лінія A з дробами / без / лінія B); «not painted» не відтворено — перевірити на Hofmann |
| 44 | Перевірка літер (ink) у `section-check` + `design-compare --measure` | ✅ 2026-12-01 | вбудовано в `section-check`, завжди на ширинах артбордів, обидві лінії: тексти зі spec (знайдені text map'ом), PNG накладається на тло секції, box ≥ 1 px і літери ≥ 2 px — issue, ±1 і різниця ширини — info, текст на фото — skip, малі SVG-елементи зі spec, групи літер для зсуву по x, `_inkAccepted` у spec (лише після «так»); `design-compare --measure` на лінії A друкує текстовий бокс Figma зі spec і Δ; figma-import принцип 6 і крок 6.3, html-import крок 6, `project/CLAUDE.md`. `--lines` з ink-compare v2 не перенесено (разова діагностика) |
| 45 | Starter: компоненти з Hofmann | ✅ 2026-12-01 | starter `34abb58`: `components/ui/sheet.tsx`, `cn()` через `extendTailwindMerge` (порожній список `font-size`), `MessengerLift` + `data-messenger` / `data-messenger-avoid` у `MessengerButton`; lint + typecheck OK. Kit: figma-import крок 2 — кожен `@utility text-*` у список `cn()`; `project/CLAUDE.md` — Structure (cn, MessengerLift), Commands (після `shadcn add` перевірити `package.json`; які компоненти вже є) |
| 46 | Документація: пастки середовища | ✅ 2026-12-01 | README → Known quirks: Node 26 + npm 11 ламає Bridge → Node 24; CSS не оновлюється (Turbopack) → перезапуск `pnpm dev`; замінене фото показує старе → новий файл; `/new-landing` не існує (ні в kit'і, ні в його історії — вигадав агент), новий проєкт = `/landing`. figma-import крок 3: змінений asset — під **новою назвою** (`-2`), без очищення кешу й перезапуску (замінює правило №42); Re-pull так само. `project/CLAUDE.md` → Conventions «Stale CSS»: спершу перевірити, чи правка дійшла до браузера, потім просити перезапуск; figma-import крок 6.7 посилається на це |
| 48 | figma-import: зміни у Figma самим агентом — за «так» | ✅ 2026-12-01 | `settings.json`: `set_node_visibility`, `set_node_properties`, `set_text_properties`, `set_auto_layout` → `ask`, решта `set_*` заборонені поіменно; figma-import → Tools → «Figma changes»: таблиця змін і питання «Зробити самому?», версія у Figma перед першою зміною, тестова зміна + повернення, лише 4 види змін, журнал `.qa/figma-changes.json` (temporary / permanent), повернення й перечитування після експорту; README. Перевірити на першому запуску: назви параметрів інструментів і чи `ask` питає в режимі auto |
| 49 | `sync-starter`: не перезаписувати `CLAUDE.md` замовлення | ✅ 2026-12-01 | Hofmann: звіт показав `~ changed CLAUDE.md` — копіювання стерло б таблицю секцій, Decisions і Project status; напис «a client project» не з'явився, бо в замовленні лишилось `"name": "landing-starter"`. Тепер замовлення визначається й за першим рядком `CLAUDE.md` (не `# Project: <CLIENT NAME> landing`); його `CLAUDE.md` не пишеться ніколи, звіт перелічує повністю рядки шаблону (від `## Stack`), яких у ньому немає, по розділах — для перенесення через Edit; `--check` рахує їх як розбіжність. `tools/README.md` → «Fresh kit in an order»: 4 кроки. Перевірено на копії стартера (шаблон — як раніше) і «замовленні» (CLAUDE.md не змінено, 5 рядків у звіті) |
| 50 | `section-check`: хибні тривоги з першого прогону (Hofmann) | ✅ 2026-12-01 | перший прогін 12 секцій Hofmann: ink пропускає текст над `img` / `video` / `canvas` / `url()`-фоном (зірка на небі «Begin your next story» 390, підпис на чипі поверх фото hero), контурний текст (stroke без заливки — HOFMANN у футері) і блідий (колір × opacity < 35 %) — за DOM, з причиною в рядку «ink skipped»; «fractional inside» мовчить, якщо в spec той самий дріб (бургер y 34.5); очікування dev-сервера до 30 с замість миттєвого SERVER DOWN. Тест: 4 тексти пропущено з правильною причиною, дріб без пари в spec — показано, сервер із запізненням 4 с — дочекались; тести №44 без змін |
| 51 | `section-check`: суцільна заливка над фото, «not checked»; рядок `sync-starter` | ✅ 2026-12-01 | другий прогін Hofmann: CTA 0/0 — «text on an image» пропускав і «Book your escape» на суцільній золотій кнопці → текст над фото перевіряється, якщо між ним і фото є непрозора заливка (≥ 90 %) у блоці, що сам фото не містить; напівпрозора плашка (підпис hero) — далі пропуск. HOFMANN на 1440 не помилка: він уже зсунутий на +4 у text map (погоджено), ink не повторює такі тексти — тепер рядок «ink not checked (already off > 3 px …)» їх називає. `sync-starter` для замовлення: останній рядок — що робити в замовленні (рядки CLAUDE.md, lint, коміт, `claude --continue`). Тест: кнопка на фото — 1/1 exact, плашка — skipped, неправильна позиція — «not checked» |
| 53 | `section-check`: прозорість кольорів у форматі `oklab` / `oklch` | ✅ 2026-12-02 | Hofmann, крок 2 широких екранів: підпис hero на 768 / 1440 знову «ink y +5», хоча після №50 пропускався. Діагностика: фон плашки `oklab(… / 0.5)` (Tailwind 4 так пише `bg-*/50`), а розбір альфи розумів лише `rgba()` → вважав плашку непрозорою → правило №51 «суцільна заливка» не пропускало текст. Те саме ламало «faint text» для кольорів з альфою. Тепер альфа читається з `rgba(…, a)` і з будь-якого формату з `/ a`. Тест: oklab-плашка → «text on an image», кнопка на суцільній заливці → перевіряється |
| 47 | Плавні розміри без смуги прокрутки (`vw` → `cqi`) | ✅ 2026-12-01 | перевірено в Hofmann (коміт «fix(layout): fluid sizes in cqi»): обгортка `@container` навколо Header / сторінки / Footer, `vw` → `cqi` (13 формул + 22 рядки), зі смугою 15 px на вікнах 783 / 405 / 1455 сторінка 768 / 390 / 1440 і розміри як у Figma, месенджер і Sheet поза обгорткою працюють. Kit: `breakpoints.md` — формула й приклади в `cqi`, пояснення, fixed поза обгорткою, `sizes` у `vw`, брейкпойнти — від вікна, лінія B копіює значення еталона; figma-import крок 2; `project/CLAUDE.md` (Conventions, Structure). Starter `a854964`: обгортка в `app/layout.tsx`. `section-check --page` (лінія A): на кожному артборді друге відкриття з видимою смугою (вікно = ширина + смуга) — секція зсунулась → issue «vw count the scrollbar». Тест: `calc(10vw - 60px)` → «b moves +3 px», `cqi` → OK |
| 52 | Ширше за найширший артборд: перемикач `Wide:` (`grow` / `center`) | ✅ 2026-12-02 | виправлено того ж дня: приклади класів у документації — без заглушок у `[…]` (Tailwind сканує `.claude/` → сторінка 500), стартер виключає `.claude/` і `scripts/` зі сканування; з Hofmann (Decisions 2026-12-02). Рядок `Wide:` у шаблоні CLAUDE.md, за замовчуванням `grow` для всіх пакетів, `center` — на запит; intake не питає, а називає в підсумку. `breakpoints.md` → «Above the widest artboard»: одиниця `--wpx` (W · T · g, `g` = 0.03125 % × (2560 − W): 1440 → +35 %, 1920 → +20 %), брейкпойнт `wide`, рядок `@variant wide` у класах тексту й відступів, `wide:*-grow-<V>`, контейнер до ≈ 0.86 × T, три види блоків full / feature / content, текст у `em` з обмеженням ≈ 75 знаків (`ch` залежить від шрифту), hero в межах першого екрана (`svh`), `sizes`, критерій зуму. figma-import / html-import кроки 2, 4, 5; Conventions. Starter: `--wpx: 1px` + 21 клас `*-grow-*` / `fs-grow-*`. `section-check` над W при `grow`: ширини — info, текст без росту — issue (`data-wide="fixed"` — виняток), рядки > 80 знаків — issue; без рядка `Wide:` — як раніше. Тест: формула (1.15 / 1.35 px; 1 / 1.2 px), компіляція Tailwind 4.3, section-check у 4 режимах |
| 54 | Форми: помилки й статус без стрибків сторінки | ✅ 2026-12-03 | з Hofmann (сторінка скаче, коли з'являється помилка). Нове `_shared/references/forms.md`: слот помилки завжди в DOM (`aria-describedby` постійно), overlay в проміжку макета (≥ рядок + 4 px) або зарезервований рядок з меншим відступом — позиції полів як у Figma; тексти помилок в один рядок на 360, без «Please» (вибір Олександра — скорочувати, не резервувати 2 рядки); один `role="status"` під кнопкою; валідація на submit, потім onChange (дефолти RHF); фокус на перше невалідне поле; стан помилки з Figma — якщо намальований. CLAUDE.md Forms, figma-import / html-import крок 5. `section-check`: секція з формою → submit порожньої форми (запити `/api/` заблоковані), зсув будь-чого > 0.5 px або помилка на 2+ рядки — issue. Starter: `components/FieldError.tsx`, ContactForm / NewsletterForm з постійними слотами й одним статусом, короткі тексти в `lib/schemas.ts`. Тест: статичні сторінки «вставляє помилки» → +28 / +56 px; «слоти» → OK; «довга помилка» → wraps + moves; starter lint / typecheck / prettier OK; рядок «forms: N submitted empty …» друкується завжди (доробка після Hofmann: чистий прогін мовчав). Доробка 2: тексти помилок і статусу — у `content/site.ts` (`contactForm.errors`, `failed`), `lib/schemas.ts` лише читає їх, власний текст для кожного `max` (дефолт Zod переноситься); статус не показує текст сервера; поле телефону отримало слот (раніше помилка `max` була невидима); `/client-copy` знає про однорядкові слоти. Zod перевірено: повертає наші тексти |

### Рекомендований порядок (2026-11-30)
1. **№41 → №46** — уроки Hofmann, по черзі (№41 перша: решта на неї посилається); №47 — після правки в Hofmann.
2. **№40** `/cms` — після третього проєкту, до першого Premium-замовлення з CMS.
3. **№29** планове оновлення starter'а — не раніше ~середини січня 2027 (starter перевірено 16.11) або перед
   замовленням, якщо давно не оновлювали.

## Відкладене — коли проєкт попросить

Без номера, доки реальне замовлення не покаже потребу (правило — у шапці). ⬜ зробити · ⏳ ручне правило є, інструмента нема.

- ⬜ **Продуктивність шрифтів** (Coffea, 2026-11-09). Коли: на проєкті CJK- або декоративний шрифт. `subsets: ["latin"]`
  обмежує лише preload — CJK-шрифт (Reggae One, Noto Sans JP…) усе одно тягне всі unicode-range шматки (Coffea: 123
  @font-face, ~99 KB CSS, що блокує рендер). Правило: CJK → `next/font/local` з одним latin woff2 (+ файл OFL);
  `preload: false` для шрифтів не з першого екрана. Опційно: декоративний шрифт на 1–2 слова → glyph subset
  (`pyftsubset … --text="…" --flavor=woff2`, 21 → 2 KB; перевірити Reserved Font Name в OFL; fontTools — новий
  інструмент, спершу спитати). Coffea mobile 85 → 89 переважно звідси. Де: короткий perf-розділ у figma-import
  крок 8 або landing-auditor; figma-mapping.md → Fonts. (LCP-картинка `preload` і AVIF — уже стандарт kit'а.)
- ⏳ **Multiply-картинки, які треба анімувати.** Ручне правило є (figma-mapping.md → Paint, animate recipes: alpha PNG
  під плаский колір секції). Скрипт (sharp, без нових залежностей) — лише якщо знадобиться часто.
- ⬜ **visual-check і JS-бібліотеки анімацій.** Motion `x`/`y` пишуть стилі щокадру — їх бачить лише перевірка першого
  екрана; reduced-motion бачить лише CSS + WAAPI. Коли: перший проєкт з Motion.
- ⬜ **Агент `section-reviewer`** (свіжий контекст; замість пересилання звітів другому Claude): після кроку 7 отримує
  вивід section-check, diff і 360-скриншоти, spec, код, `git status`; чеклист — що ловило зовнішнє рев'ю на Coffea;
  вердикт PASS / FIX (≤ 2 раунди) / ASK USER. Потрібні: виняток із правила «без subagent'ів», вибір моделі. Коли:
  зібрано чеклист з перших 2–3 секцій наступного проєкту.
- ⬜ **Batch mode**: одна команда верстає всі ⬜ секції по черзі, кожну у свіжому subagent'і; уроки → спільний
  `design/decisions.md`; один фінальний звіт. Разом із `section-reviewer`.
- ⬜ **axe-core** (`@axe-core/playwright`) — повна перевірка WCAG у visual-qa. Нова залежність — лише з «так» Олександра.
- ⬜ (опційно) **`figma-dump.mjs`**: JSON вузла через RPC Bridge у файл + стислий підсумок, щоб берегти контекст.
  Коли: figma-import з'їдає забагато контексту.
- ⬜ (опційно) **Контрольний прогін**: одна секція «голим» Figma MCP проти kit'а — той самий базовий коміт, окремий
  `git worktree`, та сама модель, вимір section-check'ом. Коли: є час між замовленнями.
- ⬜ **Кнопка месенджера й панель жестів Android** (starter, знайдено в №36, 2026-11-23). З Chrome 135 сторінка на
  Android-телефонах іде під панель жестів, коли «підборіддя» Chrome ховається; `MessengerButton` стоїть `fixed
  bottom-4` (16 px), safe area не враховує, `viewport-fit=cover` не ввімкнено. Google: без cover зазвичай нічого не
  треба, але прибиті до низу елементи можуть закриватися. Перевірка: сайт зі starter'а на Android (Chrome, жестова
  навігація) → прогорнути, щоб панель Chrome сховалась → чи налазить смужка жестів на кнопку. Якщо так —
  `bottom-[max(1rem,calc(env(safe-area-inset-bottom)+0.5rem))]` (0 від браузера → без змін). Де: starter,
  `components/MessengerButton.tsx`. Коли: перше прев'ю реального замовлення на телефоні Олександра або №29.
- ⬜ **Поза kit'ом**: Figma MCP Bridge не віддає `leadingTrim` у `get_node` → issue / PR у
  gethopp/figma-mcp-bridge. `run_script` міг би його прочитати, але вміє й редагувати — лишається забороненим.
  (`textAutoResize` Bridge 0.0.25 вже віддає — Hofmann, 2026-11-30.)
- ✅ **Приховування шарів перед експортом через Bridge** → картка №48 (2026-12-01).

## Прийняті рішення (чинні)

Історія змін і причини — `docs/build-archive.md`.

**Процес збірки kit'а**
- Файл за файлом, кожен через картку й «ок»; «перенесення без змін» скасовано. Роль карти збірки виконує цей файл,
  посібник для людини — README (№24).
- Кожне правило живе в ОДНОМУ файлі; канон конвенцій — шаблон `project/CLAUDE.md`, агенти й скіли посилаються на нього.
- README (2026-11-24, після №24 / №38 / №39; обрано варіанти «правило в картці» + «планова звірка»): картка змінює те, що описано в README (скіл, агент, скрипт, процес
  замовлення, зберігання kit'а) → у тому самому коміті оновлюється відповідний розділ. Стосується трьох файлів:
  `README.md` kit'а, `tools/README.md`, `README.md` landing-starter'а (останній — окремим комітом у starter).
  Правку README видно в картці до «ок». Пропущене ловить планова звірка в №29.
- Скрипти (2026-11-23, №25): скрипт одного скіла — у `skills/<name>/scripts/` (їде разом зі скілом, у «Commands» шаблону
  CLAUDE.md не вписується); скрипт, який запускають кілька скілів / агентів, — у `scripts/`.
- У kit'і конфіг-папка — `project/dot-claude/` (віддалені інструменти не пишуть у `.claude`), у проєкті — `.claude/`;
  так само `figma/mcp.json` → `.mcp.json`.
- GITHUB (2026-11-17): kit і starter — private-репозиторії на GitHub; чат-сесії змінюють kit лише через GitHub
  (add_repo push → clone → коміт → push). Міст до D: лише для читання; НЕ змішувати запис через міст і push.
  На ПК — `git pull` перед роботою, власні правки — commit + push.
- Змінив файл kit'а, копія якого є в starter'і → нічого вручну: PR kit-sync (№32), Олександр мерджить після групи.
  Проєкти, вже створені з шаблону, не оновлюються (потрібну правку — вручну в поточне замовлення).

**Пакети й перемикачі**
- Пакетний шар = дані, не форки: `packages.md` + шапка `CLAUDE.md` + логіка `/landing`. `Package:` — лише назва
  угоди (Basic | Standard | Premium | custom | portfolio); скіли й агенти читають ШІСТЬ перемикачів:
  SEO (hygiene | full), Animations (standard | rich), Newsletter (brevo | other | no), Analytics (umami | ga4 | no),
  CMS (no | sanity — ще не реалізовано), Support (no | 30 days). Виняток: `portfolio` → JSON-LD = WebSite.
- Intake (перша фаза `/landing`): бере значення за замовчуванням з `packages.md`; custom — питає перемикачі окремо.
  Хостинг не питає (завжди Cloudflare). Джерел дизайну два: figma | claude-design (клієнт без макета → Олександр
  сам робить дизайн у Claude Design ДО `/landing`). Ліміту секцій нема — їх фіксує погоджений макет.
- Гіг Fiverr — у `packages.md` (Basic $80 / Standard $130 / Premium $250; змінювати лише там і через «ок»).
  Animations = standard у всіх пакетах (rich — лише на запит, custom). Privacy і 404 — у всіх пакетах,
  thank-you — Standard+. Додаткова сторінка — рішення «СТОРІНКИ».
- Відкрито: стандартний список Fiverr Requirements-питань (назва бізнесу, адреса, години, телефон, соцмережі,
  ціни / меню, головна дія) → у `packages.md`; відповіді йдуть у шапку `CLAUDE.md` і `content/site.ts`.
  Серед питань — «чи є мобільний / планшетний макет?»: тоді він іде як артборд (рішення «АРТБОРДИ»; з KIT-TODO v1, №23).
- Login / sign-in не входить у лендінг-пакети (окремий гіг «React/Next.js Tasks»).

**Дизайн-лінії й перевірка верстки**
- Дві лінії зі спільним ядром: A `figma` (Figma MCP Bridge) і B `claude-design` (HTML-референс у
  `design/reference.html`; числа для section-check дає spec-from-html.mjs). Відрізняється лише джерело spec.
- REDESIGN (№25, 2026-11-23): зміна дизайну після верстки — лише скіл `/redesign`, у будь-якій фазі. Що змінилось:
  список Олександра + карта сторінки (A) / `git diff reference.orig.html` (B) + `design-diff.mjs` (A, за
  замовчуванням) → список → стоп; далі лише підтверджені секції через «Re-pull» import-скілів (ключі `data-spec`
  ті самі, компонент правиться, `<Reveal>` зберігається), по одній на сесію; стан — Notes `re-pull (change N)` /
  `new (change N)`. Тексти `/client-copy` (`copyUpdated`) лишаються; питання лише коли клієнт змінив слова в
  дизайні (лінія B: `--keep-copy` / `--force`). Токени — першими + section-check усіх секцій. Phase qa/done →
  build → назад у qa з переліком, що повторити. Живий сайт → гілка `redesign-N` + Version URL. Decisions: «design
  change N (revisions: N of M)», N > M → попередити (рішення про оплату — Олександра).
- Лінія B: референс розмічається ЛИШЕ додаванням id / data-spec (бекап `reference.orig.html`, diff = лише атрибути);
  spec — завжди продукт spec-from-html.mjs, ручні правки JSON заборонені; референс цілком читається раз, далі —
  фрагменти + /clear; зовнішні картинки → `public/images/<id>/` (ліцензія — у звіті); шрифти — next/font/google,
  інші — питати.
- `copyUpdated`: /client-copy маркує переписані секції в spec + рядок у Decisions; section-check для них пропускає
  текст-мапу і показує великий pixel diff як info; геометрія й layout-правила — завжди. Єдина санкціонована правка spec.
- Hero (LCP) картинка — проп `preload` (у Next 16 замість `priority`); не `loading="eager"` + `fetchPriority`.
- АРТБОРДИ (№26, 2026-11-20): кілька ширин дизайну — головна (найширша) у `design/`, кожна інша у `design/<W>/`
  (ті самі `page.json` / `<id>.spec.json` / `<id>.png`); ширини = наявні папки; ключі `data-spec` однакові на всіх
  ширинах; `copyUpdated` лише в головному spec. Лінія A: figma-import питає лише при сумнівах (ширини ближчі за
  10 %, фрейм не схожий на сторінку, артборд на іншій сторінці Figma, секції не зіставляються). Лінія B:
  `spec-from-html --probe` → підтвердження Олександра → `--widths`; межі `@media` референса = наші брейкпоінти,
  його fluid-значення — як є; не адаптивний → лише десктоп. Токени: якір на кожному артборді (3+ → відрізки).
  Вище найширшого артборду нічого не росте; перевірку на 3840 свідомо не додано. Пастки референсів Claude Design:
  content-box (розміри — зі spec), немає базового line-height (`leading-[normal]`), читати лише template бандла.
- СТОРІНКИ (№27, 2026-11-24): додаткова сторінка (Premium / extra «Additional page») = рядок `Pages:` у шапці
  CLAUDE.md + свій блок `### Page /<slug>` з таблицею + папка `design/<slug>/` (артборди `design/<slug>/<W>/`, лінія B —
  свій `reference.html` / `reference.orig.html`) + `app/<slug>/page.tsx`; скрипти — `--route <slug>` (spec-from-html пише
  поруч із референсом); без `--route` усе як для однієї сторінки. Slug — латиниця kebab-case, не лише цифри; `privacy`,
  `thank-you`, `api` зарезервовані. id секцій унікальні на весь сайт; шапка/футер спільні (`app/layout.tsx`, з макета
  головної), у макеті відрізняються → стоп і питати. Артборди в кожної сторінки свої; токени й брейкпоінти спільні
  (інше значення / інші `@media` → питати); клас `mt-section-*` повторно лише коли збігається на всіх ширинах сторінки.
  Навігація: `/#id` на секції головної, `next/link` між сторінками, `aria-current`. Лінія A — той самий Figma-файл (та сама
  або інша Figma-сторінка; інший файл → питати); лінія B — окремий HTML-експорт на сторінку, головна вимірюється першою.
  SEO: canonical / `openGraph.url` лише в сторінках через `lib/metadata.ts` → `pageMetadata()` (не в layout — інакше
  успадковується всіма); sitemap — усі сторінки + `/privacy`, `/thank-you` — noindex; FAQPage — на сторінці з FAQ.
  Перевірено скрипти на тестовому сайті з двох сторінок; справжня перевірка — на першому замовленні з додатковою сторінкою.
- Анімації: `/animate` ОБОВ'ЯЗКОВИЙ у qa (після visual-qa, не під час верстки); done перевіряє анімації.
  Hero-інтро (анімація першого екрана) виключено з rich — лише як виняток із записом у Decisions.

**SEO**
- `/seo-setup` за перемикачем `SEO:`: hygiene (title, description, favicon, lang, robots-захист прев'ю) | full
  (+ OG / Twitter, sitemap, canonical, JSON-LD, ключові фрази, Search Console). Позиції в Google не гарантуються.
- Ключові фрази — два шари: метадані (робить seo-setup) і видимий текст (seo-setup лише пропонує таблицею, виконання —
  через /client-copy; alt можна правити прямо). 1–2 природні входження, без стафінгу; на лінії B фрази — ДО дизайну.
- NAP на сайті = Google Business Profile символ у символ; FAQPage — лише з реальної FAQ-секції; ЗАБОРОНА
  aggregateRating / Review markup із власних відгуків; off-page — поза скілом і пакетами.

**Starter і стек**
- STARTER (№21, 2026-11-16): template-репозиторій landing-starter; на замовлення — «Use this template» (незалежна копія).
  Основа — чистий create-next-app + @opennextjs/cloudflare за гайдом OpenNext (готові шаблони лендінгів — лише довідник
  секцій). У starter'і: сторінки Privacy / 404 / thank-you, форма, розсилка (Brevo), файли kit'а (CLAUDE.md, .claude/,
  scripts/). Аналітика й cookie-банер — НЕ в starter'і (ставить `/analytics` за перемикачем).
- Правила зі збірки (вшито в `project/CLAUDE.md`): без middleware.ts / proxy.ts; без cacheComponents / "use cache" / edge;
  зовнішні сервіси — лише `fetch` у `lib/notify.ts` (без SDK — швидкий старт Worker'а); CSP — список у next.config.ts
  з коментарем до кожного сервісу, `'unsafe-eval'` лише в dev; typecheck = `next typegen && tsc`; honeypot — м'яка
  валідація + фальшивий успіх; Slack — екранування `& < >`; іконки соцмереж — SocialIcons (Simple Icons), не lucide;
  next ≥ 16.2.3 разом з @opennextjs/cloudflare; override радіусів shadcn прибрано (`--radius` — токен);
  CLAUDE.md і AGENTS.md — у .prettierignore.
- Картинки: IMAGES binding у wrangler.jsonc БЕЗ custom loader'а (працює і на безкоштовному піддомені); у `pnpm dev`
  віддаються звичайно (перевірено).
- Версії на збірці starter'а (2026-11-16): next 16.4.6, react 19.3, tailwind 4.3, @opennextjs/cloudflare 1.20.17,
  wrangler 4.163, zod 4.6, motion 14, lucide-react 1.73 (база для №29).
- Інтеграції: форма — FORM_PROVIDER = resend | slack | telegram (+ other вручну); розсилка — Brevo (+ other);
  кнопка месенджера — whatsapp | telegram | phone | no; Calendly / Maps — задокументовані embed-модулі, не код starter'а.

**Хостинг і деплой**
- Хостинг — ЛИШЕ Cloudflare на акаунті клієнта (Workers + OpenNext; збірка на боці Cloudflare з GitHub, не на Windows).
- ДЕПЛОЙ (№22, 2026-11-18), процедуру веде скіл `/deploy`, конфіги — у starter'і:
  · репозиторій замовлення — у безкоштовній GitHub-організації клієнта (Owner = організація); GitHub App Cloudflare —
    на організацію, Only select repositories; здача коду = клієнт стає Owner організації (без transfer);
  · живий / тестовий вирішує next.config.ts: живий лише коли Cloudflare (WORKERS_CI=1) збирає `main` І задано
    build-змінну PRODUCTION_URL (вписується лише в день запуску); NEXT_PUBLIC_ENV / NEXT_PUBLIC_SITE_URL у дашборд не
    вписувати; тестові збірки позначають заявки `[PREVIEW]`;
  · прев'ю гілок — Version URLs (`opennextjs-cloudflare upload`), не Worker Previews (бета);
  · `/deploy` можна почати одразу після scaffold; стан — рядок `Deploy:` (not started | named | invited | connected |
    preview | live | handed over);
  · запуск: домен на Cloudflare / в іншого реєстратора (зберегти MX / SPF / DKIM) / лише workers.dev; www → корінь;
    `workers_dev: false` на власному домені; перевірка Google (`site:`) — через ≥ 7 днів;
  · здача: клієнт перевипускає API-токен збірок, тестовий push; Олександр виходить з акаунта після вікна підтримки;
  · ліміт Worker'а — 64 МіБ без стиснення на всіх планах (з 04.09.2026); Free-ліміти клієнта — з запасом;
  · Fiverr: у повідомленнях клієнту — лише пошта для запрошення в Cloudflare; правила обміну контактами звірити перед
    першим реальним замовленням.

**Аналітика**
- АНАЛІТИКА (№28, 2026-11-20), скіл `/analytics` у qa після `/seo-setup` (коли `Analytics:` не `no`):
  · umami (за замовчуванням: без cookies, без банера; Website ID дає клієнт — план Hobby без команди) | ga4 (лише на запит
    клієнта, ЗАВЖДИ з банером vanilla-cookieconsent, для будь-якої країни) | no;
  · GA4 — basic consent mode: gtag.js лише на живому сайті після «Accept»; лише категорія Analytics, рекламні параметри
    завжди denied (Google Ads — окреме завдання); `respectGpc: true`; банер видно в усіх збірках; кнопки «Accept all» /
    «Reject all» однакові; стиль — CSS-змінні бібліотеки → токени сайту; тексти — `content/site.ts` мовою сайту;
    кнопка «Cookie settings» у футері; vanilla-cookieconsent ставиться лише після «так» Олександра;
  · події через одну функцію `lib/analytics.ts` → `trackEvent()`: `lead` (GA4: `generate_lead`) у ContactForm після
    успішної відправки, `newsletter_signup` у NewsletterForm (коли розсилка є);
  · Privacy — скіл дописує розділ про аналітику з `// PLACEHOLDER: review with the client` (для GA4 — і `cc_cookie`);
  · CSP: домен дописується в рядок директиви з коментарем над ним. GA4 = script `*.googletagmanager.com`, img
    `*.google-analytics.com *.googletagmanager.com`, connect `*.google-analytics.com *.analytics.google.com
    *.googletagmanager.com` (Google Signals не вмикати); Umami = script `cloud.umami.is`, connect `gateway.umami.is
    cloud.umami.is`;
  · бібліотека ховає банер від автоматичних браузерів (`hideFromBots`) → банер перевіряється лише руками.

## Пакети Fiverr

Перенесено 2026-11-16 у `project/dot-claude/skills/landing/references/packages.md` (фінальний стан гіга:
Basic $80 / Standard $130 / Premium $250, перемикачі за замовчуванням, extras). Змінювати лише там і лише
через акцептацію Олександра.

## Нотатки

- Аналіз v1 (інструменти, суперечності, Vercel/Figma-залежності, оцінка KIT-TODO) зроблено 2026-11-14 у чаті;
  ключові висновки вшиті в чергу та рішення вище. Відкриті пункти KIT-TODO v1 розібрано в №23 (2026-11-23) —
  вердикт по кожному в архіві; файл v1 більше читати не треба.
- STARTER (щоб нова сесія не шукала заново):
  · landing-starter живе на GitHub — https://github.com/alexanderMartian/landing-starter (private, Template repository).
    На диску D: його немає. Змінювати напряму (файли, яких немає в kit'і, напр. `content/site.ts`): add_repo (access
    push) → git clone → зміни → перевірка → коміт (з рядками авторства) → push у main. Claude GitHub App встановлено.
  · Які файли kit'а мають копію в starter'і (ДЖЕРЕЛО ПРАВДИ — масив RULES у tools/sync-starter.mjs; таблиця — для людини):
      project/CLAUDE.md → CLAUDE.md · project/dot-claude/** → .claude/** (скіли, агенти, packages.md, settings.json)
      · project/scripts/*.mjs → scripts/ · project/.gitattributes → .gitattributes.
    НЕ синхронізуються: BUILD.md, docs/, global/CLAUDE.md, figma/mcp.json (кладеться в проєкт лише на лінії A).
  · Рецепт повної перевірки starter'а (№29; так перевірено 16.11): свіжий клон → `pnpm install --frozen-lockfile`
    → `pnpm typecheck` / `lint` / `build`; `pnpm dev` + curl: `/`, `/privacy`, `/thank-you` = 200, неіснуюча = 404;
    POST /api/contact: без ключів 500, погані дані 400, заповнений honeypot `company` = 200; доставка — тимчасовий
    локальний http-сервер як SLACK_WEBHOOK_URL у тимчасовому .env.local (видалити після); тимчасова сторінка з
    next/image + формами + іконками → скриншот 360 px Playwright'ом (у чат-середовищі Chromium з мережі не
    завантажується — є готовий у /opt/pw-browsers/chromium-*/chrome-linux*/chrome, передати як executablePath);
    `pnpm check:size` (OpenNext + wrangler dry-run, Total Upload ≤ 64 МіБ); `cp .dev.vars.example .dev.vars` →
    `npx opennextjs-cloudflare preview --port 8787` → ті самі curl + `/_next/image?url=…&w=828` (AVIF через IMAGES
    binding) + `noindex` без NEXT_PUBLIC_ENV. Після — видалити тимчасові сторінки/картинки/.dev.vars і кеш `.next`
    (інакше typegen посилається на видалені сторінки).
  · Імітація живої збірки локально (так перевірено №28): `NEXT_PUBLIC_ENV=production NEXT_PUBLIC_SITE_URL=<url>
    NEXT_PUBLIC_..._ID=<фальшивий> pnpm build` у тимчасовій копії → `next start` → Playwright.
  · Міст до диска D: (для ЗАПИСУ kit'а не використовується; якщо все ж треба записати щось на диск): пауза ~5 с ПЕРЕД
    записом, запис з expectedMtimeMs, пауза ~3 с, перечитати (stage) і звірити побайтово (cmp).
    Файл `.mcp.json` і папки `.claude` міст не пише — звідси `figma/mcp.json` і `dot-claude`.
- У чат-середовищі WebFetch просить дозволу Олександра; якщо запит без відповіді — інші запити теж не проходять, доки
  він не напише. Пакет npm можна прочитати без дозволу: `npm pack <пакет>` у тимчасову папку (типи, CSS).
- Figma MCP Bridge (лінія A; щоб нова сесія не шукала) — дві половинки:
  · сервер — Claude Code запускає його сам через `npx`; версія закріплена в `figma/mcp.json`
    (`@gethopp/figma-mcp-bridge@0.0.25`), у проєкт файл кладеться як `.mcp.json` на scaffold лінії A;
  · плагін для Figma Desktop — `D:\ClaudeSettings\figma-mcp-bridge\plugin` (реліз GitHub gethopp/figma-mcp-bridge,
    ~27.10.2026), імпортований один раз: Plugins → Development → Import plugin from manifest → `manifest.json`.
    Папку не переносити й не видаляти — Figma бере файли плагіна за запам'ятованим шляхом;
  · плагін ⇄ сервер — `ws://localhost:1994`, лише локально; версії мають збігатися: оновив версію в
    `figma/mcp.json` → плагін з того самого релізу (імпорт заново);
  · лише Figma Desktop, копія макета в drafts Олександра (безкоштовний план); kit лише читає макет — інструменти,
    що змінюють файл, заборонені в `.claude/settings.json`.
- ⏰ ~травень 2027: переглянути vinext (Cloudflare, Next.js на Vite) — 1.0 вийшов у вересні 2026, поки
  експериментальний; якщо дозріє, міграція з OpenNext = заміна скриптів збірки, код сторінок не змінюється.
