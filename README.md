# মনোহারি বাজার (Monohari Bazar) — Project README

Monohari Bazar is a small, mobile-first grocery and household-goods storefront for a rural area of Bangladesh. Customers browse products, search, add items to a cart, and place a cash-on-delivery, bKash, or Nagad order through an in-page order sheet.

> **Current checkout status:** bKash and Nagad payments are switched off by the single JavaScript constant `WALLET_PAYMENTS_ENABLED` in `js/script.js` (currently `false`). Cash on Delivery is the only selectable payment. The two wallet options remain visible in their original order, faded and disabled, with a small "শীঘ্রই আসছে" / "Coming soon" badge (`.pay-soon`); `#payNote` and `#advancePaymentFields` stay hidden via the `hidden` attribute; saved/resumed wallet choices fall back to COD; and `p_payment` is always `ক্যাশ অন ডেলিভারি`. The cashback and wallet validation code is kept but unreachable meanwhile. Set the constant to `true` to restore the old wallet UI, badge hiding, cashback note, advance fields, validation, and payloads. The shop owner manages products, stock, images, and orders through a hidden admin panel on the same page. Bengali (`lang="bn"`) is the default UI and the static HTML stays Bengali so the page still works if JavaScript fails. L1a adds a no-reload `বাং | EN` switch and translates the customer-facing storefront pages (header, mobile menu, hero/status bar, product grid/cards, results bar, cart drawer/delivery progress, info/contact, and footer). L1b part a translates the checkout experience: the order sheet, confirmation screen, customer Google sign-in box, and every customer-facing checkout message. L1b part b translates the in-page product details page and the customer review and rating section. The admin panel, admin login dialog, and admin reviews tab always stay Bengali. L2 adds optional English product data (name, short description, long description, category) editable per product in the admin panel; in English mode customers see the English text where it exists and fall back to the Bengali text where it does not. The site is a static HTML/CSS/JavaScript application hosted on Vercel, with Supabase providing products, orders, authentication, and image storage. Order prices, delivery, cashback, totals, and order codes are computed by the owner-managed `submit_order` database RPC; a signed-in customer's open Pending order is read with `get_open_order` and appended to on later orders. A server-side Supabase Database Webhook sends order changes to a Google Apps Script web app for Sheet backup and email; the browser no longer calls Apps Script. Production: `https://monohari-bazar.vercel.app`.

## Read this first (rules for any AI or developer)

This is a live shop with real customers and real orders. Treat every change as a production change. Read `index.html`, `css/styles.css`, and `js/script.js` completely before editing; the files are tightly coupled by element IDs and global JavaScript names.

### Do not break these areas

| Area | Why it is fragile |
| --- | --- |
| Element IDs used by JavaScript | The script uses `document.getElementById` and the `$("id")` shorthand. Renaming or removing an ID silently breaks a feature. |
| Payment radio values | The exact Bengali strings `ক্যাশ অন ডেলিভারি`, `বিকাশ`, and `নগদ` are compared in JavaScript and stored in the database. Changing the text changes stored data and breaks the payment branch, CSV exports, and old orders. |
| Order RPC and webhook contract | `submit_order`/`get_open_order` parameters, returned JSON keys, error codes, and the server-side webhook payload are matched field by field. The browser sends only product ids and quantities, never prices, totals, statuses, or order codes. |
| Quantity helpers | `normalizeStep`, `firstQtyFor`, `maxQtyFor`, `formatQty`, and `lineTotal` encode the shop's selling rules. Do not "simplify" them without testing every unit. |
| Admin authentication | Admin access is `shop_admins` membership plus the in-memory `adminUser`. A session alone must not imply admin rights; `adminUser` is only set after the `shop_admins` lookup, and a normal customer Google login must not grant it. |
| Customer checkout gate | Guests may browse and fill a cart, but an order must not be inserted without a customer session. Keep the gate and its focus/highlight behaviour. |
| Status-bar time logic | Times use `Asia/Dhaka` intentionally, never the device time zone. |
| Forced light theme | `#drawer`, `#sheet`, and `#adm` are forced white with `!important` overrides. New components inside them must use explicit readable colours. |
| Existing Bengali copy | Customers know the current wording. Change text only when the prompt explicitly asks for it. Data values are never translated (units, payments, statuses, category values, stored product names, order/Sheet payloads, admin panel/login strings); `mb_lang_v1` defaults to Bengali with no browser-language detection, and switching must not reload or clear cart/search/open drawer/scroll. |

### Rules for AI assistants

1. Make one small, reviewable change per prompt. Do not refactor unrelated code.
2. Do not add a build step, framework, package manager, or new CDN library unless explicitly requested.
3. Preserve existing IDs, class names, function names, Bengali strings, and data shapes unless the task explicitly says otherwise.
4. Escape any user- or database-derived text inserted with `innerHTML` using `esc()`. Do not introduce raw interpolation of product names, addresses, or notes.
5. If a prompt says "no visual change", do not edit `css/styles.css`. If it says "match the current style", inspect the existing section first.
6. Test as a guest and as an admin. For auth work, also test signed-out, signed-in, and restored-session states.
7. Never place credentials in the repository. `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `js/script.js` are public client configuration; any privileged server credential belongs only in a private dashboard.
8. Verify on a narrow viewport (360px wide is the practical minimum) and on desktop before reporting success.
9. If code contradicts the owner's notes, trust the code and report a `DISCREPANCY` instead of "fixing" it silently.
10. After any prompt that changes the database or OAuth settings, write down the exact manual step that remains for the owner.

### Git and deployment workflow

- Observed branches: `master` and `alpha`. The current checkout is `alpha`. Remote branches match those names.
- The owner notes in the Vercel section say `alpha` is the default and production branch and `master` is old and unused. `TODO(owner): confirm the branch-to-environment mapping in the Vercel project settings and update this document`.
- Work on `alpha`, commit before asking an AI for the next change, push, and test the preview URL on a real phone.
- Vercel previews use the **same Supabase database** as production. Test orders created from a preview are real rows. Delete them after testing.
- Do not run destructive SQL or storage cleanup from a preview just because it "looks like a test site".
- Keep commits small and descriptive. The latest observed commit is `security update 3.1.2`; earlier commits include UI and database updates.

## Tech stack and architecture

| Layer | What is used |
| --- | --- |
| Markup and fonts | One static file, `index.html`, with Bengali copy and semantic sections; Google Fonts Hind Siliguri 400/500/600/700 only. |
| Styling | One static file, `css/styles.css`. Hand-written CSS, no preprocessor, no build step. |
| Behaviour | One classic script, `js/script.js`, loaded at the end of `<body>`. No modules, bundler, or transpiler. |
| Database and auth | Supabase (Postgres + Auth + Storage), accessed with the Supabase JavaScript v2 client loaded from jsDelivr. |
| Image storage | Supabase Storage bucket `product-images`, public URLs. |
| Order backup and email | Server-side Supabase Database Webhook on `orders` → owner-deployed Google Apps Script web app → Google Sheet and owner-configured email recipients. No browser-side backup URL or POST. |
| Analytics | Google Analytics 4, measurement ID `G-MYYRJWOR71`. |
| Hosting | Vercel static deployment. No server code in this repository. |

### CDN and version risk

The Supabase client is loaded with:

```text
https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2
```

That URL follows the major version `2` but does not pin an exact patch/minor version. A future v2 release can change browser behaviour without any commit in this repository. `TODO(owner): decide whether to pin an exact Supabase v2 version, test it on alpha, and record the chosen version here`.

### Data flow

1. **Products:** The browser loads the static page and shows skeleton cards while `refreshProducts()` calls Supabase `products.select("*")`. Results are mapped to the short product keys used by the UI. A failed load shows a retry button; there is no demo fallback. On a normal home visit the eight skeletons stay for at least `MIN_SKELETON_MS` (`700`) or until data arrives, whichever is later; the wait is skipped for a load failure, a direct `#product-ID` URL, a saved checkout resume or review draft, retry, and silent refreshes. Each load assigns unranked products a random grid rank once (existing products keep theirs, new products go after them); the storefront grid and search show in-stock products by rank with out-of-stock last, while `P` and the admin list stay ordered by id. The first replacement of skeletons by real cards uses a one-time staggered fade/rise reveal.
2. **Orders:** The browser validates the order sheet, then calls the Supabase RPC `submit_order` with the normalized phone, trimmed name/address/note/TrxID, unchanged Bengali payment value, `paid_before`, and `p_items: [{id, qty}]` only. The RPC reprices from `products`, enforces one open Pending order per customer (appending later items to it, logging each update in `orders.updates`, and returning `mode: "appended"`), and returns the authoritative order code, update number, added items, and combined totals. The browser renders either the created or appended confirmation from those returned numbers, clears the cart/form/resume data, silently refreshes products, and refreshes the customer's open-order notice with `get_open_order`. A server-side Database Webhook—not the browser—sends new/updated orders to the Apps Script web app for Sheet and email delivery.
3. **Admin writes:** After an admin login dialog, Supabase Auth password login, and a `shop_admins` lookup, the browser inserts, updates, or deletes `products`; on save it uploads each newly picked image as a resized JPEG to the `product-images` bucket, keeps existing image URLs, and writes `images`, cover `image_url`, and `details`.
4. **Customer auth and server-side pricing:** Supabase Auth Google OAuth at checkout returns a session read with `getSession()` and `onAuthStateChange()`. The cart and unfinished form are saved locally so they survive the redirect. There is no API route or serverless function in this repository; pricing, delivery, cashback, order-code generation, duplicate handling, and enqueue-to-open-order merging live in the owner-managed Supabase RPC `submit_order`, while `get_open_order` returns the signed-in customer's single open Pending order. The static site reads the results through the public client key; it never sends prices or totals for storage.

## File map

| Path | Purpose |
| --- | --- |
| `index.html` | The entire page: head metadata, header with `বাং | EN` language switch (`.langsw`), hero, product grid, in-page product details view (`#productView`, `#backBtn`), cart drawer, order sheet, confirmation screen, customer auth box, customer after-hours `<dialog>` (`#afterHoursDialog`, outside `#sheet`), admin panel (including multi-image manager and long description), orders filter chips, admin reviews tab/panel, and admin login `<dialog>`. Storefront copy carries `data-i18n`, `data-i18n-placeholder`, `data-i18n-aria-label`, or `data-i18n-title`; Bengali remains the default text. |
| `css/styles.css` | All styling. Forced light storefront theme, shared components, language switch pill and 360px header guards, card ratings, product details view, related products carousel, product review summary/list/form, admin form, admin image grid, admin reviews cards, auth box, loading skeleton, login dialog, and after-hours dialog; 23 `!important` occurrences on 15 lines. |
| `js/script.js` | All behaviour: `LANGUAGE` section (`I18N`, `t`, `setLang`, `money`, `unitLabel`, `pName`/`pDesc`/`pCat`, `dateLocale`, static translation application), product rendering and card rating summaries, card/detail navigation and hash router, details gallery and related products carousel, product reviews and rating form, saved cart, bilingual search, checkout, phone normalization, open-order notice/estimate, `submit_order`/`get_open_order` RPC flow and error mapping, Google resume, Supabase auth/database/storage, admin login dialog/form, admin multi-image manager, orders list with updates history/filters/auto-refresh, admin update-history and CSV export, admin review moderation tab, and status bar. |
| `images/hero.webp` | Referenced by CSS as the hero background. **Missing from this repository**: there is no `images/` folder and no `hero.webp` file. The hero therefore falls back to the dark-green `#153f2b` background plus overlay. |
| `README.md`, `.git/` | This document and repository metadata. No build artefacts, environment files, `package.json`, lockfile, tests, or Vercel config are committed. |

The former `<script type="application/json" id="data">` element and the hard-coded demo product array have been removed. Products now load only from Supabase; the grid shows eight skeleton cards while loading (held at least 700ms on a normal home visit, skipped for failures, direct product URLs, resume/review drafts, retries, and silent refreshes), then reveals the cards once with a staggered fade/rise, and a retry button if loading fails. The home grid order is randomized per page load and stable for the visit.

## `index.html` guide

The page is a single document with five major surfaces: the storefront, the in-page product details view, the cart drawer, the order sheet, and the admin panel.

### Main sections and element IDs

| Feature | Important IDs | Notes |
| --- | --- | --- |
| Page/header | `top`, `open`, `cnt`, `mbtn`, `mm`, `mos`, `madm`, `statusBar`, `statusText` | `#open` opens the cart; `#madm` starts admin login and stays Bengali. `#mm` is the mobile overflow menu. The header search button (`#sbtn`) and mobile-menu search item (`#msearch`) were removed; hero search is the only search entry point. The header `<nav>` holds the `.langsw` group (`role="group"`, `aria-label="ভাষা / Language"`) with `<button data-lang="bn">বাং</button>` and `<button data-lang="en">EN</button>` before the WhatsApp icon; `aria-pressed` marks the active language. |
| Hero and search | `heroSearchForm`, `heroSearch`, `heroChips`, `resultsBar`, `resultsText`, `resultsClear` | Search filters by product name, description, and category, matching both Bengali (`n`/`d`/`c`) and optional English (`ne`/`de`/`ce`) fields lower-cased in either language. Chips are the top six categories by count and use `pCat(sample)` labels. |
| Product grid | `grid`, `menu` | Cards are rendered by `productCardHTML()` inside `grid()`. Each card uses `data-id`, a `.pv-link` product-name anchor to `#product-ID`, an always-present `.rate[data-rate]` rating slot, and the actions `add`, `inc`, `dec`. |
| Product details | `productView`, `backBtn` | `#productView` is a hidden `<section class="pv" aria-live="polite">` inside `<main>` after `#menu`; `#backBtn` (`.backfab`) is a fixed floating button that is a direct child of `<body>`. Details markup is rendered by `productViewHTML()`. |
| Product reviews | `pvReviews`, `pvReviewBody`, `pvRatingLink`, `rvSummary`, `rvList`, `rvMoreWrap`, `rvFormSlot`, `rvFormWrap`, `rvForm`, `rvPicker`, `rvComment`, `rvCount`, `rvMsg`, `rvSubmit` | `#pvReviews` is the review `<section class="pv-card">` inside `#productView`; `#pvReviewBody` is filled asynchronously after `openProduct()`. `#pvRatingLink` sits under the product title and scrolls to `#pvReviews` without changing the hash. The `#rv*` elements are created dynamically inside `#pvReviewBody` and handled by the delegated `#productView` listeners. |
| Floating cart and live region | `floatingCart`, `floatCnt`, `live` | `#floatingCart` is hidden with the `hidden` attribute while the cart has no distinct products and shown again once at least one is present; `#live` is a visually hidden `aria-live` announcement target. |
| Cart drawer | `drawer`, `close`, `lines`, `deliveryProgressCart`, `total`, `sheetbtn` | `#lines` is re-rendered by `render()`; `#total` shows the item subtotal before delivery. |
| Overlay and order sheet | `ov`, `sheet`, `shtitle`, `sx`, `checkoutBody`, `openOrderNote` | `#ov` closes both the sheet and the admin panel. Escape also closes all overlays. `#openOrderNote` is the first child of `#checkoutBody`, hidden when `openOrder` is null. |
| Checkout summary | `sum`, `deliveryProgress` | `#sum` shows line items, subtotal, delivery charge, delivery saving, and grand total. |
| Customer Google auth | `custAuth`, `custAuthNote`, `googleSignIn`, `custAuthUser`, `custName`, `custEmail`, `custSignOut` | Guest-first box. The sign-in button is hidden when a session exists. All labels carry `data-i18n` (`authNote`, `authGoogle`, `authSignOut`); the fallback name is `t("customerFallback")`. |
| Checkout form | `nm`, `ph`, `ad`, `payNote`, `advancePaymentFields`, `trxid`, `paidBefore`, `nt`, `err`, `order` | `#err` is the validation and gate message target; it stores the current message key in `data-key` and optional JSON vars in `data-vars` (`setCheckoutMessage()`), never compared by text. Labels and placeholders carry `data-i18n*`; radio `value` attributes stay the Bengali payment data values. `#payNote` uses `data-i18n-vars` fed by `DISCOUNT_AT`. The bKash/Nagad labels carry static `disabled` radios and a `.pay-soon` badge (`data-i18n="paySoon"`); `syncPaymentOptions()` keeps the disabled/badge state and `#payNote.hidden` in sync with `WALLET_PAYMENTS_ENABLED`. |
| Confirmation screen | `orderDone`, `orderDoneHeading`, `orderDoneKicker`, `orderDoneText`, `doneSummary`, `doneClose` | Shown after a successful `submit_order`; hides `#checkoutBody`, changes the sheet title via `updateSheetTitle()`, and stores `lastOrderDone` (including `mode: "created" \| "appended"`, returned phone/total/update count/added items) for language re-render. |
| Admin shell | `adm`, `ax`, `tabProducts`, `tabOrders`, `tabReviews` | `#adm` uses the light admin palette and a wider maximum width. `#tabReviews` is the third tab and shows a Bengali pending-review count when one exists. |
| Admin products | `admProducts`, `an`, `ac`, `acChips`, `ap`, `apLabel`, `au`, `auHint`, `astep`, `astepLabel`, `astepChips`, `astepPreview`, `afirst`, `afirstLabel`, `afirstChips`, `afirstPreview`, `ad2`, `adt`, `ai`, `aimgs`, `as`, `aerr`, `asave`, `acancel`, `aft`, `alist`, `apub`, `anen`, `acen`, `acenChips`, `adnen`, `adten`, `aenPending` | `#au` options: পিস, কেজি, লিটার, প্যাকেট, ডজন, বোতল, বস্তা, হালি, কেস. `#adt` is the optional long description (max 3000). `#ai` accepts multiple image files; `#aimgs` is the image manager (UI limit 5). `#as` is the stock toggle. `#anen`/`#acen`/`#acenChips`/`#adnen`/`#adten` are the optional L2 English fields; `#aenPending` shows the count of products without an English name. |
| Admin orders | `admOrders`, `ofilters`, `orefresh`, `ocsv`, `oerr`, `olist` | `#ofilters` holds `সব` and per-status chips. Status select values are English codes; the visible option text is the Bengali `STATUS_BN` label only. Order cards show an amber `.rv-pill.pending` `আপডেট ×N` badge when `update_count > 0` and an `আপডেট ইতিহাস` block for every `updates[]` entry (`orderUpdateHistoryHTML()`). |
| Admin reviews | `admReviews`, `rrefresh`, `rfilters`, `rerr`, `rlist` | `#admReviews` is the hidden `রিভিউ` panel opened by `#tabReviews`. `#rfilters` holds `অপেক্ষমাণ`, `প্রকাশিত`, `বাতিল`, and `সব` chips with Bengali counts; `#rerr` shows loading/status/error messages; `#rlist` holds review cards. |
| After-hours dialog | `afterHoursDialog`, `afterHoursTitle`, `afterHoursText`, `afterHoursYes`, `afterHoursNo` | Customer-facing native `<dialog class="ahdlg">` placed outside `#sheet`, opened by `askAfterHours(kind)`. Title/No/Yes carry `data-i18n` (`afterHoursTitle`, `afterHoursNo`, `afterHoursYes`); `#afterHoursText` is filled from the existing `afterHoursLate`/`afterHoursEarly` wording. Yes resolves `true`; No, Esc, or a backdrop click resolves `false`. |
| Admin login dialog | `loginDialog`, `loginForm`, `loginTitle`, `loginEmail`, `loginPass`, `loginShow`, `loginErr`, `loginGo`, `loginCancel` | Native `<dialog class="logindlg">`; opened by `#madm`/`loginAdmin()`. Esc, বাতিল, or the `close` event clears `#loginPass`. |

`contact` is a page anchor only; `custAuth` is a styling/ARIA container and is not queried by ID in the script. Every other ID in the table is a JavaScript dependency. `#retryProducts` is created dynamically by `grid()` when the initial product load fails and is handled by the delegated `#grid` listener.

The document head now contains a standard `description`, Open Graph tags (`og:type`, `og:locale`, `og:title`, `og:description`), and `theme-color`. The unused Caveat font family and the non-standard `claude:search` meta were removed.

### Important non-ID hooks

- Static language hooks: `data-i18n` (plain `textContent`), `data-i18n-placeholder` (`placeholder`), `data-i18n-aria-label` (`aria-label`), and `data-i18n-title` (`title`) hold `I18N` keys. Bengali text remains inside the HTML as the default; `applyStaticTranslations()` writes plain text/attributes only, never HTML. An optional `data-i18n-vars` JSON attribute supplies `{vars}` for translated static text; `syncStaticVarAttrs()` fills it for `#payNote` from `DISCOUNT_AT` (cashback note). L1a covers header/mobile menu (except `#madm` admin login), hero, chips aria, status bar, results bar, info/contact, footer, floating cart aria, and cart drawer; L1b part a covers `#sheet` (order sheet, confirmation, customer auth box) and the customer-facing `#afterHoursDialog` (title/buttons use `data-i18n`; `#afterHoursText` gets `afterHoursLate`/`afterHoursEarly` from `askAfterHours()`); `#adm`/`#loginDialog` intentionally carry no `data-i18n` attributes (admin never translated). The static `#backBtn` uses `data-i18n="back"` and `data-i18n-aria-label="backAria"`; details and review body copy is generated with `t()`.
- `.langsw` buttons carry `data-lang="bn"|"en"`; a single delegated document click listener calls `setLang()`. The switch must fit with logo, WhatsApp icon, cart, and menu at 360px without wrapping, with tap targets at least 40×40px.
- `.item` cards carry `data-id`; action buttons carry `data-act`; `.pv-link` anchors in card names point to `#product-ID`.
- Product details hooks: `.pv-buy` carries the product `data-id`; gallery slides live under `#pvSlides`; arrows carry `data-slide-nav` (`-1`/`1`); thumbnails and dots carry `data-goto`; the primary button carries `data-buy-now`; related cards reuse `.item` markup inside `.rel-row` within `.rel-wrap`, with `.rel-nav.prev` / `.rel-nav.next` arrow buttons.
- Card rating hooks: every `.item` card (grid and related row) contains `<div class="rate" data-rate>` between its short description and price; card stars/review counts are filled by `ratingHTML()` and patched in place by `patchCardRatings()`.
- Review hooks: `[data-review-scroll]` on `#pvRatingLink`; `[data-review-star]` on the five picker buttons (`#rvPicker` carries the selected `data-rating`); `[data-review-more]`, `[data-review-retry]`, and `[data-review-delete]` on the list controls; `#rvForm` carries the product `data-product`.
- `.line` quantity buttons carry `data-id` and `data-d` (fractional delta).
- Admin list buttons carry `data-e` (edit) and `data-x` (delete).
- Admin image manager buttons carry `data-cover` (`কভার করুন`) and `data-rm` (`×`); `#aimgs` has one delegated click listener.
- Order status selects carry `data-o` (order id).
- Order filter chips carry `data-f` (`all` or an English status code); `#ofilters` has one delegated click listener.
- Admin review hooks: `#rfilters` chips carry `data-f` (`pending`, `approved`, `rejected`, `all`); each card is `.rvc` with `data-review-id`; action buttons carry `data-rv-approve`, `data-rv-reject`, or `data-rv-delete`. `#rfilters` and `#rlist` each have one delegated click listener, and `#tabReviews`, `#rrefresh` have one click handler each.
- `#grid` and `#productView` share the same delegated control click handler (`onProductControlClick`) and the same card-navigation handler (`onCardNavigateClick`), each bound once. `#grid`, `#lines`, `#ofilters`, and `#aimgs` also use one delegated listener each, so re-rendering does not duplicate handlers.
- The `.chk` class is used by the advance-payment confirmation checkbox; `.pay` wraps the payment radios. While wallet payments are off, `syncPaymentOptions()` adds `.pay.wallet-off`: COD spans the full grid row, bKash/Nagad sit in two columns below it, the disabled labels use muted text/faded background with default cursor and `pointer-events:none`, and each wallet label carries a small muted `.pay-soon` badge (`paySoon` I18N key).

## `js/script.js` guide

The file is a classic script with top-level constants, state, helper functions, and direct event bindings. It runs after the HTML has been parsed. The application touches four `window.localStorage` keys (`mb_cart_v1`, `mb_resume_v1`, `mb_review_draft_v1`, and `mb_lang_v1`) through `readStore()`, `writeStore()`, and `clearStore()`, all wrapped in `try/catch` so private mode or blocked storage degrades gracefully. `mb_lang_v1` stores the JSON string `"bn"` or `"en"`; a missing or invalid value falls back to Bengali. It does not use `sessionStorage`, IndexedDB, cookies, or a service worker (the Supabase client manages the auth session itself).

### Constants and fixed configuration

