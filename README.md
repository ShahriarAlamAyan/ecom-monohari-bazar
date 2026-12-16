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
- The owner's notes say "main = live, alpha = test". `DISCREPANCY:` there is no `main` branch in this repository; the live/preview mapping must be checked in Vercel. `TODO(owner): confirm which branch Vercel treats as production and which branch creates preview deployments`.
- Work on `alpha`, commit before asking an AI for the next change, push, and test the preview URL on a real phone.
- Vercel previews use the **same Supabase database** as production. Test orders created from a preview are real rows. Delete them after testing.
- Do not run destructive SQL or storage cleanup from a preview just because it "looks like a test site".
- Keep commits small and descriptive. The latest observed commit is `user auth update 3.0.1`; earlier commits include UI and database updates.

## Tech stack and architecture

| Layer | What is used |
| --- | --- |
| Markup and fonts | One static file, `index.html`, with Bengali copy and semantic sections; Google Fonts Hind Siliguri 400/500/600/700 plus Caveat 600/700. |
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

1. **Products:** The browser loads the static page, then `refreshProducts()` calls Supabase `products.select("*")`. Results are mapped to the short product keys used by the UI.
2. **Orders:** The browser validates the order sheet, inserts one row into `orders` with the Supabase publishable client key, then sends a non-blocking POST to the Google Apps Script URL.
3. **Admin writes:** After a password-based Supabase Auth login and a `shop_admins` lookup, the browser inserts, updates, or deletes `products`, and uploads resized JPEGs to the `product-images` bucket.
4. **Customer auth and no backend:** Supabase Auth Google OAuth at checkout returns a session read with `getSession()` and `onAuthStateChange()`. There is no API route, serverless function in this repo, or server-side price validation: the browser computes totals and the database accepts them under its current RLS policies.

## File map

| Path | Purpose |
| --- | --- |
| `index.html` | The entire page: header, hero, product grid, cart drawer, order sheet, confirmation screen, customer auth box, and admin panel. |
| `css/styles.css` | All styling. Contains stacked theme layers and 27 `!important` declarations (17 lines). |
| `js/script.js` | All behaviour: product rendering, cart math, checkout, Supabase auth/database/storage, admin form, orders list, search, and status bar. |
| `images/hero.webp` | Referenced by CSS as the hero background. **Missing from this repository**: there is no `images/` folder and no `hero.webp` file. The hero therefore falls back to the dark-green `#153f2b` background plus overlay. |
| `README.md`, `.git/` | This document and repository metadata. No build artefacts, environment files, `package.json`, lockfile, tests, or Vercel config are committed. |

`index.html` also contains `<script type="application/json" id="data"></script>`, which is empty in the repository. `js/script.js` tries to read `items` from it and falls back to a hard-coded 18-product array. That fallback is why demo products briefly appear on every load before Supabase data replaces them.

## `index.html` guide

The page is a single document with four major surfaces: the storefront, the cart drawer, the order sheet, and the admin panel.

### Main sections and element IDs

