# Polau Store

A clean, Apple-style electronics shop with pixel-art product artwork, a real cart and order system, Google sign-in, a newsletter and an admin panel. It runs as two Docker containers (web + PostgreSQL), built to be deployed as a Portainer stack.

---

## What you get

| Area | What it does |
|---|---|
| **Storefront** | Home page with full-width product tiles, Shop page, product pages with option picker (e.g. AND/OR/NOT gate, LED colour, resistor value), scroll animations, mobile menu |
| **Bag** | Saved in the browser, live price/stock check against the database, quantity changes, free-shipping progress |
| **Checkout & orders** | Cash on Delivery. Server recalculates every price, reserves stock atomically (no overselling), order numbers like `PL-1001`, order tracking timeline, customers can cancel pending orders |
| **Google sign-in** | One button. The first sign-in creates the customer account automatically. Delivery details are remembered for next time |
| **Newsletter** | Sign-up in the footer, at checkout and in the account page; one-click unsubscribe links; admin can write and send newsletters (with a test send) and export subscribers to CSV |
| **Admin panel** (`/admin`) | Sales stats, order list with filters, change status/payment (cancelling returns stock), edit products, prices, stock and options, add new products, upload real product photos |
| **Emails** (optional) | Welcome email, order confirmation to the customer, new-order alert to you |

**Your 8 products are pre-loaded** with options:

1. Breadboard — Mini 170 / Half 400 / Full 830 points
2. Jumper Wires — M–M, M–F, F–F (40 pcs)
3. Push Switch — 2-pin, 4-pin 12×12 mm
4. Tactile & On/Off Switches — 2-pin tactile, 4-pin tactile, on/off slide switch
5. Logic Gate ICs — AND, OR, NOT, NAND, NOR, XOR, XNOR + complete set
6. 7-Segment Display — 1-digit CC, 1-digit CA, 4-digit CC
7. LED Colour Pack — Red, Green, Blue, Yellow, White, Mixed 50 pcs
8. Resistors — 220 Ω, 330 Ω, 1 kΩ, 10 kΩ, assorted 600-pc kit

> ⚠️ The **prices and stock are placeholders**. Set your real ones in **Admin → Products** after the first start.

**Tech:** Next.js 15 (React 19), Tailwind CSS 4, PostgreSQL 16, Drizzle ORM, Auth.js v5 (Google), Nodemailer. No paid services required.

---

## Step 1 — Create your Google sign-in keys (10 minutes)

1. Go to **https://console.cloud.google.com** and create a project (e.g. "Polau Store").
2. **APIs & Services → OAuth consent screen**: choose **External**, fill in app name, support email and your domain. Add scopes `email`, `profile`, `openid`. Then **Publish app** (otherwise only test users can sign in).
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**
   - Application type: **Web application**
   - **Authorized JavaScript origins:** `https://shop.yourdomain.com`
   - **Authorized redirect URIs:** `https://shop.yourdomain.com/api/auth/callback/google`
4. Copy the **Client ID** → `AUTH_GOOGLE_ID` and **Client secret** → `AUTH_GOOGLE_SECRET`.

> Google only allows `https://` addresses (or `http://localhost`). You need a domain with HTTPS in front of the shop — see Step 4.

## Step 2 — Generate a secret

On any Linux/Mac terminal:

```bash
openssl rand -base64 32
```

That string is your `AUTH_SECRET`. Also pick a database password (letters and numbers only) for `POSTGRES_PASSWORD`.

## Step 3 — Deploy in Portainer

### Option A — From a Git repository (recommended, easiest updates)

1. Put this folder in a **private** GitHub/GitLab repository.
2. Portainer → **Stacks → Add stack → Repository**
   - Repository URL: your repo, plus credentials if private
   - Compose path: `docker-compose.yml`
3. Under **Environment variables**, add (use *Advanced mode* to paste them all at once):

   ```
   POSTGRES_PASSWORD=...
   AUTH_SECRET=...
   AUTH_URL=https://shop.yourdomain.com
   AUTH_GOOGLE_ID=...
   AUTH_GOOGLE_SECRET=...
   ADMIN_EMAILS=your.gmail@gmail.com
   ```