| Name | Purpose |
| --- | --- |
| `BASE_DELIVERY`, `DISCOUNT_DELIVERY`, `FREE_DELIVERY_AT`, `DISCOUNT_AT` | `50`, `30`, `1500`, `1000`; drive the customer-facing fee tiers, progress messages, `deliveryFeeForSubtotal()`, and the details-view delivery row. **These tiers and the 2% cashback rule also live in the owner-managed SQL `submit_order` function** (server-authoritative); any change must be made in both the website constants and the SQL together. There is no shop phone/WhatsApp constant: the product details view reads the existing `tel:` and `wa.me/` links from `#contact` at render time so numbers are not duplicated in JavaScript. |
| `WALLET_PAYMENTS_ENABLED` | `false` in the current tree; the single switch for bKash/Nagad checkout. `false` disables and fades the two wallet radios, shows their `paySoon` badges, hides `#payNote`/`#advancePaymentFields`, falls back to COD on restore/resume, and forces `p_payment` to COD while keeping the wallet validation/cashback code in place. `true` restores the full wallet UI and payloads. |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Public Supabase project endpoint and publishable client key. Values live only in `js/script.js`; do not copy the key into documentation or new files. |
| `MIN_STEP`, `MAX_STEP`, `MAX_QTY`, `KS` | `0.05`, `999`, `99`, and eight fallback swatch colours for new products. |
| `MAX_IMAGES` | `5`; maximum number of images kept in the admin image manager (the database column allows at most 8 per the owner's schema). |
| `ORDER_STATUSES`, `STATUS_BN` | The four order status codes and their Bengali display labels. |
| `STATUS_OPEN_MESSAGES`, `STATUS_LATE_MESSAGE`, `STATUS_CLOSED_MESSAGE` | I18N keys for the three rotating open messages plus the late-evening and closed messages (`statusOpen0..2`, `statusLate`, `statusClosed`). |
| `STR` | Data/admin constants only after L1a: `step:"ধাপ"`, `kg:"কেজি"`, `liter:"লিটার"` (never translated). Customer-facing strings moved to `I18N`. |
| `LANG_KEY` | `mb_lang_v1`; `localStorage` key for the chosen display language. |
| `I18N` | `{ bn: {...}, en: {...} }` display-text dictionary with identical keys in both languages; English values contain no Bengali letters except the required `৳` symbol. |
| `UNIT_EN` | English display labels for the nine product units, used by `unitLabel()` only in `lang === "en"`. |
| `CART_KEY`, `RESUME_KEY`, `RESUME_MAX_AGE` | `mb_cart_v1`, `mb_resume_v1`, and the 15-minute resume window (`15 * 60 * 1000` ms). |
| `REVIEW_DRAFT_KEY`, `REVIEW_DRAFT_MAX_AGE`, `REVIEWS_PAGE` | `mb_review_draft_v1`, the 30-minute guest review draft window (`30 * 60 * 1000` ms), and the review page size `10`. |
| `RELATED_MAX`, `RELATED_AUTOPLAY_MS` | Maximum related products shown on the details page (`10`) and desktop carousel autoplay interval (`2500` ms). |
| Auth checkout message keys | No `AUTH_OK_TEXT`/`AUTH_FAIL_TEXT` constants remain; the Google-return messages live in `I18N` as `authOk`, `authFail`, `msgSignedOut`, `errGoogleUnavailable`, and `errGoogleStart`. |

### State variables

| Variable | Meaning |
| --- | --- |
| `P`, `productsState` | Product list in client shape (starts empty) and loading state: `loading` → `ready`, or `error` when the initial load fails or Supabase is not configured. |
| `categoryEnMap` | Map from a Bengali category `c` to the most frequent non-empty English category (`ce`) among its products (first wins ties); rebuilt by `rebuildCategoryEnMap()` after every successful product load, from `applyAll()`, and after a save. |
| `lang` | Active display language, `"bn"` (default) or `"en"`, initialised from `readStore(LANG_KEY)`. Never changes stored data values. |
| `q`, `cart`, `resumePending` | Current search term, cart object loaded from `mb_cart_v1` and keyed by product id, and whether saved checkout form state should reopen the order sheet after the first product load. |
| `sb`, `adminUser` | Supabase client (or `null`) and the user confirmed as a row in `shop_admins`. |
| `editing`, `adminImages` | Product id being edited and draft image list: `{url}` for a saved image or `{file, preview}` for a newly picked file. |
| `customerUser`, `submitting`, `oauthErrorPending` | Customer session user, double-submit guard, and whether an OAuth error in the URL should be shown the next time the sheet opens. |
| `openOrder`, `openOrderRequest` | Latest result of `sb.rpc("get_open_order")` for the signed-in customer (`null` when signed out, none, or on failure) and the incrementing request token that drops stale responses. |
| `lastOrderDone` | `{mode, code, phone, total, updateCount, added}` of the order shown on the confirmation screen; set by `showOrderDone()`, cleared by `resetSheetView()`, and used by `setLang()` to re-render `#doneSummary`, the heading/kicker/text, and the sheet title. |
| `orders`, `ordersLoading`, `orderFilter` | Admin orders cache (up to 200 rows), in-flight guard, and active status filter (default `"Pending"`; `"all"` shows every loaded order). |
| `adminReviews`, `adminReviewsLoading`, `adminReviewFilter`, `adminReviewPendingCount` | Admin reviews cache (up to 200 rows), in-flight guard, active filter (default `"pending"`; `"all"` shows every loaded review), and the pending count shown on `#tabReviews`. |
| `adminUnitClass`, `statusRefreshTimer`, `statusRotateTimer`, `statusFadeTimer`, `statusMessageIndex` | Unit class for the admin form and status-bar timers/index. |
| `relatedForView`, `pendingProductId`, `viewingProductId`, `productNavFromSite`, `homeScrollY`, `homeTitle` | Related products chosen for the open details view (up to `RELATED_MAX`, shuffled once per open), product id waiting for the first load, currently open product id, whether details was opened from an in-site card/link (drives `#backBtn`), and the saved home scroll/title restored by `closeProduct()`. |
| `ratingStats` | Approved-review summary per numeric product id: `{ [product_id]: { count, avg } }`. Loaded by `loadRatingStats()` and read by `ratingHTML()`; reset to `{}` on load failure. |
| `relatedAutoplayTimer`, `relatedCarouselCleanup` | The single related-carousel autoplay interval and the active carousel's listener-cleanup callback; both are cleared by `stopRelatedCarousel()`. |
| `reviewsCache`, `reviewsLoadToken`, `reviewSaving`, `reviewResumeDone`, `sessionChecked`, `reviewRestore`, `reviewFlash`, `reviewMessage` | `Map` cache per product id (stats, approved page, total, own review, and the user id it was loaded for); incrementing token that discards stale async responses; submit double-click guard; one-shot review-resume guard; whether `getSession()` has finished; `{productId, rating, comment}` waiting to be restored into a rendered form; one-shot success flash `{productId, key, kind}` shown after reload; and the current review form message `{productId, key, kind}` re-rendered from its I18N key (`#rvMsg` carries `data-key`/`data-kind`). |

Observed declaration detail: the page has both `let customerUser` and `let submitting`, and the customer auth block appears after the admin login block rather than near the checkout code. Function declarations hoist, so `openSheet()` and the order handler can call `updateCustomerAuthBox()` and `focusGoogleSignIn()` safely after the script has finished loading.

### Language (L1a–L1b)

The `/* ===== LANGUAGE ===== */` block at the top of `js/script.js` holds display copy and language-aware formatting. Rules: **data values are never translated**; only display text and formatting change. Default is Bengali on a first visit with no browser-language detection, and the HTML stays Bengali so it renders without JavaScript.

Dictionary conventions (`I18N`):

- `I18N.bn` and `I18N.en` must have the same keys (186 keys each; both tables must stay identical). `bn` values are the original customer-facing strings; `en` values are the English display copy. Checkout/sheet/confirmation/auth keys use the prefixes `sheet*`, `openOrder*`, `auth*`, `field*`, `pay*`, `trx*`, `order*`, `done*`, `sum*`, `err*`, and `msg*`; details/reviews keys use the prefixes `gallery*`, `info*`, `deliveryInfo`, `related*`, `review*`, `starAria`, `ratingPickerAria`, `yourReview`, `writeReview`, `updateReview*`, `submitReview`, `deleteReview`, and `errReview*`. New 3.9.0 keys include `openOrderNotice`, `openOrderEstimate`, `orderAddedHeading`, `orderAddedText`, `orderAddedKicker`, `orderAddedUpdateLabel`, `orderAddedItemsLabel`, `errBlocked`, `errTooManyUpdates`, `errRateLimit`, `errOutOfStock`, `errProductGone`, `errBadQty`, `errBadInput`, `genericProductName`, and `announceOrderAdded`.
- `t(key, vars)` reads the active table, falls back to `I18N.bn[key]`, then to the key itself if unknown, and replaces `{name}` placeholders from `vars` (missing placeholders stay as-is). `tForLang(forLang, key, vars)` does the same for an explicit language; customer code uses `t()`, and shared review renderers default to `"bn"` so the admin reviews tab stays Bengali in English mode.
- English values must not contain Bengali letters; `৳` (U+09F3) is allowed because `money()` and delivery/status copy intentionally show `৳` + plain digits in English.
- Units, payments, statuses, category values, stored product names, and admin/login copy are not dictionary entries. Admin-only copy stays in code/inline HTML and is never translated.

| Function / constant | Purpose |
| --- | --- |
| `LANG_KEY`, `lang` | `mb_lang_v1` storage key and active language (`"en"` only when stored value is `"en"`, otherwise `"bn"`). |
| `t(key, vars)` | Dictionary lookup with Bengali fallback, key fallback, and `{placeholder}` substitution. |
| `bn(n)`, `bnDigits(n)`, `en(s)` | `bn()` keeps its old name for call-site compatibility: in Bengali it returns Bengali digits via `bnDigits()`, in English it returns `String(n)` unchanged. `en()` converts Bengali digits to ASCII. |
| `money(n)` | Customer-facing price text: Bengali → `bn(n) + " টাকা"`, English → `"৳" + n`. |
| `unitLabel(unit)`, `unitLabelFor(unit, forLang)`, `UNIT_EN` | Display-only unit labels: Bengali returns the stored unit (`পিস`, `কেজি`, …); English maps to `pc`, `kg`, `L`, `pack`, `dozen`, `bottle`, `sack`, `hali (4 pcs)`, `case`; unknown units return the raw unit. |
| `formatQty(qty, unit)`, `formatQtyForLang(qty, unit, forLang)`, `formatQtyBn(qty, unit)` | Quantity display: `formatQty()` follows `lang` (Bengali `২৫০ গ্রাম`/`১ কেজি ২৫০ গ্রাম`; English `250 g`/`1 kg 250 g`, `L`/`ml`, otherwise number + `unitLabel`); `formatQtyBn()` always keeps the original Bengali format for admin lists, CSV, order summaries, and payloads. |
| `dateLocaleFor(forLang)`, `dateLocale()` | `dateLocaleFor()` returns `"bn-BD"` for Bengali or `"en-GB"` for English; `dateLocale()` returns it for the active `lang`. Customer review dates use `dateLocaleFor(lang)` with `timeZone: "Asia/Dhaka"`; the admin review card keeps Bengali (`bn-BD`) in both languages. |
| `pName(product)`, `pDesc(product)`, `pCat(product)`, `pDetails(product)` | Return display name/short description/category/long description: in English use `ne`/`de`/`ce` when present and non-empty (category also falls back to `categoryEnMap[c]`) and long description uses `dte`; otherwise fall back to stored Bengali `n`/`d`/`c`/`dt`. Used by cards, cart lines, hero chips, details titles/descriptions/related cards, image alt text, document title, WhatsApp prefill, and order summary display. |
| `categoryEnMap`, `rebuildCategoryEnMap()` | Map each Bengali category to the most frequent non-empty `ce` among its products (ties: the first). Rebuilt after every successful product load and at the start of `applyAll()`; used by `pCat()` and English search. |
| `applyStaticTranslations()` | Fills `[data-i18n]` with `textContent` (passing parsed `data-i18n-vars` JSON as `vars`) and `[data-i18n-placeholder]`, `[data-i18n-aria-label]`, `[data-i18n-title]` with `setAttribute`; never uses `innerHTML`. Run at startup only when `lang === "en"` and on every `setLang()`. |
| `syncStaticVarAttrs()`, `commaNumber(n)` | Refresh constant-based placeholders for translated static text: `#payNote` gets `{per}` and `{cashback}` from `DISCOUNT_AT` (`1,000` and `20` in active-language digits). Called at the top of `applyStaticTranslations()`. |
| `updateLangSwitch()` | Sets `aria-pressed="true"` on the active `.langsw button[data-lang]` and `"false"` on the other; called at startup and after `setLang()`. |
| `HOME_TITLE_BN`, `HOME_TITLE_EN`, `homeDocumentTitle()`, `productDocumentTitle(product)` | Bengali title captured from the document; English home title `"Monohari Bazar | Everyday essentials"`; product title uses `pName(product)` in English and stored `n` + `| মনোহারি বাজার` in Bengali. |
| `setLang(next)` | Ignores anything except `"bn"`/`"en"`; saves `mb_lang_v1`, updates `<html lang>` and `document.title`, updates switch state, applies static translations, and re-renders without reload: status bar, hero chips, grid, cart drawer, results bar, delivery progress, customer auth box, the current `#err` message from its stored key (`renderCheckoutMessage()`), and the open details view (`rerenderOpenProduct()`). When `#sheet` is open it also re-renders the order summary (`sum()`) or the confirmation screen from `lastOrderDone` (`renderOrderDoneView()`), and refreshes the sheet title (`updateSheetTitle()`). Preserves cart, saved cart, typed form fields, chosen payment, TrxID, open drawer/sheet, and scroll position. On the details page it keeps the gallery slide, chosen review stars, typed review text, character counter, and current review message key. |
| `rerenderOpenProduct()` | Re-renders the open product view, gallery/related carousel, and product title in the new language, then re-renders the reviews from `reviewsCache` through `loadReviews()` without refetching; `restoreGalleryPosition()` and `restoreReviewFormState()` put back the gallery slide, star choice, typed text, and counter. |
| `restoreGalleryPosition(index)`, `restoreReviewFormState(state)` | Restore the active gallery slide and the review form's selected stars/typed comment/counter after a language re-render. |
| Delegated `.langsw button[data-lang]` click listener | Bound once at startup on `document`; calls `setLang(button.getAttribute("data-lang"))`. No reload, no duplicate listeners. |

### Product and quantity helpers

| Function | One-line purpose |
| --- | --- |
| `isMeasureUnit(unit)`, `parseStepValue(value)`, `normalizeStep(value)` | Measure-unit test (only `কেজি`/`লিটার`) and step validation: finite, 0.05–999, at most two decimals; invalid/missing → `1`. |
| `inputToQty(text, unit)`, `qtyToInput(qty, unit)` | Convert between admin text (grams/ml) and stored kg/L quantities. |
| `maxQtyFor(product)`, `firstQtyFor(product)` | Highest step multiple ≤ `MAX_QTY`; first add uses `first_qty` when it is a step multiple, else the smallest multiple ≥ 1. |
| `roundQty(qty)`, `lineTotal(product, qty)` | Round to two decimals; round `price × qty` to whole taka. |
| `formatQty(qty, unit)` | Language-aware quantity display (`formatQtyForLang` with `lang`); `formatQtyBn` remains Bengali-only for admin/payloads. |
| `cats()` | Unique category list from `P`, used by admin chips. |
| `$`, `bn`, `en`, `esc`, `configured()` | `getElementById` shorthand, language-aware digit display, Bengali→ASCII digit conversion, HTML escaping, and a Supabase-config sanity check. |

### Browser storage and saved checkout state

| Function | One-line purpose |
| --- | --- |
| `readStore(key)`, `writeStore(key, value)`, `clearStore(key)` | JSON `localStorage` helpers wrapped in `try/catch`; failures are ignored so blocked storage never throws. |
| `loadCart()`, `saveCart()` | Read and sanitise `mb_cart_v1` (numeric keys only, at most 100, finite quantities with `0 < qty <= 99`); write the current cart after add/remove and after a successful order clears it. |
| `fillIfEmpty(id, value)`, `fillOpenOrderField(id, value, replaceValue)`, `restorePayment(value)` | Restore non-empty saved strings into empty fields only, and re-check the matching enabled payment radio and advance-payment visibility. While wallet payments are off, a saved `বিকাশ`/`নগদ` value is skipped and the first enabled radio (COD) is checked instead; with the flag on it restores the matching wallet radio. `fillOpenOrderField()` prefills from the open order when the field is empty or still holds only the auto-filled Google account name (`replaceValue`), without overwriting a user-typed value. |
| `resumeAfterSignIn()` | One-shot resume after product load: clears `mb_resume_v1`, rejects entries older than 15 minutes, restores name/phone/address/note/payment, opens the order sheet, and shows the appropriate auth message. An old saved resume containing `বিকাশ`/`নগদ` restores the other fields and falls back to COD while wallet payments are off. |

### Storefront, cart, and delivery

| Function | Purpose and key callers |
| --- | --- |
| `visibleProducts()` | Calls `ensureGridRanks(P)` (random rank per product id once per page load; later arrivals get ranks after existing ones), filters `P` by `q` against the lower-cased concatenation of `n,d,c,ne,de,ce` and `categoryEnMap[c]` so Bengali and English terms work in either language, and returns a sorted copy with in-stock products by rank and out-of-stock products last; never mutates `P`, used by `grid()` and `updateResultsBar()`. |
| `grid()` | Renders eight skeleton cards while `productsState === "loading"`, a localized error message with `#retryProducts` on failure, localized no-match/empty messages, or visible cards into `#grid` via `productCardHTML()`; adds `.reveal-in` only on the first render that replaces skeletons (one-time entrance, not replayed on search, language switch, add, or later refreshes); called by `applyAll()`, search, init, and `setLang()`. |
| `productCardHTML(product, extraClass)` | Returns one storefront/related card: image or colour swatch, `.pv-link` display name anchor (`pName`) to `#product-ID`, short description (`pDesc`/`pCat`), always-present `<div class="rate" data-rate>` rating slot, price (`money`), in-cart line, and controls; optional `extraClass` adds `reveal-in` for the first grid render. Shared by `grid()` and the details related row. |
| `ratingHTML(product)` | Returns the card rating markup from `ratingStats`: empty string when there are no approved reviews; otherwise `.rate-stars` (`role="img"`, localized `aria-label` via `ratingAria`), five `★`/`☆` stars with `aria-hidden`), `.rate-num` (one-decimal average), and `.rate-cnt` (`(N)`). Digits/labels use `bn()` and `t()`. |
| `loadRatingStats()` | Queries `product_rating_stats` with `.select("product_id,review_count,avg_rating")`, builds `{ count, avg }` entries in `ratingStats` (ignoring zero counts), and calls `patchCardRatings()`. On error logs `console.error`, leaves `ratingStats = {}`, and calls `patchCardRatings()` (no UI error). Called at the end of `applyAll()`. |
| `patchCardRatings()` | Updates every `[data-rate]` slot inside `#grid .item[data-id]` and `#productView .item[data-id]` (including the related row) from `ratingStats` without re-rendering cards. Empty slots collapse via `.rate:empty`. |
| `onProductControlClick(event)` | Shared delegated click handler bound once to `#grid` and `#productView`: handles `#retryProducts` retry (sets loading and calls `refreshProducts()`) and card/detail/related actions `add`/`inc`/`dec` with fly-to-cart feedback, localized announcement, and badge bump. |
| `onCardNavigateClick(event)` | Shared delegated click handler bound once to `#grid` and `#productView`: sets `productNavFromSite` for `.pv-link` clicks and navigates to `#product-ID` when a card is tapped outside `[data-ctl]`, buttons, or links. |
| `cardInCartHTML(product)`, `cardControlHTML(product)` | Return the localized in-cart line (`✓ কার্টে আছে · N টাকা` / `✓ In cart · ৳N`) and the disabled stock button (`স্টক শেষ`/`Out of stock`), add button (`যোগ করুন`/`Add`), or `− value +` stepper with localized aria labels and quantity units. |
| `refreshCardControl(id)`, `refreshAllCardControls()` | Update one card (or the details `.pv-buy` and any related card with the same id) after a cart change, or every matching grid/details/related control after an order clears the cart. |
| `flyToCart(card, source)`, `bumpCart()`, `announce(msg)` | Fly-to-cart animation (uses `source` or the card swatch; degrades under reduced motion), badge bump, and `#live` screen-reader message. `render()` shows `#floatingCart` before `flyToCart()` runs, so the first add animates toward the visible button and bumps it. |
| `add(id, delta)` | Adds a fractional delta, clamps to max, removes at zero, re-renders drawer and matching card/details controls, and saves the cart; display language never changes stored quantities. |
| `sub()`, `render()` | Sum of rounded line totals; drawer title/empty/loading/line texts, subtotal (`money`), distinct-product badge, float badge, progress, and buttons follow `lang` while `cart` and `mb_cart_v1` remain unchanged. `render()` also toggles `#floatingCart.hidden` from the same distinct-product id count as the header badge (hidden at zero), so restored carts show the button on load and an emptied or post-order cart hides it. |
| `open_()`, `close_()`, `closeMenu()` | Drawer open/close with `aria-hidden` and overflow-menu close. The former `focusSearch()` helper and the `#sbtn`/`#msearch` handlers were removed with the header search buttons. |
| `updateAdvancePaymentFields()` | Shows/hides TrxID and paid-before for bKash/Nagad only when `WALLET_PAYMENTS_ENABLED` is true and a wallet radio is selected; clears them for COD or while the flag is false. |
| `syncPaymentOptions()`, `onPaymentChange()` | Apply `WALLET_PAYMENTS_ENABLED`: disable bKash/Nagad radios and add `.pay.wallet-off` while off, toggle `.pay-soon` badge visibility, force COD checked, toggle `#payNote.hidden`, and refresh advance fields. Called once at startup, and payment changes re-sync to COD while off or update advance fields while on; a capture click handler blocks clicks on disabled wallet labels. |
| `deliveryFee()` | Fee tier for the current cart subtotal via `deliveryFeeForSubtotal()`; `deliveryFeeForSubtotal()` is reused by `openOrderEstimate()`. |
| `updateDeliveryProgress()`, `sum()` | Cart-sheet summary and delivery progress messages; `sum()` calls `renderOpenOrderNote()` after re-rendering the checkout summary. |
| `openOrderEstimate()`, `renderOpenOrderNote()`, `refreshOpenOrder()` | `refreshOpenOrder()` calls `sb.rpc("get_open_order")` when a customer session exists, stores the result (or `null` on error after `console.error`) in `openOrder`, and never blocks the sheet; called from `openSheet()`, `setCustomerUser()` (right after sign-in/restore and on sign-out), and after a successful submit. `renderOpenOrderNote()` fills `#openOrderNote` (hidden when `openOrder` is null) with the Bengali/English notice and the estimated merged total, and prefills `#nm`/`#ph`/`#ad` from `openOrder` (`#nm` via `fillOpenOrderField()` so it replaces only an empty field or the Google account auto-name; phone/address via `fillIfEmpty()`). `openOrderEstimate()` merges `openOrder.items` and cart lines by same product id AND same price (duplicate open-order lines with the same id/price also merge), otherwise keeps separate lines, sums whole-taka rounded line totals, and applies the same delivery tiers. |
| `openSheet()`, `closeSheet()` | Open (reset confirmation, summary, auth UI, title; show any pending OAuth URL error in `#err`; call `refreshOpenOrder()` without awaiting) and close the order sheet and overlay. |

### Product details view

| Function | Purpose |
| --- | --- |
| `routeFromHash()` | Hash router for `/^#product-(\d+)$/`; bound to `hashchange` and called at the end of `applyAll()`. Calls `stopRelatedCarousel()` first so leaving or changing a product route clears the previous carousel listeners and timer. Other hashes (`#menu`, `#contact`, `#top`, empty, OAuth `#access_token=...`) close an open view and are left alone. Unknown/removed ids stay on home and replace the URL with `pathname + search`. While `productsState === "loading"` the wanted id is kept in `pendingProductId`. |
| `openProduct(id)` | Saves `homeScrollY`/`homeTitle` (default `homeDocumentTitle()`) on the first open, chooses related products, calls `stopRelatedCarousel()` before rendering `productViewHTML()`, sets `body.viewing-product`, unhides `#productView` and `#backBtn`, positions the back button under the header, binds gallery scroll tracking, calls `initRelatedCarousel()` for the rendered `.rel-wrap`, scrolls to top, focuses `.pv-title`, sets `document.title` via `productDocumentTitle()` (`name | মনোহারি বাজার` in Bengali; English display name + `| Monohari Bazar` in English), and calls `loadReviews(product.id)` asynchronously after render. Details copy, buttons, and review UI follow the active language (`pName()`/`pDesc()`/`pCat()`, `unitLabel()`, `money()`, `formatQty()`, `t()`); `setLang()` re-renders an open details view (`rerenderOpenProduct()`) while keeping the gallery slide, review stars, typed review text, counter, message key, and scroll. |
| `closeProduct()` | Calls `stopRelatedCarousel()` first, then reverses `openProduct()`: removes `viewing-product`, clears/hides `#productView`, hides `#backBtn`, clears view state, restores the home title and saved scroll position, and resets `productNavFromSite`. |
| `relatedProducts(product)`, `relatedSectionHTML()` | Pick up to `RELATED_MAX` (`10`) related products once per open: same category excluding self with in-stock first (never more than 10), then random in-stock products from other categories to fill to 10. `relatedSectionHTML()` renders `.rel-wrap` with `.rel-nav.prev`/`.rel-nav.next` buttons around the `.rel-row` of `productCardHTML()` cards. |
| `initRelatedCarousel(wrap)`, `stopRelatedCarousel()` | `initRelatedCarousel()` stops any previous carousel and wires one `.rel-wrap`: desktop-only (`matchMedia("(hover:hover) and (pointer:fine)")`) arrows, mouse drag, and 2.5s autoplay, plus rAF-throttled arrow updates on scroll/resize and cleanup of every listener. `stopRelatedCarousel()` clears the single `setInterval`, cancels pending rAF/timeouts, removes all listeners, and clears the `dragging` class; called before every render, at the top of `closeProduct()` and `routeFromHash()`. |
| `productViewHTML(product)`, `productGalleryHTML(product)`, `productInfoHTML(product)`, `productDetailsHTML(product)` | Build the escaped details markup in the active language: gallery, chip/title/rating link/price/stock/controls and action buttons, description/info table, review section (`reviewsSectionHTML()`), and related section. Names/descriptions/categories use `pName()`/`pDesc()`/`pCat()`, prices `money()`, units `unitLabel()`, minimum quantity `formatQty()`, and labels `t()`. |
| `deliveryInfoText()` | Builds the translated details delivery row (`deliveryInfo`) from `BASE_DELIVERY`, `DISCOUNT_DELIVERY`, `FREE_DELIVERY_AT`, and `DISCOUNT_AT` using `money()`/`bn()`; no hard-coded numbers. |
| `currentSlideIndex()`, `updateGalleryActive()`, `galleryGoTo(index)`, `restoreGalleryPosition(index)`, `bindGalleryScroll()` | Track the visible gallery slide, highlight the active thumbnail/dot, scroll to a slide (smooth unless reduced motion), restore the slide after a language re-render, and update on horizontal scroll. |
| `onProductViewClick(event)` | Delegated `#productView` handler for review controls (`data-review-scroll`, `data-review-star`, `data-review-more`, `data-review-retry`, `data-review-delete`), arrows (`data-slide-nav`), thumbnails/dots (`data-goto`), and `এখনই কিনুন` (`data-buy-now`): adds `firstQtyFor(product)` only when the product is not already in the cart, then opens the cart drawer with `open_()`. |
| `positionBackBtn()`, `onBackClick()` | Keep `#backBtn` at `header.offsetHeight + 8` px on open/resize; on click call `history.back()` when opened from inside the site, otherwise replace the hash with the clean path and call `closeProduct()`. |
| Header anchor close | A document click listener closes the details view before `#menu`, `#contact`, or `#top` anchor links jump from the details page. |