| Feature | Important IDs | Notes |
| --- | --- | --- |
| Page/header | `top`, `sbtn`, `open`, `cnt`, `mbtn`, `mm`, `msearch`, `mos`, `madm`, `statusBar`, `statusText` | `#open` opens the cart; `#madm` starts admin login. `#mm` is the mobile overflow menu. |
| Hero and search | `heroSearchForm`, `heroSearch`, `heroChips`, `resultsBar`, `resultsText`, `resultsClear` | Search filters by product name, description, and category. Chips are the top six categories by count. |
| Product grid | `grid`, `menu` | Cards are rendered entirely by JavaScript. Each card uses `data-id` and the actions `add`, `inc`, `dec`. |
| Floating cart and live region | `floatingCart`, `floatCnt`, `live` | `#live` is a visually hidden `aria-live` announcement target. |
| Cart drawer | `drawer`, `close`, `lines`, `deliveryProgressCart`, `total`, `sheetbtn` | `#lines` is re-rendered by `render()`; `#total` shows the item subtotal before delivery. |
| Overlay and order sheet | `ov`, `sheet`, `shtitle`, `sx`, `checkoutBody` | `#ov` closes both the sheet and the admin panel. Escape also closes all overlays. |
| Checkout summary | `sum`, `deliveryProgress` | `#sum` shows line items, subtotal, delivery charge, delivery saving, and grand total. |
| Customer Google auth | `custAuth`, `custAuthNote`, `googleSignIn`, `custAuthUser`, `custName`, `custEmail`, `custSignOut` | Guest-first box. The sign-in button is hidden when a session exists. |
| Checkout form | `nm`, `ph`, `ad`, `advancePaymentFields`, `trxid`, `paidBefore`, `nt`, `err`, `order` | `#err` is the validation and gate message target. |
| Confirmation screen | `orderDone`, `doneSummary`, `doneClose` | Shown after a successful insert; hides `#checkoutBody` and changes the sheet title. |
| Admin shell | `adm`, `ax`, `tabProducts`, `tabOrders` | `#adm` uses the light admin palette and a wider maximum width. |
| Admin products | `admProducts`, `an`, `ac`, `acChips`, `ap`, `apLabel`, `au`, `auHint`, `astep`, `astepLabel`, `astepChips`, `astepPreview`, `afirst`, `afirstLabel`, `afirstChips`, `afirstPreview`, `ad2`, `ai`, `aprev`, `as`, `aerr`, `asave`, `acancel`, `aft`, `alist`, `apub` | `#au` options: পিস, কেজি, লিটার, প্যাকেট, ডজন, বোতল, বস্তা, হালি, কেস. `#as` is the stock toggle. |
| Admin orders | `admOrders`, `orefresh`, `ocsv`, `oerr`, `olist` | Status select values are English codes; labels show Bengali translations. |

`contact` is a page anchor only; `data` is read once for the optional JSON fallback; `custAuth` is a styling/ARIA container and is not queried by ID in the script. Every other ID in the table is a JavaScript dependency. `#arm` is created dynamically inside `#aprev` by `prev()`; it currently has no click handler, so the "ছবি সরান" control does nothing.

### Important non-ID hooks

- `.item` cards carry `data-id`; action buttons carry `data-act`.
- `.line` quantity buttons carry `data-id` and `data-d` (fractional delta).
- Admin list buttons carry `data-e` (edit) and `data-x` (delete).
- Order status selects carry `data-o` (order id).
- `#grid` and `#lines` use one delegated listener each, so re-rendering does not duplicate handlers.
- The `.chk` class is used by the advance-payment confirmation checkbox; `.pay` wraps the payment radios.

## `js/script.js` guide

The file is a classic script with top-level constants, state, helper functions, and direct event bindings. It runs after the HTML has been parsed. The application code does not read or write `localStorage`, `sessionStorage`, IndexedDB, cookies, or a service worker (the Supabase client manages the auth session itself). Cart contents exist only in memory and are lost on refresh.

### Constants and fixed configuration

| Name | Purpose |
| --- | --- |
| `SHOP_WHATSAPP`, `ORDER_BACKUP_SHEET_URL` | WhatsApp constant (observed as unused) and the Apps Script endpoint for the Google Sheet order backup. |
| `BASE_DELIVERY`, `DISCOUNT_DELIVERY`, `FREE_DELIVERY_AT`, `DISCOUNT_AT` | `50`, `30`, `1500`, `1000`; drive the fee tiers and progress messages. |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Public Supabase project endpoint and publishable client key. Values live only in `js/script.js`; do not copy the key into documentation or new files. |
| `MIN_STEP`, `MAX_STEP`, `MAX_QTY`, `KS` | `0.05`, `999`, `99`, and eight fallback swatch colours for new products. |
| `ORDER_STATUSES`, `STATUS_BN` | The four order status codes and their Bengali display labels. |
| `STATUS_OPEN_MESSAGES`, `STATUS_LATE_MESSAGE`, `STATUS_CLOSED_MESSAGE` | Rotating open messages plus the late-evening and closed messages. |
| `STR` | Central Bengali UI strings for add, in-cart, decrease, increase, out-of-stock, added, step, gram, milli, kg, liter. |