4. **Deploy the stack.** The first build takes 2–4 minutes. When it finishes, the web container migrates the database and loads your 8 products by itself.

To update later: push your changes to the repo → in Portainer open the stack → **Pull and redeploy**. If your code changes don't show up, delete the `polau-store` image in Portainer → Images and redeploy so it rebuilds.

### Option B — Build on the server, then paste the stack

1. Copy this folder to your server (e.g. `scp -r polau-store user@server:~/`).
2. On the server: `cd ~/polau-store && docker build -t polau-store:latest .`
3. Portainer → **Stacks → Add stack → Web editor** → paste `docker-compose.yml`, **delete the line `build: .`**, add the environment variables from Option A and deploy.

To update later: copy the new files, run the `docker build` again, then **Update the stack** in Portainer.

## Step 4 — Domain and HTTPS

Point the shop's domain to the stack's port (`3000` by default; change with `WEB_PORT`). Any of these work:

- **Nginx Proxy Manager** (also runs in Portainer): add a Proxy Host → forward to `server-ip:3000` → SSL tab → *Request a new Let's Encrypt certificate* + *Force SSL*.
- **Cloudflare Tunnel**: public hostname → `http://web:3000` (or `server-ip:3000`). No open ports needed.
- **Traefik / Caddy**: standard reverse proxy to port 3000.

`AUTH_URL` must exactly match the public address (`https://shop.yourdomain.com`, no trailing slash).

## Step 5 — First login

1. Open your shop → click the person icon → **Continue with Google** with the email you put in `ADMIN_EMAILS`.
2. An **Admin** link appears in the top bar. Go to **Admin → Products** and set your real prices and stock.

Want another admin? Add their email to `ADMIN_EMAILS` (comma-separated) and redeploy.

---

## Running the shop day to day

**New order comes in** → it appears in **Admin → Orders** as *Order placed* (and in your inbox if email is set up). Call the customer, then move it to **Confirmed → Shipped → Delivered**. Mark payment **Paid** when the cash arrives. The customer sees the same progress on their order page.

**Cancelling** an order (by you, or by the customer while it is still pending) puts the items back into stock automatically.

**Prices** are typed normally in the admin (e.g. `120` = ৳120). Fill in **Was** to show a strike-through sale price. Untick **On** to hide one option, or **Visible in store** to hide a whole product.

**Real product photos:** Admin → Products → open a product → **Product photo → Upload & use**. Photos are stored in the `uploads` Docker volume, so they survive updates. Square photos on a white or light-grey background look best with this design. You can also paste any `https://` image URL into the **Image** field, or switch back to the built-in pixel art (`pixel:breadboard`, `pixel:jumper-wires`, `pixel:push-switch`, `pixel:tactile-switch`, `pixel:logic-gates`, `pixel:seven-segment`, `pixel:led-pack`, `pixel:resistors`).

**Home page layout:** products marked **Featured** get the big full-width tiles (first two); the rest go in the two-column grid. **Sort order** controls the order; **Tile style** picks a light or black tile.

---

## Email & newsletter

Without email settings, the shop still works fully: subscribers are collected and you can export them as CSV (**Admin → Newsletter → Export CSV**). To actually send emails, add SMTP settings to the stack:

**Gmail** (fine for a small shop, about 500 emails/day):

