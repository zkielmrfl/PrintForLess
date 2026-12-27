export const products = [
  ['event', 'Event'], ['christmas', 'Christmas'], ['angpao', 'Angpao'],
  ['fridge-magnet', 'Fridge Magnet'], ['pouch', 'Pouch'], ['tote-bag', 'Tote Bag'],
  ['pen', 'Pen'], ['lanyard', 'Lanyard'], ['notes', 'Notes'], ['calendar', 'Calendar'],
  ['personalized-decor', 'Personalized Decor'], ['school', 'School'],
] as const;

export const featuredProducts = [
  {
    name: 'Personalized Notebooks',
    image: 'personalized-notebooks.webp',
    alt: 'Seven notebooks with personalized names and cover designs',
    width: 742,
    height: 1050,
  },
  {
    name: 'Custom Birthday Packaging',
    image: 'birthday-packaging.webp',
    alt: 'A colorful custom-printed birthday treat wrapper with a birthday portrait',
    width: 788,
    height: 1050,
  },
  {
    name: 'Personalized Photo Prints',
    image: 'photo-prints.webp',
    alt: 'A spread of printed photo cards with illustrated family portraits',
    width: 788,
    height: 1050,
  },
] as const;

export const schoolSupplies = [
  ['notebooks', 'Notebooks'], ['pens', 'Pens'], ['practice-materials', 'Practice Materials'],
  ['lanyards', 'Lanyards'], ['planners', 'Planners'], ['name-tags', 'Name Tags'],
  ['name-stickers', 'Name Stickers'], ['sticky-notes', 'Sticky Notes'],
] as const;

export const bulkSampleGroups = [
  {
    title: 'Printed Gift Pouches',
    description: 'Custom-printed pouches prepared as Teachers’ Day gifts.',
    files: [
      'pouch/802460003_1400099375620155_4212004347892314329_n.jpg',
      'pouch/802680801_1400099445620148_7622251786796398948_n.jpg',
    ],
  },
  {
    title: 'Personalized Stationery Sets',
    description: 'Coordinated stationery sets in pink, purple, and orange.',
    files: [
      'notes/848833533_1431049855858440_8560562325147190120_n.jpg',
      'notes/849427779_1431049792525113_9195661959244212698_n.jpg',
      'notes/848481897_1431049742525118_5899066698480739881_n.jpg',
    ],
  },
  {
    title: 'Custom Desk Calendars',
    description: 'Spiral-bound desk calendars with custom layouts and photo covers.',
    files: [
      'calendar/561799762_1129476182682477_3816031407983438915_n.jpg',
      'calendar/565358094_1129475982682497_6347812455079403640_n.jpg',
    ],
  },
] as const;

export const services = [
  {
    slug: 'event-booking',
    ink: 'orchid',
    name: 'Event Booking',
    intro: 'An on-site printing booth for birthdays, weddings, and other celebrations.',
    detail: 'Give your guests a keepsake they can help make during the celebration.',
    examplesTitle: 'A birthday souvenir booth',
    example: 'Marfs ran a DIY souvenir booth at a birthday party. Ask about offering guests a choice of designs for pouches or tote bags, with printing on the spot.',
    examples: ['Birthday parties', 'Weddings', 'Celebrations', 'Other events'],
    inquiry: {
      heading: 'Tell us about your event.',
      prompt: 'Share your date, location, and estimated guest count.',
    },
  },
  {
    slug: 'bulk-and-custom-orders',
    ink: 'honey',
    name: 'Bulk & Custom Orders',
    intro: 'Customized printing for larger orders, packages, and group projects.',
    detail: 'Tell Marfs what you need, how many, and when. The owner can confirm what’s possible.',
    examplesTitle: 'Past bulk orders',
    example: 'These are a few examples of what Marfs has made for groups and celebrations.',
    examples: ['Printed T-shirts', 'Souvenirs', 'Banners', 'Cake toppers', 'Themed party materials'],
    inquiry: {
      heading: 'Tell us about your order.',
      prompt: 'Share what you’d like printed, the quantity, and your deadline.',
    },
  },
  {
    slug: 'school-supplies',
    ink: 'sky',
    name: 'School Supplies',
    intro: 'Personalized notebooks, lanyards, labels, and other classroom essentials.',
    detail: '',
    examplesTitle: '',
    example: '',
    examples: [],
    inquiry: {
      heading: 'Tell us about your school supplies.',
      prompt: 'Share which supplies you need and any names or designs to add.',
    },
  },
  {
    slug: 'portrait-prints',
    ink: 'peach',
    name: 'Portrait Prints',
    intro: 'Photo printing for family portraits, graduations, and other moments.',
    detail: 'Ask Marfs about printing a photo you want to display, give, or keep.',
    examplesTitle: 'Photos you can print',
    example: '',
    examples: ['Graduation pictures', 'Family portraits', 'Other photos'],
    inquiry: {
      heading: 'Tell us about your photo prints.',
      prompt: 'Share your preferred print size and how many copies you’d like.',
    },
  },
] as const;

// Add a display detail and the matching profile URL, mailto link, or tel link.
export const contactChannels = [
  {
    id: 'facebook',
    label: 'Facebook',
    detail: '@PRINT for LESS',
    href: 'https://www.facebook.com/brandsforlessfashion',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    detail: '@printforlessbymarfs',
    href: 'https://www.instagram.com/printforlessbymarfs/',
  },
  { id: 'email', label: 'Email', detail: 'marissamarfil@yahoo.com', href: 'https://mail.google.com/mail/u/0/?view=cm&fs=1&to=marissamarfil%40yahoo.com' },
  { id: 'phone', label: 'Phone', detail: '09604749701', href: '' },
] as const;

export const contactLinks = contactChannels.filter(({ href }) => href);