### State variables

| Variable | Meaning |
| --- | --- |
| `P` | Product list in client shape. Initialised with 18 demo products, then replaced by `refreshProducts()`. |
| `q`, `cart` | Current search term and the in-memory cart object keyed by product id. |
| `sb`, `adminUser` | Supabase client (or `null`) and the user confirmed as a row in `shop_admins`. |
| `editing`, `pend` | Product id being edited and the pending uploaded image URL. |
| `customerUser`, `submitting` | Customer session user and the double-submit guard. |
| `orders`, `ordersLoading` | Admin orders cache and in-flight guard. |
| `adminUnitClass`, `statusRefreshTimer`, `statusRotateTimer`, `statusFadeTimer`, `statusMessageIndex` | Unit class for the admin form and status-bar timers/index. |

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

### Storefront, cart, and delivery

| Function | Purpose and key callers |
| --- | --- |
| `visibleProducts()` | Filters `P` by `q` against name, description, and category; used by `grid()` and `updateResultsBar()`. |
| `grid()` | Renders visible cards into `#grid` (image/swatch, price, in-cart line, controls); called by `applyAll()`, search, and init. |
| `cardInCartHTML(product)`, `cardControlHTML(product)` | Return the "✓ কার্টে আছে · N টাকা" line and the disabled stock button, add button, or `− value +` stepper. |
| `refreshCardControl(id)`, `refreshAllCardControls()` | Update one card after a cart change, or every card after an order clears the cart. |
| `flyToCart(card)`, `bumpCart()`, `announce(msg)` | Fly-to-cart animation (degrades under reduced motion), badge bump, and `#live` screen-reader message. |
| `add(id, delta)` | Adds a fractional delta, clamps to max, removes at zero, then re-renders drawer and card. |
| `sub()`, `render()` | Sum of rounded line totals; drawer lines, subtotal, distinct-product badge, float badge, progress. |
| `open_()`, `close_()`, `closeMenu()`, `focusSearch()` | Drawer open/close with `aria-hidden`, overflow-menu close, and hero-search focus. |
| `updateAdvancePaymentFields()` | Shows/hides TrxID and paid-before for bKash/Nagad; clears them for COD. |
| `deliveryFee()`, `updateDeliveryProgress()`, `sum()` | Fee tier, progress bar/message in checkout and cart, and the checkout summary render. |
| `openSheet()`, `closeSheet()` | Open (reset confirmation, summary, auth UI) and close the order sheet and overlay. |

### Order submission and confirmation

| Function / handler | Purpose |
| --- | --- |
| `#order` click handler | Guards double submit; rejects empty cart; requires `customerUser`; validates name/phone/address; validates wallet payment and TrxID; applies the after-hours confirmation; computes totals; inserts into `orders`; posts the Sheet backup; clears the cart/form; shows confirmation. |
| `showOrderDone(order)` | Renders order code, phone, and total into `#doneSummary`; hides checkout and shows `#orderDone`. |
| `resetSheetView()` | Restores the checkout view from the confirmation view. |
| `#doneClose` handler | Resets the sheet view and closes the sheet. |

Important: the insert payload does **not** include a `user_id` (or any customer-auth identifier). The customer must be signed in to pass the browser gate, but the order row is not linked to that user in the current code. **DISCREPANCY:** the owner notes say a `user_id` column may exist after the customer-login work; no code path writes it, so this repository cannot confirm it. **TODO(owner):** check the `orders` table schema and decide whether orders should record the authenticated customer id.

### Supabase admin, customer auth, and products

