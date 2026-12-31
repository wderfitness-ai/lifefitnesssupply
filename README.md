# WDER Fitness Equipment

An English-first B2B fitness equipment website with a Chinese operations workspace. The first version runs locally on Node.js without installing frontend or database packages.

## Start locally

1. Use Node.js 18 or newer.
2. Configure an administrator username and password in a local `.env.local` file. The password must be at least 12 characters. Do not commit this file.
3. Start the server with `npm start`.
4. Open `http://localhost:3000` for the public site and `http://localhost:3000/admin` for the operations workspace.

There is no `npm install` step because the app uses Node.js built-ins and browser-native APIs only. The server listens on port `3000` by default. Set `PORT` to use another port. Set `SITE_URL` to the public canonical origin before deploying or testing against a domain.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `ADMIN_USERNAME` | Yes for admin login | Initial or current local administrator username. |
| `ADMIN_PASSWORD` | Yes for admin login | Administrator secret, at least 12 characters. The app stores a salted scrypt hash in the local database. |
| `PORT` | No | Local HTTP port. Defaults to `3000`. |
| `SITE_URL` | No | Canonical site origin used by structured data, sitemap and robots.txt. Defaults to the local address. |
| `OPENAI_API_KEY` | No | Enables server-side AI content generation. Never sent to the browser. |
| `OPENAI_MODEL` | No | Model used by the Responses API. Defaults to `gpt-4.1-mini`. |
| `OPENAI_API_URL` | No | OpenAI-compatible Responses endpoint override. |
| `EMAIL_API_KEY` | No | Enables email notification through the Resend-compatible API. |
| `EMAIL_FROM` | No | Verified sender address for inquiry notifications. |
| `EMAIL_API_URL` | No | Email API endpoint override. Defaults to Resend. |

The app reads `.env` and `.env.local` at startup. `.env.local` is ignored by Git. After changing environment variables, restart the server. The site does not display or log secret values.

## Data and catalog

- The persistent local database is `data/site.json`. It is created on first start and written atomically after changes.
- A fresh checkout starts from `data/site-seed.json`, a sanitized snapshot of the published website content. It contains no administrator or inquiry records and leaves email and WhatsApp as “To be provided”. The administrator account is created from local environment variables.
- `data/catalog-products.json` contains 335 product models, English and Chinese names, model numbers, specifications, categories and USD reference prices extracted from the user-provided WDER priced catalog.
- `public/assets/catalog/` contains product images extracted from that same catalog. Catalog price basis, validity, freight and other order terms were not included in the source pages, so product pages label these amounts as catalog references and ask buyers to confirm a current quote.
- `data/site.json`, local environment files, cache folders and future uploaded videos are excluded from Git. The six published MP4 files included with this site are tracked intentionally. Back up `data/site.json` locally if you need to preserve inquiries and later edits.
- No sample customer or buyer inquiry is seeded.

The admin dashboard has a **删除演示内容** action. It removes records marked as demo content, which currently includes the sample video landing page, buyer-guide articles and FAQs. The real catalog products and saved inquiries are preserved. To reset all admin edits and local inquiries, stop the server and delete `data/site.json`. The next start recreates the site database from the included catalog import and clearly marked demo content.

## AI content review flow

AI generation requires `OPENAI_API_KEY`. Without it, the admin still supports manual editing and displays a configuration notice. The generation endpoint returns an explicit error when no key is configured and does not fabricate a result.

1. Open **AI 内容生成** in the admin workspace.
2. Select a content type, optionally select a product, and describe the buyer question or topic.
3. The model receives only site details available in the local database and instructions against unsupported claims.
4. Generated output is saved as **AI 生成 · 草稿**. It does not become public automatically.
5. Review and edit the JSON output. For product and SEO content, confirm to apply the reviewed text. For videos, articles and FAQs, confirmation creates or updates a draft entry. It remains unpublished until its content manager status is changed.

Do not publish generated claims about factory capability, certifications, customers, stock, delivery, warranty or pricing unless those facts have been independently added and checked.

## Short videos

Six vertical, silent 30-second videos are published in `uploads/videos/`. They use caption-led motion graphics with WDER project photos. The factory overview is a typographic process card based on the company profile, with no factory footage presented as real. The associated scripts, scene timings, captions, English transcripts, summaries, linked products, FAQs and SEO fields are in `data/site-seed.json` and load into the local database on first start.

In **短视频管理**, open a draft to review its local video file and its InVideo export preview. Each draft remains unpublished until an administrator confirms the copy and changes its status to **已发布**. Published video pages show the video, HTML transcript, key points, linked catalog item, FAQs and a product-prefilled inquiry form. The homepage automatically displays up to three most recently updated published videos. Upload a replacement MP4, WebM or MOV file up to 70 MB through the same editor. Files are stored in `uploads/videos/`.

The videos were composed in InVideo Motion Studio from WDER images and original text overlays. They are silent, so they can be watched without audio. No video-generation API key is required for the included exports. New content generated from the admin AI tool still requires `OPENAI_API_KEY` and remains a draft until reviewed.

## SEO and GEO features

- Server-rendered page text with a unique title, meta description and canonical URL on public routes.
- Dynamic `sitemap.xml` for published products, video pages, buyer guides, cases and core navigation pages.
- `robots.txt` excludes the admin and API paths.
- JSON-LD for Organization, Product, VideoObject, FAQPage, Article and BreadcrumbList where applicable.
- Product model, catalog price, specification and contact details are sourced consistently from the site database.
- English routes are canonical. `/en/...` routes work as aliases and the page head includes `en` and `x-default` alternate links. `/zh/...` paths are reserved and show a noindex Chinese-content-pending page until actual translations are added.
- Mobile layouts, image lazy loading and system-font fallbacks are included. The generated gym image is labeled as illustrative, not as a verified WDER facility.

These features help make information readable to search engines and AI tools. They do not guarantee indexing, ranking or citation.

## Operational notes

- Inquiry forms require name, company, country, quantity and project notes, plus either an email address or WhatsApp number. Inquiries are saved before notification is attempted.
- Email notification is sent only when `EMAIL_API_KEY`, `EMAIL_FROM` and an administrator-configured contact email are present. Otherwise the admin record shows that notification was not sent.
- Admin sessions are held in memory and expire after 12 hours. Restarting the server signs out active sessions.
- Company profile, email and WhatsApp begin as “To be provided” and can be changed in **站点设置**. No factory scale, certification, customer reference, stock or lead time is claimed.
- Cases have an admin manager and an empty public page. No client information or project outcome is invented.

## Reference files

- `public/assets/wder-logo.png` is the supplied WDER logo.
- `public/assets/illustrative-gym.png` is a generated illustrative gym image used in the public hero and video placeholder.
- `public/assets/cases/` contains user-provided real-space reference imagery from Echo Strength Depot, GMWD Fitness and SYT Fitness. Five gym-case entries from the supplied SYT Fitness case listing and 37 cases from the WDER company site are copied into local records. WDER case copy was rewritten around the published location, space size and training zones. Public pages do not display source links or claim unverified client outcomes. AI concept images are labeled on their case pages.
- The 335 product codes and series labels use the latest supplied priced catalog. Existing internal product IDs remain stable for linked videos and inquiries, while old product URL slugs redirect to the new model-code URLs.
- `design/ui-concept.png` is the UI concept reference used to establish the visual direction.
