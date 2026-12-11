# Marfs: Print for Less — Website Specifications

Status: Working specification with an initial Astro build

Last updated: 2026-12-11

## Purpose

Create the official website for Marfs: Print for Less. Its main purpose is to creatively showcase the business's products, services, and previous work online. The owner can manage content without editing code.

## Website design

Use a playful print-shop style with a soft mint introduction, a sticky glass header, and green accents drawn from the logo. Give the four services their own supporting colors so the site can suit a range of audiences and occasions. Display the supplied logo as a circular mark with its outer background removed in the header.

Header links use the selected category’s green glass style on hover, on keyboard focus, and while their section is the current location during scrolling. The mobile menu uses the same highlight.

The homepage opens with a folded-paper background and an origami calendar showcasing personalized notebooks, custom birthday packaging, and personalized photo prints. Each sample displays for two seconds before its sheet peels away from the binding, drops, and fades to reveal the next sample. The calendar loops and offers pause and next-sample controls. With reduced motion, the calendar starts paused and pages change immediately. A continuously scrolling banner separates the introduction from the product catalog and appears again between About and Contact. It moves more slowly when reduced motion is enabled. Category controls and the photo viewer support touch and keyboard input.

Printing Services uses a centered heading and four rounded cards hung from a shared string like banderitas. The supplied craft-table background sits inside the white torn edges and emerald paper border. On smaller screens, the string moves with the cards when visitors swipe or use the arrow buttons. Scrolling down moves scissors across the crumpled emerald cover with the origami logo. The cut exposes pale torn fibers as the two halves separate to reveal the section. Scrolling back up reverses the cut so it can play again. The heading and cards are immediately visible with reduced motion or when a card or arrow receives keyboard focus.

On the homepage, a wide origami printer has tactile paper buttons, a Print For Less brand plate, and an “About Marfs?” display. The About sheet feeds out of the left-hand slot once the printer is in view and finishes printing even if the visitor pauses scrolling. The animation resets when visitors scroll away and replays when they return to About. On phones the printer is framed around its display and output slot. The full sheet is available immediately with reduced motion or when About receives keyboard focus. The contact section follows the About printout.

The footer navigation uses crumpled emerald paper and white links. The homepage’s green torn edge meets the Contact background directly. Service page footers use a thin white torn edge.

The website’s illustrations are decorative interface art. The catalog and service showcases use owner-approved photos and descriptions of real work.

## Website pages

### Home — product showcase

The home page is the default landing page and showcases products currently offered by the business. Visitors can browse by category and use the liquid-glass search bar to find products by name, description, or category. Search filters the selected category as visitors type. Each item can belong to one or more categories.

Categories with products show a clear liquid-glass tray with square photos inset into sage-green glass cards. The tray has room for two rows, with four cards per row on desktop and two on phones. Additional rows use the tray’s vertical scrollbar. Browse products keeps that height when switching categories. Empty categories show “Photos of Marfs’ work will appear here as they’re added.” in the space reserved for the tray.

The category filters use liquid-glass chips. A glass counter below the tray shows how far the visitor has scrolled through the selected category, such as `8/20`.

The local homepage catalog uses the category folders in `assets/product-photos/` until Sanity is configured. Square previews open a larger photo in the viewer.

Initial categories supplied by the owner: Event, Christmas, Angpao, Fridge Magnet, Pouch, Tote Bag, Pen, Lanyard, Notes, Calendar, Personalized Decor, and School. Labels can be refined with the owner. The owner can manage categories in the CMS.

### Event Booking

An informational showcase page for weddings, birthdays, corporate events, and other celebrations.

The hero pairs a cream event ticket with an illustrative booth scene in a green-and-gold backdrop based on the supplied art. A liquid-glass highlight holds on Any events, Weddings, Birthdays, and Corporate for 1.5 seconds each before gliding to the next. Reduced motion shows a steady highlight. The foil catches a brief shine on entry and hover, and the inquiry button jumps to the contact section.

Showcase the past DIY/customized souvenir booth at a birthday party to help visitors understand what the service looks like. The earlier concept includes guests choosing designs for pouches or tote bags that are made on the spot; confirm details for each event with the owner.

The souvenir booth demo uses a wide version of the supplied folded-paper stall artwork against a softly blurred origami garden. Centered controls let visitors pick a tote, pouch, or shirt, choose a design, and pick a fabric color. Selecting a design starts the transfer peel. The item tilts with the pointer and opens a zoomable preview that shows the chosen color from the front, back, and sides. Visitors can drag the item or use the arrow keys in the viewer. Reduced motion shows the print immediately and keeps the item steady on hover.