| Function | Purpose |
| --- | --- |
| `adminButton()` | Sets `#madm` text to "এডমিন প্যানেল" or "এডমিন লগইন". |
| `refreshProducts()` | Loads `products`, maps columns to short keys, and calls `applyAll()`; errors are logged and the previous list is kept. |
| `loginAdmin()` | Prompts for admin email and password, calls `signInWithPassword`, checks `shop_admins`, and signs out if not allowed. |
| `customerName(user)`, `setCustomerUser(user)`, `updateCustomerAuthBox()` | Resolve the display name, store the user, and switch the auth box between guest and signed-in (fills `#nm` only when empty). |
| `focusGoogleSignIn()` | Adds `.attention`, focuses the button, and clears the highlight after four seconds. |
| `#googleSignIn` handler | `signInWithOAuth({ provider: "google", options: { redirectTo: origin + pathname } })`; disables the button while redirecting and restores it on failure. |
| `#custSignOut` handler | `signOut()`, clears the customer view, and also clears `adminUser`/closes `#adm` because both roles share one session. |
| `getSession().then(...)`, `onAuthStateChange(...)` | Restore `customerUser` (setting `adminUser` only if the same user is in `shop_admins`) and keep `customerUser` in sync. |
| `applyAll()` | Drops missing cart items, rounds quantities up to the next step, and re-renders chips, grid, drawer, and results bar. |

### Admin product form

| Function | Purpose |
| --- | --- |
| `aList()` | Product list with thumbnail, stock badge, step/first notes, and edit/delete buttons. |
| `unitClass(unit)`, `updateUnitHints()` | Return `"measure"`/`"plain"` and update price/step/first labels plus step chips. |
| `updateStepPreview()` | Shows the effective step and first-add amount, or a validation message. |
| `renderCategoryChips()`, `renderStepChips()`, `chipIsSelected()`, `applyChipValue()` | Category chips, step presets (50–5000 g/ml or 1/2/6/12), the "স্বয়ংক্রিয়" chip, selection highlight, and chip-to-input writes. |
| `prev()`, `resetForm()` | Pending image preview and the form reset/defaults (unit, step, heading, cancel link). |
| `#alist` click handler | First delete click becomes "নিশ্চিত? মুছুন"; the second deletes. Edit fills the form. |
| `shrink(file)`, `#ai` change handler | Resize to ≤1000px JPEG at 0.82, upload to `product-images`, and store the public URL in `pend`. |
| `#asave` click handler | Validates name/category/price/step/first amount, inserts or updates the product, and refreshes the list. |
| `#apub` click handler | Refreshes products and the admin list; its HTML label is immediately overwritten to "অনলাইন পণ্য তালিকা রিফ্রেশ করুন". |

Observed admin-form quirks:

- `#arm` ("ছবি সরান") has no click handler, so removing a pending image does nothing.
- The measure-unit confirmation test uses `step>=100` after converting grams/ml to kg/L. In practice this means 100 **kg/L**, not 100 grams/ml, so the confirmation is effectively never shown for normal gram steps. `(observed)`
- The step preview text mentions "৫০ বা তার বেশি" for grams/ml, but the actual validator accepts any two-decimal kg/L value, so 10g and 20g steps are also accepted. `(observed)`
- `parseInt` is used for price, so prices are whole taka in practice.

### Admin orders

| Function | Purpose |
| --- | --- |
| `oMsg(text, ok)`, `orderItems(order)`, `orderWhen(order)` | Message to `#oerr`, normalise `items` (array or JSON string), and format `created_at` in `Asia/Dhaka`. |
| `loadOrders()` | Requires `sb` and `adminUser`; loads all orders newest first, with no limit, filter, or auto-refresh. |
| `oList()` | Order cards with items, totals, payment/TrxID/note, and a status select. |
| `#olist` change handler | Updates the order status in Supabase and shows an inline saved/failed tag. |
| `csvCell(value)`, `exportOrdersCsv()` | Escape one CSV cell and download a UTF-8 BOM CSV of the loaded orders. |
| `admTab(which)`, `openAdm()`, `closeAdm()` | Tab switching/order loading, open (login if needed), and close. |

### Hero search and status bar