1. Turn on 2-Step Verification on the Google account.
2. Create an **App Password**: https://myaccount.google.com/apppasswords
3. Add:
   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_SECURE=true
   SMTP_USER=yourshop@gmail.com
   SMTP_PASS=the-16-letter-app-password
   SMTP_FROM=Polau <yourshop@gmail.com>
   ```

For bigger lists use a transactional provider (Brevo, Mailgun, Amazon SES, Resend…). They all give you SMTP settings that go in the same variables.

**Writing a newsletter:** Admin → Newsletter. Leave a blank line between paragraphs; `**bold**` and `[link text](https://…)` work. Always click **Send test to me** first.

---

## All settings

| Variable | Required | Default | Meaning |
|---|---|---|---|
| `POSTGRES_PASSWORD` | ✅ | — | Database password (letters/numbers only) |
| `AUTH_SECRET` | ✅ | — | Random secret for sessions (`openssl rand -base64 32`) |
| `AUTH_URL` | ✅ | — | Public address, e.g. `https://shop.example.com` |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | ✅ | — | Google OAuth keys |
| `ADMIN_EMAILS` | ✅ | — | Comma-separated Google emails with admin access |
| `WEB_PORT` | | `3000` | Port on your server |
| `STORE_NAME` | | `Polau` | Shown in the logo, titles and emails |
| `STORE_TAGLINE` | | `Electronics, one pixel at a time.` | Browser title tagline |
| `STORE_CURRENCY_SYMBOL` | | `৳` | Currency symbol |
| `SHIPPING_FEE` | | `6000` | Delivery fee in poisha (6000 = ৳60) |
| `FREE_SHIPPING_MIN` | | `100000` | Free delivery above this subtotal in poisha (0 = never) |
| `SMTP_*` | | — | Email settings (see above) |
| `ORDER_NOTIFY_EMAIL` | | first admin | Where new-order alerts go |
| `NEWSLETTER_AUTO_SUBSCRIBE` | | `false` | `true` adds every new Google sign-up to the newsletter |

Changing any of these only needs a stack **redeploy**, not a rebuild.

---

## Backups

Your data lives in two Docker volumes: `polau_db-data` (database) and `polau_uploads` (photos).

Database backup (run on the server; schedule it with cron):

```bash
docker exec polau-db-1 pg_dump -U polau polau | gzip > polau-$(date +%F).sql.gz
```

Restore into a fresh stack:

```bash
gunzip -c polau-2026-01-01.sql.gz | docker exec -i polau-db-1 psql -U polau polau
```

(Check the container name in Portainer → Containers; it may differ slightly.)

---

## Local development

```bash
cp .env.example .env              # fill in values; set DATABASE_URL to a local Postgres
npm install
npm run db:migrate && npm run db:seed
npm run dev                       # http://localhost:3000
```

For local Google sign-in, add `http://localhost:3000` and `http://localhost:3000/api/auth/callback/google` to your OAuth client, and set `AUTH_URL=http://localhost:3000`.

---

## Project map

```
src/
  app/                 pages (home, shop, product, bag, checkout, orders, account, signin, admin)
    actions/           server actions: orders, newsletter, account
    admin/actions.ts   admin server actions (orders, products, uploads, newsletter)
  components/          UI (Nav, Footer, AddToBag, BagView, CheckoutForm, PixelArt…)
  db/schema.ts         database tables
  lib/pixel-art.ts     the pixel-art product illustrations (drawn in code)
  lib/config.ts        store settings from environment variables
  lib/mail.ts          email templates
scripts/catalog.mjs    the starting product list
drizzle/               SQL migrations (applied automatically on start)
```

---

## Upgrade roadmap

The code is organised so each of these is a contained change:

| Upgrade | Where it plugs in |
|---|---|
| **Online payments** (SSLCommerz, bKash, Nagad, Stripe) | `orders.paymentMethod` / `paymentStatus` already exist. Add a payment option in `CheckoutForm`, create a payment session in `placeOrder`, and a webhook route under `src/app/api/` that marks the order paid |
| **More products** | Admin → Products → *Add a new product*, or add to `scripts/catalog.mjs` |
| **Categories & search** | `products.category` already exists; add a filter bar on `/shop` |
| **Coupons / discounts** | New `coupon` table + a field in checkout; apply in `placeOrder` |
| **Bangla language** | Wrap text in a small translation helper; all copy is in the page files |
| **SMS order alerts** | Call your SMS gateway next to `sendMail` in `placeOrder` and `updateOrder` |
| **Product reviews** | New `review` table linked to `user` and `product`; show on the product page |
| **Low-stock alerts** | Check stock after `placeOrder` and email the admin |
| **More sign-in methods** (Facebook, email link) | Add a provider in `src/auth.ts` — accounts link automatically by email |

**Changing the database:** edit `src/db/schema.ts`, run `npm run db:generate` (creates a new SQL file in `drizzle/`), commit, and redeploy. Migrations run automatically on container start.
