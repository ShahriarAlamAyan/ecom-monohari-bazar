# মনোহারি বাজার (Monohari Bazar) — Project README

Monohari Bazar is a small, mobile-first grocery and household-goods storefront for a rural area of Bangladesh. Customers browse products, search, add items to a cart, and place a cash-on-delivery, bKash, or Nagad order through an in-page order sheet. The shop owner manages products, stock, images, and orders through a hidden admin panel on the same page. The UI is in Bengali (`lang="bn"`); an English toggle is planned but not built. The site is a static HTML/CSS/JavaScript application hosted on Vercel, with Supabase providing products, orders, authentication, and image storage, and a Google Apps Script web app receiving an order backup. Production: `https://monohari-bazar.vercel.app`.

## Read this first (rules for any AI or developer)

This is a live shop with real customers and real orders. Treat every change as a production change. Read `index.html`, `css/styles.css`, and `js/script.js` completely before editing; the files are tightly coupled by element IDs and global JavaScript names.

### Do not break these areas

| Area | Why it is fragile |
| --- | --- |
| Element IDs used by JavaScript | The script uses `document.getElementById` and the `$("id")` shorthand. Renaming or removing an ID silently breaks a feature. |
| Payment radio values | The exact Bengali strings `ক্যাশ অন ডেলিভারি`, `বিকাশ`, and `নগদ` are compared in JavaScript and stored in the database. Changing the text changes stored data and breaks the payment branch, CSV exports, and old orders. |
| Order payload and Sheet backup | `orders` columns and the Apps Script payload are matched field by field. Renaming keys loses data. |
| Quantity helpers | `normalizeStep`, `firstQtyFor`, `maxQtyFor`, `formatQty`, and `lineTotal` encode the shop's selling rules. Do not "simplify" them without testing every unit. |
| Admin authentication | Admin access is `shop_admins` membership plus the in-memory `adminUser`. A session alone must not imply admin rights; `adminUser` is only set after the `shop_admins` lookup, and a normal customer Google login must not grant it. |
| Customer checkout gate | Guests may browse and fill a cart, but an order must not be inserted without a customer session. Keep the gate and its focus/highlight behaviour. |
| Status-bar time logic | Times use `Asia/Dhaka` intentionally, never the device time zone. |
| Forced light theme | `#drawer`, `#sheet`, and `#adm` are forced white with `!important` overrides. New components inside them must use explicit readable colours. |
| Existing Bengali copy | Customers know the current wording. Change text only when the prompt explicitly asks for it. |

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
| Order backup | Google Apps Script web app URL in `ORDER_BACKUP_SHEET_URL`, writing to a Google Sheet. |
| Analytics | Google Analytics 4, measurement ID `G-MYYRJWOR71`. |
| Hosting | Vercel static deployment. No server code in this repository. |

### CDN and version risk

The Supabase client is loaded with:

```text
https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2
```

That URL follows the major version `2` but does not pin an exact patch/minor version. A future v2 release can change browser behaviour without any commit in this repository. `TODO(owner): decide whether to pin an exact Supabase v2 version, test it on alpha, and record the chosen version here`.

### Data flow

1. **Products:** The browser loads the static page and shows skeleton cards while `refreshProducts()` calls Supabase `products.select("*")`. Results are mapped to the short product keys used by the UI. A failed load shows a retry button; there is no demo fallback.
2. **Orders:** The browser validates the order sheet, inserts one row into `orders` with the Supabase publishable client key, retries only on a duplicate order code, then sends a non-blocking POST to the Google Apps Script URL.
3. **Admin writes:** After an admin login dialog, Supabase Auth password login, and a `shop_admins` lookup, the browser inserts, updates, or deletes `products`; on save it uploads each newly picked image as a resized JPEG to the `product-images` bucket, keeps existing image URLs, and writes `images`, cover `image_url`, and `details`.
4. **Customer auth and no backend:** Supabase Auth Google OAuth at checkout returns a session read with `getSession()` and `onAuthStateChange()`. The cart and unfinished form are saved locally so they survive the redirect. There is no API route, serverless function in this repo, or server-side price validation: the browser computes totals and the database accepts them under its current RLS policies.

## File map

| Path | Purpose |
| --- | --- |
| `index.html` | The entire page: head metadata, header, hero, product grid, in-page product details view (`#productView`, `#backBtn`), cart drawer, order sheet, confirmation screen, customer auth box, admin panel (including multi-image manager and long description), orders filter chips, and admin login `<dialog>`. |
| `css/styles.css` | All styling. Forced light storefront theme, shared components, product details view, admin form, admin image grid, auth box, loading skeleton, and login dialog; 23 `!important` occurrences on 15 lines. |
| `js/script.js` | All behaviour: product rendering, card/detail navigation and hash router, details gallery and related products, saved cart, search, checkout, order codes/phone handling, Google resume, Supabase auth/database/storage, admin login dialog/form, admin multi-image manager, orders list with filters/auto-refresh, and status bar. |
| `images/hero.webp` | Referenced by CSS as the hero background. **Missing from this repository**: there is no `images/` folder and no `hero.webp` file. The hero therefore falls back to the dark-green `#153f2b` background plus overlay. |
| `changes.diff` | Saved patch snapshot from the `security update 3.1.0` reliability work; not loaded by the site. |
| `README.md`, `.git/` | This document and repository metadata. No build artefacts, environment files, `package.json`, lockfile, tests, or Vercel config are committed. |

The former `<script type="application/json" id="data">` element and the hard-coded demo product array have been removed. Products now load only from Supabase; the grid shows eight skeleton cards while loading and a retry button if loading fails.

## `index.html` guide

The page is a single document with five major surfaces: the storefront, the in-page product details view, the cart drawer, the order sheet, and the admin panel.

### Main sections and element IDs

| Feature | Important IDs | Notes |
| --- | --- | --- |
| Page/header | `top`, `sbtn`, `open`, `cnt`, `mbtn`, `mm`, `msearch`, `mos`, `madm`, `statusBar`, `statusText` | `#open` opens the cart; `#madm` starts admin login. `#mm` is the mobile overflow menu. |
| Hero and search | `heroSearchForm`, `heroSearch`, `heroChips`, `resultsBar`, `resultsText`, `resultsClear` | Search filters by product name, description, and category. Chips are the top six categories by count. |
| Product grid | `grid`, `menu` | Cards are rendered by `productCardHTML()` inside `grid()`. Each card uses `data-id`, a `.pv-link` product-name anchor to `#product-ID`, and the actions `add`, `inc`, `dec`. |
| Product details | `productView`, `backBtn` | `#productView` is a hidden `<section class="pv" aria-live="polite">` inside `<main>` after `#menu`; `#backBtn` (`.backfab`) is a fixed floating button that is a direct child of `<body>`. Details markup is rendered by `productViewHTML()`. |
| Floating cart and live region | `floatingCart`, `floatCnt`, `live` | `#live` is a visually hidden `aria-live` announcement target. |
| Cart drawer | `drawer`, `close`, `lines`, `deliveryProgressCart`, `total`, `sheetbtn` | `#lines` is re-rendered by `render()`; `#total` shows the item subtotal before delivery. |
| Overlay and order sheet | `ov`, `sheet`, `shtitle`, `sx`, `checkoutBody` | `#ov` closes both the sheet and the admin panel. Escape also closes all overlays. |
| Checkout summary | `sum`, `deliveryProgress` | `#sum` shows line items, subtotal, delivery charge, delivery saving, and grand total. |
| Customer Google auth | `custAuth`, `custAuthNote`, `googleSignIn`, `custAuthUser`, `custName`, `custEmail`, `custSignOut` | Guest-first box. The sign-in button is hidden when a session exists. |
| Checkout form | `nm`, `ph`, `ad`, `advancePaymentFields`, `trxid`, `paidBefore`, `nt`, `err`, `order` | `#err` is the validation and gate message target. |
| Confirmation screen | `orderDone`, `doneSummary`, `doneClose` | Shown after a successful insert; hides `#checkoutBody` and changes the sheet title. |
| Admin shell | `adm`, `ax`, `tabProducts`, `tabOrders` | `#adm` uses the light admin palette and a wider maximum width. |
| Admin products | `admProducts`, `an`, `ac`, `acChips`, `ap`, `apLabel`, `au`, `auHint`, `astep`, `astepLabel`, `astepChips`, `astepPreview`, `afirst`, `afirstLabel`, `afirstChips`, `afirstPreview`, `ad2`, `adt`, `ai`, `aimgs`, `as`, `aerr`, `asave`, `acancel`, `aft`, `alist`, `apub` | `#au` options: পিস, কেজি, লিটার, প্যাকেট, ডজন, বোতল, বস্তা, হালি, কেস. `#adt` is the optional long description (max 3000). `#ai` accepts multiple image files; `#aimgs` is the image manager (UI limit 5). `#as` is the stock toggle. |
| Admin orders | `admOrders`, `ofilters`, `orefresh`, `ocsv`, `oerr`, `olist` | `#ofilters` holds `সব` and per-status chips. Status select values are English codes; the visible option text is the Bengali `STATUS_BN` label only. |
| Admin login dialog | `loginDialog`, `loginForm`, `loginTitle`, `loginEmail`, `loginPass`, `loginShow`, `loginErr`, `loginGo`, `loginCancel` | Native `<dialog class="logindlg">`; opened by `#madm`/`loginAdmin()`. Esc, বাতিল, or the `close` event clears `#loginPass`. |

