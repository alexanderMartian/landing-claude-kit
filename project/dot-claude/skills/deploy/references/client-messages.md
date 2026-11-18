# Client messages for /deploy

Ready-to-send English messages. Fill every `{{...}}` from `CLAUDE.md` (`Business:`, `Analytics:`,
`Support:`, `## Decisions`) and keep or drop each `[if ...]` block by the switches — the user copies
the result into Fiverr or email as is. If the client writes in another language, translate the
filled message. Dashboard labels are from November 2026 — if the user reports one has moved, fix
the message from the current Cloudflare docs.

Fiverr limits sharing contact details in messages. Message 1 contains Oleksandr's email only
because the client must type it into the Cloudflare invite; never add phone numbers, links to other
chats or invitations to talk outside Fiverr.

## 1. Cloudflare setup — step 3

```
Hi {{CLIENT_NAME}},

To put your website online, it will live on your own Cloudflare account — free, and you own it
completely. Setup takes about 5 minutes:

1. Sign up at https://dash.cloudflare.com/sign-up and confirm your email (the Free plan is enough).
2. In the dashboard open "Manage Account" → "Members" → "Invite members".
3. Enter my email: {{OLEKSANDR_EMAIL}}
4. Under permissions choose: scope "All domains / the whole account", role "Workers Platform Admin",
   then "Create policy" → "Invite members".
   This lets me publish the site. It gives no access to billing or to your other settings.
   (If "Workers Platform Admin" isn't in the list, choose "Administrator" — I'll ask you to remove
   it after delivery.)

Two quick questions:
- Do you already have a domain (like yourbusiness.com)? If yes — where did you buy it?
[if Analytics: umami]
- Please create a free account at https://cloud.umami.is, add your website and send me the
  "Website ID" (a long code like 1a2b3c4d-...). It will show you visitor statistics.
[end if]

Thanks!
```

## 2. Preview link — step 6

```
Hi {{CLIENT_NAME}},

Your website is online in preview mode: {{PREVIEW_URL}}

- It opens in any browser, no login needed, and updates a few minutes after each change I make.
- I'll let you know when new sections are ready to look at — right now: {{READY_SECTIONS}}.
- Google doesn't see this preview, so it won't show up in search results.
- If you try the contact form here, the message really arrives to you — test messages are marked
  [PREVIEW] in the subject.

Feel free to send me comments as you go.
```

`{{READY_SECTIONS}}` — the ✅ sections from the section table in `CLAUDE.md`, by their names.

## 3. Handover — step 9

```
Hi {{CLIENT_NAME}},

Your website is live at {{LIVE_URL}}. One last step so it fully belongs to you:

1. In Cloudflare open Workers & Pages → "{{WORKER_NAME}}" → Settings → Build → API token →
   "Create new token". This moves automatic updates to your name (now they run under mine).
   Tell me when it's done — I'll make a test update to check that everything works.
[if code handover]
2. I've invited you to the GitHub organization "{{GITHUB_ORG}}" as an Owner — accept the invite
   from your email. That's where your website's code lives.
[end if]
[if Support: 30 days]
I'll keep my access until {{SUPPORT_END}} (end of support), then remove it.
[else]
After that I'll remove my access to your Cloudflare account.
[end if]

Keys used by your website (stored in Cloudflare, they can't be viewed there — only replaced):
{{SECRETS_LIST}}

Thank you for working with me!
```

`{{SECRETS_LIST}}` — one line per key from `## Decisions`: name — service — whose account, e.g.
`RESEND_API_KEY — Resend — your account`. Names only, never values.
