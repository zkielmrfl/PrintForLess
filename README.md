# Marfs: Print for Less

The official website project for Marfs: Print for Less, a printing business offering personalized products and services. It showcases current products, services, and previous work and gives visitors a way to contact the owner.

**Status** The first Astro build includes the homepage and four public service pages. Photos, contact details, and the owner's Sanity Studio setup are pending.

The detailed working requirements are in [docs/website-specifications.md](docs/website-specifications.md).

## Run locally

From the project root, use Node.js 22.23.4 or newer and run these commands in PowerShell.

```powershell
cd website
npm.cmd ci
npm.cmd run dev
```

Open the local address printed in the terminal, usually `http://localhost:4321`. Run `npm.cmd run build` to create the static site in `website/dist/`.

## Owner dashboard login

Keep the public site's dev server running on port 4321 to see product and service previews inside the dashboard. From the project root, run:

    npm.cmd --prefix owner run setup
    npm.cmd --prefix owner run dev

Setup is only needed once. Save the generated password from your terminal, then log in as **owner** at http://127.0.0.1:4322. The salt and password hash are saved in the Git-ignored **owner/.env.local**. To rotate the local password, move that file aside, run setup again, and restart the Owner server.

The dashboard uses a single server-side owner account. Sessions last up to eight hours and end at logout or server restart.