`contact` is a page anchor only; `custAuth` is a styling/ARIA container and is not queried by ID in the script. Every other ID in the table is a JavaScript dependency. `#retryProducts` is created dynamically by `grid()` when the initial product load fails and is handled by the delegated `#grid` listener.

The document head now contains a standard `description`, Open Graph tags (`og:type`, `og:locale`, `og:title`, `og:description`), and `theme-color`. The unused Caveat font family and the non-standard `claude:search` meta were removed.

### Important non-ID hooks

- `.item` cards carry `data-id`; action buttons carry `data-act`; `.pv-link` anchors in card names point to `#product-ID`.
- Product details hooks: `.pv-buy` carries the product `data-id`; gallery slides live under `#pvSlides`; arrows carry `data-slide-nav` (`-1`/`1`); thumbnails and dots carry `data-goto`; the primary button carries `data-buy-now`; related cards reuse `.item` markup inside `.pv-related-list`.
- `.line` quantity buttons carry `data-id` and `data-d` (fractional delta).
- Admin list buttons carry `data-e` (edit) and `data-x` (delete).
- Admin image manager buttons carry `data-cover` (`কভার করুন`) and `data-rm` (`×`); `#aimgs` has one delegated click listener.
- Order status selects carry `data-o` (order id).
- Order filter chips carry `data-f` (`all` or an English status code); `#ofilters` has one delegated click listener.
- `#grid` and `#productView` share the same delegated control click handler (`onProductControlClick`) and the same card-navigation handler (`onCardNavigateClick`), each bound once. `#grid`, `#lines`, `#ofilters`, and `#aimgs` also use one delegated listener each, so re-rendering does not duplicate handlers.
- The `.chk` class is used by the advance-payment confirmation checkbox; `.pay` wraps the payment radios.

## `js/script.js` guide

The file is a classic script with top-level constants, state, helper functions, and direct event bindings. It runs after the HTML has been parsed. The application touches only two `window.localStorage` keys (`mb_cart_v1` and `mb_resume_v1`) through `readStore()`, `writeStore()`, and `clearStore()`, all wrapped in `try/catch` so private mode or blocked storage degrades gracefully. It does not use `sessionStorage`, IndexedDB, cookies, or a service worker (the Supabase client manages the auth session itself).

### Constants and fixed configuration

