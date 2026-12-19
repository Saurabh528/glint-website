# context_niharika.md: Glint (Niharika's work)

_Last updated: 2026-12-19_

Read this to catch up on the Glint work, or to borrow ideas and tools for Nirvana.
Nirvana's context is in `../context_saurabh.md`.

---

## 1. The brand

- **Glint** is an everyday jewellery brand, "jewellery everyone asks about". Status: **launching soon**.
- Pieces are semi-precious, coated and anti-tarnish. Prices are in INR, ₹799–₹2,699.
- **74 products:** Earrings 37 (E01–E37), Bracelets 15 (B01–B15), Charms & Keychains 12 (C01–C12), Necklaces 6 (N01–N06), Rings 4 (R01–R04).
- **Styles (filters):** `glam` (Bold & glam), `dainty`, `office` (Office edit), `playful`.
- All product photos are Niharika's own.

## 2. Where things live

| What | Where |
|---|---|
| Live site | https://saurabh528.github.io/glint-website/ |
| GitHub repo | Saurabh528/glint-website (**public**; push to `main` updates the live site in about 1 minute) |
| This folder | `nirvana_overseas_website/glint-website/` (own git repo, ignored by Nirvana's repo) |
| Original design | Claude artifact "Glint — jewellery website preview" |

### Files

- `index.html`: page layout, header/footer, cart drawer, "coming soon" pop-up
- `app.js`: shop logic, with hash routes `#/`, `#/shop?cat=&style=&sort=`, `#/product/ID` and `#/about`; cart & wishlist are kept in the browser
- `products.js`: **all product data**. Edit names, prices, `style`, `story` (description) and `details` (bullets) here
- `styles.css`: the look (Cormorant Garamond + Jost fonts)
- `images/`: 178 product photos named `<ID>-000.jpg`, `-001.jpg`, …

To preview locally: open `index.html` in a browser, or run `python3 -m http.server` in this folder.

## 3. What's been built (timeline)

- **2026-12-19:**
  - Published to GitHub Pages; all 178 photos verified loading.
  - Every product got its own description (`story`) and 3 detail bullets, written from its photos. Jewellery also shows "Coated finish with anti-tarnish protection" and "Nickel- and lead-free"; charms & keychains don't.
  - Marquise Wrap Ring (R04) moved from Office to Bold & glam.
  - Moved into the Nirvana folder; context files set up.

## 4. How the site behaves

- **Checkout:** there is no payment. Checkout opens a "coming soon" pop-up.
- **Email sign-up:** there's no backend yet (`/api/subscribe` doesn't exist on GitHub Pages). The form honestly says "Our sign-up list isn't open yet". **No emails are being collected.**
- **Analytics:** calls to `/api/events` fail silently.

## 5. Open items

- [ ] Connect a form service (Formspree / Web3Forms / Google Form) so sign-ups are actually saved.
- [ ] Check materials in the descriptions. They say "crystal", not diamond or zircon, and "freshwater pearl" only where the original text did. Swap in real materials where known.
- [ ] Brand-safety:
  - The ketchup keychain photo (C11) shows the Heinz logo.
  - A few charm photos (C01–C05) look like another jewellery brand's catalogue shots.
  - Reshoot these or use your own photos before promoting.
- [ ] Real checkout (Razorpay / Shopify / Instagram shop) when launching.
- [ ] Optional: custom domain (like Nirvana's setup).

## 6. Ideas worth sharing with Nirvana

- Per-product descriptions written from the photos, a pattern Nirvana's catalogue could use too.
- Style filters by vibe (glam / dainty / office / playful) rather than only by category.
- Wishlist + bag kept in the browser with no account needed.

## 7. Daily log

_Add newest on top: date, what changed, anything the other site could reuse._

- **2026-12-19:** Site published; unique descriptions for all 74 products; R04 → Bold & glam; context files created.