| Function | Purpose |
| --- | --- |
| `renderHeroChips()`, `updateResultsBar()` | Six most common categories as chips; show/hide `#resultsBar` with a Bengali result count. |
| `bindHeroSearch()` | Binds input, submit, chip, and clear handlers for the hero search. |
| `getBangladeshHour()`, `stopStatusTimers()` | Current `Asia/Dhaka` hour and timer cleanup. |
| `rotateStatusMessage()`, `renderStatusBar()` | Rotate the three open messages every four seconds; choose open/late/closed state and refresh every minute. |

### Init order

At the end of the file: `bindHeroSearch()`, `renderStatusBar()`, `renderHeroChips()`, `grid()`, `render()`, and `if (sb) refreshProducts()`. The customer auth box is initialised once when its section runs. Admin session restore starts from `getSession()` inside the Supabase block.

### Data shapes

**Client product object** (`P[]`), mapped from `products` in `refreshProducts()`:

```js
{ id: 1, n: "মিনিকেট চাল", c: "মুদি", u: "কেজি", p: 78, d: "…",
  k: "#0e5a5f", img: "https://…", o: false, s: 1, fq: 0 }
```

`id`←`id`, `n`←`name`, `c`←`category`, `u`←`unit`, `p`←`Number(price)`, `d`←`description || ""`, `k`←`color || "#216344"`, `img`←`image_url || ""`, `o`←`Boolean(out_of_stock)`, `s`←`normalizeStep(step)` (invalid → 1), `fq`←`Number(first_qty) || 0`. `created_at` is not kept client-side.

**Cart object**: `{ "1": 1.25, "2": 2 }` — string product ids, fractional quantities rounded to two decimals. The badge counts `Object.keys(cart).length`, i.e. distinct products, not total units.

**Order row sent to Supabase**:

```js
{ order_code: "MB-1234", customer_name: "…", phone: "01712345678", address: "…",
  items: [{ id, name, qty, price, unit }], subtotal, delivery_fee, cashback, total,
  payment_method: "ক্যাশ অন ডেলিভারি" | "বিকাশ" | "নগদ",
  trx_id: "…", delivery_note: "…", status: "Pending" }
```

No `user_id` is included.

**Google Sheet backup payload** (JSON sent as `text/plain` with `keepalive`):

```js
{ orderId, name, phone, address, items, subtotal, delivery, total, payment, trxId, note }
```

`items` is a formatted string (`"name × formatted qty = taka; …"`), not the structured array. The backup is fire-and-forget; failures are ignored after the Supabase insert succeeds.

**Admin product insert/update payload**:

```js
{ name, category, unit, price, step, first_qty, description, color, image_url, out_of_stock }
```

`first_qty` is `null` when blank. `color` reuses the existing product colour on edit, otherwise cycles through `KS`. `created_at` is left to the database default.

## `css/styles.css` guide

The stylesheet is hand-written and intentionally layered. It is not a clean single theme: later blocks override earlier blocks, and some dead dark-mode and legacy delivery-zone rules remain. Read the whole file before adding rules.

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
| `Hind Siliguri` | Body and heading font. |
| `Caveat` | Loaded in `index.html` but not used anywhere in `styles.css`; a candidate for removal. |

The early `:root` tokens (`--brand: #174c35`, `--gold: #d9a441`, etc.) are overridden around the "Professional white storefront theme" block. The dark-mode media query and `[data-theme="dark"]` blocks are effectively dead because the later `:root` block forces light values.

### Section comment blocks

| Comment block | What it contains |
| --- | --- |
| `/* WhatsApp button in the header navigation */`, `/* Legacy delivery-area styles retained harmlessly */` | Green WhatsApp header link; unused `.zone-options`/`.zone-card` rules. |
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
| `/* ===== STEP PREVIEW & HINTS ===== */` | Preview text and hint colours. |
| `/* ===== CUSTOMER AUTH (CHECKOUT) ===== */` | Auth box, note, Google button, user row, sign-out, attention highlight. |

### `!important` and specificity

