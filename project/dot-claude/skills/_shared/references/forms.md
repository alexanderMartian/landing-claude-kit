# Forms: errors and status without layout shift

Read when a section has a form (lead form, newsletter, booking). The starter's `ContactForm` / `NewsletterForm`
already follow it; a form built from the design is adapted to the same rules. `section-check` submits every form of
the section empty and reports anything that moved.

## The problem
An error message that appears under a field adds a line; everything below jumps. Figma designs rarely draw the
error state, so the design has no room for it either. Two goals at once: **nothing moves when an error appears**
and **every artboard stays exact**.

## Rules
1. **The slot is always rendered.** Every validated field has its error element in the DOM from the start, empty
   until there is an error — `<FieldError id="contact-email-error" message={errors.email?.message} />`. The field
   points at it all the time: `aria-describedby="contact-email-error"`; `aria-invalid` only while the error is shown.
2. **Where the slot goes** — measure the design's gap under the field (`G`) against one error line (`E` = its
   line height, 20 px for `text-sm`) + 4 px:
   - `G ≥ E + 4` → **overlay** (`<FieldError … />`, the default): the error sits `absolute` in that gap
     (`top-full mt-1`), the field's wrapper gets `relative`. Takes no space — the design spacing is untouched.
   - `G < E + 4` → **reserve** (`<FieldError reserve … />`): the slot is a block one line high (`min-h-5`); the
     gap above the next field shrinks by `E` so every field keeps its design position. Note it in the step 4 plan.
   - A field in a row with its button (newsletter: input + button) → the slot goes under the row, overlay or
     reserve by the gap under the row.
3. **One line.** Error texts are short — what to do, no "Please"/"Sorry": "Enter your name", "Enter a valid email",
   "Message is too short". They live in `content/site.ts` with the rest of the copy (`contactForm.errors`,
   `newsletter.errors`) — `lib/schemas.ts` only reads them (`min(2, site.contactForm.errors.name)`), so `/client-copy`
   and a translation see them. Every rule that can fail on a visible field gets its own text (`max` too: Zod's
   default "Too big: expected string…" wraps and reads badly). Each fits one line at 360 px in its slot;
   `section-check` reports a wrapped error.
4. **Submit status** ("Sent", "Couldn't send — try again") gets the same treatment: one `role="status"` element
   always present (one line reserved or overlaid next to the button), its text changes. Never a second element
   that appears. Its texts (`success`, `failed`) come from `content/site.ts` — never the server's `error` string,
   which can be long and is written for logs. Success that replaces the whole form (`thank-you` page, or a message in place of the form with
   the form's height kept as `min-h`) moves nothing either.
5. **When to validate.** React Hook Form defaults: first check on submit (`mode: "onSubmit"`), then the error of a
   field clears as soon as it is fixed (`reValidateMode: "onChange"`). Never `mode: "onChange"` / `"onTouched"`
   for a landing form — errors popping up while the visitor types the first letters.
6. **Screen readers.** After a failed submit focus goes to the first invalid field (React Hook Form
   `shouldFocusError`, default on) — its error is read through `aria-describedby`. Field errors are not live
   regions (a region that appears is announced unreliably); the one `role="status"` of rule 4 is.
7. **An error state in Figma** (a frame or a variant with the red field) → take its colour, size, gap and text from
   there instead of `text-sm text-destructive`, and pick overlay / reserve by its own spacing.

## Check
`node scripts/section-check.mjs <id>` on a section with a form: "form errors move the layout" → a slot appears
instead of being always there, or an overlay slot without a `relative` wrapper; "error text wraps to 2+ lines" →
shorten the text (rule 3). Both are issues at any width.