| Name | Purpose |
| --- | --- |
| `ORDER_BACKUP_SHEET_URL` | Apps Script endpoint for the Google Sheet order backup. There is no shop phone/WhatsApp constant: the product details view reads the existing `tel:` and `wa.me/` links from `#contact` at render time so numbers are not duplicated in JavaScript. |
| `BASE_DELIVERY`, `DISCOUNT_DELIVERY`, `FREE_DELIVERY_AT`, `DISCOUNT_AT` | `50`, `30`, `1500`, `1000`; drive the fee tiers, progress messages, and the details-view delivery row. |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Public Supabase project endpoint and publishable client key. Values live only in `js/script.js`; do not copy the key into documentation or new files. |
| `MIN_STEP`, `MAX_STEP`, `MAX_QTY`, `KS` | `0.05`, `999`, `99`, and eight fallback swatch colours for new products. |
| `MAX_IMAGES` | `5`; maximum number of images kept in the admin image manager (the database column allows at most 8 per the owner's schema). |
| `ORDER_STATUSES`, `STATUS_BN` | The four order status codes and their Bengali display labels. |
| `STATUS_OPEN_MESSAGES`, `STATUS_LATE_MESSAGE`, `STATUS_CLOSED_MESSAGE` | Rotating open messages plus the late-evening and closed messages. |
| `STR` | Central Bengali UI strings for add, in-cart, decrease, increase, out-of-stock, added, step, gram, milli, kg, liter. |
| `CART_KEY`, `RESUME_KEY`, `RESUME_MAX_AGE` | `mb_cart_v1`, `mb_resume_v1`, and the 15-minute resume window (`15 * 60 * 1000` ms). |
| `CODE_CHARS` | 32-character order-code alphabet (`A–Z` without `I`/`O`, plus `2–9` without `0`/`1`). |
| `AUTH_OK_TEXT`, `AUTH_FAIL_TEXT` | Bengali messages shown after returning from Google sign-in. |

### State variables

| Variable | Meaning |
| --- | --- |
| `P`, `productsState` | Product list in client shape (starts empty) and loading state: `loading` → `ready`, or `error` when the initial load fails or Supabase is not configured. |
| `q`, `cart`, `resumePending` | Current search term, cart object loaded from `mb_cart_v1` and keyed by product id, and whether saved checkout form state should reopen the order sheet after the first product load. |
| `sb`, `adminUser` | Supabase client (or `null`) and the user confirmed as a row in `shop_admins`. |
| `editing`, `adminImages` | Product id being edited and draft image list: `{url}` for a saved image or `{file, preview}` for a newly picked file. |
| `customerUser`, `submitting`, `oauthErrorPending` | Customer session user, double-submit guard, and whether an OAuth error in the URL should be shown the next time the sheet opens. |
| `orders`, `ordersLoading`, `orderFilter` | Admin orders cache (up to 200 rows), in-flight guard, and active status filter (default `"Pending"`; `"all"` shows every loaded order). |
| `adminUnitClass`, `statusRefreshTimer`, `statusRotateTimer`, `statusFadeTimer`, `statusMessageIndex` | Unit class for the admin form and status-bar timers/index. |
| `relatedForView`, `pendingProductId`, `viewingProductId`, `productNavFromSite`, `homeScrollY`, `homeTitle` | Related products chosen for the open details view (shuffled once per open), product id waiting for the first load, currently open product id, whether details was opened from an in-site card/link (drives `#backBtn`), and the saved home scroll/title restored by `closeProduct()`. |

Observed declaration detail: the page has both `let customerUser` and `let submitting`, and the customer auth block appears after the admin login block rather than near the checkout code. Function declarations hoist, so `openSheet()` and the order handler can call `updateCustomerAuthBox()` and `focusGoogleSignIn()` safely after the script has finished loading.

### Product and quantity helpers

| Function | One-line purpose |
| --- | --- |
| `isMeasureUnit(unit)`, `parseStepValue(value)`, `normalizeStep(value)` | Measure-unit test (only `কেজি`/`লিটার`) and step validation: finite, 0.05–999, at most two decimals; invalid/missing → `1`. |
| `inputToQty(text, unit)`, `qtyToInput(qty, unit)` | Convert between admin text (grams/ml) and stored kg/L quantities. |
| `maxQtyFor(product)`, `firstQtyFor(product)` | Highest step multiple ≤ `MAX_QTY`; first add uses `first_qty` when it is a step multiple, else the smallest multiple ≥ 1. |
| `roundQty(qty)`, `lineTotal(product, qty)` | Round to two decimals; round `price × qty` to whole taka. |
| `formatQty(qty, unit)` | kg/L as Bengali kg + remaining grams/ml; other units as Bengali number + unit. |
| `cats()` | Unique category list from `P`, used by admin chips. |
| `$`, `bn`, `en`, `esc`, `configured()` | `getElementById` shorthand, digit conversion, HTML escaping, and a Supabase-config sanity check. |

### Browser storage and saved checkout state

| Function | One-line purpose |
| --- | --- |
| `readStore(key)`, `writeStore(key, value)`, `clearStore(key)` | JSON `localStorage` helpers wrapped in `try/catch`; failures are ignored so blocked storage never throws. |
| `loadCart()`, `saveCart()` | Read and sanitise `mb_cart_v1` (numeric keys only, at most 100, finite quantities with `0 < qty <= 99`); write the current cart after add/remove and after a successful order clears it. |
| `fillIfEmpty(id, value)`, `restorePayment(value)` | Restore non-empty saved strings into empty fields only, and re-check the matching payment radio and advance-payment visibility. |
| `resumeAfterSignIn()` | One-shot resume after product load: clears `mb_resume_v1`, rejects entries older than 15 minutes, restores name/phone/address/note/payment, opens the order sheet, and shows the appropriate auth message. |

### Storefront, cart, and delivery

| Function | Purpose and key callers |
| --- | --- |
| `visibleProducts()` | Filters `P` by `q` against name, description, and category; used by `grid()` and `updateResultsBar()`. |
| `grid()` | Renders eight skeleton cards while `productsState === "loading"`, an error message with `#retryProducts` on failure, or visible cards into `#grid` via `productCardHTML()`; called by `applyAll()`, search, and init. |
| `productCardHTML(product)` | Returns one storefront/related card: image or colour swatch, `.pv-link` name anchor to `#product-ID`, short description, price, in-cart line, and controls. Shared by `grid()` and the details related row. |
| `onProductControlClick(event)` | Shared delegated click handler bound once to `#grid` and `#productView`: handles `#retryProducts` retry (sets loading and calls `refreshProducts()`) and card/detail/related actions `add`/`inc`/`dec` with fly-to-cart feedback, announcement, and badge bump. |
| `onCardNavigateClick(event)` | Shared delegated click handler bound once to `#grid` and `#productView`: sets `productNavFromSite` for `.pv-link` clicks and navigates to `#product-ID` when a card is tapped outside `[data-ctl]`, buttons, or links. |
| `cardInCartHTML(product)`, `cardControlHTML(product)` | Return the "✓ কার্টে আছে · N টাকা" line and the disabled stock button, add button, or `− value +` stepper. |
| `refreshCardControl(id)`, `refreshAllCardControls()` | Update one card (or the details `.pv-buy` and any related card with the same id) after a cart change, or every matching grid/details/related control after an order clears the cart. |
| `flyToCart(card, source)`, `bumpCart()`, `announce(msg)` | Fly-to-cart animation (uses `source` or the card swatch; degrades under reduced motion), badge bump, and `#live` screen-reader message. |
| `add(id, delta)` | Adds a fractional delta, clamps to max, removes at zero, re-renders drawer and matching card/details controls, and saves the cart. |
| `sub()`, `render()` | Sum of rounded line totals; drawer lines, subtotal, distinct-product badge, float badge, progress, and the loading/empty placeholder text. |
| `open_()`, `close_()`, `closeMenu()`, `focusSearch()` | Drawer open/close with `aria-hidden`, overflow-menu close, and hero-search focus. `focusSearch()` closes an open details view (clearing its `#product-ID` hash) before scrolling to `#top` and focusing `#heroSearch`. |
| `updateAdvancePaymentFields()` | Shows/hides TrxID and paid-before for bKash/Nagad; clears them for COD. |
| `deliveryFee()`, `updateDeliveryProgress()`, `sum()` | Fee tier, progress bar/message in checkout and cart, and the checkout summary render. |
| `openSheet()`, `closeSheet()` | Open (reset confirmation, summary, auth UI; show any pending OAuth URL error in `#err`) and close the order sheet and overlay. |

### Product details view

| Function | Purpose |
| --- | --- |
| `routeFromHash()` | Hash router for `/^#product-(\d+)$/`; bound to `hashchange` and called at the end of `applyAll()`. Other hashes (`#menu`, `#contact`, `#top`, empty, OAuth `#access_token=...`) close an open view and are left alone. Unknown/removed ids stay on home and replace the URL with `pathname + search`. While `productsState === "loading"` the wanted id is kept in `pendingProductId`. |
| `openProduct(id)` | Saves `homeScrollY`/`homeTitle` on the first open, chooses related products, renders `productViewHTML()`, sets `body.viewing-product`, unhides `#productView` and `#backBtn`, positions the back button under the header, binds gallery scroll tracking, scrolls to top, focuses `.pv-title`, and sets `document.title` to `name | মনোহারি বাজার`. |
| `closeProduct()` | Reverses `openProduct()`: removes `viewing-product`, clears/hides `#productView`, hides `#backBtn`, clears view state, restores the home title and saved scroll position, and resets `productNavFromSite`. |
| `relatedProducts(product)`, `relatedSectionHTML()` | Pick up to six related products (same category excluding self with in-stock first, then random in-stock others to fill six) once per open, and render them as a horizontal row of `productCardHTML()` cards. |
| `productViewHTML(product)`, `productGalleryHTML(product)`, `productInfoHTML(product)`, `productDetailsHTML(product)` | Build the escaped details markup: gallery, chip/title/price/stock/controls and action buttons, description/info table, and related section. |
| `deliveryInfoText()` | Builds the details delivery row from `BASE_DELIVERY`, `DISCOUNT_DELIVERY`, `FREE_DELIVERY_AT`, and `DISCOUNT_AT`. |
| `currentSlideIndex()`, `updateGalleryActive()`, `galleryGoTo(index)`, `bindGalleryScroll()` | Track the visible gallery slide, highlight the active thumbnail/dot, scroll to a slide (smooth unless reduced motion), and update on horizontal scroll. |
| `onProductViewClick(event)` | Delegated `#productView` handler for arrows (`data-slide-nav`), thumbnails/dots (`data-goto`), and `এখনই কিনুন` (`data-buy-now`): adds `firstQtyFor(product)` only when the product is not already in the cart, then opens the cart drawer with `open_()`. |
| `positionBackBtn()`, `onBackClick()` | Keep `#backBtn` at `header.offsetHeight + 8` px on open/resize; on click call `history.back()` when opened from inside the site, otherwise replace the hash with the clean path and call `closeProduct()`. |
| Header anchor close | A document click listener closes the details view before `#menu`, `#contact`, or `#top` anchor links jump from the details page. |

### Order submission and confirmation

| Function / handler | Purpose |
| --- | --- |
| `generateOrderCode()`, `normalizePhone(text)` | Build `MB-yymmdd-XXXX` using Bangladesh date and `crypto.getRandomValues`; convert Bengali digits, strip spaces/hyphens and optional `+88`/`88` from phone input. |
| `#order` click handler | Refuses while `productsState !== "ready"`; guards double submit; rejects empty cart; requires `customerUser`; validates name, normalised phone, and address; validates wallet payment and TrxID; applies the after-hours confirmation (21:00–23:59 and 00:00–07:59); computes totals; inserts into `orders` with `user_id` and `customer_email`; retries only on duplicate-key error `23505` (max 3 attempts); posts the Sheet backup; clears the cart/form and saved resume state; shows confirmation. |
| `showOrderDone(order)` | Renders order code, phone, and total into `#doneSummary`; hides checkout and shows `#orderDone`. |
| `resetSheetView()` | Restores the checkout view from the confirmation view. |
| `#doneClose` handler | Resets the sheet view and closes the sheet. |

Important: the insert payload includes `user_id: customerUser.id` and `customer_email: customerUser.email || ""` from the signed-in customer. `crypto.getRandomValues` is required for order codes; there is no `Math.random` fallback. There is still no server-side price or total validation.

### Supabase admin, customer auth, and products

| Function | Purpose |
| --- | --- |
| `adminButton()` | Sets `#madm` text to "এডমিন প্যানেল" or "এডমিন লগইন". |
| `refreshProducts()` | Loads `products` ordered by id, maps columns to short keys, and calls `applyAll()`; on error keeps the previous list when present, otherwise sets `productsState="error"` for the retry view. Sets error state when `sb` is unavailable. Maps `images` to `im` (falling back to `[image_url]` when `images` is empty or missing), sets `img` to the cover `im[0] || ""`, and maps `details` to `dt`. |
| `openLoginDialog(message)`, `loginAdmin()` | Native `<dialog>` flow (never `prompt()`): if already admin open the panel, otherwise show setup text in `#loginErr` when Supabase is not configured or open a clean dialog. `openLoginDialog` resets fields, hides the password by default, sets `#loginErr`, calls `showModal()`, and focuses `#loginEmail`. |
| `#loginForm` submit handler | Requires email/password, disables `#loginGo` with "লগইন হচ্ছে...", calls `signInWithPassword`, checks `shop_admins`, signs out non-admins, shows the generic Bengali failure in `#loginErr`, then closes the dialog, sets `adminUser`, refreshes products, and opens the admin panel. |
| `#loginShow`, `#loginCancel`, dialog `close` handlers | Toggle password visibility; clear `#loginPass` and close the dialog; the `close` event also clears `#loginPass` after Esc. |
| `customerName(user)`, `setCustomerUser(user)`, `updateCustomerAuthBox()` | Resolve the display name, store the user, and switch the auth box between guest and signed-in (fills `#nm` only when empty). |
| `focusGoogleSignIn()` | Adds `.attention`, focuses the button, and clears the highlight after four seconds. |
| `#googleSignIn` handler | Saves current checkout fields and payment choice to `mb_resume_v1`, then calls `signInWithOAuth({ provider: "google", options: { redirectTo: origin + pathname } })`; disables the button while redirecting and restores it on failure. |
| `#custSignOut` handler | `signOut()`, clears the customer view, and also clears `adminUser`/closes `#adm` because both roles share one session. |
| `oauthErrorInUrl()`, `cleanOAuthUrl()` | Detect OAuth error parameters in query/hash and remove `code`, `error`, `error_code`, `error_description` from the query with `history.replaceState`; a bare trailing `#` is also removed. |
| `getSession().then(...)`, `onAuthStateChange(...)` | Restore `customerUser`, clean the OAuth URL, set `adminUser` only if the same user is in `shop_admins`, and keep `customerUser` in sync. |
| `applyAll()` | Drops missing cart items, rounds quantities up to the next step, re-renders chips, grid, drawer, and results bar, then calls `resumeAfterSignIn()` and `routeFromHash()`. |

### Admin product form

| Function | Purpose |
| --- | --- |
| `aList()` | Product list with cover thumbnail, stock badge, step/first notes, and edit/delete buttons; appends ` · ছবি: n` to the small text when a product has more than one image. |
| `unitClass(unit)`, `updateUnitHints()` | Return `"measure"`/`"plain"` and update price/step/first labels plus step chips. |
| `updateStepPreview()` | Shows the effective step and first-add amount, or a validation message. |
| `renderCategoryChips()`, `renderStepChips()`, `chipIsSelected()`, `applyChipValue()` | Category chips, step presets (50–5000 g/ml or 1/2/6/12), the "স্বয়ংক্রিয়" chip, selection highlight, and chip-to-input writes. |
| `resetForm()`, `revokeAdminImage(item)` | Resets the form/defaults (unit, step, heading, cancel link), clears `#adt`, revokes preview object URLs, and empties `adminImages`; `revokeAdminImage` releases one `preview` URL. |
| `#alist` click handler | First delete click becomes "নিশ্চিত? মুছুন"; the second deletes and shows failures in `#aerr`. Edit fills the form, `#adt` from `dt`, and `adminImages` from `im`. |
| `shrink(file)` | Resize to ≤1000px JPEG at quality 0.82 (called during save for each new image). |
| `#ai` change handler | Accepts only `image/*` files up to 12 MB, stops at `MAX_IMAGES`, ignores extras with "সর্বোচ্চ ৫টি ছবি রাখা যাবে।" in `#aerr`, clears the input value, and calls `renderAdminImages()`. |
| `renderAdminImages()`, `#aimgs` click handler | Renders escaped thumbnails with cover badge on the first item, `×` remove (revokes preview), and `কভার করুন` (hidden on first; moves item to index 0). |
| `#asave` click handler | Validates name/category/price/step/first amount, disables `#asave`, uploads new files in order with progress `ছবি আপলোড হচ্ছে (২/৩)…` while keeping existing URLs, aborts without saving on upload failure, writes `image_url`/`images`/`details`, resets/refreshes, and refreshes the list. |
| `#apub` click handler | Refreshes products and the admin list; its HTML label is immediately overwritten to "অনলাইন পণ্য তালিকা রিফ্রেশ করুন". |

Observed admin-form quirks:

- The measure-unit confirmation test uses `step>=100` after converting grams/ml to kg/L. In practice this means 100 **kg/L**, not 100 grams/ml, so the confirmation is effectively never shown for normal gram steps. `(observed)`
- The step preview text mentions "৫০ বা তার বেশি" for grams/ml, but the actual validator accepts any two-decimal kg/L value, so 10g and 20g steps are also accepted. `(observed)`
- `parseInt` is used for price, so prices are whole taka in practice.

### Admin orders

| Function | Purpose |
| --- | --- |
| `oMsg(text, ok)`, `orderItems(order)`, `orderWhen(order)` | Message to `#oerr`, normalise `items` (array or JSON string), and format `created_at` in `Asia/Dhaka`. |
| `orderStatusOf(order)`, `visibleOrders()`, `pendingOrderCount()` | Treat missing/unknown status as `Pending`; filter cached orders by `orderFilter`; count `Pending` rows among the loaded orders. |
| `ordersSelectFocused()` | True when `document.activeElement` is a `<select>` inside `#olist`; prevents refresh from replacing an open status control. |
| `renderOrderFilters()` | Renders `#ofilters` chips with Bengali counts via `bn()`: `সব (total)` plus one chip per status with `data-f`; marks the active filter `selected`. |
| `updateOrdersTabLabel()` | Sets `#tabOrders` to `অর্ডারসমূহ` plus ` (pending)` when any loaded order is Pending. |
| `loadOrders(options)` | Requires `sb` and `adminUser`; ignores calls while loading; selects newest first with `.limit(200)`; non-silent calls show loading text in `#oerr`; finally updates filters/tab counts and re-renders `oList()`. A `{silent:true}` refresh skips `oList()` if a status select is focused. |
| `oList()` | Cards for `visibleOrders()` with items, totals, payment/TrxID/note, normalised phone `tel:` link, optional customer email, and a status select. Select values are English codes; visible option labels are Bengali only. Empty filtered list shows "এই তালিকায় কোনো অর্ডার নেই।". |
| `#ofilters` click handler | Delegated chip listener; sets `orderFilter` and re-renders chips and list. |
| `#olist` change handler | Updates status in Supabase, disables the select while saving, shows a Bengali saved/failed tag, updates filters/tab counts on success, and removes the card from the current filtered view if it no longer matches. |
| `csvCell(value)`, `exportOrdersCsv()` | Escape one CSV cell and download a UTF-8 BOM CSV of all loaded orders (ignores the active filter). Header order: `Order Code,Created At,Customer,Phone,Email,Address,Items,Subtotal,Delivery Fee,Cashback,Total,Payment,TrxID,Note,Status`. |
| `admTab(which)`, `openAdm()`, `closeAdm()` | Tab switching (entering orders renders filters, paints cached rows, then loads), open (login if needed; reloads orders if that tab is showing), and close. |
| 60-second auto-refresh | `setInterval` silently calls `loadOrders({silent:true})` only while the page is visible, `#adm` has `on`, `#admOrders` is visible, no load is in flight, and no `#olist` status select is focused. `#orefresh` remains the manual refresh. |

### Hero search and status bar

| Function | Purpose |
| --- | --- |
| `renderHeroChips()`, `updateResultsBar()` | Six most common categories as chips; show/hide `#resultsBar` with a Bengali result count. |
| `bindHeroSearch()` | Binds input, submit, chip, and clear handlers for the hero search. |
| `getBangladeshHour()`, `stopStatusTimers()` | Current `Asia/Dhaka` hour and timer cleanup. |
| `rotateStatusMessage()`, `renderStatusBar()` | Rotate the three open messages every four seconds; choose open/late/closed state and refresh every minute. |

### Init order

At the end of the file: the product-details listeners are bound (`#productView` delegated handlers, `#backBtn`, `hashchange`, `resize`, and the header-anchor close listener), then `bindHeroSearch()`, `renderStatusBar()`, `renderHeroChips()`, `grid()`, `render()`, `renderOrderFilters()`, `updateOrdersTabLabel()`, and `refreshProducts()` (unconditionally; it sets the error state when `sb` is null). The customer auth box is initialised once when its section runs. Admin session restore and `cleanOAuthUrl()` run from `getSession()` inside the Supabase block. `resumeAfterSignIn()` and `routeFromHash()` run at the end of the first successful `applyAll()` after products load, so a direct `#product-ID` URL opens once products are ready.

### Data shapes

**Client product object** (`P[]`), mapped from `products` in `refreshProducts()`:

```js
{ id: 1, n: "মিনিকেট চাল", c: "মুদি", u: "কেজি", p: 78, d: "…", dt: "…",
  k: "#0e5a5f", img: "https://…", im: ["https://…"], o: false, s: 1, fq: 0 }
```

`id`←`id`, `n`←`name`, `c`←`category`, `u`←`unit`, `p`←`Number(price)`, `d`←`description || ""`, `dt`←`details || ""`, `k`←`color || "#216344"`, `im`←`x.images` when non-empty array else `[x.image_url]` when `image_url` exists else `[]`, `img`←`im[0] || ""`, `o`←`Boolean(out_of_stock)`, `s`←`normalizeStep(step)` (invalid → 1), `fq`←`Number(first_qty) || 0`. `created_at` is not kept client-side. Shop cards, search, cart, and checkout render only the cover `img`; the product details view renders the full `im` gallery (with the card-style placeholder when `im` is empty) and the `d`/`dt` text.

**Cart object**: `{ "1": 1.25, "2": 2 }` — string product ids, fractional quantities rounded to two decimals. The badge counts `Object.keys(cart).length`, i.e. distinct products, not total units.

**Saved cart** (`localStorage` key `mb_cart_v1`): same `{ "1": 1.25 }` shape, written on add/remove and after a successful order clears the cart. `loadCart()` ignores non-numeric keys and quantities outside `0 < qty <= 99` and inspects at most 100 keys; `applyAll()` realigns quantities to current product steps and drops missing products.

**Resume-after-Google state** (`localStorage` key `mb_resume_v1`): `{ ts, name, phone, address, note, pay }`. Saved just before the Google OAuth redirect; older than 15 minutes is ignored, and fields are restored only into empty inputs. TrxID and `paidBefore` are not saved.

**Order row sent to Supabase**:

```js
{ order_code: "MB-261216-7KQ9", customer_name: "…", phone: "01712345678", address: "…",
  items: [{ id, name, qty, price, unit }], subtotal, delivery_fee, cashback, total,
  payment_method: "ক্যাশ অন ডেলিভারি" | "বিকাশ" | "নগদ",
  trx_id: "…", delivery_note: "…", status: "Pending",
  user_id: "<customer auth user id>", customer_email: "…" }
```

`phone` is stored normalised (11 digits starting `01`). `user_id` is `customerUser.id`; `customer_email` is `customerUser.email || ""`.

**Google Sheet backup payload** (JSON sent as `text/plain` with `keepalive`):

```js
{ orderId, name, phone, address, items, subtotal, delivery, total, payment, trxId, note }
```

`items` is a formatted string (`"name × formatted qty = taka; …"`), not the structured array. The backup is fire-and-forget; failures are ignored after the Supabase insert succeeds.

**Admin product insert/update payload**:

```js
{ name, category, unit, price, step, first_qty, description, details, color, image_url, images, out_of_stock }
```

`first_qty` is `null` when blank. `details` is the trimmed long description or `null`. `images` is the ordered array of public image URLs (empty array if none); `image_url` is `images[0] || null`, so the cover is always the first image. `color` reuses the existing product colour on edit, otherwise cycles through `KS`. `created_at` is left to the database default.

## `css/styles.css` guide

The stylesheet is hand-written and intentionally layered: later blocks override earlier blocks. The former dark-mode and legacy delivery-zone blocks have been removed, leaving the forced light theme and component sections below. Read the whole file before adding rules.

### Actual visual system

Despite the early tokens, the live storefront is a forced light black/white theme:

| Token / value | Actual use |
| --- | --- |
| `#111111` / `#ffffff` | Primary text, logo badge, cart/order buttons, white surfaces. |
| `#16803c` | Accent green: add buttons, stepper controls, delivery progress, stock switch, success icons, auth button highlight. |
| `#626262` / `#777` | Muted secondary text. |
| `#e8e8e8`, `#e5e5e5`, `#ddd` | Borders and dividers. |
| `#c62828` | Error text in the admin/auth theme. |
| `#f3f4f6`, `#e5e7eb` | Stepper background and disabled buttons. |
| `Hind Siliguri` | Body and heading font; the only webfont loaded in `index.html`. |

The early `:root` tokens (`--brand: #174c35`, `--gold: #d9a441`, etc.) are overridden around the "Professional white storefront theme" block. The former dark-mode media query and `[data-theme="dark"]` blocks were removed; the page is forced light.

### Section comment blocks

| Comment block | What it contains |
| --- | --- |
| `/* WhatsApp button in the header navigation */` | Green WhatsApp header link. |
| `/* Cart and checkout readability: white panels with clear black text */` | Forced white drawer/sheet, black text, button colours. |
| `/* Professional white storefront theme */` | The overriding light theme tokens and storefront restyle. |
| `/* ===== HERO ===== */` | Photo background, dark overlay, search bar, chips, trust list, mobile hiding. |
| `/* ===== STATUS BAR ===== */` | Bar layout, dot colours, fade transition. |
| `/* Product-name visibility fix... */`, `/* Requested small visual updates... */` | White swatches, blue initials, readable product text, black logo badge. |
| `/* Floating cart (bottom-right) and add-to-cart feedback */` | Floating cart button and delivery progress block. |
| `/* Product flying into the cart */`, `/* Cart badge bump when an item lands */` | `.fly-chip` animation clone and `cartBump` keyframes. |
| `/* ===== PRODUCT CARD CONTROLS ===== */` | Add button, stepper, in-cart line, narrow-card rules. |
| `/* ===== RESULTS BAR ===== */`, `/* Small-screen header: icon-only buttons... */` | Result bar and clear button; responsive header hiding labels. |
| `/* Order submitted state */` | Confirmation icon, kicker, summary, code chip. |
| `/* Admin tabs */`, `/* Admin orders list */` | Product/orders tabs; order cards, totals, status controls, CSV message. |
| `/* ===== ADMIN FORM ===== */`, `/* Admin panel always uses the light storefront palette... */` | Cards, chips, switch, badges, buttons, narrow two-column rules; `#adm` forced light variables. |
| `/* ===== ADMIN IMAGES ===== */` | `#aimgs` thumbnail grid, square covers, green cover pill, `×` remove circle, and full-width `কভার করুন` strip. |
| `/* ===== STEP PREVIEW & HINTS ===== */` | Preview text and hint colours. |
| `/* ===== CUSTOMER AUTH (CHECKOUT) ===== */` | Auth box, note, Google button, user row, sign-out, attention highlight. |
| `/* ===== LOADING SKELETON ===== */` | Skeleton card shapes, shimmer animation, and reduced-motion fallback. |
| `/* ===== LOGIN DIALOG ===== */` | Native `<dialog>` width/backdrop, form grid, inputs, checkbox row, and error text. |
| `/* ===== PRODUCT DETAILS ===== */` | `body.viewing-product` hiding of home sections, pointer cursor on cards, `.pv` cards and gaps, gallery slides/thumbnails/dots/desktop arrows, info table, related horizontal row, `.backfab`, the ≥860px two-column layout, and reduced-motion overrides. |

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

The subtotal is the sum of each line's `Math.round(price × qty)`, not a single rounding of the raw sum. The progress bar uses `subtotal / 1500` capped at 100%.

### Cashback

- Only `বিকাশ` and `নগদ` orders are eligible; the customer must tick `#paidBefore` ("আমি অর্ডার নিশ্চিত করার আগেই পেমেন্ট সম্পন্ন করেছি") and enter a non-empty TrxID, otherwise the order is not submitted.
- Cashback is `Math.round(subtotal × 0.02)` — 2% of the item subtotal, not of the total including delivery — stored in `orders.cashback` and not subtracted from `total`.
- The UI note says 20 taka per 1,000 taka, which matches the 2% rule for whole-thousand amounts.

### Payment methods

| UI value | Behaviour |
| --- | --- |
| `ক্যাশ অন ডেলিভারি` | Default checked; advance-payment fields hidden. |
| `বিকাশ` | Shows TrxID and paid-before fields; requires both for submission. |
| `নগদ` | Same as bKash. |

The exact Bengali strings are the stored values and the JavaScript comparison keys. Changing them requires a coordinated code and database migration; otherwise old orders, CSV exports, and the payment branch break.

### After-hours confirmation

The order handler computes the hour in `Asia/Dhaka` with `getBangladeshHour()`. If `hour >= 21` (21:00–23:59) or `hour < 8` (00:00–07:59), the customer must accept a `confirm()` with an after-hours message (separate wording for late night and before opening). Declining cancels submission. The rule is browser-side only; `TODO(owner): decide whether after-hours ordering should also be enforced at the database/server level`.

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
- `formatQty` shows kg/L as `X কেজি Y গ্রাম` or `X লিটার Y মিলি` using rounded grams/ml.

### Order codes and validation

- Order code format: `MB-` + six-digit Bangladesh date (`yymmdd`) + `-` + four characters from `CODE_CHARS` (32-char alphabet without `I`, `O`, `0`, `1`), e.g. `MB-261216-7KQ9`. Suffix bytes come from `crypto.getRandomValues`; there is no fallback RNG.
- If the insert returns PostgreSQL unique-violation code `23505`, the handler generates a fresh code and retries, with at most 3 insert attempts total.
- Required fields: name, phone, address.
- Phone validation: `normalizePhone()` converts Bengali digits and strips spaces, hyphens, and optional `+88`/`88`; the result must be 11 digits matching `01[3-9]` + eight digits. The normalised phone is stored.
- The order button is disabled with "অর্ডার পাঠানো হচ্ছে..." during insert; on failure it is restored with an error message. Submission is refused while products are still loading or failed.
- Wallet orders require advance payment before confirmation; COD orders do not.

### Saved cart and Google resume

- The cart is loaded from `localStorage` key `mb_cart_v1` on page start, saved after add/remove and after a successful order clears it, and sanitised by `loadCart()`. `applyAll()` realigns quantities to product steps and drops products that no longer exist.
- Before the Google OAuth redirect, `#googleSignIn` writes `{ts, name, phone, address, note, pay}` to `mb_resume_v1`. After products load, `resumeAfterSignIn()` ignores entries older than 15 minutes, fills only empty fields, restores the payment radio, reopens the order sheet, and shows the success/failure auth message based on the returned session.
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
- **Open/close and back button:** `openProduct(id)` saves `window.scrollY` and `document.title` only on the first open (not when moving between related products), shows `#productView`, adds `body.viewing-product`, shows `#backBtn`, scrolls to top, focuses the product title (`tabindex="-1"`), and sets `document.title` to `<name> | মনোহারি বাজার`. `closeProduct()` reverses those changes and restores the home title/scroll. `#backBtn` is positioned at `header.offsetHeight + 8` px (updated on open and resize), left 12px, with z-index above the page and below the drawer/dialog overlays. If details was opened from a card or related link (`productNavFromSite`), back calls `history.back()`; on a direct link it replaces the product hash with the clean path and calls `closeProduct()`.
- **Gallery:** slides scroll horizontally with `scroll-snap-type: x mandatory` and hidden scrollbar; every image is one square `object-fit: contain` slide on a light background, first image eager and the rest `loading="lazy"`. Thumbnails are 64px buttons with the active one bordered `#16803c`; dots are shown on mobile and prev/next arrows on desktop when there is more than one image. Products with no images show a large card-style placeholder tile with the first letter. Scroll events, thumbnails, dots, and arrows all update the active slide indicator.
- **Details content:** category chip, `<h1>` name, large price with `/ unit`, stock badge (`স্টকে আছে` / `স্টক শেষ`), the same card controls plus in-cart line, and `এখনই কিনুন` (adds `firstQtyFor(product)` only when the product is not already in the cart, then opens the cart drawer with `open_()`). Out-of-stock products show a disabled `স্টক শেষ` control and disabled buy button. `পণ্যের বিবরণ` shows `d` as a lead paragraph when present, `dt` split on newlines into escaped paragraphs, and the info table (`ধরন`, `একক`, `সর্বনিম্ন পরিমাণ` from `normalizeStep`/`formatQty`, `ডেলিভারি` derived from the fee constants, `পেমেন্ট`: `ক্যাশ অন ডেলিভারি, বিকাশ, নগদ`); if both `d` and `dt` are empty only the table is shown.
- **Contact links:** `📞 ফোনে অর্ডার` and `💬 হোয়াটসঅ্যাপে জিজ্ঞাসা করুন` are contact-only links; the phone number and WhatsApp number are read at render time from the existing `tel:` and `wa.me/` anchors in `#contact` (no numbers duplicated in JavaScript). The WhatsApp link opens with a pre-filled message containing the product name.
- **Related products:** up to six products are chosen once per open: same category excluding self (in-stock first), then random in-stock products from other categories to fill six. They render with `productCardHTML()` in a horizontal scroll-snap row (cards min-width 170px). Their steppers use the same shared handler, cart changes update grid/details/related/drawer controls through `refreshCardControl()`, and tapping a related card navigates to its own `#product-ID` without re-shuffling the current list.
- **Card navigation and header links:** tapping a grid card outside `[data-ctl]`, buttons, or links navigates to `#product-ID` (including out-of-stock cards); card steppers and `যোগ করুন` only change the cart. `focusSearch()` and the header/mobile-menu links to `#menu`, `#contact`, and `#top` close an open details view before scrolling. Existing cart, checkout, order, auth, admin, search, status-bar, and delivery logic is unchanged.

### Admin orders list

- Loads at most the 200 newest orders, ordered by `created_at` descending. The default filter is `Pending`; `সব` shows all loaded orders.
- Filter chips and `#tabOrders` use Bengali digits via `bn()`; all visible status option labels use `STATUS_BN`, while stored/select values stay English codes.
- `#orefresh` is the manual reload. A silent refresh runs every 60 seconds only while the admin orders tab is open and visible, no load is in flight, and no status select is focused; a silent response also skips re-rendering `#olist` if a select is focused.
- CSV export includes all loaded orders regardless of the active filter, with columns in the order documented in the function table above.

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
| `out_of_stock` | boolean | `o` |
| `created_at` | timestamp, default now | not kept client-side |
| `step` | `numeric(6,2) NOT NULL DEFAULT 1`, check 0.05–999 | `normalizeStep(step)` → `s` |
| `first_qty` | `numeric(8,2) NULL`, check >0 and <=999 | `Number(first_qty) \|\| 0` → `fq` |

The owner has already applied `products.images` (text array, default empty, at most 8) and `products.details` (nullable text) in Supabase; no SQL is included in this repository. The exact precision of `price` is not asserted in this document; the owner notes say numeric with two decimals. `TODO(owner): record the exact price precision and any additional constraints`.

#### `orders`

| Column | Type / default (as known) | Notes |
| --- | --- | --- |
| `id` | identity | Admin status updates use this. |
| `order_code` | text, not null | `MB-yymmdd-XXXX` (e.g. `MB-261216-7KQ9`); client retries on unique-violation `23505`. The unique index is still listed as pending owner confirmation below. |
| `customer_name`, `phone`, `address` | text | `customer_name` and `address` submitted as typed; `phone` stored normalised to 11 digits (`01…`) after stripping spaces/hyphens/`+88`/`88`. |
| `items` | jsonb | Array of `{ id, name, qty, price, unit }`; qty may be fractional. |
| `subtotal`, `delivery_fee`, `cashback`, `total` | numeric | Sum of rounded line totals; 0/30/50 fee; rounded 2% cashback; subtotal + fee. |
| `payment_method` | text, default `'COD'` | In practice the Bengali UI values. |
| `trx_id` | text | Wallet transactions only. |
| `delivery_note` | text | Optional customer note. |
| `status` | text, default `Pending` | `Pending` / `Confirmed` / `Delivered` / `Cancelled`. |
| `created_at` | timestamp, default now | Used for sorting and display. |
| `user_id` | expected uuid / auth user reference | Written on every new order as `customerUser.id`. **Owner must verify** this column exists, has a compatible type, and accept writes under the current insert policy. |
| `customer_email` | text, nullable / default empty | Written on every new order as `customerUser.email || ""`. **Owner must verify** this column exists; add it in Supabase if missing. |

`user_id` and `customer_email` are now part of the client insert payload. If either column is missing or has an incompatible type/constraint, the owner must run the schema change in Supabase before deploying this build.

#### `shop_admins`

Known column: `user_id` (references the Supabase Auth user). A row means that authenticated user may act as an admin. Other columns/defaults, if any, are not documented here. `TODO(owner): record the full shop_admins definition and any RLS policies`.

### RLS and grants

The owner reports the following were applied to `orders`:

- RLS enabled.
- Policy **"Public can insert orders"**: `FOR INSERT TO anon, authenticated WITH CHECK (true)`.
- Policy **"Admins can manage orders"**: `FOR ALL TO authenticated USING (exists a row in shop_admins for auth.uid())`.
- Grants: `insert` to `anon`; `select, insert, update, delete` to `authenticated`; `usage, select` on `public.orders_id_seq` to `anon, authenticated`.

RLS and GRANT are separate layers. The original "permission denied for table orders" incident was fixed by the grants, not only by the policy.

**Known risk:** because anonymous inserts are still allowed, anyone with the public client key can insert an order through the API without using this UI or signing in. The site's Google gate is front-end only. The front end now saves the cart and checkout fields across the OAuth redirect and restores them, but Google OAuth is still in Testing; do not tighten the policy until sign-in is published and end-to-end checkout resume is confirmed in production. Any policy or grant change must be run by the owner.

### Storage

- Bucket: `product-images`; object URLs are public, stored in order in `products.images`, and the first URL mirrors to `products.image_url` as the cover.
- Upload path `<timestamp>-<random>.jpg`; each newly picked image is resized client-side to at most 1000px and uploaded as JPEG at quality 0.82 during product save; existing saved URLs are not uploaded again.
- Write/update/delete policies for the bucket and `products` have not been audited by an AI. `TODO(owner): inspect storage.objects and public.products policies and confirm writes require shop_admins`.

### Applied vs not applied

Applied according to the owner: orders RLS, the two order policies, grants, `shop_admins` membership check, `products`/`orders` tables, `products.images` and `products.details` columns, `product-images` bucket, customer Google auth front end. Client-side reliability changes from versions 3.1.0–3.1.2 are committed in this repository; the product media changes are in the working tree; database changes below still need the owner.

Not applied / pending (owner must run any SQL or dashboard changes in Supabase):

- Unique index on `orders.order_code` (confirm whether the owner has applied it; the client's `23505` retry only helps when a unique constraint exists); tightened insert policy restricted to authenticated customers; a database-level after-hours rule (the current rule is browser-side only).
- Verification/addition of the `orders.user_id` and `orders.customer_email` columns used by the current insert payload.
- Server-side price/total recalculation; audited write policies for `products` and storage.

### How to change the schema safely

1. Export or back up the affected table first; make additive changes (`ADD COLUMN ... NULL`, new table, new policy) before making columns `NOT NULL`.
2. Update `refreshProducts()` mapping, the admin insert/update payload, the order insert payload, the Sheet payload, and the admin orders/CSV renderer together.
3. Test on `alpha` with a preview deployment, as guest and as an admin.
4. Verify RLS with the public client as `anon` and as an authenticated non-admin, then as a `shop_admins` member; re-check grants after every policy change, because a policy without the matching grant still fails.
5. Before adding a unique order-code index, run a duplicate check and resolve existing duplicates.
6. Document the SQL applied, the rollback plan, and the matching front-end commit.

## External services setup

### Supabase Auth and Google provider

Current known settings:

- One Supabase project. The project reference appears in `SUPABASE_URL` in `js/script.js`.
- Admin login: Supabase Auth email + password entered in the native `#loginDialog` form, then a `shop_admins` lookup.
- Customer login: Google OAuth via `signInWithOAuth`, redirecting back to `window.location.origin + window.location.pathname`. The cart and in-progress checkout form are saved locally before redirect and restored on return; `cleanOAuthUrl()` removes OAuth query parameters and a bare trailing `#`.
- Google provider credentials are stored in the Supabase dashboard (Authentication → Providers → Google), never in this repository.
- Authentication → URL Configuration: Site URL is the production URL. Redirect URLs should list only the project's own domains.
- A wildcard such as `https://*.vercel.app/**` is unsafe because another Vercel app could receive login tokens. Do not use it.

`TODO(owner): record the exact current Site URL and redirect URL list in a private operations note, verify the Google provider is enabled, and confirm its callback URL matches the project reference`.
`TODO(owner): verify the orders.user_id and orders.customer_email columns and decide whether to add a foreign-key constraint or tighten the insert policy after OAuth is published`.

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

- `ORDER_BACKUP_SHEET_URL` points to a deployed Apps Script web app.
- Deployment settings per owner: Execute as "Me", access "Anyone".
- Each successful Supabase order triggers a POST with `Content-Type: text/plain;charset=utf-8`, `keepalive: true`, and the JSON payload documented above.
- Failures are ignored on the client; the customer is not blocked.
- After editing the Apps Script, a **new version** must be deployed, otherwise the old code keeps serving.
- `TODO(owner): record the Sheet name/tab, the columns the script writes, the script owner, and where the script is backed up; add a test-order marker or cleanup routine so preview orders do not pollute the Sheet`.

### Google Analytics

- GA4 measurement ID `G-MYYRJWOR71` is embedded in `index.html`; there is no consent banner or consent-mode code in the repository.
- `TODO(owner): confirm who owns the GA4 property, what data retention is configured, and whether a privacy/consent notice is required`.
- `TODO(owner): decide whether analytics should be disabled on preview deployments`.

### Recommended order of changes

1. Fix the production/preview branch mapping; set the Supabase Site URL and exact redirect allow-list; verify the Google Cloud OAuth origins and callback URI.
2. Deploy the current front end to a preview and test signed-out, signed-in, restored-session checkout, and saved cart/form resume after the Google redirect.
3. Publish the Google OAuth consent screen, then test with a real customer account on a phone, including an in-app browser failure case.
4. Verify the `orders.user_id`/`customer_email` columns and the unique `orders.order_code` index, then tighten the `orders` insert policy once Google OAuth is live; re-deploy the Apps Script as a new version if its code changes.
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
| Product loading | Eight skeleton cards show while loading; failed initial load shows retry; no demo products flash; retry loads products. |
| Browse, search, chips | Products load with images/swatches; out-of-stock cards are disabled and labelled "স্টক শেষ"; hero input filters by name/description/category with a Bengali count; top-six chips filter and scroll to the grid; clear restores all. |
| Add/step | First add respects `first_qty`/step; `+`/`−` use the step; zero removes; card, details view, related cards, and drawer stay in sync. |
| Product details | Tapping a card (not its stepper/buttons) opens `#product-ID`; card name links and browser back work; direct `#product-12` opens after load (and while loading is remembered); wrong id returns home; `#menu`/`#contact`/`#access_token`/bare `#` never open or break details; floating back sits under the header and works from list and direct link; details/cards/related/drawer steppers sync; `এখনই কিনুন` adds first qty and opens cart; 1 image, 3+ images, and no image render; swipe/thumbnails/dots/arrows work; out-of-stock control/buy button disabled; related products show same-category first, fill to six, never include self; 360px and desktop two-column layouts have no horizontal page scroll. |
| Cart | Drawer totals, delivery progress, distinct badge, and floating badge match; cart survives a refresh and invalid saved entries are ignored. |
| Checkout | Required fields, phone validation, wallet TrxID/paid-before validation, delivery tiers, and summary totals. |
| Order | Guest sees the Google gate; signed-in customer inserts an order with `user_id`/`customer_email`; duplicate code retries; phone is stored normalised; after-hours confirmation covers 21:00–07:59; Sheet backup fires; confirmation shows code/phone/total; cart, form, and saved resume state clear. |
| Auth | Guest box, signed-in name/email, `#nm` prefill, sign-out, restored session, OAuth error, OAuth query/hash cleanup, saved cart/form resume after redirect, and no admin access from a customer login. |
| Admin login | `#madm` opens `#loginDialog` (no `prompt()`/`alert()`); password show/hide toggles; বাতিল and Esc clear `#loginPass`; wrong credentials or non-admin show generic error; non-admin session is signed out. |
| Admin products | Add, edit, delete (two-step confirm), stock toggle, chips, step/first previews, refresh; long description saves/edits; up to 5 images with cover/reorder/remove and photo count in the list; 6th file refused with message; simulated upload failure blocks save; legacy `image_url` products keep their image; shop cards show cover only. |
| Admin orders | Loads at most 200 newest; default Pending filter; chips and `#tabOrders` show Bengali counts; only Bengali status labels; status update saves and refreshes counts; 60s silent refresh never closes an open status select; manual refresh and CSV (Email after Phone) work; phone links use normalised numbers. |
| Status bar | Open/late/closed state matches `Asia/Dhaka`; does not use device time. |
| Responsive and console | 360px and 800px layouts, no horizontal overflow, sheets scroll, and no uncaught errors during load, search, cart, checkout, auth, and admin flows. |

## Project history / changelog

| Phase | What changed | Status judged against this code |
| --- | --- | --- |
| 0 | Original static shop site with WhatsApp ordering. | Superseded; WhatsApp remains only as contact links. |
| Orders | Supabase `orders` insert, Google Sheet backup, confirmation screen, admin orders tab with status update and CSV. | Applied. |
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
| Pending | OAuth publishing, in-app browser notice, RLS tightening, unique order-code index, server-side price check, design pass, EN/বাং toggle, combo products, data cleanup, order notifications. | Not implemented in this repository. |

## Known issues, risks and TODO backlog

### High priority

- **Anonymous order inserts remain possible through the API.** The browser gate can be bypassed with the public client key. Fix only after Google OAuth is published and tested.
- **OAuth consent screen is still in Testing.** Real customers who are not test accounts cannot sign in. Publish before launch.
- **No server-side price validation.** The database trusts browser-computed subtotal, delivery, cashback, and total.
- **Order-code uniqueness depends on the owner's database index.** Codes are now `MB-yymmdd-XXXX` and the client retries on error `23505`, but that retry only helps if the owner has applied a unique index on `orders.order_code`; confirm it in Supabase.
- **Preview deployments share production data.** Test orders and test products are real unless cleaned up.
- **Order columns must exist in Supabase.** The client writes `orders.user_id` and `orders.customer_email`; the owner must verify/add both columns and their constraints in Supabase before this build accepts orders.
- **In-app browsers block Google sign-in** with `disallowed_useragent`; there is no detection or guidance yet.
- **Hero image missing.** CSS points to `images/hero.webp`, but the folder/file does not exist; the hero uses the fallback colour.

### Medium priority

- Audit `products` and storage write policies so writes require `shop_admins`, and add the unique order-code index after duplicate cleanup.
- Add a server-side function to recalculate prices and totals.
- Fix the measure-step confirmation condition.
- Product data cleanup: names such as "(1)kg", 5-litre oil under unit লিটার, duplicate categories like "সাবান" vs "সাবান ও গোসলের সামগ্রী".
- Add order notifications for the shopkeeper (Telegram/email through Apps Script).
- `formatQty` rounds grams/ml to whole units (0.0004 kg shows as 0 গ্রাম); the closed-message and after-hours rules are separate code, so they can drift.

### Low priority / design backlog

- One primary green action colour, light page background, larger prices, equal image heights; sticky bottom cart bar and one cart button.
- Real logo, minimum 14px text, category tab bar.
- EN/বাং language toggle; needs `name_en`/`description_en` columns.
- Combo products; current decision is to treat a combo as one normal product with contents in the name.
- Analytics consent/privacy review.
- `#apub`'s HTML label is overwritten by script.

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
| গ্রাহক / এডমিন প্যানেল | Customer / admin panel. |
| অপেক্ষমাণ / নিশ্চিত / ডেলিভারি হয়েছে / বাতিল | Pending / confirmed / delivered / cancelled. |
| পিস / কেজি / লিটার / গ্রাম / মিলি | Piece / kilogram / litre / gram / millilitre. |
| প্যাকেট / ডজন / বোতল / বস্তা / হালি / কেস | Packet / dozen / bottle / sack / four-piece set / case. |
| মুদি / স্টেশনারি / প্রসাধনী | Grocery / stationery / cosmetics. |
| ঘরের জিনিস / পানীয় ও নাস্তা / শিশুদের জিনিস | Household items / drinks and snacks / baby and children's items. |