- There are **27** `!important` occurrences on **17** lines, concentrated in the forced white drawer/sheet/admin rules and a few small-screen overrides.
- Because `#drawer`, `#sheet`, and `#adm` force white backgrounds and black text, any new panel inside them must set explicit colours rather than relying on the early dark-mode tokens.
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

The order handler computes the hour in `Asia/Dhaka`. If `hour >= 21`, the customer must accept a `confirm()` saying delivery will be next morning between 8 and 9. Declining cancels submission. The rule currently covers 21:00–23:59 only; hours 00:00–07:59 are not covered, even though the shop is closed then. `TODO(owner): decide whether the confirmation should also apply from midnight until opening`.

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

- Order code format: `MB-` plus four random digits (1000–9999). Only 9,000 possible values; collisions are possible.
- Required fields: name, phone, address.
- Phone validation: optional `+88`/`88`, then `01[3-9]` and eight digits, allowing spaces/hyphens; Bengali digits are converted before the test.
- The order button is disabled with "অর্ডার পাঠানো হচ্ছে..." during insert; on failure it is restored with an error message.
- Wallet orders require advance payment before confirmation; COD orders do not.

## Database (Supabase)

Only the application's usage and the owner-provided facts are documented here. Verify the live schema before changing anything.

### Tables

#### `products`

| Column | Type / default (as known) | Used by client as |
| --- | --- | --- |
| `id` | identity | `id` |
| `name` | text | `n` |
| `category` | text | `c` |
| `unit` | text | `u` |
| `price` | `numeric(_, 2)` | `Number(price)` → `p` |
| `description`, `color`, `image_url` | text, nullable | `d`, `k`, `img` |
| `out_of_stock` | boolean | `o` |
| `created_at` | timestamp, default now | not kept client-side |
| `step` | `numeric(6,2) NOT NULL DEFAULT 1`, check 0.05–999 | `normalizeStep(step)` → `s` |
| `first_qty` | `numeric(8,2) NULL`, check >0 and <=999 | `Number(first_qty) \|\| 0` → `fq` |

The exact precision of `price` is not asserted in this document; the owner notes say numeric with two decimals. `TODO(owner): record the exact price precision and any additional constraints`.

#### `orders`

| Column | Type / default (as known) | Notes |
| --- | --- | --- |
| `id` | identity | Admin status updates use this. |
| `order_code` | text, not null | `MB-####`; not unique yet. |
| `customer_name`, `phone`, `address` | text | Submitted as typed (spaces/hyphens preserved). |
| `items` | jsonb | Array of `{ id, name, qty, price, unit }`; qty may be fractional. |
| `subtotal`, `delivery_fee`, `cashback`, `total` | numeric | Sum of rounded line totals; 0/30/50 fee; rounded 2% cashback; subtotal + fee. |
| `payment_method` | text, default `'COD'` | In practice the Bengali UI values. |
| `trx_id` | text | Wallet transactions only. |
| `delivery_note` | text | Optional customer note. |
| `status` | text, default `Pending` | `Pending` / `Confirmed` / `Delivered` / `Cancelled`. |
| `created_at` | timestamp, default now | Used for sorting and display. |
| `user_id` | possibly present, not used by this code | See discrepancy note. |

#### `shop_admins`

Known column: `user_id` (references the Supabase Auth user). A row means that authenticated user may act as an admin. Other columns/defaults, if any, are not documented here. `TODO(owner): record the full shop_admins definition and any RLS policies`.

### RLS and grants

The owner reports the following were applied to `orders`:

- RLS enabled.
- Policy **"Public can insert orders"**: `FOR INSERT TO anon, authenticated WITH CHECK (true)`.
- Policy **"Admins can manage orders"**: `FOR ALL TO authenticated USING (exists a row in shop_admins for auth.uid())`.
- Grants: `insert` to `anon`; `select, insert, update, delete` to `authenticated`; `usage, select` on `public.orders_id_seq` to `anon, authenticated`.