L1a/L1b/L2 scope note: the storefront, checkout experience, product details page (gallery labels, info table, buttons, back button, document title), and customer reviews UI are translated (L1a, L1b part a, L1b part b). Admin panel, admin login dialog, and the admin reviews tab stay Bengali in both languages. L2 maps the optional English columns (`name_en`/`description_en`/`details_en`/`category_en`) to `ne`/`de`/`dte`/`ce`, lets admins edit them, and shows them to customers in English mode with Bengali fallback.

### Product reviews and ratings

| Function / handler | Purpose |
| --- | --- |
| `reviewsSectionHTML(product)` | Returns the review section with heading `t("reviewsTitle")` and loading text `t("reviewsLoading")`; called by `productViewHTML()` between the description and related sections. |
| `reviewStarsHTML(value, forLang)`, `reviewFirstName(value, forLang)`, `reviewDate(value, forLang)` | Render five stars rounded to whole (`★`/`☆`) with a localized `starAria` label, reduce `author_name` to the first whitespace-delimited name (localized `customerFallback`), and format `created_at` with `toLocaleDateString(dateLocaleFor(language), …, timeZone: "Asia/Dhaka")`. Customer code passes `lang`; `forLang` defaults to `"bn"` so admin cards stay Bengali. |
| `reviewItemHTML(review)`, `reviewListHTML(entry)`, `renderReviewList(entry)` | Render one escaped review (first name, localized `reviewVerified` badge when `verified`, stars, date, comment with newlines preserved as `<br>`), the list, and the `reviewMore` button when `reviews.length < total`. Review comments and author names are never translated. |
| `reviewStatNumber`, `reviewStarKeys`, `reviewStatsFromRow`, `reviewAverageFromStars` | Read the `product_rating_stats` view row using broad average/count/star-count aliases, derive star counts from object fields, fall back to `total` when no star sum exists, and compute a weighted average when needed. |
| `reviewBarsHTML(stats)`, `reviewCountText(total)`, `reviewSummaryHTML(stats)` | Render the summary in the active language: one-decimal average, rounded stars, `(N reviews)` with an English singular form at 1 (`reviewCount`/`reviewCountOne`) and `(N টি রিভিউ)` in Bengali, and five rows `N ★ … NN%` (track `#eee`, fill `#f5a524`); digits use `bn()`. |
| `reviewStatusHTML(status, forLang)`, `reviewFormHTML(productId, own, message)`, `updateRatingLink(entry)`, `updateReviewCounter()`, `showReviewMessage(key, kind)`, `renderReviewMessage()`, `validReviewKind(kind)`, `takeReviewFlash(productId)` | Build the localized review form and status pills (`reviewStatusPending`/`Approved`/`Rejected`), update `#pvRatingLink`, keep `#rvCount` and `/1000` in sync via `bn(REVIEW_MAX)`, show `#rvMsg` from its stored I18N key (`data-key`/`data-kind`), and consume a one-shot post-save flash `{productId, key, kind}`. `reviewStatusHTML` defaults `forLang` to `"bn"` so the admin cards stay Bengali. |
| `reviewMessage`, `restoreReviewFormState(state)` | `reviewMessage` holds `{productId, key, kind}` so the current form message re-translates on language switch; `restoreReviewFormState()` re-applies the selected stars, typed comment, and live counter after `rerenderOpenProduct()` re-renders the cached reviews. |
| `loadReviews(productId, {force})` | Loads stats via `product_rating_stats.select("*").eq("product_id", id).maybeSingle()`, the first 10 approved reviews newest first with exact count and `.range(0, 9)`, and (only when `customerUser` exists) the customer's own row via `.maybeSingle()`; runs the three queries in parallel, caches per product/user, discards stale responses with `reviewsLoadToken`/`viewingProductId`, fills missing star counts with five approved per-rating head-count queries, and on error logs `console.error` and shows `t("reviewsLoadError")` plus a retry button (`t("retry")`). Loading text uses `t("reviewsLoading")`. |
| `loadMoreReviews(productId)` | Loads the next 10 approved rows with `.range(from, to)`, deduplicates by id, updates total/list, and restores the button with a load-error message on failure. |
| `onReviewSubmit(event)`, `saveReview(productId, rating, comment)` | Validate a 1–5 rating (`errReviewRating`); guests get `mb_review_draft_v1` written with `{ts, productId, rating, comment}`, message key `errReviewSignIn`, and `startGoogleSignIn(false)`. Signed-in customers upsert `{product_id, user_id, rating, comment, status: "pending"}` with `onConflict: "product_id,user_id"`, button disabled while saving (`reviewSubmitSaving`), clear cache/draft, reload, and show key `reviewThanks`; errors keep the typed text and use key `errReviewSave`. All messages go through `showReviewMessage(key, kind)`. |
| `handleReviewDelete(button)`, `deleteReview(id, button)` | First click changes the button to `t("reviewDeleteConfirm")`; the second sets `t("reviewDeleting")`, calls `delete().eq("id", id)`, clears cache, reloads, and shows key `reviewDeleted`; errors restore `t("deleteReview")` and show key `errReviewDelete`. Signed-out users see key `errReviewDeleteSignIn`. |
| `setReviewPicker(rating)`, `reviewPickerValue()` | Set/read `#rvPicker` `data-rating`, `on` classes, `aria-checked`, and `★`/`☆` button text. |
| `maybeResumeReview()`, `waitForReviewForm(productId, tries)` | After products are ready and `sessionChecked` is true, read `mb_review_draft_v1` once per page load; ignore/clear drafts older than 30 minutes or invalid; open `#product-<id>`, wait for `#rvForm`, restore the stars/comment, then auto-save when signed in or show the `authFail` key and clear the draft when signed out. |
| `syncReviewAuthUI()` | Called from `setCustomerUser()`; invalidates and reloads the open product's cache when the signed-in user id changes. |
| Review listeners | Delegated on `#productView`: `submit` calls `onReviewSubmit`; `input` on `#rvComment` updates the live counter; `keydown` on `[data-review-star]` moves the selection with arrow keys and focuses the new star. |

### Order submission and confirmation

| Function / handler | Purpose |
| --- | --- |
| `normalizePhone(text)`, `jsonValue(value)`, `jsonArray(value)` | Convert Bengali digits, strip spaces/hyphens and optional `+88`/`88` from phone input; parse JSON strings returned by RPC/jsonb fields and return `[]` for non-arrays. The client phone check is exactly `/^01[3-9]\d{8}$/` (it previously allowed an optional `+88`/`88` prefix in the regex itself; `normalizePhone()` already strips those). |
| `orderErrorKey(code)` | Maps RPC error messages to I18N keys: `BLOCKED`→`errBlocked`, `TOO_MANY_UPDATES`→`errTooManyUpdates`, `RATE_LIMIT`→`errRateLimit`, `OUT_OF_STOCK`→`errOutOfStock`, `PRODUCT_GONE`→`errProductGone`, `BAD_QTY`/`QTY_LIMIT`→`errBadQty`, `BAD_PHONE`→`errPhoneInvalid`, `BAD_INPUT`/`BAD_ITEMS`→`errBadInput`, `AUTH_REQUIRED`→`errSignInRequired`, and `CODE_FAIL`/unknown/network failure→`errOrderFailed`. |
| `refreshOpenOrder()`, `openOrderEstimate()`, `renderOpenOrderNote()` | See Storefront/cart/delivery table above: `get_open_order` loading, open-order notice (`#openOrderNote` at the top of `#checkoutBody`, hidden when `openOrder` is null), merged estimate, and field prefill. |
| `askAfterHours(kind)` | Returns a Promise that resolves `true`/`false` exactly once for the after-hours confirmation. `kind` `"late"` (or `"afterHoursLate"`) uses `afterHoursLate`; `"early"` (or `"afterHoursEarly"`) uses `afterHoursEarly`. Fills `#afterHoursText` with that key's wording, opens `#afterHoursDialog` with `showModal()`, focuses `#afterHoursYes`, and resolves `true` on Yes, `false` on No/Esc/backdrop click (inside-panel clicks do not close). Removes its listeners and closes the dialog on settle. If `showModal` is unavailable, falls back to `window.confirm(t(key))` so orders are never blocked. |
| `#order` click handler | Refuses while `productsState !== "ready"`; guards double submit; rejects empty cart; requires `customerUser`; validates name, normalised phone (`/^01[3-9]\d{8}$/`), and address; validates wallet payment and TrxID only when wallet payments are on (while `WALLET_PAYMENTS_ENABLED` is false, `pay` is forced to `ক্যাশ অন ডেলিভারি`, `paid_before` is `false`, and TrxID is ignored so wallet validation is unreachable); for after-hours orders (21:00–23:59 and 00:00–07:59) sets `submitting=true` and disables `#order` before awaiting `askAfterHours()`; declining restores the order button, shows `errAfterHoursDeclined`, and sends nothing. Sends `sb.rpc("submit_order", { p_name, p_phone, p_address, p_payment, p_trx_id, p_note, p_paid_before, p_items })` with `p_items` only `{id, qty}`, trimmed text fields, unchanged Bengali `p_payment` (always `ক্যাশ অন ডেলিভারি` while wallet payments are off), and `null` for empty `p_trx_id`/`p_note`. On success it builds the confirmation from returned RPC numbers, clears cart/form/resume data, saves the cleared cart, silently refreshes products (`refreshProducts()`), and calls `refreshOpenOrder()`. `OUT_OF_STOCK` resolves the product from `error.details` (object `id` or scalar) and stores `{name, productId}` so `renderCheckoutMessage()` re-resolves `pName()`/generic fallback in the active language; `PRODUCT_GONE` shows `errProductGone`, awaits `refreshProducts()` so `applyAll()` prunes the cart, then re-runs `sum()` to refresh the summary/notice; `AUTH_REQUIRED` clears a stale `customerUser` (showing the Google button), shows `errSignInRequired`, and focuses the Google button. |
| `setCheckoutMessage(key, vars)`, `clearCheckoutMessage()`, `checkoutMessageKey()`, `renderCheckoutMessage()` | Checkout message handling by I18N key: `setCheckoutMessage()` stores `key` in `$("err").dataset.key` and JSON `vars` in `dataset.vars` and writes `t(key, vars)` as `textContent`; `clearCheckoutMessage()` clears all three; `checkoutMessageKey()` returns the stored key (used for the `authFail` → `authOk` transition, never text comparison); `renderCheckoutMessage()` re-translates from the stored key/vars on `setLang()`. |
| `updateSheetTitle()` | Sets `#shtitle` to `t("orderAddedHeading")` for an appended confirmation, `t("orderDoneTitle")` for a created confirmation when `#orderDone` is visible, and `t("sheetTitle")` otherwise; called from `openSheet()`, `showOrderDone()`, `resetSheetView()`, and `setLang()`. |
| `renderOrderDoneView(order)`, `showOrderDone(order)` | `renderOrderDoneView()` renders mode `"created"` exactly as before (order code, `bn()` phone, `money()` total); mode `"appended"` shows `orderAddedHeading` / `orderAddedText` / `orderAddedKicker`, the order code, update number, each added item (`name`, `formatQty()`, `money()` line amount), and the new combined total. `showOrderDone()` saves `lastOrderDone = {mode, code, phone, total, updateCount, added}`, hides checkout, shows `#orderDone`, and updates the title. |
| `resetSheetView()` | Clears `lastOrderDone` and restores the checkout view from the confirmation view. |
| `#doneClose` handler | Resets the sheet view and closes the sheet. |

Important: the browser never sends prices, names, totals, statuses, or an order code. `submit_order` returns the authoritative JSON `{mode, order_code, update_count, items, added, subtotal, delivery_fee, cashback, total, payment_method, customer_name, phone, address}`, and `get_open_order` returns the current open order or `null`. The RPC/function and its columns are owner-managed in Supabase (no SQL in this repository). **The delivery tiers (<1000: 50, 1000–1499: 30, ≥1500: free) and the 2% cashback rule now live in two places—the website constants/helpers and the SQL `submit_order`—and must be changed together.**

Language rule for orders: the visible open-order notice/estimate, order sheet, and both confirmation modes follow the active language (`bn()`, `money()`, `formatQty()`, `pName()` for display names, `t()` for labels/messages), but the RPC payload and stored order/Sheet data keep the original Bengali format/data values in both languages: `p_payment` remains the Bengali payment value, product ids/quantities are sent without translated names, and stored names/units/payment values stay as stored. Payment radio `value` attributes and the JavaScript comparisons (`ক্যাশ অন ডেলিভারি`, `বিকাশ`, `নগদ`) are unchanged; only their visible labels translate (`Cash on Delivery`, `bKash`, `Nagad`, plus the `paySoon` badge `শীঘ্রই আসছে` / `Coming soon`). With wallet payments off, bKash/Nagad stay disabled and faded in both languages and `#payNote` stays hidden. Checkout messages are tracked by key in `#err` (`data-key`/`data-vars`), so `setLang()` re-translates the current message (for `OUT_OF_STOCK`, re-resolving the product name in the new language from the stored product id, or the generic fallback) and `setCustomerUser()` switches `authFail` to `authOk` by key. `setLang()` re-renders `sum()` (which re-renders `#openOrderNote`) or the confirmation screen only while `#sheet` is open and refreshes the title and message.

### Supabase admin, customer auth, and products

| Function | Purpose |
| --- | --- |
| `adminButton()` | Sets `#madm` text to "এডমিন প্যানেল" or "এডমিন লগইন". |
| `refreshProducts()` | Loads `products` ordered by id, maps columns to short keys, calls `rebuildCategoryEnMap()`, and calls `applyAll()`; on error keeps the previous list when present, otherwise sets `productsState="error"` for the retry view. On the first successful load only, holds the skeleton until `MIN_SKELETON_MS` (`700`) has elapsed since `SKELETON_STARTED_AT`, unless the page opened with a `#product-ID` hash, `mb_resume_v1`, or `mb_review_draft_v1` exists, or the load failed/retried/was a silent refresh. Sets error state when `sb` is unavailable. Maps `images` to `im` (falling back to `[image_url]` when `images` is empty or missing), sets `img` to the cover `im[0] || ""`, maps `details` to `dt`, and maps `name_en`/`description_en`/`details_en`/`category_en` to `ne`/`de`/`dte`/`ce` (default `""`). |
| `openLoginDialog(message)`, `loginAdmin()` | Native `<dialog>` flow (never `prompt()`): if already admin open the panel, otherwise show setup text in `#loginErr` when Supabase is not configured or open a clean dialog. `openLoginDialog` resets fields, hides the password by default, sets `#loginErr`, calls `showModal()`, and focuses `#loginEmail`. |
| `#loginForm` submit handler | Requires email/password, disables `#loginGo` with "লগইন হচ্ছে...", calls `signInWithPassword`, checks `shop_admins`, signs out non-admins, shows the generic Bengali failure in `#loginErr`, then closes the dialog, sets `adminUser`, refreshes products, and opens the admin panel. |
| `#loginShow`, `#loginCancel`, dialog `close` handlers | Toggle password visibility; clear `#loginPass` and close the dialog; the `close` event also clears `#loginPass` after Esc. |
| `customerName(user)`, `setCustomerUser(user)`, `updateCustomerAuthBox()` | Resolve the display name, store the user, switch the auth box between guest and signed-in (fills `#nm` only when empty), call `syncReviewAuthUI()` so an open review view refreshes for the new user, and call `refreshOpenOrder()` so `get_open_order` runs right after sign-in/restore and the notice clears on sign-out. |
| `focusGoogleSignIn()` | Adds `.attention`, focuses the button, and clears the highlight after four seconds. |
| `startGoogleSignIn(withCheckoutResume=true)` | Shared Google OAuth start: when `withCheckoutResume` is true writes `{ts, name, phone, address, note, pay}` to `mb_resume_v1` and uses `#err` for failures; the review form calls `startGoogleSignIn(false)` so it writes no checkout resume key and leaves `#err` alone. Disables `#googleSignIn` while redirecting, restores its label on failure, and returns `true`/`false`. |
| `#googleSignIn` handler | Calls `startGoogleSignIn(true)` to preserve checkout resume behaviour. |
| `#custSignOut` handler | `signOut()`, clears the customer view, and also clears `adminUser`/closes `#adm` because both roles share one session. |
| `oauthErrorInUrl()`, `cleanOAuthUrl()` | Detect OAuth error parameters in query/hash and remove `code`, `error`, `error_code`, `error_description` from the query with `history.replaceState`; a bare trailing `#` is also removed. |
| `getSession().then(...)`, `onAuthStateChange(...)` | Restore `customerUser`, mark `sessionChecked`, clean the OAuth URL, call `maybeResumeReview()` after `setCustomerUser()`, set `adminUser` only if the same user is in `shop_admins`, and keep `customerUser` in sync. |
| `applyAll()` | Calls `rebuildCategoryEnMap()`, drops missing cart items, rounds quantities up to the next step, re-renders chips, grid, drawer, and results bar, then calls `resumeAfterSignIn()`, `routeFromHash()`, `maybeResumeReview()`, and `loadRatingStats()` (so card ratings load after the first successful product load and on later product refreshes). `PRODUCT_GONE` awaits `refreshProducts()` so missing products/cart lines are pruned before the customer retries, then the handler re-runs `sum()` to refresh the visible summary and notice. |

### Admin product form

| Function | Purpose |
| --- | --- |
| `aList()` | Product list with cover thumbnail, stock badges, an `EN ✓` badge (`.badge.ok`) when the product has an English name, step/first notes, and edit/delete buttons; appends ` · ছবি: n` to the small text when a product has more than one image. Also updates `#aenPending` with `ইংরেজি নাম বাকি: N টি` (Bengali digits) when any product has no English name. |
| `unitClass(unit)`, `updateUnitHints()` | Return `"measure"`/`"plain"` and update price/step/first labels plus step chips. |
| `updateStepPreview()` | Shows the effective step and first-add amount, or a validation message. |
| `renderCategoryChips()`, `renderStepChips()`, `chipIsSelected()`, `applyChipValue()` | Category chips, step presets (50–5000 g/ml or 1/2/6/12), the "স্বয়ংক্রিয়" chip, selection highlight, and chip-to-input writes. |
| `resetForm()`, `revokeAdminImage(item)` | Resets the form/defaults (unit, step, heading, cancel link), clears `#an/#ac/#ap/#ad2/#adt/#anen/#acen/#adnen/#adten`, refreshes category/English chips, revokes preview object URLs, and empties `adminImages`; `revokeAdminImage` releases one `preview` URL. |
| `#alist` click handler | First delete click becomes "নিশ্চিত? মুছুন"; the second deletes and shows failures in `#aerr`. Edit fills the form, `#adt` from `dt`, `#anen/#acen/#adnen/#adten` from `ne/ce/de/dte`, and `adminImages` from `im`. |
| `shrink(file)` | Resize to ≤1000px JPEG at quality 0.82 (called during save for each new image). |
| `#ai` change handler | Accepts only `image/*` files up to 12 MB, stops at `MAX_IMAGES`, ignores extras with "সর্বোচ্চ ৫টি ছবি রাখা যাবে।" in `#aerr`, clears the input value, and calls `renderAdminImages()`. |
| `renderAdminImages()`, `#aimgs` click handler | Renders escaped thumbnails with cover badge on the first item, `×` remove (revokes preview), and `কভার করুন` (hidden on first; moves item to index 0). |
| `#asave` click handler | Validates name/category/price/step/first amount, disables `#asave`, uploads new files in order with progress `ছবি আপলোড হচ্ছে (২/৩)…` while keeping existing URLs, aborts without saving on upload failure, writes `image_url`/`images`/`details` plus trimmed `name_en`/`description_en`/`details_en`/`category_en` (null when empty), resets/refreshes, calls `rebuildCategoryEnMap()` and `grid()`, and refreshes the list. |
| `#apub` click handler | Refreshes products and the admin list; its HTML label is immediately overwritten to "অনলাইন পণ্য তালিকা রিফ্রেশ করুন". |

### Admin English fields (L2)

- The admin product form has a card titled `ইংরেজি তথ্য (ঐচ্ছিক)` with `#anen` (English name, max 150), `#acen` (English category, max 60), `#acenChips` (chips of unique non-empty `ce` values and `categoryEnMap` values; clicking fills `#acen`), `#adnen` (English short description, max 300), `#adten` (English long description, max 3000), and the hint `খালি রাখলে ইংরেজিতে বাংলা লেখাই দেখা যাবে।`.
- `englishCategoryNames()`, `renderEnCategoryChips()`, and `prefillEnCategory()` manage the English category chips. When the Bengali category (`#ac`) is typed or chosen and `#acen` is empty, `prefillEnCategory()` fills `#acen` from `categoryEnMap`; it never overwrites text the admin typed.
- Saved values are trimmed; blank fields are stored as `null`. Editing an older product without English data leaves the four fields empty and saves without errors.
- Admin labels, the `EN ✓` badge, and the `ইংরেজি নাম বাকি: N টি` counter stay Bengali; the counter is hidden when every product has an English name.

Observed admin-form quirks:

- The measure-unit confirmation test uses `step>=100` after converting grams/ml to kg/L. In practice this means 100 **kg/L**, not 100 grams/ml, so the confirmation is effectively never shown for normal gram steps. `(observed)`
- The step preview text mentions "৫০ বা তার বেশি" for grams/ml, but the actual validator accepts any two-decimal kg/L value, so 10g and 20g steps are also accepted. `(observed)`
- `parseInt` is used for price, so prices are whole taka in practice.

### Admin orders

| Function | Purpose |
| --- | --- |
| `oMsg(text, ok)`, `orderItems(order)`, `orderWhen(order)`, `orderDateTime(value)` | Message to `#oerr`, normalise `items` (array or JSON string), and format order/update dates in Bengali (`bn-BD`) with `Asia/Dhaka` (`orderDateTime()` shared by cards and update history). |
| `orderUpdates(order)`, `diffFieldLabel(field)`, `diffFieldValue(value)`, `orderUpdateHistoryHTML(order)`, `orderUpdatesSummary(order)` | Parse `updates` jsonb, map diff field names to Bengali labels (`নাম`, `ফোন`, `ঠিকানা`, `পেমেন্ট`, `TrxID`, `অগ্রিম পেমেন্ট`, `নির্দেশনা`), render the `আপডেট ইতিহাস` section (every update with Bengali date-time, added items using `formatQtyBn()`/`bnDigits()`, note, new TrxID, and `⚠️ label: value` diffs), and build the one-cell `Update notes` CSV summary. All inserted values use `esc()`. |
| `orderStatusOf(order)`, `visibleOrders()`, `pendingOrderCount()` | Treat missing/unknown status as `Pending`; filter cached orders by `orderFilter`; count `Pending` rows among the loaded orders. |
| `ordersSelectFocused()` | True when `document.activeElement` is a `<select>` inside `#olist`; prevents refresh from replacing an open status control. |
| `renderOrderFilters()` | Renders `#ofilters` chips with Bengali counts via `bnDigits()` (admin stays Bengali in English): `সব (total)` plus one chip per status with `data-f`; marks the active filter `selected`. |
| `updateOrdersTabLabel()` | Sets `#tabOrders` to `অর্ডারসমূহ` plus ` (pending)` when any loaded order is Pending. |
| `loadOrders(options)` | Requires `sb` and `adminUser`; ignores calls while loading; selects newest activity first with `.order("last_activity_at", {ascending: false}).limit(200)`; non-silent calls show loading text in `#oerr`; finally updates filters/tab counts and re-renders `oList()`. A `{silent:true}` refresh skips `oList()` if a status select is focused. |
| `oList()` | Cards for `visibleOrders()` with items, totals, payment/TrxID/note, normalised phone `tel:` link, optional customer email, amber `আপডেট ×N` pill (reusing `.rv-pill.pending`) when `update_count > 0`, the `আপডেট ইতিহাস` section from `orderUpdateHistoryHTML()`, and a status select. Select values are English codes; visible option labels are Bengali only. Empty filtered list shows "এই তালিকায় কোনো অর্ডার নেই।". |
| `#ofilters` click handler | Delegated chip listener; sets `orderFilter` and re-renders chips and list. |
| `#olist` change handler | Updates status in Supabase, disables the select while saving, shows a Bengali saved/failed tag, updates filters/tab counts on success, and removes the card from the current filtered view if it no longer matches. |
| `csvCell(value)`, `exportOrdersCsv()` | Escape one CSV cell and download a UTF-8 BOM CSV of all loaded orders (ignores the active filter). Existing header order is unchanged: `Order Code,Created At,Customer,Phone,Email,Address,Items,Subtotal,Delivery Fee,Cashback,Total,Payment,TrxID,Note,Status`, with `Updates` (update count) and `Update notes` (one-cell summary of update added items/notes/TrxID/diffs) appended at the END. |
| `admTab(which)`, `openAdm()`, `closeAdm()` | Three-tab switching with `aria-selected` and hidden panels (entering orders renders filters, paints cached rows, then loads; entering reviews renders filters, paints cached rows, then loads), open (login if needed; reloads orders/reviews if that tab is showing and calls `loadPendingReviewCount()` once to set the `#tabReviews` badge before the tab is opened), and close. |
| 60-second auto-refresh | `setInterval` silently calls `loadOrders({silent:true})` only while the page is visible, `#adm` has `on`, `#admOrders` is visible, no load is in flight, and no `#olist` status select is focused. `#orefresh` remains the manual refresh. |