Birthday booth highlights places the video on the left and a moving row of individual photos on the right over the supplied animated green satin. The photos can also be swiped, scrolled, or viewed with the arrow keys when the row has focus. Reduced motion uses a still backdrop and a manually scrollable row. Add the booth footage as `website/src/assets/birthday-booth.mp4` or `.webm`. The video area uses a labeled illustrative booth photo while footage is pending.

The inquiry section asks visitors to share their event date, location, and estimated guest count. No online booking, ordering, or checkout is planned for this page. Pricing and further details are to follow.

### Bulk and Custom Orders

The hero puts the order introduction and inquiry button in a rounded dark-green liquid-glass panel beside a paper delivery truck. The road and its shoulders span the folded-paper scene. The truck drives off to the left as visitors scroll down and drives in from the right when they return to the hero. Reduced motion keeps it parked. The “Let’s work together” card overlaps the bottom of the hero and pairs the supplied handshake illustration with four order steps and a green list of past bulk orders.

Bulk Order Samples shows paper-clipped photos on the supplied folded-paper background. Each sample opens a detail viewer with its photos, which slide from left to right. The viewer has pause and previous/next controls. Reduced motion keeps the photos available through the manual controls. The supplied green torn-paper edge leads into the “Tell us about your order” panel.

The sample groups in `website/src/lib/content.ts` use the owner’s local photos until Sanity is configured. In Sanity, add extra pictures to the optional `gallery` image array on a showcase item. The cover image is the first photo in its viewer.

Explain that the business accepts large-quantity customized printing orders within its capabilities. Highlight samples of previous bulk orders and packages. The samples are examples rather than an exhaustive list; orders and inclusions can be discussed with the owner. Pricing is to follow.

### School Supplies

Describe customized school supplies and showcase samples. Initial sample categories: Notebooks, Pens, Practice Materials, Lanyards, Planners, Name Tags, Name Stickers, and Sticky Notes. The owner can manage these categories and samples in the CMS.

### Portrait Prints

Describe photo printing for graduation pictures, family photoshoots, and other pictures. Feature selected examples of pictures previously printed by the business. Confirm permission to use client photographs publicly.

### Other pages

About, FAQ, and contact information were discussed previously; their final content and navigation remain to be confirmed. A separate gallery was proposed but has not been finalized, since samples also appear on the home and service pages.

## Contact information

The homepage and all four service pages end with an inquiry prompt and a clear liquid-glass contact panel above the green paper footer. The panel uses the supplied Facebook, Instagram, email, and phone icons. Each channel has room for an account name or contact detail and links when its address is configured in `website/src/lib/content.ts`.

Provide the owner's Facebook page, Instagram, email address, and contact number. Exact details are to be supplied. Contact links allow visitors to inquire directly; no dedicated booking or order processing is specified.

## Content and categories

The owner can add, edit, publish, unpublish, and remove showcase entries; upload photos; and manage categories. An entry can belong to one or more categories and may be featured on relevant pages without duplicating it. Distinguish current products from examples of past work so visitors understand what they are viewing. Page-specific descriptions, featured samples, and contact details should be manageable through the CMS where practical.

Possible entry fields include title, description, images, categories, relevant service pages, and featured status. Pricing and other commercial details are to be provided later.

## Publishing behavior

Sanity Studio is the CMS. The owner is the sole day-to-day content manager; the developer may also have access for maintenance. When the owner publishes a change, the public website fetches published content without rebuilding. Visitors see changes when they next load or refresh, subject to caching. Code and design changes may require a deployment. Display a helpful message if content cannot be loaded.

## Proposed technology stack

| Component | Technology | Purpose |
| --- | --- | --- |
| Public website | Astro | Website pages and layout |
| Styling | CSS; Tailwind CSS optional | Responsive styling |
| Interactivity | TypeScript or JavaScript | Navigation, filtering, and interactive features |
| CMS dashboard | Sanity Studio | Content editing interface |
| Content and media | Sanity Content Lake | Product information and images |
| Hosting | Cloudflare Workers Static Assets | Public website static files |
| Source control | GitHub | Website and CMS configuration code |

Start with free tiers where suitable and monitor Sanity usage limits. A custom domain may have a recurring cost; development and maintenance are separate. Confirm whether individual product pages require strong search visibility: server rendering could change the hosting approach while still avoiding content rebuilds.

## Decisions still to make

- Exact contact details, branding, business description, and photos.
- Pricing, minimum quantities, availability, and other commercial details.
- Final page navigation and whether a separate gallery is needed.
- Whether school-supply categories should also be available as home-page filters, and how categories are presented to visitors.
- Whether individual product pages require server-rendered content for search visibility.
- Exact CMS roles, field names, and page content editable by the owner.
- Any future ordering, automated booking, payments, or order tracking.