RLS and GRANT are separate layers. The original "permission denied for table orders" incident was fixed by the grants, not only by the policy.

**Known risk:** because anonymous inserts are still allowed, anyone with the public client key can insert an order through the API without using this UI or signing in. The site's Google gate is front-end only. Do not tighten the policy until Google sign-in is published and the front end is confirmed to survive the OAuth redirect, because a premature change would break checkout for guests who have not completed sign-in.

### Storage

- Bucket: `product-images`; object URLs are public and saved into `products.image_url`.
- Upload path `<timestamp>-<random>.jpg`; images are resized client-side to at most 1000px and uploaded as JPEG at quality 0.82.
- Write/update/delete policies for the bucket and `products` have not been audited by an AI. `TODO(owner): inspect storage.objects and public.products policies and confirm writes require shop_admins`.

### Applied vs not applied

Applied according to the owner: orders RLS, the two order policies, grants, `shop_admins` membership check, `products`/`orders` tables, `product-images` bucket, customer Google auth front end.

Not applied / pending:

- Unique index on `orders.order_code`; tightened insert policy restricted to authenticated customers; a database-level after-hours rule (the current rule is browser-side only).
- Server-side price/total recalculation; audited write policies for `products` and storage.
- Any `user_id` capture from the customer session.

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
- Admin login: Supabase Auth email + password, then a `shop_admins` lookup.
- Customer login: Google OAuth via `signInWithOAuth`, redirecting back to `window.location.origin + window.location.pathname`.
- Google provider credentials are stored in the Supabase dashboard (Authentication → Providers → Google), never in this repository.
- Authentication → URL Configuration: Site URL is the production URL. Redirect URLs should list only the project's own domains.
- A wildcard such as `https://*.vercel.app/**` is unsafe because another Vercel app could receive login tokens. Do not use it.

`TODO(owner): record the exact current Site URL and redirect URL list in a private operations note, verify the Google provider is enabled, and confirm its callback URL matches the project reference`.
`TODO(owner): decide whether customer accounts should be linked to orders (add user_id) before or after the RLS tightening`.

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
2. Deploy the current front end to a preview and test signed-out, signed-in, and restored-session checkout.
3. Publish the Google OAuth consent screen, then test with a real customer account on a phone, including an in-app browser failure case.
4. Tighten the `orders` insert policy and add the `user_id` linkage if desired; re-deploy the Apps Script as a new version if its code changes.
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

- Make changes on `alpha`; keep `master` as the live branch until the owner confirms otherwise.
- Commit before each AI prompt so a bad change can be reverted cleanly.
- Push `alpha`; Vercel creates a preview URL. Test that URL on a phone, not only on a desktop.
- Remember that the preview shares production data. Delete any test orders, test products, and test images you create.
- Merge only after the preview passes the checklist.

### How AI prompts were used

The owner is a non-developer working in a "vibe coding" style. Prompts were written for Gemini, OpenCode with DeepSeek V4.1 Flash, and Claude. The successful pattern is a small scope, explicit IDs, explicit non-goals, and a verification section. One change per prompt is safer than a broad rewrite.

### Testing on a phone

1. Open the latest Vercel preview URL in Chrome on Android or Safari on iPhone, and check the 360px layout: header, hero, search, cards, cart drawer, sheet, and admin panel.
2. Test with a slow connection or throttling if possible; the product fallback may flash before Supabase responds.
3. Test Google sign-in in a normal browser tab, not an in-app browser.
4. After admin changes, refresh the storefront and confirm the change is visible; delete test orders and test products before finishing.

### Test checklist