### Admin reviews

| Function | Purpose |
| --- | --- |
| `rMsg(text, ok)`, `adminReviewStatus(review)` | Write a message to `#rerr` (with `.ok` when appropriate); normalize a review status to `pending`, `approved`, or `rejected` (unknown/missing falls back to `pending`). |
| `adminReviewProductName(productId)` | Looks up the product name in `P` by matching `id` to `product_id`; falls back to `পণ্য #ID`. |
| `invalidateReviewCache(productId)` | Deletes the product's entry from the customer-side `reviewsCache` when that cache exists, so a refreshed details page reloads the new moderation state. |
| `recountAdminReviews()`, `renderReviewFilters()` | Recount pending reviews from the loaded `adminReviews`, update the tab label, and render `#rfilters` chips in order `অপেক্ষমাণ`, `প্রকাশিত`, `বাতিল`, `সব` with Bengali `bnDigits()` counts (never translated); the active filter chip has class `selected`. |
| `updateReviewsTabLabel()` | Sets `#tabReviews` to `রিভিউ` plus ` (n)` where `n` is `adminReviewPendingCount`; omits the suffix when the count is `0`. |
| `adminReviewCardHTML(review)`, `rList()` | Render escaped review cards with product name, stars (`reviewStarsHTML`), comment with line breaks as `<br>`, first-name author, `যাচাইকৃত ক্রেতা` badge when `verified`, Bengali date, status pill (`reviewStatusHTML`), and `প্রকাশ করুন` / `বাতিল করুন` / `মুছুন` buttons (approve hidden when already approved; reject hidden when already rejected). `rList()` filters cached rows by `adminReviewFilter` and shows an empty-list message when none match. |
| `loadAdminReviews()` | Requires `sb` and `adminUser`; ignores calls while loading; shows `লোড হচ্ছে...` in `#rerr` and `#rlist`; selects `product_reviews` newest first with `.limit(200)`; updates `adminReviews`, recounts pending, clears `#rerr`, and re-renders filters/tab/list in `finally`; on failure logs `console.error` and shows a Bengali error in `#rerr` while keeping existing cached rows. |
| `loadPendingReviewCount()` | Called once from `openAdm()`; runs an exact head count of `status = "pending"` rows in `product_reviews` and updates the `#tabReviews` badge. Failures are logged with `console.error` and do not block the panel. |
| `adminReviewSetStatus(id, status, button)`, `handleAdminReviewDelete(button)`, `adminReviewDelete(id, button)` | Status change calls `update({status}).eq("id", id)` for `approved`/`rejected`; delete is two-step (`মুছুন` → `নিশ্চিত? মুছুন`) then calls `delete().eq("id", id)`. Success updates the local cache, recounts pending, invalidates the product's customer review cache, clears `#rerr`, and re-renders filters/tab/list. Failure logs `console.error`, restores the button, shows a Bengali error in `#rerr`, and leaves the old list/filter state unchanged. |
| Review admin listeners | `#rfilters` delegated click sets `adminReviewFilter` and re-renders chips/list; `#rlist` delegated click dispatches approve/reject/delete; `#rrefresh` calls `loadAdminReviews()`; `#tabReviews` calls `admTab("reviews")`. |

### Hero search and status bar

| Function | Purpose |
| --- | --- |
| `renderHeroChips()`, `updateResultsBar()` | Six most common categories as chips with `pCat(sample)` labels (category count keys stay raw/stored); clicking a chip sets the search box and query to its displayed label, which matches its category products in both languages; show/hide `#resultsBar` with localized count wording (`resultsText`, Bengali digits in `bn`, plain digits in `en`); chips `aria-label` comes from `data-i18n-aria-label="chipsAria"`. |
| `bindHeroSearch()` | Binds input, submit, chip, and clear handlers for the hero search; chip `data-q` uses the displayed category label and search matches both Bengali and English fields. |
| `getBangladeshHour()`, `stopStatusTimers()` | Current `Asia/Dhaka` hour and timer cleanup. |
| `rotateStatusMessage()`, `renderStatusBar()` | Rotate the three open messages every four seconds via `t("statusOpen0..2")`; choose open/late/closed state via `t("statusLate"/"statusClosed")` and refresh every minute; English hours show `10 PM`/`8 AM`/`9 AM`. |

### Init order

At the top of the file the `LANGUAGE` block runs immediately: `lang` is read from `mb_lang_v1` (default `"bn"`), `updateLangSwitch()` sets initial `aria-pressed`, the single delegated `.langsw button[data-lang]` click listener is bound, and when `lang === "en"` startup immediately sets `<html lang="en">`, `document.title`, and runs `applyStaticTranslations()`. At the end of the file: the product-details listeners are bound (`#productView` delegated click handlers plus `submit`, `input`, and `keydown` review handlers, `#backBtn`, `hashchange`, `resize`, and the header-anchor close listener), then `bindHeroSearch()`, `renderStatusBar()`, `renderHeroChips()`, `grid()`, `render()`, `renderOrderFilters()`, `updateOrdersTabLabel()`, `renderReviewFilters()`, `updateReviewsTabLabel()`, and `refreshProducts()` (unconditionally; it sets the error state when `sb` is null). The customer auth box is initialised once when its section runs. Admin session restore, `cleanOAuthUrl()`, and `maybeResumeReview()` run from `getSession()` inside the Supabase block. `resumeAfterSignIn()`, `routeFromHash()`, `maybeResumeReview()`, and `loadRatingStats()` run at the end of the first successful `applyAll()` after products load, so a direct `#product-ID` URL opens once products are ready and card rating summaries are fetched after each product refresh. Opening a product calls `stopRelatedCarousel()` before rendering and `initRelatedCarousel()` after; closing or changing hash routes stops the carousel first.

### Data shapes

**Client product object** (`P[]`), mapped from `products` in `refreshProducts()`:

```js
{ id: 1, n: "মিনিকেট চাল", c: "মুদি", u: "কেজি", p: 78, d: "…", dt: "…",
  ne: "Miniket Rice", de: "…", dte: "…", ce: "Grocery",
  k: "#0e5a5f", img: "https://…", im: ["https://…"], o: false, s: 1, fq: 0 }
```

`id`←`id`, `n`←`name`, `c`←`category`, `u`←`unit`, `p`←`Number(price)`, `d`←`description || ""`, `dt`←`details || ""`, `ne`←`name_en || ""`, `de`←`description_en || ""`, `dte`←`details_en || ""`, `ce`←`category_en || ""`, `k`←`color || "#216344"`, `im`←`x.images` when non-empty array else `[x.image_url]` when `image_url` exists else `[]`, `img`←`im[0] || ""`, `o`←`Boolean(out_of_stock)`, `s`←`normalizeStep(step)` (invalid → 1), `fq`←`Number(first_qty) || 0`. `created_at` is not kept client-side. Shop cards, search, cart, and checkout render only the cover `img`; the product details view renders the full `im` gallery (with the card-style placeholder when `im` is empty) and the `d`/`dt` text.

Optional English display fields `ne`, `de`, `dte`, `ce` are mapped from `name_en`, `description_en`, `details_en`, `category_en` and used by `pName()`/`pDesc()`/`pCat()`/`pDetails()` only when `lang === "en"` and the field is non-empty; otherwise stored Bengali `n`/`d`/`c`/`dt` is shown. `pCat()` also uses `categoryEnMap[c]` when `ce` is empty. The fallback rule applies everywhere (cards, hero chips, cart, details, related cards, image alt text, document title, WhatsApp prefill, order summary display): an empty or missing English field shows the Bengali text and nothing ever shows `undefined`, an empty name, or a blank card. Stored data values (product names, units, categories, payments, statuses) are never translated; order payloads, the Google Sheet backup, admin lists, and CSV exports keep using Bengali stored `n` and `u`.

**Cart object**: `{ "1": 1.25, "2": 2 }` — string product ids, fractional quantities rounded to two decimals. The badge counts `Object.keys(cart).length`, i.e. distinct products, not total units.

**Saved cart** (`localStorage` key `mb_cart_v1`): same `{ "1": 1.25 }` shape, written on add/remove and after a successful order clears the cart. `loadCart()` ignores non-numeric keys and quantities outside `0 < qty <= 99` and inspects at most 100 keys; `applyAll()` realigns quantities to current product steps and drops missing products. Switching language never rewrites cart quantities or `mb_cart_v1`.

**Saved language** (`localStorage` key `mb_lang_v1`): JSON string `"bn"` or `"en"` written by `setLang()` via `writeStore()`; read at script start and validated so anything other than `"en"` yields `"bn"`. There is no browser-language auto-detection and no other language storage.

**Resume-after-Google state** (`localStorage` key `mb_resume_v1`): `{ ts, name, phone, address, note, pay }`. Saved just before the Google OAuth redirect; older than 15 minutes is ignored, and fields are restored only into empty inputs. TrxID and `paidBefore` are not saved.

**Guest review draft** (`localStorage` key `mb_review_draft_v1`): `{ ts, productId, rating, comment }`. Written only by guest review submit after rating validation and before `startGoogleSignIn(false)` (so no `mb_resume_v1` is written); comment is trimmed; older than 30 minutes, invalid, or unknown-product drafts are cleared. Cleared after auto-save or when returning signed out.

**Review upsert payload** (`product_reviews`): `{ product_id, user_id, rating, comment, status: "pending" }` with `onConflict: "product_id,user_id"`. `comment` is the trimmed text or `null`; the client never sends `author_name`, `verified`, or any status other than `"pending"`.

**Review cache entry** (`reviewsCache` value): `{ userId, stats, reviews, total, own, loadingMore }`, where `stats` is `{ avg, total, stars: {1..5}, starSum }` and `own` is the signed-in customer's raw review row or `null`.

**Card rating summary** (`ratingStats` value): `{ [product_id]: { count, avg } }`, built from `product_rating_stats` rows `{ product_id, review_count, avg_rating }`; zero-count rows are omitted, and an empty object means no card shows stars.

**Admin review moderation payload** (`product_reviews`): status updates send only `{ status: "approved" }` or `{ status: "rejected" }` by row `id`; deletes remove the row by `id`. The admin list keeps the raw up-to-200 newest rows in `adminReviews`.

**`submit_order` RPC arguments** (sent by the browser; no prices, names, totals, status, or order code):

```js
{ p_name: "…", p_phone: "01712345678", p_address: "…",
  p_payment: "ক্যাশ অন ডেলিভারি" | "বিকাশ" | "নগদ",
  p_trx_id: "…" | null, p_note: "…" | null, p_paid_before: true | false,
  p_items: [{ id, qty }] }
```

`p_phone` is normalized (11 digits starting `01`). `p_name`/`p_address`/`p_note`/`p_trx_id` are trimmed; empty `p_trx_id` and `p_note` are sent as `null`. `p_items` contains only product id and quantity. The server-authoritative RPC computes line prices from `products`, delivery tiers, 2% cashback only for bKash/Nagad paid beforehand with a TrxID, totals, and the order code; it keeps one open Pending order per signed-in customer, appends later items to it, and records differences in `updates`. It returns jsonb `{ mode: "created" | "appended", order_code, update_count, items: [{ id, name, qty, price, unit }], added: [...], subtotal, delivery_fee, cashback, total, payment_method, customer_name, phone, address }` or an error whose `message` is one of `AUTH_REQUIRED`, `BLOCKED`, `BAD_PHONE`, `BAD_INPUT`, `BAD_ITEMS`, `OUT_OF_STOCK`, `PRODUCT_GONE`, `BAD_QTY`, `QTY_LIMIT`, `TOO_MANY_UPDATES`, `RATE_LIMIT`, `CODE_FAIL` (with `details` carrying the product id for product/qty errors).

**`get_open_order` RPC result** (called for a signed-in customer when the order sheet opens, right after sign-in, and after each submit): returns jsonb `{ order_code, update_count, items, subtotal, delivery_fee, total, payment_method, customer_name, phone, address }` or `null`. On error the client logs `console.error`, treats it as `null`, hides `#openOrderNote`, and never blocks the sheet.

**Server-side webhook payload** (Supabase Database Webhook → Apps Script): the browser no longer posts to Apps Script and there is no Sheet-backup URL constant in `js/script.js`. The webhook sends order row changes (`INSERT`/`UPDATE`) with the order's stored data/update fields; the Apps Script validates the webhook key, maintains the Sheet, and sends owner-configured email. The exact webhook/Sheet details are in `Google Apps Script and Sheet backup` below; recipient addresses, keys, and URLs stay out of this repository.

**Order `updates[]` entry shape** (server-maintained jsonb on `orders`): `{ n, at, added: [{ id, name, qty, price, unit }], diffs: [{ field, value }], note, trx, paid_before }`. The admin order card displays every entry under `আপডেট ইতিহাস`, and CSV export summarizes them in the final `Updates`/`Update notes` columns.

**Admin product insert/update payload**:

```js
{ name, category, unit, price, step, first_qty, description, details,
  name_en, description_en, details_en, category_en, color, image_url, images, out_of_stock }
```

`first_qty` is `null` when blank. `details` is the trimmed long description or `null`. `name_en`, `description_en`, `details_en`, and `category_en` are trimmed and stored as `null` when empty; Bengali `name`/`category`/`description`/`details` stay the primary stored values. `images` is the ordered array of public image URLs (empty array if none); `image_url` is `images[0] || null`, so the cover is always the first image. `color` reuses the existing product colour on edit, otherwise cycles through `KS`. `created_at` is left to the database default.

## `css/styles.css` guide

The stylesheet is hand-written and intentionally layered: later blocks override earlier blocks. The former dark-mode and legacy delivery-zone blocks have been removed, leaving the forced light theme and component sections below. Read the whole file before adding rules.

### Actual visual system

Despite the early green tokens at the top of the file, the live storefront is a forced light theme: a very light green-tinted page (`--bg: #f4f8f5`) with pure white cards/panels (`--surface: #ffffff`), dark `#111111` ink, muted `#626262` secondary text, `#e8e8e8` borders, and the single green accent `#16803c` (`--accent`).

| Token / value | Actual use |
| --- | --- |
| `#111111` / `#ffffff` | Primary text, order buttons, and pure white card/panel surfaces. |
| `#16803c` (`--accent`) | Single green accent token: logo badge, header cart button, product card add button, in-cart line, floating cart button and badge text, delivery progress fill, added-card highlight, heading accent bar, card-hover border tint, and storefront focus-visible rings (card/cart rules use `var(--accent)`); other admin/status/review/detail green accents still use the same hex. |
| `#f4f8f5` (`--bg`) | Very light green-tinted storefront/details page background behind white cards and panels. |
| `#626262` / `#777` | Muted secondary text. |
| `#e8e8e8`, `#e5e5e5`, `#ddd` | Borders and dividers. |
| `#c62828` | Error text in the admin/auth theme. |
| `#f3f4f6`, `#e5e7eb` | Stepper background and disabled buttons. |
| `--radius-sm: 10px`, `--radius-md: 14px`, `--radius-lg: 18px`, `--radius-pill: 999px` | Shared corner family: small buttons/inputs/controls, media/results bar/hero controls, cards/panels, and pills/chips/floating cart/back button. |
| `--shadow-rest`, `--shadow-raised` | Two-level green-tinted shadow family: resting cards/info/panels vs raised card hover and floating elements. |
| `--space-1` through `--space-7` (`4px, 8px, 12px, 16px, 24px, 32px, 40px`) | Shared spacing scale for section rhythm, panel/card padding, and gaps. |
| `Hind Siliguri` | Body and heading font; the only webfont loaded in `index.html`. |

The early `:root` tokens (`--brand: #174c35`, `--gold: #d9a441`, etc.) are overridden around the "Professional white storefront theme" block. That block defines the live `--bg`/`--surface`/`--ink`/`--muted`/`--line` palette, `--accent: #16803c`, the radius/shadow/spacing token scales, and the base white-card restyle. The former dark-mode media query and `[data-theme="dark"]` blocks were removed; the page is forced light.

The `/* ===== STOREFRONT POLISH ===== */` block (before tactile motion) applies those tokens only to the storefront, product-details/reviews pages, and related row. Hierarchy: `#menu > .wrap > h2` ("সব পণ্য") and other storefront section headings are a clear step above card titles — home heading `clamp(26px,4.2vw,34px)` weight 700 with a short green accent bar, details/reviews `h2` 22px, contact `h3` 21px, review form title 19px; card titles are 18px weight 700, the `#111` price stays the boldest card element at 20px weight 700, and descriptions/body copy are 14px or more. Spacing rhythm comes from `#menu`/`#contact` vertical padding (`24px 0 32px` / `32px 0 40px`), a 16px grid gap, card body padding `12px 12px 16px` with 8px inner gaps, 24px info-card padding (16px on small screens), 16px gaps between details/review/related sections, and a 16px results-bar bottom margin. Cards sit on the tinted background as white panels with `--radius-lg` corners, a 1px `--line` border, and `--shadow-rest`; buttons/controls use `--radius-sm`, media/results bar/hero controls use `--radius-md`, and chips/floating cart/back button use `--radius-pill`. On fine-hover desktop only, `.item:hover` lifts `4px` over `180ms ease-out` and swaps to `--shadow-raised`; touch/coarse pointers keep cards still with the resting shadow. The results bar fades/slides in when shown (`resultsIn`, `.22s ease-out`), and the details view fades/rises on open (`pvIn`, `.28s ease-out`). Accent focus-visible rings cover header/main/footer interactive elements, the floating cart, back button, drawer, and sheet. Under `prefers-reduced-motion: reduce` those results/details animations are removed, card transitions are disabled, and cards do not lift. `#drawer`, `#sheet`, and `#adm` are not restyled: they keep their forced white backgrounds, dark text, existing corners, and admin/login appearance.

Product cards (`.item`) share the `18px` radius, subtle `1px` `#e8e8e8` border, and resting shadow/raised hover shadow, square `aspect-ratio:1/1` cover images and placeholder swatches with `object-fit:cover`, two-line clamped 18px product names, a larger bold `#111` price (`20px`) with a smaller muted `#626262` 14px `/ unit` part, 14px description text, and bottom-aligned add/stepper controls (`.ctl{margin-top:auto}`). Out-of-stock cards keep a grey disabled control with darker readable text; `.grid` uses 16px gaps and adds `80px` plus bottom safe-area padding so the floating cart clears the last row. Related-carousel cards reuse these shared `.item` styles, and the details/reviews panels use the same corner/shadow family; the separate details-page price/layout is unchanged.

Wallet-off checkout styles sit next to the `.pay` rules: `.pay.wallet-off` uses a two-column grid with COD on a full first row, disabled wallet labels get `#fafafa` background, `#e2e2e2` border, muted `#737373` text, `#6b7280` `.pay-soon` badge on `#f1f2f4`, default cursor and `pointer-events:none`, and the radio itself uses `opacity:.5`. These rules add no `!important`; the badge hides with the existing `[hidden]` rule when the flag is on.

Tactile motion is CSS-only and lives at the end of the stylesheet under `/* ===== TACTILE MOTION ===== */`. Pressable controls (card `.ctl .add` with `.stepper button`, header cart `.cartbtn`, `.floating-cart`, `#order`, `#sheetbtn`, `#doneClose`, details `.pv-buynow`/`.pv-outline`, `.rv-submit`, `.auth-btn`, `.langsw button`, `.hero-search button`, `.hero-chip`) use the individual `scale` property rather than `transform`, so `.fly-chip`, `cartBump`, and `authPulse` keep their transforms: pressing (`:active:not(:disabled)`) squishes to `scale:.95` in `80ms`, and releasing springs back over `220ms` with a small overshoot (`cubic-bezier(.34,2,.64,1)`). Disabled buttons and admin panel buttons (`#adm`) never scale. `#drawer` and `#sheet` open with `transform .35s cubic-bezier(.22,1,.36,1)` and close faster at `.25s ease-out` (visibility flips after the slide closes); `#mm` opens with `opacity`/`translate` over `350ms` via `@starting-style`, while its `hidden` attribute still closes it instantly. `@media(prefers-reduced-motion:reduce)` removes the press scale and disables these panel/menu transitions. No new `!important`.

The order confirmation icon in `#orderDone` is an animated inline SVG (no library, no JS change): `.done-ring` draws first for `450ms` (`ease-out`), then `.done-tick` draws for `300ms` (`ease-out`) after a `450ms` delay, both toggled through `stroke-dasharray`/`stroke-dashoffset` and explicitly coloured `#16803c` with `fill:none` so they stay readable inside the forced white sheet. Because `#orderDone` is toggled with the `hidden` attribute, the animation restarts each time the confirmation screen is shown (both created and appended confirmations); switching language while it is open leaves the finished icon intact. Under `prefers-reduced-motion: reduce` the animation is removed and both strokes render complete immediately.

### Section comment blocks

| Comment block | What it contains |
| --- | --- |
| `/* WhatsApp button in the header navigation */` | Green WhatsApp header link. |
| `/* Cart and checkout readability: white panels with clear black text */` | Forced white drawer/sheet, black text, button colours. |
| `/* Professional white storefront theme */` | The overriding light theme tokens (`--bg` tint `#f4f8f5`, white `--surface`, ink/muted/line palette, reused `--accent`, `--radius-sm/md/lg/pill`, `--shadow-rest/raised`, `--space-1..7`) and base storefront restyle. |
| `/* ===== HERO ===== */` | Photo background, top-heavy dark green-black gradient overlay (80% → 52%, strongest behind heading/search/chips so white text stays readable without hiding the photo), white search field, solid white `.hero-chip` pills with `#111` text and 1px `#d5ddd8` border (hover `#f3f4f6` + accent border), trust list, and ≤650px mobile hiding; ≤430px input uses 14px text with `10px 8px` padding so the Bengali placeholder fits at 360px. Scoped to `.hero*`; admin `.chip`/`.chip.selected` unchanged. No `!important` additions. |
| `/* ===== STATUS BAR ===== */` | Bar layout, dot colours, fade transition. |
| `/* Product-name visibility fix... */`, `/* Requested small visual updates... */` | White swatches, blue initials, readable product text, 40px-tall green logo badge. |
| `/* Floating cart (bottom-right) and add-to-cart feedback */` | Floating cart button, badge, and delivery progress block; button, badge text, and progress fill use `var(--accent)`. |
| `/* Product flying into the cart */`, `/* Cart badge bump when an item lands */` | `.fly-chip` animation clone and `cartBump` keyframes. |
| `/* ===== PRODUCT CARD CONTROLS ===== */` | Bottom-pinned add button and stepper edges, accent in-cart line, grey disabled out-of-stock control, narrow-card rules; related cards share the same `.item` styles. |
| `/* ===== RESULTS BAR ===== */`, `/* Small-screen header: icon-only buttons... */` | Result bar and clear button; responsive header hiding labels. |
| `/* Order submitted state */` | Confirmation icon (`.doneicon`: 66x66 centred inline SVG with a green `#16803c` ring and tick on `fill:none` inside the white `#sheet`; ring draws in `450ms ease-out`, then tick draws in `300ms ease-out` after a `450ms` delay), kicker, summary, code chip, and reduced-motion override showing the finished icon immediately. |
| `/* Admin tabs */`, `/* Admin orders list */` | Product/orders tabs; order cards, totals, status controls, CSV message, `.ocard .ohead .rv-pill` update-badge spacing, and `.ohistory` update-history block (dashed divider, 14px text, heading, summary); `.open-order-note` checkout notice paragraphs reuse the auth-box styling with a bold estimate line. No new `!important` (23 on 15 lines). |
| `/* ===== ADMIN FORM ===== */`, `/* Admin panel always uses the light storefront palette... */` | Cards, chips, switch, badges, buttons, narrow two-column rules; `#adm` forced light variables. |
| `/* ===== ADMIN IMAGES ===== */` | `#aimgs` thumbnail grid, square covers, green cover pill, `×` remove circle, and full-width `কভার করুন` strip. |
| `/* ===== STEP PREVIEW & HINTS ===== */` | Preview text and hint colours. |
| `/* ===== CUSTOMER AUTH (CHECKOUT) ===== */` | Auth box, note, Google button, user row, sign-out, attention highlight. |
| `/* ===== LOADING SKELETON ===== */` | Skeleton card shapes, shimmer animation, reduced-motion fallback, and the one-time `.item.reveal-in` first-load card reveal (`cardReveal`, `0.36s ease-out backwards`, `40ms` stagger for the first 8 cards, `translate`/`opacity`, disabled under reduced motion). |
| `/* ===== LOGIN DIALOG ===== */` | Native `<dialog>` width/backdrop, form grid, inputs, checkbox row, and error text. |
| `/* ===== AFTER-HOURS DIALOG ===== */` | Customer-facing `<dialog class="ahdlg">`: white `18px`-radius panel (`min(400px, 100vw - 32px)`, `22px` padding, soft shadow), explicit ink/muted text at `15px+`, soft dark backdrop, full-width stacked buttons on mobile (`48px` min height, `.ah-yes` in `var(--accent)` with white text, `.ah-no` white/outlined) that become a two-column row at `≥440px`. No `!important` additions. |
| `/* ===== PRODUCT DETAILS ===== */` | `body.viewing-product` hiding of home sections, pointer cursor on cards, `.pv` cards and gaps, gallery slides/thumbnails/dots/desktop arrows, info table, `.backfab`, the ≥860px two-column layout, and reduced-motion overrides; the later STOREFRONT POLISH block sets the shared white-panel radius/shadow/padding and gaps here without changing this layout. |
| `/* ===== CARD RATINGS ===== */` | `.rate` flex row (gap 4px, 14px, zero min-height, hidden when `:empty`), 14px `.rate-stars` with `#f5a524` filled and `#ccc` empty stars, bold `.rate-num`, and muted `#626262` `.rate-cnt`. No `!important` additions. |
| `/* ===== RELATED CAROUSEL ===== */` | `.rel-wrap` positioning, `.rel-row` flex scroll-snap row (12px gap, hidden scrollbars), related card widths 170px (210px at ≥860px), `.dragging` state, image drag suppression, desktop-only 44px circular white arrow buttons with 26px glyphs/soft shadow/`#f3f4f6` hover, `aria-disabled` opacity and `pointer-events`, `[hidden]` override, and reduced-motion override. No `!important` additions. |
| `/* ===== LANGUAGE SWITCH ===== */` | `.langsw` quiet pill (`1px solid #ddd`, white background), at least 40×40px buttons with weight 600, inactive `#626262` (hover `#f5f5f5`), active `#ecfdf5` tint with `#0f6b35` text (same palette as `.chip.selected`), plus `@media(max-width:430px)`/`@media(max-width:380px)` header guards (padding/gap tightening, icon-only WhatsApp/menu 40×40px, nowrap compact logo and cart label, 40px-tall logo pill aligned with the controls) so logo + switch + WhatsApp + cart + menu fit at 360px without wrapping. No `!important` additions. |
| `/* ===== REVIEWS ===== */` | Rating link, star colours (`#ccc`/`#f5a524`), summary (single column, two columns ≥600px), five 8px bars with `#eee` tracks and `#f5a524` fill, 1px `#eee` separators, review items/verified badge, 44px picker buttons (transparent, 28px glyphs), counter/textarea, status pills (`#ecfdf5/#0f6b35`, `#fff7e6/#9a6700`, `#fef2f2/#b42318`), submit/delete/more/retry controls, and 360px adjustments. No `!important` additions. |
| `/* ===== ADMIN REVIEWS ===== */` | `#rlist` grid, `.rvc` review cards (1px `#e8e8e8` border, 12px radius, 12px padding, 10px gap), card header/action rows, 40px action buttons, and red delete button; reuses `.rv-pill` and `.rv-verified` from REVIEWS. No `!important` additions. |
| `/* ===== STOREFRONT POLISH ===== */` | Applies the radius/shadow/spacing tokens and hierarchy to the storefront, details/reviews and related row: heading size/weight step with green accent bar (`#menu > .wrap > h2`, `.pv h2`), 18px card titles vs 20px boldest prices and 14px+ descriptions/body, section rhythm (`#menu`/`#contact`, 16px grid/panel gaps, card/info padding), white cards/panels on the tinted page with `--shadow-rest`, fine-hover desktop card lift `-4px`/`--shadow-raised` over `180ms ease-out` (touch stays still), consistent corners on controls/chips/media/inputs, `resultsIn` results-bar and `pvIn` details-view entrances, accent `:focus-visible` rings for header/main/footer/floating cart/back/drawer/sheet, and reduced-motion overrides. Drawer/sheet/admin rules are untouched. No `!important` additions. |
| `/* ===== TACTILE MOTION ===== */` | Press feedback via `scale` (`.95` on `:active:not(:disabled)` in `80ms`, `220ms` overshoot spring-back `cubic-bezier(.34,2,.64,1)` on release) for card add/stepper, header cart, floating cart, order/drawer checkout/done buttons, details buy/outline, review submit, Google button, language switch, hero search and hero chips; disabled and `#adm` buttons excluded. Drawer/sheet open `350ms cubic-bezier(.22,1,.36,1)` and close `250ms ease-out`; mobile menu opens `350ms` opacity/translate via `@starting-style`; reduced-motion block removes the press scale and transitions. No `!important` additions. |

