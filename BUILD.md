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
- Простий опис усього флоу для людини — `README.md` («How it works»); синхронізація зі starter'ом — `tools/README.md`.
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
| 24 | `README.md` | 🔄 | пишеться В КІНЦІ, коли всі інструменти працюють · 2026-11-17: ПОЧАТО — README.md у корені kit'а з розділом «How it works» (прості англ. слова: GitHub — головне місце; новий чат; ПК + git pull; starter оновлює Claude; нове замовлення; одне правило) і таблицею «що де». Повний посібник (скіли, агенти, процес замовлення) — наприкінці збірки; має посилатися на `tools/README.md`, не дублювати. Включити розділ про Figma MCP Bridge (сервер + плагін, див. «Нотатки → Figma MCP Bridge»). З KIT-TODO v1 (№23): Windows — Bash у Claude Code = Git Bash зі своїм PATH (nvm-sh), після оновлення Node перевірити `node -v` і всередині Claude; дизайн — HTML-файл (Claude Design) → html-import + design-compare, не figma-import |
| 25 | Процес re-pull (дизайн секції змінився після верстки) → скіл `/redesign` | 🔄 | Форма (2026-11-23): окремий скіл `/redesign`; механіка ліній — розділи «Re-pull» у figma-import / html-import. Порядок: 1) Олександр називає змінене; 2) дешева перевірка всієї сторінки — лінія A: новий `page.json` з `get_design_context` проти закоміченого, лінія B: `git diff` reference.html; 2б) лінія A: нові скриншоти в `.qa/redesign/` → `design-diff.mjs`; 3) список «змінено / нові / видалені / без змін + ревізія N з M» → стоп; 4) лише змінені секції: новий spec → `git diff` spec «було → стало» → «ок» → код → section-check. Зміна токенів → section-check усіх секцій. Рішення: `copyUpdated` (з 25.6) — без питання в кроці 3: re-pull лишає наші тексти, порівнює лише слова старого й нового дизайну; слова інші → «було → стало» і питання (взяти тексти клієнта → мітку зняти / лишити наші); змінена ✅ → 🔄, нова ⬜, Phase qa/done → build, потім лише потрібне з qa (visual-qa завжди, /animate — перевірити, /seo-setup — якщо змінились заголовки, auditor — якщо важкі картинки); правити наявний компонент, ключі `data-spec` ті самі, `<Reveal>` зберігати, коміт на секцію `fix(<id>): design change N — …`; `Deploy:` live / handed over → гілка `redesign-N` + Version URL клієнту, merge після його «ок»; Decisions-рядок «design change N (revisions: N of M, <package>)», N > M → попередити ($15 за packages.md); нові скриншоти спершу в `.qa/redesign/`, у `design/` — лише підтверджені. Файли: 25.1 ✅ `skills/redesign/scripts/design-diff.mjs` (тест на фікстурах: same / CHANGED % / смуга ≥ 0.5 % / розмір / NEW / not exported / old image missing / прозорість — OK) · 25.2 ✅ `redesign/SKILL.md` (кроки 0–6; стан між сесіями — Notes `re-pull (change N)` / `new (change N)` у таблиці секцій; 2б за замовчуванням, пропуск лише коли «змінились тільки ці»; ⬜-секції не порівнюються; «not counted» для правок до здачі; лінія B — новий експорт поверх `reference.orig.html`) · 25.3 ✅ figma-import «Re-pull» (крок 3 знову: картинка з `.qa/redesign/`, ключі `data-spec` ті самі, тексти за `copy: ours / design`; `git diff` spec → «було → стало»; план лише для змінених блоків; правити компонент; принцип 6 — виняток `copy: design`) · 25.4 ✅ html-import «Re-pull» (раз на зміну: новий `reference.html` з `reference.orig.html` + відновлена розмітка, `--probe` при зміні CSS; на секцію: `spec-from-html --section` з `--keep-copy` / `--force`, «було → стало», правити компонент) + рядок у /redesign крок 4.1 · 25.4b ✅ `spec-from-html.mjs --keep-copy` (новий spec, `copyUpdated` лишається в головному spec; разом з `--force` — помилка; без позначки — попередження; тест на фікстурі 5/5) · 25.6 ✅ спрощення текстів (redesign, figma-import, html-import: питання лише коли клієнт змінив слова в дизайні; лінія B — завжди `--keep-copy`, «беремо клієнта» → `--force`; було — питання по кожній секції з `copyUpdated` у кроці 3) · 25.5 landing, project/CLAUDE.md, settings.json |
| 26 | Мульти-артборд: мобільний/планшетний макет як другий вимірюваний spec | ✅ 2026-11-20 | кожна ширина-артборд → свій spec у `design/<W>/` (головна — `design/`): section-check, spec-from-html (`--probe` / `--widths`), design-compare (`--width`), figma-import (пошук і групування артбордів), html-import (зонд адаптивності, бандл), breakpoints (якорі на артбордах); starter db1ad13 (`.gitignore`); 26j — крок 7 дивиться скриншот ширини перемикання на десктопну структуру. Лінію B перевірено наскрізно в чаті на Nudge AI; лінію A — на першому замовленні з кількома артбордами (рішення «АРТБОРДИ») |
| 27 | Багатосторінковість: додаткова сторінка за макетом | ⬜ | Premium (1 сторінка на вибір) і extra «Additional page $45». Зараз kit — одна сторінка (одна таблиця секцій, один page.json, section-check --page). Треба: таблиця секцій і page.json на кожну сторінку, figma-import/html-import/section-check з параметром сторінки. Типові Privacy/404/thank-you — НЕ тут, вони в starter (№21) |
| 28 | Скіл `/analytics` (Umami / GA4 + cookie-банер) | ✅ 2026-11-20 | `analytics/SKILL.md`, `snippets.md` (перевірений код), `troubleshooting.md`; узгоджено /landing, /deploy, project/CLAUDE.md; starter e454cfa. Перевірено в копії starter'а; справжня перевірка — на першому проєкті з Umami / GA4 (рішення «АНАЛІТИКА») |
| 29 | Оновлення landing-starter (планове) | ⬜ | раз на 1–2 місяці або перед замовленням, якщо давно не оновлювали: `pnpm up` (Next разом з @opennextjs/cloudflare), повторити перевірку збірки (рецепт — «Нотатки → Starter»: свіжий клон → typecheck/lint/build → cf:build + розмір Worker'а → workerd) → коміт у шаблон. Оформити як скіл або чеклист. Файли kit'а в starter приходять самі (PR kit-sync, №32). Альтернативу «генерувати starter щоразу заново» відхилено: свіжі версії ламають несподівано (cacheComponents, typegen), код щоразу інший (повернулись би баги honeypot / Slack), дорого; шаблон + pnpm-lock = однакові перевірені версії |
| 30 | `tools/sync-starter.mjs` (ручна синхронізація kit → starter) | ✅ 2026-11-17 | скрипт у корені kit'а: звіт + синхронізація, `--check`; правила — масив RULES; інструкція — `tools/README.md`. Тепер запасний шлях (основний — №32) |
| 31 | Kit на GitHub | ✅ 2026-11-17 | alexanderMartian/landing-claude-kit (private); чат-сесії працюють через GitHub (рішення «GITHUB») |
| 32 | Автосинхронізація kit → starter (GitHub Actions) | ✅ 2026-11-17 | `.github/workflows/sync-starter.yml`: push зі змінами `project/**` → один PR у starter (гілка kit-sync, перебудовується з main); секрет STARTER_TOKEN у landing-claude-kit (fine-grained, лише landing-starter, ~1 рік — при auth-помилці замінити); журнали — `gh api repos/alexanderMartian/landing-claude-kit/actions/runs` |
| 33 | Стиснення `BUILD.md` (архів історії) | ✅ 2026-11-20 | повна історія — `docs/build-archive.md` (знімок 2026-11-20 дослівно); тут лише чинний стан; правило архіву — у шапці |
| 34 | Вади kit'а v2 (знайдено в №23) | ✅ 2026-11-23 | Figma line height AUTO → `normal` (токен / `leading-[normal]`) — лінії A і B тепер однакові; section-check: підказка «1.5 замість normal» (`heightHint`); landing-auditor: аналітику перевіряє code-reviewer, локальний Lighthouse її не бачить |
| 35 | Нотатка Figma MCP Bridge | ✅ 2026-11-20 | «Нотатки → Figma MCP Bridge» (сервер через npx, версія у `figma/mcp.json`; плагін — `D:\ClaudeSettings\figma-mcp-bridge\plugin`, імпорт з manifest.json; версії мають збігатися) + примітка №24; коміт 7e07186 |
| 36 | Мобільний апдейт: документи (`_shared/references/`, план кроку 4) | ⬜ | компактно, не переписування; тригер — Coffea Categories (`flex flex-wrap justify-center` → 3+1 на 412, пройшло всі перевірки). responsive-patterns: однакові елементи → `grid` з фіксованими колонками на брейкпоінт, `flex-wrap` лише для чипсів довільної довжини; `svh`/`dvh` замість `vh`; safe areas iPhone; каруселі з «підглядом» наступної картки; телефон горизонтально; новий патерн «плитки категорій» (2 колонки · `sm:` в один рядок · `lg:` дизайн); №11 — карусель з крапками (Coffea Testimonials: сервер рендерить сторінки карток, клієнтська карусель отримує `pages: ReactNode[]`; scroll-snap, крапки-кнопки 44 px до `lg` / 24 px з `lg` без накладання hit area, IntersectionObserver, ARIA каруселі, без перехоплення колеса). breakpoints: телефонні ширини 375–430 у таблиці ширин; малі плитки 4 → 2 колонки на 360, не 1. figma-import / html-import крок 4: колонка 412 у таблиці плану. Точкове дослідження (web.dev/MDN, NN/g, container queries Tailwind v4, Every Layout) проти 18 патернів — додати лише справжні прогалини. Змінює `project/` → PR у starter |
| 37 | Нові правила `scripts/section-check.mjs` | ⬜ | кожне — з тестами на мокапах (добра / погана сторінка): uneven wrap (≥ 3 схожих дітей, рядки різної кількості 3+1 або колонки не збігаються → issue «use grid»; тест і на старій розмітці Coffea Categories); tap target з `::before/::after` (об'єднання бокса елемента й позиціонованих псевдоелементів перед порівнянням з 44/24 px; Nudge: пігулка 36 px + `after:-inset-y-1` досі репортиться); дрібний текст vs мітки (бейджі, uppercase eyebrow ≤ 3 слів, текст у `[aria-hidden]` мокапах → info, або задокументувати `data-allow-small` для них у breakpoints.md — зараз лише legal / captions); `trimHint` рахує рядки разом з padding (знайдено в 34.2 — на кнопках діапазон trim зміщений); мокап-прогін підказки `heightHint` з 34.2. Змінює `project/` → PR у starter |

### Рекомендований порядок (2026-11-23)
1. **№29** планове оновлення starter'а — до наступного реального замовлення.
2. **№25** re-pull — бажано до перших замовлень (клієнти часто міняють дизайн).
3. **№36**, потім **№37** — мобільний апдейт (спершу правила в документах, потім перевірки під них).
4. **№27** багатосторінковість — перед тим, як продавати Premium / «Additional page».
5. **№24** `README.md` — останнім, коли все інше готове.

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
- ⬜ **Поза kit'ом**: Figma MCP Bridge не віддає `leadingTrim` / `textAutoResize` у `get_node` → issue / PR у
  gethopp/figma-mcp-bridge. `run_script` міг би їх прочитати, але вміє й редагувати — лишається забороненим.

## Прийняті рішення (чинні)

Історія змін і причини — `docs/build-archive.md`.

**Процес збірки kit'а**
- Файл за файлом, кожен через картку й «ок»; «перенесення без змін» скасовано. README — останнім, роль карти
  під час збірки виконує цей файл.
- Кожне правило живе в ОДНОМУ файлі; канон конвенцій — шаблон `project/CLAUDE.md`, агенти й скіли посилаються на нього.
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
  thank-you — Standard+. Додаткова сторінка — №27.
- Відкрито: стандартний список Fiverr Requirements-питань (назва бізнесу, адреса, години, телефон, соцмережі,
  ціни / меню, головна дія) → у `packages.md`; відповіді йдуть у шапку `CLAUDE.md` і `content/site.ts`.
  Серед питань — «чи є мобільний / планшетний макет?»: тоді він іде як артборд (рішення «АРТБОРДИ»; з KIT-TODO v1, №23).
- Login / sign-in не входить у лендінг-пакети (окремий гіг «React/Next.js Tasks»).

**Дизайн-лінії й перевірка верстки**
- Дві лінії зі спільним ядром: A `figma` (Figma MCP Bridge) і B `claude-design` (HTML-референс у
  `design/reference.html`; числа для section-check дає spec-from-html.mjs). Відрізняється лише джерело spec.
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