| Area | What to verify |
| --- | --- |
| Browse, search, chips | Products load with images/swatches; out-of-stock cards are disabled and labelled "স্টক শেষ"; hero input filters by name/description/category with a Bengali count; top-six chips filter and scroll to the grid; clear restores all. |
| Add/step | First add respects `first_qty`/step; `+`/`−` use the step; zero removes; card and drawer stay in sync. |
| Cart | Drawer totals, delivery progress, distinct badge, and floating badge match. |
| Checkout | Required fields, phone validation, wallet TrxID/paid-before validation, delivery tiers, and summary totals. |
| Order | Guest sees the Google gate; signed-in customer inserts an order; Sheet backup fires; confirmation shows code/phone/total; cart and form clear. |
| Auth | Guest box, signed-in name/email, `#nm` prefill, sign-out, restored session, OAuth error, and no admin access from a customer login. |
| Admin products | Add, edit, delete (two-step confirm), image upload, stock toggle, chips, step/first previews, refresh. |
| Admin orders | List loads, status update saves, CSV exports, Bengali status labels, phone links. |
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
| Phase 3 (reliability) | Remove demo fallback flash, loading/error states, saved cart, unique order codes, phone normalisation, 00–07 after-hours rule, proper admin login dialog, admin order limit/filter/auto-refresh, head cleanup. | **Not applied.** The fallback array, random 4-digit codes, `prompt()` admin login, un-limited order load, Caveat font, and `claude:search` meta are all still present. |
| Pending | OAuth publishing, resume-after-redirect, in-app browser notice, RLS tightening, server-side price check, design pass, EN/বাং toggle, combo products, data cleanup, order notifications. | Not implemented in this repository. |

## Known issues, risks and TODO backlog

### High priority

- **Anonymous order inserts remain possible through the API.** The browser gate can be bypassed with the public client key. Fix only after Google OAuth is published and tested.
- **OAuth consent screen is still in Testing.** Real customers who are not test accounts cannot sign in. Publish before launch.
- **No server-side price validation.** The database trusts browser-computed subtotal, delivery, cashback, and total.
- **Order codes can collide.** Only 9,000 values; no unique index.
- **Preview deployments share production data.** Test orders and test products are real unless cleaned up.
- **Admin login uses browser `prompt()` for email/password.** The password is visible while typing and the flow is not accessible or polished.
- **In-app browsers block Google sign-in** with `disallowed_useragent`; there is no detection or guidance yet.
- **Orders are not linked to the customer account.** `user_id` is not written, so an order cannot be traced to the signed-in user.
- **Hero image missing.** CSS points to `images/hero.webp`, but the folder/file does not exist; the hero uses the fallback colour.

### Medium priority

- Remove the hard-coded demo product fallback flash (or hide the grid until data loads) and add loading/error states for products, orders, and auth.
- Persist the cart (currently lost on refresh) and normalise phone numbers before storage.
- Apply the after-hours confirmation to 00:00–07:59 as well as 21:00–23:59.
- Replace the admin login prompt with a proper dialog.
- Limit/filter/auto-refresh the admin orders list; it currently loads every order.
- Audit `products` and storage write policies so writes require `shop_admins`, and add the unique order-code index after duplicate cleanup.
- Add a server-side function to recalculate prices and totals.
- Fix the no-op "ছবি সরান" button and the measure-step confirmation condition.
- Update the document head: remove the unused Caveat font and replace the non-standard `claude:search` meta with a standard `description` plus Open Graph tags.
- Product data cleanup: names such as "(1)kg", 5-litre oil under unit লিটার, duplicate categories like "সাবান" vs "সাবান ও গোসলের সামগ্রী".
- Add order notifications for the shopkeeper (Telegram/email through Apps Script).
- `formatQty` rounds grams/ml to whole units (0.0004 kg shows as 0 গ্রাম); the closed-message and after-hours rules are separate code, so they can drift.

### Low priority / design backlog

- One primary green action colour, light page background, larger prices, equal image heights; sticky bottom cart bar and one cart button.
- Real logo, minimum 14px text, category tab bar, call button.
- EN/বাং language toggle; needs `name_en`/`description_en` columns.
- Combo products; current decision is to treat a combo as one normal product with contents in the name.
- Analytics consent/privacy review.
- Replace the dead dark-mode blocks and legacy zone styles; remove unused `SHOP_WHATSAPP`; `#arm` has no click handler; `#apub`'s HTML label is overwritten by script.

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
