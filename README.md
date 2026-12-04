# Marfs: Print for Less

The planned official website for Marfs: Print for Less, a printing business offering personalized products and services. Its purpose is to creatively showcase current products, services, and previous work, while making it easy for visitors to contact the owner.

**Status:** Planning and folder setup. Astro and Sanity have not been installed or configured, and the website is not yet running.

The detailed working requirements are in [docs/website-specifications.md](docs/website-specifications.md).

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

The owner should be able to manage categories, products, photos, and featured work through the CMS. Current products and examples of previous work should be clearly distinguished.

## Design direction

- Bright, playful green and white, with glossy highlights and glass-inspired elements.
- An interactive, responsive product showcase with category filters and engaging but restrained motion.
- Keep text readable, controls accessible, and the experience usable on mobile and with reduced motion.
- Use the supplied enhanced logo without changing its artwork. The original brand asset is in assets/brand/.
- Replace concept imagery with approved photographs of the business's actual work. Obtain permission before publishing client photographs.

## Planned technology

| Component | Choice | Role |
| --- | --- | --- |
| Public website | Astro | Pages and website layout |
| Styling | CSS; Tailwind CSS is optional | Responsive visual design |
| Interactivity | TypeScript or JavaScript | Navigation, product filters, and interactive elements |
| Admin dashboard | Sanity Studio | Owner's content management dashboard in admin/ |
| Content and media | Sanity Content Lake | Product information, categories, images, and other content |
| Hosting | Cloudflare Workers Static Assets | Serve the static website |
| Source control | Git and GitHub | Manage the project code |

The owner is the sole day-to-day content manager; the developer may also have access for setup and maintenance. Confirm Sanity user roles during setup.

## Content publishing

The public website is planned to fetch published content from Sanity at runtime. When the owner publishes an update, visitors should see it on their next page load or refresh, subject to the caching strategy. Content updates should not require a website rebuild. Code and design changes may require a new deployment.

If live content cannot load, the site should provide a helpful message and keep contact information accessible. Whether product pages need server rendering for search visibility remains open; that choice could change the hosting architecture.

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

These directories are placeholders and may change during Astro and Sanity setup. Git does not track empty directories by itself.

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