### `!important` and specificity

- There are **23** `!important` occurrences on **15** lines, concentrated in the forced white drawer/sheet/admin rules and a few small-screen overrides.
- Because `#drawer`, `#sheet`, and `#adm` force white backgrounds and black text, any new panel inside them must set explicit colours rather than relying on the early theme tokens.
- `.f label` (one class + one element) out-specifies `.chk` (one class), so the checkout `.chk` checkbox computes as `display:grid` rather than the intended flex row. It still renders correctly; do not "fix" it without a visual check. `(observed)`
- Avoid adding new `!important` declarations. Scope new rules to the panel or component instead.

## Business rules (as implemented)

### Delivery fees

| Subtotal (`sub()`) | Delivery fee |
| --- | --- |
| Less than 1,000 taka | 50 taka |
| 1,000–1,499 taka | 30 taka |
| 1,500 taka or more | Free (0 taka) |

The subtotal is the sum of each line's `Math.round(price × qty)`, not a single rounding of the raw sum. The progress bar uses `subtotal / 1500` capped at 100%. The same tiers are implemented in the SQL `submit_order` function (server-authoritative) and in the website constants/helpers—change both together, or the displayed fee/estimate can disagree with the stored order. `openOrderEstimate()` applies these same tiers to the merged open-order + cart lines.

### Cashback

- Only `বিকাশ` and `নগদ` orders are eligible; the customer must tick `#paidBefore` ("আমি অর্ডার নিশ্চিত করার আগেই পেমেন্ট সম্পন্ন করেছি") and enter a non-empty TrxID, otherwise the order is not submitted.
- **Wallet payments are currently switched off** by `WALLET_PAYMENTS_ENABLED=false`, so this cashback path is unreachable in the current checkout: `#payNote` and the advance-payment fields are hidden, wallet validation never runs, and every order is sent as COD. The code and rules below stay in place and work again when the constant is set to `true`.
- Cashback is `Math.round(subtotal × 0.02)` — 2% of the item subtotal, not of the total including delivery — stored in `orders.cashback` and not subtracted from `total`. When items are appended to an open order, the server applies 2% only to the added portion; the rule lives in the SQL `submit_order` function and must be kept in sync with the website constants/UI note.
- The UI note says 20 taka per 1,000 taka, which matches the 2% rule for whole-thousand amounts. The browser does not compute or send cashback any more; `submit_order` returns it.

### Payment methods

Wallet payments are switched off by one JavaScript constant in `js/script.js`: `const WALLET_PAYMENTS_ENABLED=false;`. To re-enable bKash and Nagad later, change that one value to `true`; no HTML, CSS, or database edits are needed.

While `WALLET_PAYMENTS_ENABLED` is `false`:

- Cash on Delivery is the only selectable payment. Startup, language switches, payment changes, and restore/resume all keep COD checked.
- The `বিকাশ` and `নগদ` radios stay in their original order and keep their exact Bengali `value` attributes, but are `disabled`, faded (muted text, grey background/border, default cursor, `pointer-events:none`), and placed on a second row under COD in two columns at 360px and desktop.
- Each disabled wallet option shows a small muted badge: `শীঘ্রই আসছে` in Bengali and `Coming soon` in English (I18N key `paySoon`).
- `#payNote` and `#advancePaymentFields` are hidden with the `hidden` attribute, and `#trxid`/`#paidBefore` are cleared.
- `restorePayment()` skips disabled radios and falls back to COD, so an old Google resume containing `বিকাশ` or `নগদ` still restores the other fields without breaking and selects COD.
- The order handler sends `p_payment: "ক্যাশ অন ডেলিভারি"` (with `p_trx_id: null` and `p_paid_before: false`) even if a wallet radio were forced checked. Wallet validation and cashback code remain in the file but are unreachable.

When `WALLET_PAYMENTS_ENABLED` is `true`, the earlier behaviour returns: wallet radios are enabled and selectable, `.pay` returns to its flex layout, badges are hidden via `hidden`, `#payNote` is shown, `#advancePaymentFields` shows for bKash/Nagad, wallet validation runs, restore/resume can select a saved wallet option, and `p_payment` can be a wallet value again.

| UI value | Behaviour (when wallet payments are enabled) |
| --- | --- |
| `ক্যাশ অন ডেলিভারি` | Default checked; advance-payment fields hidden. |
| `বিকাশ` | Shows TrxID and paid-before fields; requires both for submission. |
| `নগদ` | Same as bKash. |

The exact Bengali strings are the stored values and the JavaScript comparison keys. Changing them requires a coordinated code and database migration; otherwise old orders, CSV exports, and the payment branch break.

### After-hours confirmation

The order handler computes the hour in `Asia/Dhaka` with `getBangladeshHour()` (unchanged). If `hour >= 21` (21:00–23:59) or `hour < 8` (00:00–07:59), it shows the in-page native `<dialog id="afterHoursDialog">` (outside `#sheet`) via `askAfterHours(kind)` instead of `window.confirm()`. The dialog uses the existing `afterHoursLate` wording for late night and `afterHoursEarly` for before opening, with the new `afterHoursTitle`, `afterHoursYes`, and `afterHoursNo` I18N keys for its title and buttons (Bengali and English). Before the dialog opens, `submitting=true` and `#order.disabled=true` are set so double clicks cannot open it twice or submit twice. Choosing Yes resolves `true` and continues to the unchanged `submit_order` flow; choosing No, pressing Esc, or clicking the backdrop resolves `false`, closes the dialog, restores the order button, shows `errAfterHoursDeclined` in `#err`, and sends nothing. Clicking inside the panel (including its padding) does not dismiss it. Only when `showModal` is unsupported does `askAfterHours()` fall back to `window.confirm(t(key))`, so orders are never blocked. The rule remains browser-side only; `TODO(owner): decide whether after-hours ordering should also be enforced at the database/server level`.

To test in desktop Chrome: open the page, add a product to the cart, sign in, open the order sheet, and fill name/mobile/address. In DevTools Console set `getBangladeshHour = () => 23` and click **Confirm order** to see the late-night wording (`afterHoursLate`); set `getBangladeshHour = () => 3` to see the early-morning wording (`afterHoursEarly`); set `getBangladeshHour = () => 12` to confirm daytime orders skip the dialog. Switch `বাং | EN` before clicking to check both languages, then reload the page to restore the real clock.

### Status bar

| Bangladesh hour | State | Message/behaviour |
| --- | --- | --- |
| 08–20 | Open | Green dot; rotates three messages every 4s unless reduced motion is requested. |
| 21 | Late | Amber dot; "দোকান খোলা আছে · রাত ৯টার পর অর্ডার আগামীকাল সকাল ৮–৯টায় পৌঁছাবে". |
| 22–07 | Closed | Grey dot; "এখন বন্ধ · সকাল ৮টায় খুলবে। অর্ডার দিয়ে রাখতে পারেন।" |

The bar re-renders every 60 seconds and always uses `Asia/Dhaka`.

### Quantity, step, and rounding rules

- Units: `পিস`, `কেজি`, `লিটার`, `প্যাকেট`, `ডজন`, `বোতল`, `বস্তা`, `হালি`, `কেস`.
- Only `কেজি` and `লিটার` are "measure" units. Stored values are kg/L; admin input is grams/ml.
- A product's `step` is the smallest increment a customer can add: 0.05–999 with at most two decimals; invalid/missing becomes 1. `MAX_QTY` is 99, and the maximum is the largest step multiple at or below 99.
- On first add, use `first_qty` if it is a step multiple and positive; otherwise use the smallest step multiple at or above 1, capped at the maximum.
- Card and drawer steppers add/subtract exactly one `step`; crossing zero removes the item.
- `applyAll()` rounds existing cart quantities up to the next step after products load, and drops ids that no longer exist.
- Line totals are rounded to whole taka; the subtotal is the sum of those rounded lines; the cart badge counts distinct products, not units.
- `formatQty` shows kg/L as `X কেজি Y গ্রাম` or `X লিটার Y মিলি` using rounded grams/ml in Bengali (`250 g`/`1 kg 250 g`, `L`/`ml` in English); `formatQtyBn` keeps the Bengali form for admin/payloads.

### Order codes, server pricing, and validation

- Order code format (generated by the `submit_order` RPC, not the browser): `MB-` + six-digit Bangladesh date (`yymmdd`) + `-` + four random code characters, e.g. `MB-261216-7KQ9`. The browser no longer has `generateOrderCode()`/`CODE_CHARS`, no longer sends an order code, and no longer retries on `23505`; the server owns generation and uniqueness.
- **Server-authoritative pricing:** the browser sends only `{id, qty}` lines. `submit_order` reads current `products` prices, computes whole-taka rounded line totals, subtotal, delivery fee, 2% cashback (only bKash/Nagad paid beforehand with a TrxID), and total, and returns those numbers; the confirmation renders from the RPC result. The delivery tiers and cashback rule are duplicated between the website constants/helpers and the SQL function and must change together.
- **One open Pending order per signed-in customer:** `submit_order` reuses the customer's open Pending order and returns `mode: "appended"`, appending items and recording an `updates[]` entry (`n`, `at`, `added`, `diffs`, `note`, `trx`, `paid_before`) plus increasing `update_count`; otherwise it returns `mode: "created"`. The server keeps the open order's original name/phone/address/payment and logs differences in `updates[].diffs`. Documented server limits: at most 10 additions to one order, 100 lines, and 8 new orders per 24 hours, enforced through error codes `TOO_MANY_UPDATES`, `QTY_LIMIT`, and `RATE_LIMIT`.
- **Open-order notice:** when signed in, `refreshOpenOrder()` calls `get_open_order` on sheet open, after sign-in, and after each submit. When an open order exists, `#openOrderNote` shows its code and current total, explains that cart items will be added to that order and that name/phone/address stay as before (changes go in Special instructions), and shows the estimated total after merging open-order and cart lines (same product id AND same price merge quantities; otherwise separate lines; same rounding and delivery tiers). It prefills empty `#nm`/`#ph`/`#ad` from the open order.
- Required fields: name, phone, address.
- Phone validation: `normalizePhone()` converts Bengali digits and strips spaces, hyphens, and optional `+88`/`88`; the result must match the exact client regex `/^01[3-9]\d{8}$/` (previously the regex itself accepted an optional `+88`/`88` prefix; the stricter regex is now in place while `normalizePhone()` still strips prefixes). The normalised phone is sent to `submit_order` and stored.
- The order button is disabled with "অর্ডার পাঠানো হচ্ছে..." during the RPC call; on failure it is restored with the mapped error message (in `#err`, tracked by key/vars so it re-translates). Submission is refused while products are still loading or failed.
- Wallet orders require advance payment before confirmation; COD orders do not. While `WALLET_PAYMENTS_ENABLED` is false the wallet branch is unreachable: the handler forces `p_payment` to `ক্যাশ অন ডেলিভারি` and sends `p_trx_id: null`, `p_paid_before: false`.
- **Error mapping:** RPC `error.message` values map through `orderErrorKey()`: `BLOCKED`→`errBlocked`, `TOO_MANY_UPDATES`→`errTooManyUpdates`, `RATE_LIMIT`→`errRateLimit`, `OUT_OF_STOCK`→`errOutOfStock` (product name from `error.details` via `pName()` with product id retained for language re-render, generic fallback), `PRODUCT_GONE`→`errProductGone` then `refreshProducts()` so `applyAll()` prunes the cart and `sum()` refreshes the summary, `BAD_QTY`/`QTY_LIMIT`→`errBadQty`, `BAD_PHONE`→`errPhoneInvalid`, `BAD_INPUT`/`BAD_ITEMS`→`errBadInput`, `AUTH_REQUIRED`→clears stale `customerUser`/`errSignInRequired` plus `focusGoogleSignIn()`, and `CODE_FAIL`/unknown/network failure→`errOrderFailed`.

### Saved cart and Google resume 

- The cart is loaded from `localStorage` key `mb_cart_v1` on page start, saved after add/remove and after a successful order clears it, and sanitised by `loadCart()`. `applyAll()` realigns quantities to product steps and drops products that no longer exist.
- Before the Google OAuth redirect, `#googleSignIn` writes `{ts, name, phone, address, note, pay}` to `mb_resume_v1`. After products load, `resumeAfterSignIn()` ignores entries older than 15 minutes, fills only empty fields, restores the payment radio, reopens the order sheet, and shows the success/failure auth message based on the returned session. `restorePayment()` only selects an enabled radio; an old saved `বিকাশ`/`নগদ` value falls back to COD while `WALLET_PAYMENTS_ENABLED` is false, and restores that wallet option again when the flag is true.
- `cleanOAuthUrl()` strips OAuth `code`/`error` query parameters and a bare trailing `#` after session restore without reloading the page.

### Product images and long description

- The admin image manager keeps at most `MAX_IMAGES = 5` images per product in the UI; the database column supports at most 8 per the owner's schema.
- `#ai` accepts only `image/*` files up to 12 MB. Extra files beyond 5 are ignored with `সর্বোচ্চ ৫টি ছবি রাখা যাবে।` in `#aerr`; the input value is cleared after every pick so the same file can be selected again.
- Draft images live in `adminImages`: saved images are `{url}`, newly picked files are `{file, preview}`. Removing an item, resetting the form, editing another product, or completing a save revokes preview object URLs.
- The first image is the cover, labelled `কভার`. `কভার করুন` moves that item to index 0 and is hidden on the first item; `×` removes the item. Saving writes `images = urls` in order and `image_url = urls[0] || null`; removing all images saves `image_url: null` and `images: []`.
- During save, `#asave` is disabled and each new file is resized with `shrink()` and uploaded in order with progress text `ছবি আপলোড হচ্ছে (২/৩)…` using the `product-images` bucket and the existing unique-path scheme. Existing saved URLs are kept without re-uploading. Any upload failure shows an error in `#aerr`, re-enables the button, and does not insert or update the product.
- Products with only legacy `image_url` (empty/missing `images`) are treated as `images = [image_url]`; editing and saving without touching images keeps the URL as cover. Shop cards, search, cart, and checkout still render only `img` (the cover); `dt` is not rendered on shop pages yet.
- `#adt` is the optional long description (textarea `maxlength="3000"`). Save trims it and stores `details` as the value or `null` when blank; edit fills it from `dt`.

### Product details view

- **Hash routes:** the only product route is `/^#product-(\d+)$/`, handled by `routeFromHash()` on `hashchange` and at the end of `applyAll()`. `#menu`, `#contact`, `#top`, empty hash, a bare `#`, and OAuth `#access_token=...` hashes never open the details view; if a view is open they close it and the router leaves those hashes untouched. Unknown or removed ids show the home page and clean the URL with `history.replaceState(null, "", pathname + search)`. A `#product-ID` change while products are still loading is remembered in `pendingProductId` and opened after the first successful load.
- **Open/close and back button:** `openProduct(id)` saves `window.scrollY` and `document.title` only on the first open (not when moving between related products), calls `stopRelatedCarousel()` before rendering, shows `#productView`, adds `body.viewing-product`, shows `#backBtn`, initialises the related carousel, scrolls to top, focuses the product title (`tabindex="-1"`), and sets `document.title` to `<name> | মনোহারি বাজার` in Bengali or `<display name> | Monohari Bazar` in English (`productDocumentTitle()`). `closeProduct()` calls `stopRelatedCarousel()` first, then reverses those changes and restores the home title/scroll. `#backBtn` is positioned at `header.offsetHeight + 8` px (updated on open and resize), left 12px, with z-index above the page and below the drawer/dialog overlays. If details was opened from a card or related link (`productNavFromSite`), back calls `history.back()`; on a direct link it replaces the product hash with the clean path and calls `closeProduct()`.
- **Gallery:** slides scroll horizontally with `scroll-snap-type: x mandatory` and hidden scrollbar; every image is one square `object-fit: contain` slide on a light background, first image eager and the rest `loading="lazy"`. Thumbnails are 64px buttons with the active one bordered `#16803c`; dots are shown on mobile and prev/next arrows on desktop when there is more than one image. Products with no images show a large card-style placeholder tile with the first letter. Scroll events, thumbnails, dots, and arrows all update the active slide indicator.
- **Details content:** category chip (`pCat()`), `<h1>` name (`pName()`), large price (`money()`) with `/ unit` (`unitLabel()`), stock badge (`t("inStock")` / `t("outOfStock")`), the same card controls plus in-cart line, and `t("buyNow")` (adds `firstQtyFor(product)` only when the product is not already in the cart, then opens the cart drawer with `open_()`). Out-of-stock products show a disabled `t("outOfStock")` control and disabled buy button. `t("detailsHeading")` shows `pDesc()` as a lead paragraph when present, stored `dt` split on newlines into escaped paragraphs, and the localized info table (`infoCategory`, `infoUnit`, `infoMinQty` from `normalizeStep`/`formatQty`, `infoDelivery` from the fee constants via `t("deliveryInfo")`/`money()`/`bn()`, `infoPayment`/`infoPaymentValue`); if both `d` and `dt` are empty only the table is shown. Gallery arrows, thumbnail/dot labels, image alt text, and button labels use `t()`; the Bengali dictionary values are identical to the previous strings.
- **Contact links:** `t("callOrder")` and `t("waAsk")` are contact-only links; the phone number and WhatsApp number are read at render time from the existing `tel:` and `wa.me/` anchors in `#contact` (no numbers duplicated in JavaScript). The WhatsApp link opens with a pre-filled message in the current language (`t("waAskText")`, containing `pName(product)`).
- **Related products and carousel:** up to `RELATED_MAX` (`10`) products are chosen once per open: same category excluding self (in-stock first), then random in-stock products from other categories to fill to 10. They render with `productCardHTML()` inside `.rel-wrap` → `.rel-row` (horizontal scroll-snap, cards 170px wide and 210px at ≥860px) with `.rel-nav.prev`/`.rel-nav.next` arrows. Desktop pointers matching `(hover:hover) and (pointer:fine)` get 44px arrows that scroll by 80% of `row.clientWidth` (smooth unless reduced motion; `aria-disabled` and `.is-disabled` at the ends; both hidden when there is no overflow), mouse drag with the `dragging` class (a >5px drag swallows the next click in capture phase so normal card clicks and steppers still work), and a 2.5s autoplay that advances one card width plus gap and loops smoothly to the start. Autoplay is skipped when there is no overflow, reduced motion is on, or the pointer is over the carousel, focus is inside, the tab is hidden, or a drag is active. Touch devices keep native horizontal swipe and never show arrows or autoplay. `stopRelatedCarousel()` clears the single interval, timers, rAF, and listeners before every render, in `closeProduct()`, and at the start of `routeFromHash()`. Their steppers use the same shared handler, cart changes update grid/details/related/drawer controls through `refreshCardControl()`, and tapping a related card navigates to its own `#product-ID` without re-shuffling the current list.
- **Card navigation and header links:** tapping a grid card outside `[data-ctl]`, buttons, or links navigates to `#product-ID` (including out-of-stock cards); card steppers and `যোগ করুন` only change the cart. The header/mobile-menu links to `#menu`, `#contact`, and `#top` close an open details view before scrolling. The header search button and mobile-menu search item are gone, so hero search is the only search control. Existing cart, checkout, order, auth, admin, status-bar, and delivery logic is unchanged.

### Product reviews and ratings

- **Placement and loading:** each product details page contains `#pvReviews` (`t("reviewsTitle")`, Bengali `রিভিউ ও রেটিং`) after the details card and before the related products. `openProduct()` renders the `t("reviewsLoading")` placeholder and calls `loadReviews(product.id)` asynchronously; changing products discards stale responses via the load token and `viewingProductId` check. Load errors show `t("reviewsLoadError")` with `t("retry")` and log to `console.error`.
- **Public list and summary:** only `status = "approved"` reviews are public, newest first, 10 per page with `t("reviewMore")` range pagination. The summary uses `product_rating_stats` when available, shows an active-language one-decimal average via `bn()`, stars rounded to whole, `(N reviews)` / `(1 review)` in English or `(N টি রিভিউ)` in Bengali, and five bars `N ★ … NN%` for approved reviews. If the view row lacks star counts, the client falls back to five approved per-rating head-count queries. With zero approved reviews the summary area shows `t("reviewEmpty")` and the title rating link is hidden.
- **Title link:** when approved reviews exist, `#pvRatingLink` under the product title shows the stars and the localized review count; clicking it calls `scrollIntoView` on `#pvReviews` without changing `location.hash`.
- **Display rules:** review author text is reduced to the first name (fallback `t("customerFallback")`); **review comments and author names are never translated**; the buyer-verified badge `t("reviewVerified")` appears only when `verified` is true; the date is formatted with `dateLocaleFor(lang)` in `Asia/Dhaka` (Bengali default, English `en-GB`) while the admin card keeps Bengali; comments are escaped with `esc()` and newlines are preserved as `<br>`.
- **One review per customer per product:** signed-in customers (any customer session, not just buyers) may submit one review per product. Saving upserts on `(product_id, user_id)`, always forces `status: "pending"`, and never sends `author_name` or `verified` from the client. A customer editing an existing review sees the prefilled stars/text, localized heading (`yourReview`), status pill (`reviewStatusPending` / `reviewStatusApproved` / `reviewStatusRejected`), `updateReview`, the hint `updateReviewHint`, and `deleteReview`.
- **Moderation:** every new or edited review is `pending` and is not shown in the public list or summary until an admin approves it in the admin panel's `রিভিউ` tab. Approve sends `{ status: "approved" }`, reject sends `{ status: "rejected" }`, and delete removes the row; successful moderation invalidates the product's customer review cache so a refreshed details page shows the new state. Customers still write only `pending`; the owner's RLS remains the authority for what each role may change.
- **Rating and comment:** a new review form uses `t("writeReview")`, a five-button `role="radio"` star picker inside `role="radiogroup"` (44px targets, localized `starAria` labels such as `৫ এর মধ্যে ৪` / `4 out of 5`, arrow-key navigation), textarea `maxlength="${REVIEW_MAX}"` with live `bn()` counter and `/` + `bn(REVIEW_MAX)`, placeholder `t("reviewCommentPlaceholder")`, and submit `t("submitReview")`. A 1–5 star rating is required (`errReviewRating` key); the comment is optional and stored trimmed or `null`. While saving, the submit button is disabled with `t("reviewSubmitSaving")`; success clears the review cache/draft, reloads, and shows key `reviewThanks`; failure keeps the typed text and shows key `errReviewSave`. Form messages live in `#rvMsg` with `data-key`/`data-kind` and re-translate on language switch.
- **Delete:** deletion is two-step (`deleteReview` → `t("reviewDeleteConfirm")`) and then calls `product_reviews.delete().eq("id", id)`; success clears the cache, reloads the section, and shows key `reviewDeleted`.
- **Guests and Google resume:** a signed-out visitor sees `t("reviewGuestNote")`. On form submit, rating is validated first; then `{ ts, productId, rating, comment }` is saved to `mb_review_draft_v1`, the `errReviewSignIn` message appears, and `startGoogleSignIn(false)` starts OAuth without writing `mb_resume_v1`. After return, `maybeResumeReview()` runs once per page load only after products are ready and the session lookup is finished: a draft younger than 30 minutes opens `#product-<id>`, waits for `#rvForm`, restores the stars/comment, auto-saves when signed in (showing the success message), or restores the fields with the `authFail` key and clears the draft when signed out. Expired/invalid drafts are cleared.
- **Auth state sync:** `setCustomerUser()` calls `syncReviewAuthUI()`; if the user id changed for the open product, the cached entry is discarded and reloaded so the form switches between guest and own-review states.
- **Card ratings:** after each product load (`applyAll()`), `loadRatingStats()` fetches `product_rating_stats` rows with `.select("product_id,review_count,avg_rating")` and fills `ratingStats` keyed by product id; it then calls `patchCardRatings()` so visible cards update in place without re-rendering. A product with approved reviews shows five 14px stars (`#f5a524` filled, `#ccc` empty, rounded to a whole star), the active-language one-decimal average, and `(N)` via `ratingHTML()`; a product with zero/no reviews renders an empty `.rate` slot that adds no height. Load failures log `console.error`, leave `ratingStats` empty, clear card ratings, and show no UI error.