For hosting, run **npm run start** from **owner/** on a single Node.js instance behind HTTPS. Supply **OWNER_ORIGIN** (the HTTPS address for the Owner dashboard), **OWNER_PUBLIC_SITE_ORIGIN**, **OWNER_USERNAME**, and **OWNER_PASSWORD_HASH** in the host environment. Set **PORT** and **OWNER_HOST** for the proxy or hosting platform as needed, and preserve the original Host header. The public Astro build and the Owner server deploy separately.

## Publish changes to the public site

With both local servers running, use **Products** or **Services** in the Owner dashboard to add items or stage removals. Open **Changes** to review the drafts saved in this browser. Click **Publish** next to the draft you want to apply, then refresh the public site on port 4321. To discard a draft, choose **Cancel**, then **Discard**. If a draft product uses a new category, publish the category first.

The Owner server saves published changes, uploaded photos, and publication history in **owner/.data/showcase.sqlite**. This file is ignored by Git. Drafts and their activity stay in the browser. Back up the database with your deployment data.

For hosting, set **PUBLIC_OWNER_ORIGIN** to the Owner server's HTTPS origin when building the public site. Set **OWNER_PUBLIC_SITE_ORIGIN** on the Owner server and put **OWNER_DATA_DIR** on a persistent volume. The public site reads published changes over HTTP after loading, so normal publishing does not require rebuilding. Preserve the manifest's cross-origin header when hosting the public build. The included **website/public/_headers** rule does this for Cloudflare Workers Static Assets.

## Website overview

| Page | Purpose |
| --- | --- |
| Home | Introduce Marfs and showcase current products, with category browsing. |
| Event Booking | Explain the on-site service and showcase the past DIY/customized souvenir booth at a birthday party. Birthday parties, weddings, celebrations, and other events are examples. |
| Bulk and Custom Orders | Describe large-quantity customized printing and highlight examples of previous orders and packages. Orders can be discussed with the owner and are subject to business capabilities. |
| School Supplies | Showcase customized school supplies and organize samples by category. |
| Portrait Prints | Describe photo printing and show permitted examples of previous work. |
| About, FAQ, and Contact | Introduce the business, answer common questions, and provide contact details; final content and navigation remain to be decided. |

The initial website is a showcase. Event Booking is informational: visitors contact the owner to inquire; there is no online booking, checkout, or payment flow in the current scope. Pricing and other commercial details are to follow.

## Products and categories

An item may belong to one or more categories, and a sample can appear on relevant pages without duplicating its entry.

Initial home-page categories supplied by the owner:

- Event, Christmas, Angpao, Fridge Magnet
- Pouch, Tote Bag, Pen, Lanyard
- Notes, Calendar, Personalized Decor, School

School-supply categories: Notebooks, Pens, Practice Materials, Lanyards, Planners, Name Tags, Name Stickers, and Sticky Notes. Category labels and presentation can be refined with the owner.

The Owner dashboard manages Browse Products, its categories, and photos in the four service galleries. The public site labels current products and past work.

## Design direction

- Use a playful print-shop look with a folded-paper hero, a sticky glass header, a tear-off calendar of featured products, and a liquid-glass contact section above the footer. Service palettes add violet, yellow, blue, and peach.
- Help visitors explore with the product calendar, category filters, and a continuously scrolling banner. Support keyboard navigation and touch. Start the calendar paused and slow the banner when reduced motion is enabled.
- Use the supplied logo artwork. The original is in `assets/brand/` and the website clips the outer background from the optimized copy when displaying it.
- Use approved photos of Marfs’ actual work in the showcase. Obtain permission before publishing client photographs.

## Planned technology

| Component | Choice | Role |
| --- | --- | --- |
| Public website | Astro | Pages and website layout |
| Styling | CSS; Tailwind CSS is optional | Responsive visual design |
| Interactivity | TypeScript or JavaScript | Navigation, product filters, and interactive elements |
| Owner dashboard | Node.js and browser JavaScript | Login, catalog drafts, and publishing |
| Published changes and media | SQLite | Content and photos published through the Owner server |
| Hosting | Cloudflare Workers Static Assets | Serve the static website |
| Source control | Git and GitHub | Manage the project code |

The Owner server uses one account for day-to-day content management.

## Optional Sanity catalog

Before Sanity is configured, the homepage displays photos from the category folders in `assets/product-photos/`. Use category names such as `notes` and `personalized_decor`. The website creates smaller gallery images and larger photos for the viewer from those source files.

The gallery can fetch published photos and categories from Sanity at runtime after setup. Once the site is connected, owners' gallery updates appear on a new visit or refresh, subject to Sanity CDN caching. Code and design changes require a new deployment.

For setup, copy `website/.env.example` to `website/.env`, set the public project ID and dataset, and allow the local and deployed origins in Sanity CORS. The public dataset is for approved website content. The gallery uses these document types.

| Type | Fields used by the gallery |
| --- | --- |
| `showcaseCategory` | `title`, `slug`, `scopes` (array of page slugs or `home`), and optional `order` |
| `showcaseItem` | `title`, `kind` (`product` or `work`), `image` with alt text in `image.alt`, category references in `categories`, service page slugs in `services`, and optional `description` and `featured` |

Home displays current products. Service pages display entries assigned to that service and label them as current products or past work. The site has a retry state for gallery loading failures. Contact links are configured in `website/src/lib/content.ts` once the owner provides the details. Whether product pages need server rendering for search visibility remains open.

## Project structure

```text
Print_For_Less/
├── website/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── layouts/
│       ├── lib/
│       ├── pages/
│       └── styles/
├── admin/
│   └── schemaTypes/
├── assets/
│   ├── brand/
│   └── product-photos/
├── docs/
│   └── website-specifications.md
└── README.md
```

`website/` contains the Astro app. `admin/` is reserved for the owner's Sanity Studio. Git tracks directories once they contain files.

## Costs and usage

Start with free tiers where appropriate. Monitor CMS API, bandwidth, asset, and other plan limits; reaching a free-tier limit can affect content availability. A custom domain may have a recurring cost. Development and maintenance are separate from service costs.

## Open decisions

- Owner's Facebook page, Instagram, email address, contact number, and final business description.
- Approved product and event photographs, including permission to publish client photos.
- Pricing, minimum quantities, service availability, and other commercial details.
- Final navigation and whether a separate gallery is needed.
- How home-page and school-supply categories should appear to visitors.
- Search visibility and the browser-fetch versus server-rendering approach.
- Final CMS fields, owner permissions, and editable page content.
- Whether online booking, ordering, payments, or order tracking are needed in a later phase.