### Admin orders list

- Loads at most the 200 newest orders by `last_activity_at` descending. The default filter is `Pending`; `সব` shows all loaded orders.
- Filter chips and `#tabOrders` use Bengali digits via `bnDigits()` (admin is never translated); all visible status option labels use `STATUS_BN`, while stored/select values stay English codes.
- Cards show an amber `.rv-pill.pending` pill `আপডেট ×N` (Bengali digits) when `update_count > 0`. If `updates[]` has entries, an `আপডেট ইতিহাস` section lists every entry with its Bengali date-time in `Asia/Dhaka`, update number, added items (`formatQtyBn()`/`bnDigits()`), note, new TrxID, and diffs rendered as `⚠️ <Bengali field label>: <value>` (`নাম`, `ফোন`, `ঠিকানা`, `পেমেন্ট`, `TrxID`, `অগ্রিম পেমেন্ট`, `নির্দেশনা`).
- `#orefresh` is the manual reload. A silent refresh runs every 60 seconds only while the admin orders tab is open and visible, no load is in flight, and no status select is focused; a silent response also skips re-rendering `#olist` if a select is focused.
- CSV export includes all loaded orders regardless of the active filter, with the existing columns unchanged and `Updates` (update count) plus `Update notes` (one-cell summary of every update's added items, note, new TrxID, and diffs) appended at the END. All inserted HTML uses `esc()`, and admin formatting/dates stay Bengali.

### Admin review moderation

- **Tab and panel:** `#tabReviews` is the third admin tab (`পণ্য`, `অর্ডারসমূহ`, `রিভিউ`) and uses the same `aria-selected` plus `hidden` panel pattern as products/orders. Its label is `রিভিউ` plus ` (n)` for pending reviews (omitted at zero). `openAdm()` loads the pending count once so the badge is correct before the tab is opened; the count is recounted after every review load and every action.
- **Loading and filters:** opening the tab renders `#rfilters`, paints cached rows, and calls `loadAdminReviews()`, which requires an admin session, loads the newest 200 rows ordered by `created_at` descending, shows `লোড হচ্ছে...`, and logs a Bengali error to `#rerr` on failure. The default filter is `pending`; chip labels are `অপেক্ষমাণ (n)`, `প্রকাশিত (n)`, `বাতিল (n)`, and `সব (n)` with Bengali digits and `selected` on the active chip. `#rrefresh` reloads the list.
- **Cards:** each card shows the product name looked up in `P` by `product_id` (fallback `পণ্য #ID`), stars (`★`/`☆`), the escaped comment with line breaks as `<br>`, the author's first name, the `যাচাইকৃত ক্রেতা` badge when `verified`, the Bengali date in `Asia/Dhaka`, and the current status pill. `প্রকাশ করুন` sets `approved` and is hidden when already approved; `বাতিল করুন` sets `rejected` and is hidden when already rejected; `মুছুন` is two-step (`মুছুন` → `নিশ্চিত? মুছুন`) before deleting.
- **Errors and safety:** status changes call `product_reviews.update({status}).eq("id", id)`, deletes call `.delete().eq("id", id)`, and all inserted text uses `esc()`. A failed update or delete leaves the old list/filter state intact, restores the button, logs `console.error`, and shows a Bengali message in `#rerr`; success clears the error and re-renders filters, tab count, and cards.
- **Cache:** every successful approve, reject, or delete removes that product's entry from the customer-side `reviewsCache` if present. The admin tab writes no columns other than `status` and relies on the owner's RLS allowing `shop_admins` to read, update status, and delete every review.

## Database (Supabase)

Only the application's usage and the owner-provided facts are documented here. Verify the live schema before changing anything.

**Owner-run changes only:** this repository contains no migrations and no database credentials. Every table/column change, SQL statement, RLS policy, grant, storage rule, or Auth setting described in this section **must be run by the owner** in the Supabase dashboard/SQL editor. Never put privileged keys, service-role secrets, passwords, or personal account emails in this document or the repository.

### Tables

#### `products`

| Column | Type / default (as known) | Used by client as |
| --- | --- | --- |
| `id` | identity | `id` |
| `name` | text | `n` |
| `category` | text | `c` |
| `unit` | text | `u` |
| `price` | `numeric(_, 2)` | `Number(price)` → `p` |
| `description`, `color` | text, nullable | `d`, `k` |
| `image_url` | text, nullable | `img`; cover URL mirrored from `images[0]` |
| `images` | `text[]`, default empty array, at most 8 (applied by owner) | `im`; empty array falls back to `[image_url]` client-side |
| `details` | text, nullable (applied by owner) | `dt` |
| `name_en` | text, nullable (applied by owner; L2) | `ne` (`name_en || ""`) |
| `description_en` | text, nullable (applied by owner; L2) | `de` (`description_en || ""`) |
| `details_en` | text, nullable (applied by owner; L2) | `dte` (`details_en || ""`) |
| `category_en` | text, nullable (applied by owner; L2) | `ce` (`category_en || ""`) |
| `out_of_stock` | boolean | `o` |
| `created_at` | timestamp, default now | not kept client-side |
| `step` | `numeric(6,2) NOT NULL DEFAULT 1`, check 0.05–999 | `normalizeStep(step)` → `s` |
| `first_qty` | `numeric(8,2) NULL`, check >0 and <=999 | `Number(first_qty) \|\| 0` → `fq` |

The owner has already applied `products.images` (text array, default empty, at most 8), `products.details` (nullable text), and the L2 English columns `products.name_en`, `products.description_en`, `products.details_en`, and `products.category_en` (all nullable text) in Supabase. Any schema/column change described here **must be run by the owner** in Supabase; no SQL is included in this repository. The exact precision of `price` is not asserted in this document; the owner notes say numeric with two decimals. `TODO(owner): record the exact price precision and any additional constraints`.

#### `orders`

| Column | Type / default (as known) | Notes |
| --- | --- | --- |
| `id` | identity | Admin status updates use this. |
| `order_code` | text, not null | `MB-yymmdd-XXXX` (e.g. `MB-261216-7KQ9`), generated by the `submit_order` RPC; the browser does not generate or retry codes. The unique index is owner-managed (pending confirmation below). |
| `customer_name`, `phone`, `address` | text | `submit_order` receives trimmed `p_name`/`p_address` and normalized `p_phone` (11 digits `01…` after stripping spaces/hyphens/`+88`/`88`). On append the server keeps the open order's original values and records differences in `updates[].diffs`. |
| `items` | jsonb | Array of `{ id, name, qty, price, unit }`; qty may be fractional. Server builds/merges lines from `products` prices. |
| `subtotal`, `delivery_fee`, `cashback`, `total` | numeric | Computed by `submit_order` from current product prices: sum of whole-taka rounded line totals; 0/30/50 delivery fee; 2% cashback for wallet paid-before orders; subtotal + fee. |
| `payment_method` | text, default `'COD'` | In practice the Bengali UI values; the server keeps the open order's original value and logs changes in `updates[].diffs`. |
| `trx_id` | text | Wallet transactions only; empty `p_trx_id` is sent as `null`. |
| `delivery_note` | text | Optional customer note; empty `p_note` is sent as `null`. |
| `status` | text, default `Pending` | `Pending` / `Confirmed` / `Delivered` / `Cancelled`. `submit_order` reuses the signed-in customer's single open `Pending` order. |
| `created_at` | timestamp, default now | Display timestamp in admin cards/CSV. |
| `update_count` | integer, default 0 (owner-managed) | Incremented by `submit_order` on each append; drives the admin `আপডেট ×N` pill and `Updates` CSV column. |
| `updates` | jsonb, default `[]` (owner-managed) | Array of `{ n, at, added: [{id,name,qty,price,unit}], diffs: [{field,value}], note, trx, paid_before }` entries, one per append; rendered under `আপডেট ইতিহাস` and summarized in CSV. |
| `last_activity_at` | timestamp (owner-managed) | Maintained on create/append; admin orders query orders newest activity first with `.order("last_activity_at", {ascending: false}).limit(200)`. |
| `user_id` | expected uuid / auth user reference | Written by `submit_order` for an authenticated customer. **Owner must verify** this column exists, has a compatible type, and is written under the function/policy. |
| `customer_email` | text, nullable / default empty | Written by `submit_order` from the authenticated customer email (empty when absent). **Owner must verify** this column exists; add it in Supabase if missing. |

The browser no longer inserts into `orders` directly; it calls `sb.rpc("submit_order", …)` and reads `get_open_order`. `submit_order` owns the order row fields shown above (including `update_count`, `updates`, `last_activity_at`, and customer identity), while `get_open_order` returns the signed-in customer's open order. The SQL functions, unique index, and any column changes are owner-managed in Supabase and no SQL is included in this repository; the owner must apply/confirm them before relying on this build.

#### `shop_admins`

Known column: `user_id` (references the Supabase Auth user). A row means that authenticated user may act as an admin. Other columns/defaults, if any, are not documented here. `TODO(owner): record the full shop_admins definition and any RLS policies`.

#### `product_reviews`

The owner created this table; the repository contains no SQL. Expected columns (confirm the live definition in Supabase):

| Column | Type / default (as known) | Notes |
| --- | --- | --- |
| `id` | identity / primary key | Used by the client's two-step delete (`delete().eq("id", id)`). |
| `product_id` | references `products(id)` (expected) | Review belongs to this product; combined with `user_id` for the one-review-per-customer rule. |
| `user_id` | uuid / auth user id | Set from `customerUser.id` on save. |
| `author_name` | text | Not sent by the client; populated by the owner's database setup (trigger/default/moderation) and displayed as the first name only. `TODO(owner): document how author_name is populated`. |
| `verified` | boolean | Not sent by the client; true shows the green `যাচাইকৃত ক্রেতা` badge. `TODO(owner): document how verified is set (for example, by matching delivered orders)`. |
| `rating` | integer / smallint, 1–5 | Required; validated client-side before submit. |
| `comment` | text, nullable | Optional; trimmed, stored as `null` when blank; client textarea limit 1000. |
| `status` | text, default `'pending'` | `pending` / `approved` / `rejected`; the customer form writes only `pending`, public display reads only `approved`, and admins change status or delete rows in the admin `রিভিউ` tab. |
| `created_at` | timestamp, default now | Approved list is ordered newest first; date is shown in the active language (`dateLocaleFor(lang)`) in `Asia/Dhaka` on the customer page and in Bengali in the admin reviews tab. |

The client upserts with `onConflict: "product_id,user_id"`, so **the owner must confirm** a unique constraint/index on `(product_id, user_id)` exists in Supabase; without it the upsert fails or duplicates are possible. Owner-run only: any missing column, constraint, policy, or SQL change **must be run by the owner** in Supabase.

#### `product_rating_stats` (view)

A read-only aggregate view created by the owner; no SQL is included here. The details page reads one row per product with `select("*").eq("product_id", id).maybeSingle()` and expects it to expose the approved-review average, total count, and per-star counts; the card rating loader (`loadRatingStats()`) reads all rows with `.select("product_id,review_count,avg_rating")`. The exact view column names are not asserted in this document for the per-star fields: `reviewStatsFromRow()` accepts broad aliases (`average_rating`/`avg_rating`/`average`, `review_count`/`total_reviews`/`count`, and per-star fields such as `star_5`/`rating_5`/`five_star`), and when star counts are absent `loadReviews()` falls back to five approved per-rating head-count queries. Card ratings specifically depend on `product_id`, `review_count`, and `avg_rating` being exposed by the view. `TODO(owner): record the exact view definition and column names here once confirmed`.

### RLS and grants

The owner reports the following were applied to `orders`:

- RLS enabled.
- Policy **"Public can insert orders"**: `FOR INSERT TO anon, authenticated WITH CHECK (true)`.
- Policy **"Admins can manage orders"**: `FOR ALL TO authenticated USING (exists a row in shop_admins for auth.uid())`.
- Grants: `insert` to `anon`; `select, insert, update, delete` to `authenticated`; `usage, select` on `public.orders_id_seq` to `anon, authenticated`.

RLS and GRANT are separate layers. The original "permission denied for table orders" incident was fixed by the grants, not only by the policy.

**Known risk:** because anonymous inserts are still allowed, anyone with the public client key can insert an order through the API without using this UI or signing in. The site's Google gate is front-end only. The front end now saves the cart and checkout fields across the OAuth redirect and restores them, but Google OAuth is still in Testing; do not tighten the policy until sign-in is published and end-to-end checkout resume is confirmed in production. Any policy or grant change must be run by the owner.

**Review access (owner must verify/apply):** the client expects guests and signed-in users to read approved reviews and aggregate stats, authenticated customers to select/insert/update/delete only their own `product_reviews` row, and admins (users listed in `shop_admins`) to read, update status, and delete every review. The owner reports that admin read/update/delete access is applied through RLS. The customer form never sends `author_name`, `verified`, or any status other than `pending`, but the database/RLS should also prevent a customer from forging those fields or approving/editing/deleting another customer's review. The owner must confirm the unique `(product_id, user_id)` constraint and the customer/admin review RLS policies in Supabase; any SQL, policy, or grant change must be run by the owner.

### Storage

- Bucket: `product-images`; object URLs are public, stored in order in `products.images`, and the first URL mirrors to `products.image_url` as the cover.
- Upload path `<timestamp>-<random>.jpg`; each newly picked image is resized client-side to at most 1000px and uploaded as JPEG at quality 0.82 during product save; existing saved URLs are not uploaded again.
- Write/update/delete policies for the bucket and `products` have not been audited by an AI. `TODO(owner): inspect storage.objects and public.products policies and confirm writes require shop_admins`.

### Applied vs not applied

Applied according to the owner: orders RLS, the two order policies, grants, `shop_admins` membership check, `products`/`orders` tables, `products.images` and `products.details` columns, the nullable L2 English columns `products.name_en`/`description_en`/`details_en`/`category_en`, `product_reviews` table, `product_rating_stats` view, admin review read/update/delete RLS for `shop_admins`, `product-images` bucket, customer Google auth front end. Client-side reliability changes from versions 3.1.0–3.1.2 are committed in this repository; the product media, product details, product review, admin review, card-rating/related-carousel (C1), and 3.9.0 order-merge client changes are in the working tree; database/function/dashboard changes below still need the owner.

Not applied / pending (owner must run any SQL or dashboard changes in Supabase):

- `submit_order` and `get_open_order` RPCs and the `orders.update_count`/`updates`/`last_activity_at` columns; unique index on `orders.order_code`; tightened order write policy so direct customer/anon inserts cannot bypass server pricing/order merging; a database-level after-hours rule (the current rule is browser-side only).
- Verification/addition of the `orders.user_id` and `orders.customer_email` columns written by the RPC.
- Review setup confirmation: unique `(product_id, user_id)` constraint required by the client upsert, `author_name`/`verified` population rules, `product_rating_stats` view definition/column names, and review RLS verification so customer writes stay limited to their own rows/pending while `shop_admins` can moderate (read, update status, delete) through the admin `রিভিউ` tab.
- Configuration of the Supabase Database Webhook → Apps Script (key, URL, Sheet/email recipient properties) and audited write policies for `products` and storage.

### How to change the schema safely

1. Export or back up the affected table first; make additive changes (`ADD COLUMN ... NULL`, new table, new policy) before making columns `NOT NULL`.
2. Update `refreshProducts()` mapping, the admin insert/update payload, the `submit_order`/`get_open_order` RPC contracts and owner SQL, the `#order` payload, the Apps Script webhook handler, and the admin orders/CSV renderer together.
3. Test on `alpha` with a preview deployment, as guest and as an admin.
4. Verify RLS with the public client as `anon` and as an authenticated non-admin, then as a `shop_admins` member; re-check grants after every policy change, because a policy without the matching grant still fails.
5. Before adding/altering the unique order-code index, run a duplicate check and resolve existing duplicates.
6. Document the SQL applied, the rollback plan, and the matching front-end commit.

## External services setup

### Supabase Auth and Google provider

Current known settings:

- One Supabase project. The project reference appears in `SUPABASE_URL` in `js/script.js`.
- Admin login: Supabase Auth email + password entered in the native `#loginDialog` form, then a `shop_admins` lookup.
- Customer login: Google OAuth via `signInWithOAuth`, redirecting back to `window.location.origin + window.location.pathname`. The cart and in-progress checkout form are saved locally before redirect and restored on return; a guest review draft is saved separately in `mb_review_draft_v1` and auto-submitted after return when a session exists. `cleanOAuthUrl()` removes OAuth query parameters and a bare trailing `#`.
- Google provider credentials are stored in the Supabase dashboard (Authentication → Providers → Google), never in this repository.
- Authentication → URL Configuration: Site URL is the production URL. Redirect URLs should list only the project's own domains.
- A wildcard such as `https://*.vercel.app/**` is unsafe because another Vercel app could receive login tokens. Do not use it.

`TODO(owner): record the exact current Site URL and redirect URL list in a private operations note, verify the Google provider is enabled, and confirm its callback URL matches the project reference`.
`TODO(owner): verify the orders.user_id and orders.customer_email columns and the order RPCs/columns (`submit_order`, `get_open_order`, `update_count`, `updates`, `last_activity_at`), and decide whether to add a foreign-key constraint or tighten the direct-insert policy after OAuth is published`.

### Google Cloud OAuth

Current known settings:

- A Google Cloud project for the shop.
- OAuth consent screen type: External.
- Publishing status: **Testing** — only listed test accounts can sign in. It must be switched to "In production"/Published before real customers use Google sign-in. Basic name + email scopes do not require review.
- OAuth client type: Web application.
- Authorized JavaScript origins: production URL and a local development origin.
- Authorized redirect URI: `https://<supabase-project-ref>.supabase.co/auth/v1/callback` (use the real reference from `SUPABASE_URL`).
- Client ID and client credential value live only in the Supabase provider settings.

`TODO(owner): record the exact authorized origins, redirect URI, OAuth client name, and which Google account owns the Cloud project — privately`.
`TODO(owner): publish the consent screen to production and retest sign-in with a non-test customer account`.

Known limitation: Google blocks sign-in inside many in-app browsers (Facebook, Instagram, some Messenger iOS views) with `disallowed_useragent`. Detection and an "open in Chrome/Safari" notice are planned but not built.

### Vercel

- Production URL: `https://monohari-bazar.vercel.app`.
- A preview deployment is created for pushed branches.
- Previews share the production Supabase project and database.
- No `vercel.json`, environment file, or build configuration is committed; this is a static deployment.
- `DISCREPANCY:` the repository currently has `master` and `alpha`default and production branch = `alpha`, `master` = old and unused . `TODO(owner): verify the branch-to-environment mapping in the Vercel project settings and update this document`.

### Google Apps Script and Sheet backup

- A deployed Apps Script web app (Execute as "Me", access "Anyone") is the Sheet/email target; no Apps Script URL constant exists in the browser.
- Orders reach the script through a Supabase Database Webhook on `orders` (`INSERT`/`UPDATE`) whose request includes `?key=...`. The script compares `e.parameter.key` with the `WEBHOOK_KEY` Script Property and returns `{"status":"forbidden"}` without touching the Sheet when the key is missing or wrong.
- The script uses the script lock (20 s wait) around every Sheet read/write. `INSERT` appends only when the order code is not already in column B; `UPDATE` with a higher `update_count` finds the row by entire-cell match on column B, updates F–M in place (or appends if missing), and appends one `[আপডেট N] …` line to column K; an `UPDATE` without a new `update_count` changes only M when the status changed.
- Sheet columns A–M: time (`Asia/Dhaka`), order code, customer name, phone (leading apostrophe), address, formatted items, subtotal, delivery fee, total, payment method, `TrxID: … | note`, update info (`×N · dd/MM HH:mm`), and status. `setupHeaders_()` writes `আপডেট` in L1 and `স্ট্যাটাস` in M1 only when those cells are empty.
- Items text uses one line per item with Bengali quantities and digits (`name × qty = amount ৳`). Emails are plain text from `MailApp.sendEmail` to the owner-configured recipients; the new-order subject is stable and the update subject is `Re: ` plus the same subject so Gmail threads them. The update body starts with `🔄 সংযুক্ত অর্ডার — আপডেট N`.
- The old browser payload (no `type`) is accepted by the `LEGACY` branch during transition and uses the same duplicate check; delete that branch after the new website is live. A webhook/Apps Script failure does not block the customer's order.
- `testWebhook_()` sends a fake `TEST-1` INSERT and UPDATE through the same handler, bypassing only the key check; it sends real emails and writes real rows, so delete the `TEST-1` rows afterwards. After editing the Apps Script, deploy a **new version** or the old code keeps serving.
- Keep recipient addresses, the webhook key, and the webhook URL out of this repository and README; the owner stores them in Apps Script properties/settings.

### Google Analytics

- GA4 measurement ID `G-MYYRJWOR71` is embedded in `index.html`; there is no consent banner or consent-mode code in the repository.
- `TODO(owner): confirm who owns the GA4 property, what data retention is configured, and whether a privacy/consent notice is required`.
- `TODO(owner): decide whether analytics should be disabled on preview deployments`.

### Recommended order of changes

1. Fix the production/preview branch mapping; set the Supabase Site URL and exact redirect allow-list; verify the Google Cloud OAuth origins and callback URI.
2. Deploy the current front end to a preview and test signed-out, signed-in, restored-session checkout, and saved cart/form resume after the Google redirect.
3. Publish the Google OAuth consent screen, then test with a real customer account on a phone, including an in-app browser failure case.
4. Verify the `orders.user_id`/`customer_email` columns, the `submit_order`/`get_open_order` RPCs and `orders.update_count`/`updates`/`last_activity_at` columns, and the unique `orders.order_code` index; configure the Database Webhook → Apps Script deployment and tighten the direct-insert policy once Google OAuth is live; re-deploy the Apps Script as a new version if its code changes.
5. Review analytics/consent and preview analytics.

## Accounts and access

| Service | Purpose | Account role | Where credentials are kept |
| --- | --- | --- | --- |
| Supabase organization/project | Database, Auth, Storage | Project owner/admin; admin users are rows in `shop_admins` | Supabase dashboard; `TODO(owner): record who has owner access privately` |
| Google Cloud project | OAuth client and consent screen | Owner Google account | Google Cloud console; `TODO(owner): record the owning account privately` |
| Google OAuth web client | Customer Google sign-in | Web application client | Supabase Auth provider settings only; `TODO(owner): record the client name privately` |
| Vercel | Static hosting and previews | Owner/team account | Vercel dashboard; `TODO(owner): record the team and branch settings privately` |
| Git repository | Source control | Owner collaborator account | Git host account; `TODO(owner): record who can push to the live branch` |
| Google Sheet + Apps Script | Order backup | Script owner (runs as owner) | Google account; `TODO(owner): record the script owner and sheet location privately` |
| Google Analytics 4 | Traffic measurement | Property owner | GA4 admin; `TODO(owner): record the property owner privately` |
| Shop phone / WhatsApp | Customer contact | Public business contact | Displayed in `index.html`; no credential |

Do not write account emails, passwords, OAuth client credentials, or privileged database keys in this repository. `TODO(owner): record the account email addresses privately, not in this repo if it is public`.

## Development workflow

### Branches and previews

- Make changes on `alpha`; the owner notes say `alpha` is the default/production branch and `master` is old and unused. Confirm the mapping in Vercel before merging.
- Commit before each AI prompt so a bad change can be reverted cleanly.
- Push `alpha`; Vercel creates a preview URL. Test that URL on a phone, not only on a desktop.
- Remember that the preview shares production data. Delete any test orders, test products, and test images you create.
- Merge only after the preview passes the checklist.

### How AI prompts were used

The owner is a non-developer working in a "vibe coding" style. Prompts were written for Gemini, OpenCode with DeepSeek V4.1 Flash, and Claude. The successful pattern is a small scope, explicit IDs, explicit non-goals, and a verification section. One change per prompt is safer than a broad rewrite.

### Testing on a phone

1. Open the latest Vercel preview URL in Chrome on Android or Safari on iPhone, and check the 360px layout: header, hero, search, cards, cart drawer, sheet, and admin panel.
2. Test with a slow connection or throttling if possible; eight skeleton cards should show until Supabase responds, with a retry button if loading fails.
3. Test Google sign-in in a normal browser tab, not an in-app browser; verify saved cart and checkout fields resume after the redirect.
4. After admin changes, refresh the storefront and confirm the change is visible; delete test orders and test products before finishing.

### Test checklist

| Area | What to verify |
| --- | --- |
| Visual polish | Storefront and details/reviews pages sit on the light green-tinted background with pure white cards/panels; "সব পণ্য" and other section headings step clearly above 18px card titles, the 20px price is the boldest card text, and descriptions/body copy are 14px or more; cards, images/thumbs, chips, inputs and buttons share the radius family and cards/info panels/floating cart/related cards/back button share the resting/raised shadow family with comfortable spacing at 360px and desktop; desktop fine-hover raises/lifts a card with the raised shadow over an ease-out transition while touch shows no lift; the results bar fades/slides in when shown and the details view fades/rises on open; keyboard focus-visible rings are green `#16803c`; reduced motion removes those entrances, card transitions and hover lift; the cart drawer and order sheet stay white with dark readable text, and the admin panel/login look unchanged; no horizontal scroll at 360px or desktop in bn/en. |
| Product loading | Eight skeleton cards show for at least 700ms on a normal home visit (and until data arrives), then real cards replace them; a failed initial load shows retry immediately with no demo products; retry loads products without the 700ms wait; direct `#product-ID`, saved `mb_resume_v1`, and `mb_review_draft_v1` also skip the extra wait. |
| Grid order & reveal | Reloading 4-5 times shows a different home grid order each time with out-of-stock cards last; adding to cart, searching/clearing, switching bn/en, and the silent refresh after an order keep the existing relative order; new products from a later refresh are ranked after existing ones; `P` and the admin product list stay by id; the first skeleton-to-cards render fades/rises cards with `40ms` stagger for the first 8, plays once only, and shows cards without animation under `prefers-reduced-motion`. |
| Browse, search, chips | Header has no search button and the mobile menu has no search item; WhatsApp/cart/menu fit at 360px; products load with images/swatches; out-of-stock cards are disabled and labelled "স্টক শেষ"; hero input filters by name/description/category with a Bengali count; top-six chips filter and scroll to the grid; clear restores all. |
| Add/step | First add respects `first_qty`/step; `+`/`−` use the step; zero removes; card, details view, related cards, and drawer stay in sync. |
| Product details | Tapping a card (not its stepper/buttons) opens `#product-ID`; card name links and browser back work; direct `#product-12` opens after load (and while loading is remembered); wrong id returns home; `#menu`/`#contact`/`#access_token`/bare `#` never open or break details; floating back sits under the header and works from list and direct link; details/cards/related/drawer steppers sync; `এখনই কিনুন` adds first qty and opens cart; 1 image, 3+ images, and no image render; swipe/thumbnails/dots/arrows work; out-of-stock control/buy button disabled; related products show same-category first, fill to ten, never include self; desktop related carousel arrows scroll by ~80%, hide at no overflow, and disable at the ends; mouse drag moves the row and swallows the following click; 2.5s autoplay pauses on hover/focus/hidden/drag and loops to the start; touch keeps native swipe, no arrows, no autoplay; timers stop on close/product switch/hash change; 360px and desktop two-column layouts have no horizontal page scroll; English mode shows localized details labels, price (`৳N`), unit (`kg`), stock badge, delivery row, buttons, WhatsApp message, back button, document title, and gallery labels with no Bengali literals except stored product data. |
| Reviews | `রিভিউ ও রেটিং` sits between details and related products; empty state shows the first-review message and guest note; stars require a rating; signed-in save/update becomes `pending` and stays hidden publicly until approved in Supabase; approved summary shows Bengali average, count, and five bars; title rating link scrolls without changing the hash; verified badge/first-name/date/escaped multi-line comment display correctly; edit prefills with status pill and two-step delete works; guest draft survives Google redirect and auto-submits when signed in or restores with the failed-sign-in message and clears when signed out; load/save/delete errors retry cleanly with no console errors; 360px form and 44px targets work; in English the summary/bars/list/dates/badge/form/status pills/messages/delete confirm use English; switching language while typing keeps the chosen stars, typed text, counter, and current message key and does not refetch; review comments with `<script>`/quotes show as plain text; admin review cards stay Bengali. |
| Card ratings | After products load, cards with approved reviews show five stars (filled `#f5a524`/rest `#ccc`), Bengali one-decimal average, and Bengali count, with a Bengali `aria-label` on `.rate-stars`; cards with no approved reviews show no rating row and no extra height; grid and related cards update in place after a later product refresh; a `product_rating_stats` error logs only to `console.error` and leaves ratings empty without breaking the grid. |
| Cart | Drawer totals, delivery progress, distinct badge, and floating badge match; the floating cart button is hidden while the cart is empty, appears on the first add with the fly animation and badge bump, hides again when the last item is removed or the cart is cleared, and shows on reload with a saved cart; cart survives a refresh and invalid saved entries are ignored. |
| Motion | On touch/phone and desktop, holding a card Add button, stepper `+`/`-`, header cart, floating cart, order button, drawer checkout button, details buy/outline buttons, review submit, Google sign-in, language switch button, hero search button, or hero chip squishes it to about `0.95` quickly and releasing springs back with a slight overshoot; disabled controls do not move; nothing shifts at rest; admin panel buttons have no press effect; the cart drawer and order sheet slide in smoothly with ease-out (~350ms) and close faster without a jump; the mobile menu fades/slides in smoothly; fly-to-cart and the cart badge bump still work; with `prefers-reduced-motion: reduce` there is no press scale and panels/menu switch instantly; no horizontal overflow at 360px and no console errors. |
| Checkout | Required fields, phone validation with exact `/^01[3-9]\d{8}$/` after normalisation, delivery tiers, and summary totals; with the default `WALLET_PAYMENTS_ENABLED=false` the wallet options are disabled/faded, show `শীঘ্রই আসছে`/`Coming soon`, and `#payNote` and `#advancePaymentFields` stay hidden; signed-in customer's open order shows `#openOrderNote` with code/current total and merged estimate (same id+price merges, otherwise separate, same fee tiers/rounding); name/phone/address prefill from open order when empty without overwriting typed values; empty fields and save/restore resume flow still work, and a saved `বিকাশ`/`নগদ` resume falls back to COD. |
| Payment methods | With `WALLET_PAYMENTS_ENABLED=false`: bKash/Nagad radios are disabled, faded, default cursor, placed in a second row under COD with `শীঘ্রই আসছে` (bn) / `Coming soon` (en) badges in both languages; clicking labels/radios does not select them; `#payNote`/`#advancePaymentFields` remain hidden; `restorePayment()` with `বিকাশ`/`নগদ` and an old saved resume both select COD; `submit_order` still receives `p_payment: "ক্যাশ অন ডেলিভারি"`, `p_trx_id: null`, `p_paid_before: false` even if a wallet radio is forced checked. Temporarily set the constant to `true`: the old three-option flex row returns, badges hide, `#payNote` shows, wallet selection shows advance fields, restore/resume picks the saved wallet option, and wallet validation/payload work; set it back to `false`. |
| Order | Guest sees the Google gate + focused/highlighted Google button; sign-in calls `get_open_order`; opening sheet calls it again without blocking; `submit_order` payload has only trimmed name/address/note/TrxID, normalized phone, Bengali payment value, `paid_before`, `p_items:[{id,qty}]`, `null` for empty TrxID/note (wallet validation runs only when the flag is true); loading label and double-submit guard work; after-hours dialog covers 21:00–07:59; created confirmation uses RPC code/phone/total; appended confirmation shows appended title/update number/added items/combined total and survives language switch in both modes; cart/form/resume clear; products silently refresh; `get_open_order` runs after submit; errors map (BLOCKED, TOO_MANY_UPDATES, RATE_LIMIT, OUT_OF_STOCK with product name from details/generic fallback, PRODUCT_GONE refreshes products/prunes cart/updates summary, BAD_QTY/QTY_LIMIT, BAD_PHONE, BAD_INPUT/BAD_ITEMS, AUTH_REQUIRED clears stale customer UI/focuses Google button, CODE_FAIL/unknown/network generic failure) with correct language re-render. |
| Confirmation icon | Show `#orderDone` (or place a test order and delete the test row afterwards): the 66x66 green ring draws first (~450ms), then the green tick draws (~300ms) inside the white sheet, centred; it replays when the confirmation is shown again after closing/resetting and for the appended confirmation; switching bn/en while open keeps the finished icon intact and the text translated; with `prefers-reduced-motion: reduce` the finished icon appears immediately with no animation; icon has `aria-hidden="true"`. |
| After-hours dialog | With `getBangladeshHour` overridden to 23 (late) or 0–7 (early), the order click opens `#afterHoursDialog` with the matching `afterHoursLate`/`afterHoursEarly` text over the sheet; title/buttons read `ডেলিভারির সময়`/`ঠিক আছে, অর্ডার করুন`/`এখন না` in Bengali and `Delivery time`/`OK, place order`/`Not now` in English; Yes sends `submit_order`; No, Esc, and backdrop click close it, restore `#order`, show `errAfterHoursDeclined`, and send nothing; double-submit guard is active before it opens; clicks inside the panel do not close it; daytime (08–20) skips the dialog; with `showModal` unavailable it falls back to `confirm()` and still submits or declines correctly. |
| Auth | Guest box, signed-in name/email, `#nm` prefill, sign-out, restored session, OAuth error, OAuth query/hash cleanup, saved cart/form resume after redirect, and no admin access from a customer login. |
| Admin login | `#madm` opens `#loginDialog` (no `prompt()`/`alert()`); password show/hide toggles; বাতিল and Esc clear `#loginPass`; wrong credentials or non-admin show generic error; non-admin session is signed out. |
| Admin products | Add, edit, delete (two-step confirm), stock toggle, chips, step/first previews, refresh; long description saves/edits; English fields (`#anen`, `#acen`, `#acenChips`, `#adnen`, `#adten`) save/edit/clear, category prefill does not overwrite typed text, `EN ✓` badge and `ইংরেজি নাম বাকি: N টি` counter update, old products edit without errors; up to 5 images with cover/reorder/remove and photo count in the list; 6th file refused with message; simulated upload failure blocks save; legacy `image_url` products keep their image; shop cards show cover only. |
| Admin orders | Loads at most 200 newest by `last_activity_at` descending; default Pending filter; chips and `#tabOrders` show Bengali counts; only Bengali status labels; status update saves and refreshes counts; cards show amber `আপডেট ×N` pill when `update_count > 0` and `আপডেট ইতিহাস` with Bengali dates, added items, note, new TrxID, and `⚠️` diff lines; 60s silent refresh never closes an open status select; manual refresh and CSV (existing columns unchanged, `Updates`/`Update notes` appended at end, all values escaped) work; phone links use normalised numbers. |
| Admin reviews | `#tabReviews` reads `রিভিউ` plus pending count; third tab uses the same `aria-selected`/`hidden` pattern; pending count loads on panel open before opening the tab; `#rfilters` shows `অপেক্ষমাণ`, `প্রকাশিত`, `বাতিল`, `সব` with Bengali counts and `selected` state; cards show product name or `পণ্য #ID`, stars, escaped multi-line comment, first name/verified badge/Bengali date/status pill; approve makes a review public on the refreshed product page, reject hides it, approved/rejected buttons hidden appropriately; delete is two-step; failed update shows `#rerr` and keeps old state; cache invalidates; products/orders tabs, product form, and CSV stay unchanged; no console errors. |
| Status bar | Open/late/closed state matches `Asia/Dhaka`; does not use device time; copy switches between Bengali and English (`10 PM`/`8 AM`), with Bengali unchanged. |
| Language (L1a–L1b) | First visit defaults to Bengali (`<html lang="bn">`, Bengali title) with no browser-language detection; `বাং | EN` switches both ways without reload, saves `mb_lang_v1`, updates `<html lang>` and title, and persists after reload; cart, saved cart, search text, open drawer, open sheet, and scroll survive switching; English storefront shows no Bengali letters aside from stored product fields and the required `৳` symbol; English units/quantities show `250 g`, `1 kg 250 g`, `1.5 kg` (as applicable), `L`/`ml`, `pc`, `dozen`, `sack`, etc., and prices show `৳N`; Bengali mode is visually unchanged; search matches Bengali and English product fields in either language; hero chips, results bar, grid, cards, cart/drawer, delivery progress, info/contact, footer, and status bar translate; checkout (order sheet, confirmation, customer auth box, labels/placeholders/payment labels/notes, validation and after-hours dialog title/text/buttons and messages, order-button loading text, Google sign-in errors/resume messages, and order screen-reader announcement) translates and re-translates on language switch without clearing typed fields, chosen payment, or TrxID; payment radio values stay Bengali and disabled wallet options stay disabled across the switch; the coming-soon badge switches `শীঘ্রই আসছে`/`Coming soon`; checkout messages are tracked by key; the details page and customer reviews translate and re-translate on switch while keeping the gallery slide, chosen review stars, typed review text, counter, and current message key; review comments and author names stay as written; the admin panel, admin reviews tab, and login dialog remain Bengali; a test order in both languages stores the same Bengali item names/units/payment values and identical totals; admin list is identical in both languages; no console errors. |
| Responsive and console | 360px and 800px layouts, no horizontal overflow, header logo + language switch + WhatsApp + cart + menu fit without wrapping at 360px (tap targets ≥40×40px), sheets scroll, and no uncaught errors during load, search, cart, checkout, auth, and admin flows. |

## Project history / changelog

| Phase | What changed | Status judged against this code |
| --- | --- | --- |
| 0 | Original static shop site with WhatsApp ordering. | Superseded; WhatsApp remains only as contact links. |
| Orders | Server-priced Supabase RPC ordering (`submit_order`/`get_open_order`), server-side Database Webhook → Apps Script Sheet/email backup, created/appended confirmation, admin orders tab with update history and CSV. | Applied in working tree (uncommitted); owner must apply/verify the RPCs, `orders` columns/index, webhook recipients, and tighten the direct-insert policy. |
| Phase 1 | Hero section and live status bar. | Applied. |
| Phase 2 | Product-card steppers, fractional quantities, Bengali measures, line totals. | Applied. |
| Phase 2.5 | Single hero search, dynamic category chips, results bar, compact hero. | Applied. |
| Admin form | Gram/ml step entry, first-add amount, units বস্তা/হালি/কেস, chips instead of datalists, stock toggle, grouped cards. | Applied. |
| Customer auth | Guest-first checkout with Google sign-in gate, signed-in box, session restore, sign-out. | Applied; commit `user auth update 3.0.1`. |
| 3.1.0 — 2026-12-16 | Reliability part 1: removed the demo product fallback; added loading skeleton, error/retry state, saved cart in `localStorage`, and Google resume-after-redirect flow with a 15-minute TTL; added README and `changes.diff`. | Applied; commit `security update 3.1.0` (`fcdb17b`). |
| 3.1.1 — 2026-12-16 | Reliability part 2: day-stamped random order codes with duplicate-key retry, phone normalisation, after-hours confirmation for 00:00–07:59 as well as 21:00–23:59, customer `user_id`/`customer_email` on orders, admin order email display and CSV Email column, OAuth URL cleanup. | Applied; commit `security update 3.1.1` (`c101be4`). Owner must confirm `orders.user_id`/`customer_email` columns in Supabase. |
| 3.1.2 — 2026-12-16 | Reliability part 3: native admin login `<dialog>` replacing `prompt()`/`alert()`; admin orders limited to 200, default Pending filter with Bengali counts, pending count on `#tabOrders`, Bengali-only status labels, silent 60s refresh that preserves an open status select; head `description`/OG/`theme-color` metadata; removed Caveat font, `claude:search`, dead `.zone-*`/dark-mode CSS, and `SHOP_WHATSAPP`; bare `#` OAuth hash cleanup. | Applied; commit `security update 3.1.2` (`28ed37d`). |
| 3.2.0 — 2026-12-16 | Product media: admin manages up to 5 images per product (`products.images`, with `products.image_url` kept as cover) and optional long description (`products.details`); added cover/remove controls, sequential upload progress, upload-failure guard, legacy `image_url` fallback, and admin list photo count; removed old single-image preview (`#aprev`/`prev()`/`#arm`); added isolated ADMIN IMAGES CSS. Shop pages, cart, checkout, and admin orders unchanged. | Applied in working tree (uncommitted); owner has applied the `products.images`/`details` columns. |
| 3.3.0 — 2026-12-16 | In-page product details view at `#product-ID`: card names link to the route and tapping a card (outside controls/buttons/links) opens it; `productCardHTML()` extracted and shared; `onProductControlClick()`/`onCardNavigateClick()` shared by `#grid` and `#productView`; hash router with loading/id-not-found handling and non-product hash passthrough; gallery with swipe/thumbnails/dots/desktop arrows and placeholder; price/stock/controls, `এখনই কিনুন`, phone/WhatsApp links reusing `#contact` links; description/details/info table; related products; fixed back button under the header; `focusSearch()` and header anchors close details; PRODUCT DETAILS CSS. Cart logic, order flow, saved cart, Google sign-in/resume, hero search/chips, status bar, delivery logic, admin panel, and login dialog unchanged. | Applied in working tree (uncommitted). |
| 3.4.0 — 2026-12-17 | Product reviews (B1): added `#pvReviews`/`#pvReviewBody` and title rating link on product details, async `loadReviews()` with cached stats/list/own review, pagination, error/retry, summary bars and empty state, guest review draft with Google resume, signed-in review form with star picker/live counter/upsert/edit/status pills/two-step delete, `startGoogleSignIn(withCheckoutResume)` extraction, review auth sync, and REVIEWS CSS. Existing details content, cart, checkout, admin, hero, and status bar unchanged; `product_reviews` and `product_rating_stats` documented as owner-created. | Applied in working tree (uncommitted); owner-created review table/view noted; confirm unique constraint and RLS policies in Supabase. |
| 3.4.1 — 2026-12-17 | Admin review moderation (B2): added third admin tab `#tabReviews` and `#admReviews` panel (`rrefresh`, `rfilters`, `rerr`, `rlist`); `loadAdminReviews()` loads newest 200; `অপেক্ষমাণ`/`প্রকাশিত`/`বাতিল`/`সব` filters with Bengali counts; cards with product name fallback `পণ্য #ID`, stars, escaped multi-line comment, first-name author, verified badge, Bengali date, status pill; approve/reject `.update({status}).eq("id", id)` and two-step `.delete().eq("id", id)`; pending count on `#tabReviews` loaded on panel open and recounted after loads/actions; customer `reviewsCache` invalidation after moderation; ADMIN REVIEWS CSS. Customer review flow, cart, checkout, admin products/orders tabs, product form, and CSV unchanged; owner reports `shop_admins` review RLS applied. | Applied in working tree (uncommitted); owner must confirm the unique `(product_id, user_id)` constraint and review RLS policies in Supabase. |
| 3.5.0 — 2026-12-17 | Storefront polish (C1): removed the header search button (`#sbtn`) and mobile-menu search item (`#msearch`) with their JS handlers, unused `focusSearch()`, and the CSS that only served them; added card ratings from `product_rating_stats` (`ratingStats`, `loadRatingStats()`, `ratingHTML()`, `patchCardRatings()`), an always-present `.rate[data-rate]` slot in `productCardHTML()`, and CARD RATINGS CSS; expanded related products to `RELATED_MAX = 10` and replaced the row with `.rel-wrap`/`.rel-row`/`.rel-nav` plus desktop-only arrows, mouse drag, click swallowing, 2.5s autoplay (`RELATED_AUTOPLAY_MS`), and `initRelatedCarousel()`/`stopRelatedCarousel()` cleanup; added RELATED CAROUSEL CSS. Cart, quantity helpers, checkout/order, saved cart, Google sign-in, hero search/chips/results bar, status bar, reviews logic, admin panel/login, other details content, and Supabase script tag unchanged; the 23/15 `!important` count is unchanged. | Applied in working tree (uncommitted); card ratings rely on the owner's `product_rating_stats` view exposing `product_id`, `review_count`, and `avg_rating`. |
| 3.7.0 — 2026-12-17 | Bilingual checkout (L1b part a): added 54 bn/en `I18N` keys (111 total) for the order sheet, confirmation screen, customer Google sign-in box, payment note and labels/placeholders, summary lines, validation/after-hours/Google/order messages, and order announcement; moved checkout literals out of HTML/JS with `data-i18n`, `data-i18n-placeholder`, `data-i18n-aria-label` and `data-i18n-vars` on `#payNote` fed from `DISCOUNT_AT`; added `setCheckoutMessage(key, vars)`, `clearCheckoutMessage()`, `checkoutMessageKey()`, `renderCheckoutMessage()`, `updateSheetTitle()`, `renderOrderDoneView()`, `lastOrderDone`, `syncStaticVarAttrs()`, `commaNumber()`; removed `AUTH_OK_TEXT`/`AUTH_FAIL_TEXT` and replaced every `#err` text comparison/write with message keys; `sum()`/`showOrderDone()` now use `pName()`, `formatQty()`, `money()`, `bn()`, and `t()` while Supabase/Sheet payloads and payment radio values stay Bengali; `setLang()` re-renders the open sheet summary or confirmation, sheet title, auth box, and current `#err` message. Bengali default and visual parity preserved; order validation order, insert payload/retry, delivery fee, Google OAuth/resume logic, admin panel/login, product cards, cart drawer, details page, reviews, and Supabase script unchanged. | Applied in working tree (uncommitted). |
| 3.6.0 — 2026-12-17 | Bilingual storefront L1a: added `/* ===== LANGUAGE ===== */` (`mb_lang_v1`, `lang`, `I18N` 57 bn/en display keys, `t`, language-aware `bn`, `money`, `unitLabel`/`UNIT_EN`, `formatQty` with `formatQtyBn` retained for admin/payloads, `dateLocale`, `pName`/`pDesc`/`pCat`, `applyStaticTranslations`, `updateLangSwitch`, `homeDocumentTitle`/`productDocumentTitle`, `rerenderOpenProduct`, `setLang`); added `.langsw` `বাং | EN` header switch with one delegated click listener, `.langsw`/360px header CSS, and `data-i18n*` attributes on covered storefront HTML; translated header/mobile menu (except admin login), hero, chips aria, status bar, results bar, grid/loading/error/empty messages, cards, cart drawer, delivery progress, floating cart aria, info/contact, footer; bilingual search across `n/d/c` and optional `ne/de/ce`; protected admin strings/CSV/order payload/Sheet summary with `bnDigits()`/`formatQtyBn()`. Bengali default and visual parity preserved; cart logic, order handler/validation, saved cart, Google auth, admin CRUD, reviews logic, and Supabase script unchanged. L1b (order sheet/confirmation/customer auth box, details page, reviews) and L2 (English product fields in DB/admin) remain pending. | Applied in working tree (uncommitted). |
| 3.7.1 — 2026-12-18 | Bilingual product details and customer reviews (L1b part b): added 55 bn/en `I18N` keys (166 total) for gallery alt/arrow/thumbnail labels, category/price/unit/stock, info table headings, constant-driven delivery row, buy/phone/WhatsApp buttons and current-language WhatsApp prefill with `pName()`, related section, `#backBtn` text/aria, reviews title/loading/empty/errors, verified badge, star aria, singular/plural English review count, status pills, form heading/labels/placeholder/counter, submit/update/delete/confirm/loading texts, guest note, guest-resume and save/delete messages; details now use `pName()`/`pDesc()`/`pCat()`, `unitLabel()`, `money()`, `formatQty()`; review dates use `dateLocaleFor(lang)` with `Asia/Dhaka` and review numbers use `bn()`, while shared review helpers default to `"bn"` so admin cards stay Bengali; form messages are tracked by key in `#rvMsg` (`data-key`/`data-kind`) via `reviewMessage`/`showReviewMessage()`/`renderReviewMessage()`; added `tForLang()`, `dateLocaleFor()`, `reviewCountText()`, `validReviewKind()`, `restoreGalleryPosition()`, and `restoreReviewFormState()`; `setLang()`/`rerenderOpenProduct()` re-render the details page and cached reviews without refetching while keeping gallery slide, chosen review stars, typed text, counter, current message key, cart, and scroll; review comments, author names, status values, review upsert payload, and admin panel/admin reviews tab/login are unchanged Bengali/data; cart, checkout, cards, related carousel behaviour, auth/resume, review DB calls, and Supabase script unchanged. | Applied in working tree (uncommitted). |
| 3.8.0 — 2026-12-18 | Optional English product data (L2): `refreshProducts()` maps `name_en`/`description_en`/`details_en`/`category_en` to `ne`/`de`/`dte`/`ce`; added `categoryEnMap` and `rebuildCategoryEnMap()` (most frequent non-empty English category per Bengali category, first wins ties) called after product loads and from `applyAll()`; added `pDetails()` and extended `pCat()` with the category-map fallback; customer views (cards, hero chips, cart lines, results bar search, details title/category/short and long description/related cards/image alt/document title/WhatsApp prefill, order summary display) use English text in English mode and fall back to Bengali when empty; search matches `n,d,c,ne,de,ce` plus `categoryEnMap[c]` in both languages and hero chip clicks search the displayed label; admin product form gained the `ইংরেজি তথ্য (ঐচ্ছিক)` card (`#anen`, `#acen`, `#acenChips`, `#adnen`, `#adten`), English category prefill without overwriting typed text, save/edit/reset support with `null` for blanks, `EN ✓` badge and `ইংরেজি নাম বাকি: N টি` counter, and ADMIN ENGLISH FIELDS CSS; order payloads, Sheet backup, admin lists, and CSV still use stored Bengali `n`/`u`; cart/quantity, checkout/order handler, saved cart, Google auth/resume, reviews, delivery, hero behaviour, related carousel, other admin fields, and the Supabase script tag unchanged. | Applied in working tree (uncommitted); owner has applied the four nullable English columns in Supabase. |
| 3.9.0 — 2026-12-18 | Server-priced ordering and open-order merging: added 16 bn/en `I18N` keys (182 total) and `#openOrderNote`; replaced the browser `orders.insert`, order-code generator/retry, browser-computed prices/totals, and Sheet-backup POST with `sb.rpc("submit_order", { p_name, p_phone, p_address, p_payment, p_trx_id, p_note, p_paid_before, p_items:[{id,qty}] })` and `sb.rpc("get_open_order")`; trimmed/normalized/nullable payload fields, exact `/^01[3-9]\d{8}$/` phone regex, one open Pending order per signed-in customer, open-order notice with merged estimate (same id+price merges, same tiers/rounding) and field prefill without overwriting typed values; created/appended confirmation from returned RPC numbers with language re-render; mapped `BLOCKED`, `TOO_MANY_UPDATES`, `RATE_LIMIT`, `OUT_OF_STOCK`, `PRODUCT_GONE`, `BAD_QTY`/`QTY_LIMIT`, `BAD_PHONE`, `BAD_INPUT`/`BAD_ITEMS`, `AUTH_REQUIRED`, `CODE_FAIL`/unknown/network; admin orders query newest `last_activity_at` first with amber `আপডেট ×N` pill and Bengali `আপডেট ইতিহাস` (dates, added items, note, new TrxID, `⚠️` diffs); CSV appends `Updates` and `Update notes` after the existing columns, all escaped; removed `ORDER_BACKUP_SHEET_URL`, `CODE_CHARS`, `generateOrderCode()`, and item-summary helper; Sheet/email delivery moved to the owner-configured server-side webhook; minimal CSS with no new `!important` (23 on 15 lines); documented server-authoritative pricing and the dual-source delivery-tier/cashback rule. Owner SQL/RPCs, `orders.update_count`/`updates`/`last_activity_at`/unique index, verified `user_id`/`customer_email`, and webhook configuration remain owner tasks. | Applied in working tree (uncommitted). |
| 2026-12-19 | Header brand colour (D1): added `--accent: #16803c` to the Professional white storefront theme `:root`; the logo badge (keeping its two existing `!important` declarations) and header cart button now use `var(--accent)` with white text, and the active language-switch button reuses `var(--accent)` instead of repeating `#16803c`. Header stays white; WhatsApp link, status-dot colours, hero, product cards, drawer, order sheet, details/reviews, admin, and responsive blocks unchanged; `!important` count stays 23 occurrences on 15 lines. | Applied in working tree (uncommitted). |
| 2026-12-19 | Header balance at 360px: made the logo pill 40px tall (same height as header controls, vertically centred via line-height 30px desktop / 32px at ≤600px, font sizes unchanged) from desktop through the 600/430/380px blocks; quieted `.langsw` with white pill background, 1px `#ddd` border, weight 600, inactive `#626262` (hover `#f5f5f5`), active `#ecfdf5` tint with `#0f6b35` text (6.28:1 contrast), and 40×40px minimum buttons. Header stays one row with no wrap or horizontal scroll at 360px/430px/desktop; cart and WhatsApp styles, `.langsw` markup/`data-lang`/`aria-pressed`, status bar, hero, and everything below the header untouched; `!important` count stays 23 occurrences on 15 lines. | Applied in working tree (uncommitted). |
| 2026-12-19 | Hero readability at 360px: replaced the flat black overlay with a top-heavy `rgba(8,28,18,...)` vertical gradient (`.8` at top, `.76` at 40%, `.7` at 68%, `.62` at 88%, `.52` at bottom), strongest behind the heading/search/chips while keeping the photo recognisable; heading white-on-photo worst-case contrast 8.87:1 at 360px, 8.47:1 at 430px, 8.48:1 at 1280px, and 14px trust list 5.10:1 at 1280px. Styled `.hero-chip` as solid white pills with `#111` text (18.88:1), 1px `#d5ddd8` border, and `#f3f4f6`/`#16803c` hover, keeping size, horizontal scroll, and click-to-filter; admin `.chip`/`.chip.selected` untouched. At ≤430px `.hero-search input` uses 14px text and `10px 8px` padding so the Bengali placeholder fits fully at 360px (192.07px text in 215.36px content box); desktop 17px/`10px 16px` unchanged; the longer English placeholder still does not fit at 360/430px without a copy change. CSS only: `index.html`, `js/script.js`, Bengali copy, header, and product grid untouched; `!important` count stays 23 occurrences on 15 lines. | Applied in working tree (uncommitted). |
| Pending | OAuth publishing, in-app browser notice, RLS tightening, owner-side `submit_order`/`get_open_order` SQL and `orders` columns/unique index, database-level after-hours rule, webhook recipient configuration, design pass, combo products, data cleanup. | Not implemented in this repository. |

## Known issues, risks and TODO backlog

### High priority

- **Anonymous order inserts remain possible through the API.** The browser gate can be bypassed with the public client key. Fix only after Google OAuth is published and tested.
- **OAuth consent screen is still in Testing.** Real customers who are not test accounts cannot sign in. Publish before launch.
- **Server-priced ordering depends on owner-managed SQL.** The browser now sends only product ids/quantities and renders returned RPC numbers, but `submit_order`/`get_open_order` and the `orders` update columns are not stored in this repository; the owner must apply and verify the SQL before relying on the server-side price/total calculation.
- **Order-code uniqueness depends on the server function and database index.** `submit_order` generates `MB-yymmdd-XXXX`; the browser no longer generates or retries codes. Confirm the owner's function and unique index on `orders.order_code` are applied in Supabase.
- **Preview deployments share production data.** Test orders and test products are real unless cleaned up.
- **Order RPCs and columns must exist in Supabase.** `submit_order` writes `orders.user_id`, `orders.customer_email`, `update_count`, `updates`, and `last_activity_at`; the owner must verify/add the columns and both RPCs in Supabase before this build accepts orders.
- **In-app browsers block Google sign-in** with `disallowed_useragent`; there is no detection or guidance yet.
- **Hero image missing.** CSS points to `images/hero.webp`, but the folder/file does not exist; the hero uses the fallback colour.

### Medium priority

- Audit `products` and storage write policies so writes require `shop_admins`, and add the unique order-code index after duplicate cleanup.
- Verify the `product_reviews` unique `(product_id, user_id)` constraint and review RLS policies (customer writes limited to own rows/pending; `shop_admins` allowed to read, update status, and delete for the admin `রিভিউ` tab).
- Verify the server-side `submit_order` price/total calculation and keep its delivery-tier and cashback rules in sync with the website constants/helpers (change both together).
- Fix the measure-step confirmation condition.
- Product data cleanup: names such as "(1)kg", 5-litre oil under unit লিটার, duplicate categories like "সাবান" vs "সাবান ও গোসলের সামগ্রী".
- Configure the owner's email recipients (and Sheet/webhook key) in Apps Script properties for order notifications; the Supabase Database Webhook → Apps Script path is in place on the server side.
- `formatQty` rounds grams/ml to whole units (0.0004 kg shows as 0 গ্রাম); the closed-message and after-hours rules are separate code, so they can drift.

### Low priority / design backlog

- One primary green action colour, light page background, larger prices, equal image heights; sticky bottom cart bar and one cart button.
- Real logo, minimum 14px text, category tab bar.
- L2 English product data is DONE: optional English name, short description, long description, and category per product are stored in Supabase and editable in the admin panel, with Bengali fallback for empty fields. The storefront `বাং | EN` switch (L1a), checkout translation (L1b part a), and details/reviews translation (L1b part b) are already applied; admin remains Bengali by design.
- Combo products; current decision is to treat a combo as one normal product with contents in the name.
- Analytics consent/privacy review.
- `#apub`'s HTML label is overwritten by script.

## Language (L1a–L1b) reference

The `/* ===== LANGUAGE ===== */` block at the top of `js/script.js` holds display copy and language-aware formatting. Rules: **data values are never translated**; only display text and formatting change. Default is Bengali on a first visit with no browser-language detection, and the HTML stays Bengali so it renders without JavaScript.

Dictionary conventions (`I18N`):

- `I18N.bn` and `I18N.en` must have the same keys (186 keys each; both tables must stay identical). `bn` values are the original customer-facing strings; `en` values are the English display copy. Checkout/sheet/confirmation/auth keys use the prefixes `sheet*`, `openOrder*`, `auth*`, `field*`, `pay*`, `trx*`, `order*`, `done*`, `sum*`, `err*`, and `msg*`; details/reviews keys use the prefixes `gallery*`, `info*`, `deliveryInfo`, `related*`, `review*`, `starAria`, `ratingPickerAria`, `yourReview`, `writeReview`, `updateReview*`, `submitReview`, `deleteReview`, and `errReview*`. New 3.9.0 keys include `openOrderNotice`, `openOrderEstimate`, `orderAddedHeading`, `orderAddedText`, `orderAddedKicker`, `orderAddedUpdateLabel`, `orderAddedItemsLabel`, `errBlocked`, `errTooManyUpdates`, `errRateLimit`, `errOutOfStock`, `errProductGone`, `errBadQty`, `errBadInput`, `genericProductName`, and `announceOrderAdded`.
- `t(key, vars)` reads the active table, falls back to `I18N.bn[key]`, then to the key itself if unknown, and replaces `{name}` placeholders from `vars` (missing placeholders stay as-is). `tForLang(forLang, key, vars)` does the same for an explicit language; customer code uses `t()`, and shared review renderers default to `"bn"` so the admin reviews tab stays Bengali in English mode.
- English values must not contain Bengali letters; `৳` (U+09F3) is allowed because `money()` and delivery/status copy intentionally show `৳` + plain digits in English.
- Units, payments, statuses, category values, stored product names, and admin/login copy are not dictionary entries. Admin-only copy stays in code/inline HTML and is never translated.
- `STR` keeps only data/admin constants (`step:"ধাপ"`, `kg:"কেজি"`, `liter:"লিটার"`); `bn()` keeps its old name but returns plain digits in English, and `bnDigits()` is used where Bengali digits are mandatory (admin, CSV, order payload).

| Function / constant | Purpose |
| --- | --- |
| `LANG_KEY`, `lang` | `mb_lang_v1` storage key and active language (`"en"` only when stored value is `"en"`, otherwise `"bn"`). |
| `t(key, vars)` | Dictionary lookup with Bengali fallback, key fallback, and `{placeholder}` substitution. |
| `bn(n)`, `bnDigits(n)`, `en(s)` | `bn()` in Bengali returns Bengali digits via `bnDigits()`, in English returns `String(n)` unchanged. `en()` converts Bengali digits to ASCII. |
| `money(n)` | Customer-facing price text: Bengali → `bn(n) + " টাকা"`, English → `"৳" + n`. |
| `unitLabel(unit)`, `unitLabelFor(unit, forLang)`, `UNIT_EN` | Display-only unit labels: Bengali returns the stored unit (`পিস`, `কেজি`, …); English maps to `pc`, `kg`, `L`, `pack`, `dozen`, `bottle`, `sack`, `hali (4 pcs)`, `case`; unknown units return the raw unit. |
| `formatQty(qty, unit)`, `formatQtyForLang(qty, unit, forLang)`, `formatQtyBn(qty, unit)` | Quantity display: `formatQty()` follows `lang` (Bengali `২৫০ গ্রাম`/`১ কেজি ২৫০ গ্রাম`; English `250 g`/`1 kg 250 g`, `L`/`ml`, otherwise number + `unitLabel`); `formatQtyBn()` always keeps the original Bengali format for admin lists, CSV, order summaries, and payloads. |
| `dateLocaleFor(forLang)`, `dateLocale()` | `dateLocaleFor()` returns `"bn-BD"` for Bengali or `"en-GB"` for English; `dateLocale()` returns it for the active `lang`. Customer review dates use `dateLocaleFor(lang)` with `timeZone: "Asia/Dhaka"`; the admin review card keeps Bengali (`bn-BD`) in both languages. |
| `pName(product)`, `pDesc(product)`, `pCat(product)`, `pDetails(product)` | Return display name/short description/category/long description: in English use `ne`/`de`/`ce` when present and non-empty (category also falls back to `categoryEnMap[c]`) and long description uses `dte`; otherwise fall back to stored Bengali `n`/`d`/`c`/`dt`. Used by cards, cart lines, hero chips, details titles/descriptions/related cards, image alt text, document title, WhatsApp prefill, and order summary display. |
| `categoryEnMap`, `rebuildCategoryEnMap()` | Map each Bengali category to the most frequent non-empty `ce` among its products (ties: the first). Rebuilt after every successful product load and at the start of `applyAll()`; used by `pCat()` and English search. |
| `applyStaticTranslations()` | Fills `[data-i18n]` with `textContent` (passing parsed `data-i18n-vars` JSON as `vars`) and `[data-i18n-placeholder]`, `[data-i18n-aria-label]`, `[data-i18n-title]` with `setAttribute`; never uses `innerHTML`. Run at startup only when `lang === "en"` and on every `setLang()`. |
| `syncStaticVarAttrs()`, `commaNumber(n)` | Refresh constant-based placeholders for translated static text: `#payNote` gets `{per}` and `{cashback}` from `DISCOUNT_AT` (`1,000` and `20` in active-language digits). Called at the top of `applyStaticTranslations()`. |
| `updateLangSwitch()` | Sets `aria-pressed="true"` on the active `.langsw button[data-lang]` and `"false"` on the other; called at startup and after `setLang()`. |
| `HOME_TITLE_BN`, `HOME_TITLE_EN`, `homeDocumentTitle()`, `productDocumentTitle(product)` | Bengali title captured from the document; English home title `"Monohari Bazar | Everyday essentials"`; product title uses `pName(product)` in English and stored `n` + `| মনোহারি বাজার` in Bengali. |
| `setLang(next)` | Ignores anything except `"bn"`/`"en"`; saves `mb_lang_v1`, updates `<html lang>` and `document.title`, updates switch state, applies static translations, and re-renders without reload: status bar, hero chips, grid, cart drawer, results bar, delivery progress, customer auth box, the current `#err` message from its stored key (`renderCheckoutMessage()`), and the open details view (`rerenderOpenProduct()`). When `#sheet` is open it also re-renders the order summary (`sum()`) or the confirmation screen from `lastOrderDone` (`renderOrderDoneView()`), and refreshes the sheet title (`updateSheetTitle()`). Preserves cart, saved cart, typed form fields, chosen payment, TrxID, open drawer/sheet, and scroll position. On the details page it keeps the gallery slide, chosen review stars, typed review text, character counter, and current review message key. |
| `rerenderOpenProduct()` | Re-renders the open product view, gallery/related carousel, and product title in the new language, then re-renders the reviews from `reviewsCache` through `loadReviews()` without refetching; `restoreGalleryPosition()` and `restoreReviewFormState()` put back the gallery slide, star choice, typed text, and counter. |
| `restoreGalleryPosition(index)`, `restoreReviewFormState(state)` | Restore the active gallery slide and the review form's selected stars/typed comment/counter after a language re-render. |
| Delegated `.langsw button[data-lang]` click listener | Bound once at startup on `document`; calls `setLang(button.getAttribute("data-lang"))`. No reload, no duplicate listeners. |
| Static HTML attributes | `data-i18n` (`textContent`), `data-i18n-placeholder` (`placeholder`), `data-i18n-aria-label` (`aria-label`), `data-i18n-title` (`title`) belong on covered storefront and checkout (`#sheet`) elements and the customer-facing after-hours dialog (`#afterHoursDialog`); optional `data-i18n-vars` (JSON) supplies `{vars}` for constant-based static text (`#payNote`). `#adm` and `#loginDialog` intentionally have none (admin never translated); `#backBtn` carries `back`/`backAria`, and details/reviews body copy is generated with `t()`. `askAfterHours()` sets `#afterHoursText.dataset.i18n` to `afterHoursLate`/`afterHoursEarly` when it opens so language re-renders keep the right message. |
| `setCheckoutMessage(key, vars)`, `clearCheckoutMessage()`, `checkoutMessageKey()`, `renderCheckoutMessage()` | Checkout messages live in `#err` with `dataset.key` and JSON `dataset.vars`; `setCheckoutMessage()` writes `t(key, vars)`; `clearCheckoutMessage()` empties the message; all code that checks which message is showing tests `dataset.key` (`checkoutMessageKey()`), never text; `renderCheckoutMessage()` re-translates on `setLang()`. |
| `lastOrderDone`, `renderOrderDoneView(order)`, `updateSheetTitle()`, `sum()`, `showOrderDone(order)` | Confirmation state `{code, phone, total}` and sheet rendering in the active language: summary lines use `pName()`, `formatQty()`, `money()`; confirmation uses `bn()` for the phone, `money()` for the total, and `t()` labels; title switches between `sheetTitle` and `orderDoneTitle`. |
| `#backBtn`, details/reviews | Product details copy, gallery labels, info table, related section, reviews UI, and the back button use `I18N` keys; `tForLang()` and the shared review helpers keep admin cards Bengali by default; `setLang()` re-renders the open details view and cached reviews while keeping the gallery slide, chosen stars, typed review text, counter, message key, and scroll. |
| `refreshProducts()`, `pName()`/`pDesc()`/`pCat()`/`pDetails()`, `categoryEnMap` | `refreshProducts()` maps `name_en`/`description_en`/`details_en`/`category_en` to `ne`/`de`/`dte`/`ce` (default `""`). In English, display helpers use the English field when non-empty and otherwise fall back to Bengali `n`/`d`/`c`/`dt`; `pCat()` also falls back to `categoryEnMap[c]`. `rebuildCategoryEnMap()` picks the most frequent non-empty `ce` per Bengali category (first wins ties). Order/Sheet payloads, admin lists, and CSV still read stored Bengali `n`/`u`/`c`. |

### Translated / not translated (as of L2)

| Area | Bengali default | English | Notes |
| --- | --- | --- | --- |
| Header, mobile menu (except `#madm`), hero, status bar, results bar, product grid/cards, cart drawer/delivery progress, info/contact, footer, floating cart | Bengali | Translated | L1a |
| Checkout: order sheet (`#sheet`/`#checkoutBody`), summary (`sum()`), confirmation (`#orderDone`/`#doneSummary`), customer Google sign-in box (`#custAuth`), after-hours dialog (`#afterHoursDialog` title/text/buttons), validation/after-hours/order/Google/resume messages (`#err`), order button loading/restore text, order screen-reader announcement | Bengali | Translated | L1b part a; messages tracked by key in `#err` `data-key`/`data-vars`; after-hours `#afterHoursText` uses `afterHoursLate`/`afterHoursEarly`; payment radio values, order payload, and Sheet payload stay Bengali |
| Product details page (`#productView` body, gallery/alt/arrow labels, category/price/unit/stock, info table, delivery row, `buyNow`, phone/WhatsApp buttons and WhatsApp prefill, related section, document title, `#backBtn` text/aria) | Bengali | Translated | L1b part b; names/descriptions/categories via `pName()`/`pDesc()`/`pCat()`, units via `unitLabel()`, money via `money()`, delivery row constants via `t("deliveryInfo")` |
| Customer reviews and ratings UI (`#pvReviews`, summary/bars/list/dates/badge, `reviewMore`, `reviewFormHTML`, status pills, counter, star aria, guest note, messages, two-step delete, guest-draft resume messages, rating link) | Bengali | Translated | L1b part b; form messages tracked by key in `#rvMsg` `data-key`/`data-kind`; review comments and author names are never translated; admin review cards keep Bengali defaults |
| Admin panel (`#adm`), admin login dialog (`#loginDialog`), admin orders/CSV/product/review messages | Bengali | Never translated | Admin always Bengali; uses `bnDigits()`/`formatQtyBn()` |
| Stored product data (names, descriptions, categories, units), payment values, order statuses, order/Sheet payloads | Bengali | Never translated | Data values; optional L2 English product fields are displayed in English mode when present with Bengali fallback, but stored data and order/Sheet/admin/CSV values stay Bengali |
| Optional English product fields (`name_en`, `description_en`, `details_en`, `category_en`) | Bengali fallback when empty | Shown in English mode (`pName`/`pDesc`/`pDetails`/`pCat` + `categoryEnMap`) | L2; admin English labels and hints stay Bengali |

Language and data rules:

- Data values are never translated: product units (`পিস`, `কেজি`, `লিটার`, `প্যাকেট`, `ডজন`, `বোতল`, `বস্তা`, `হালি`, `কেস`), payment values (`ক্যাশ অন ডেলিভারি`, `বিকাশ`, `নগদ`), order statuses, category values, stored product names, and order/Sheet payloads always stay as stored.
- Bengali is the default and the static HTML title/copy remains Bengali; the title switches to `"Monohari Bazar | Everyday essentials"` in English and back. The switch uses one delegated listener, does not reload, and preserves cart, saved cart, search text, open drawer/sheet, and scroll.
- Prices: Bengali uses Bengali digits + `টাকা`; English uses plain digits + `৳`. Ratings use `bn()` so Bengali shows original digits and English shows plain digits.
- `#adm` admin panel, admin list/CSV, login dialog, and every admin message are never translated, even in English; admin renderers use `bnDigits()`/`formatQtyBn()`.
- **Review comments and author names are never translated.** They are user data and always display exactly as stored/written (author shown as the first name only) in both languages; review status values stay `pending`/`approved`/`rejected` as data, only their visible pill labels translate.
- Admin/order payload protection: `items` names remain stored Bengali names, units/payment remain Bengali values, and both Supabase and Sheet summaries keep the original Bengali formatting/totals in either language.

## Prompt-writing conventions

Use this template for any AI-assisted change. It keeps the scope bounded and makes verification possible.

```text
CONTEXT: <files/sections + #ids, js functions, css block>; current behaviour; role (guest / customer / admin)
GOAL: <one sentence, user-visible outcome>
DO NOT TOUCH: <IDs, functions, Bengali strings, CSS sections>; keep order/payment/Sheet payload; no visual change: <true/false>; no new libraries or build step
TASKS: T1 <small precise edit>; T2 <small precise edit>
VERIFY: <guest / signed-in / admin flows>; <IDs and text to check>; <360px + desktop>; <console, data shape, Sheet payload>
OUTPUT: files changed; behaviour before/after; test results; uncertainties and remaining manual steps
```

Why the conventions matter:

- **Name the IDs and functions.** "Fix the cart" is ambiguous; "change `#sheetbtn` to call `openSheet()` and keep `#open` unchanged" is testable.
- **State "no visual change" when appropriate.** The CSS is a stack of overrides; an innocent rule can restyle a panel.
- **Separate "do not touch" from "tasks".** This prevents an AI from rewriting quantity math while fixing a button.
- **Ask for verification, not just implementation.** The owner tests on a phone; the AI should report exact checks.
- **Require uncertainty reporting.** If the code contradicts the note, say so instead of guessing.
- **Keep Bengali strings exact.** Copy them from the file, do not retype them from memory.

## Glossary of Bengali UI terms

| Bengali | English meaning |
| --- | --- |
| মনোহারি বাজার | Monohari Bazar (the shop name). |
| নিত্যপ্রয়োজনীয় | Everyday necessities. |
| পণ্য | Product. |
| ধরন / বিভাগ | Category. |
| একক | Unit. |
| দাম | Price. |
| স্টকে আছে | In stock. |
| স্টক শেষ | Out of stock. |
| কার্ট | Cart. |
| পরিমাণের ধাপ | Quantity step (the stepper increment). |
| প্রথমবার যোগের পরিমাণ | First-add quantity; the amount added on the first tap. |
| স্বয়ংক্রিয় | Automatic (used for the blank first-add chip). |
| ক্যাশব্যাক | Cashback. |
| ক্যাশ অন ডেলিভারি | Cash on delivery. |
| বিকাশ / নগদ | bKash / Nagad (mobile wallets). |
| অগ্রিম পেমেন্ট | Advance payment. |
| ট্রানজেকশন আইডি / TrxID | Transaction ID. |
| ডেলিভারি চার্জ / ডেলিভারি সাশ্রয় | Delivery charge / delivery saving. |
| সর্বমোট | Grand total. |
| অর্ডার নিশ্চিত করুন / অর্ডার নিশ্চিত হয়েছে | Confirm order / order confirmed. |
| সাইন ইন / সাইন আউট | Sign in / sign out. |
| রিভিউ ও রেটিং / রিভিউ | Review and rating / review. |
| যাচাইকৃত ক্রেতা | Verified buyer badge. |
| অনুমোদনের অপেক্ষায় / প্রকাশিত / প্রকাশ করা হয়নি | Pending approval / published / not published. |
| আরও দেখুন / রিভিউ জমা দিন / রিভিউ মুছুন | See more / submit review / delete review. |
| প্রকাশ করুন / বাতিল করুন / মুছুন | Publish / reject / delete. |
| গ্রাহক / এডমিন প্যানেল | Customer / admin panel. |
| অপেক্ষমাণ / নিশ্চিত / ডেলিভারি হয়েছে / বাতিল | Pending / confirmed / delivered / cancelled. |
| পিস / কেজি / লিটার / গ্রাম / মিলি | Piece / kilogram / litre / gram / millilitre. |
| প্যাকেট / ডজন / বোতল / বস্তা / হালি / কেস | Packet / dozen / bottle / sack / four-piece set / case. |
| মুদি / স্টেশনারি / প্রসাধনী | Grocery / stationery / cosmetics. |
| ঘরের জিনিস / পানীয় ও নাস্তা / শিশুদের জিনিস | Household items / drinks and snacks / baby and children's items. |
