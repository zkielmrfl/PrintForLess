export const products = [
  ['event', 'Event'], ['christmas', 'Christmas'], ['angpao', 'Angpao'],
  ['fridge-magnet', 'Fridge Magnet'], ['pouch', 'Pouch'], ['tote-bag', 'Tote Bag'],
  ['pen', 'Pen'], ['lanyard', 'Lanyard'], ['notes', 'Notes'], ['calendar', 'Calendar'],
  ['personalized-decor', 'Personalized Decor'], ['school', 'School'],
] as const;

export const schoolSupplies = [
  ['notebooks', 'Notebooks'], ['pens', 'Pens'], ['practice-materials', 'Practice Materials'],
  ['lanyards', 'Lanyards'], ['planners', 'Planners'], ['name-tags', 'Name Tags'],
  ['name-stickers', 'Name Stickers'], ['sticky-notes', 'Sticky Notes'],
] as const;

export const services = [
  {
    slug: 'event-booking',
    ink: 'orchid',
    name: 'Event Booking',
    tab: 'Events',
    intro: 'An on-site printing booth for birthdays, weddings, and other celebrations.',
    detail: 'Give your guests a keepsake they can help make during the celebration.',
    examplesTitle: 'A birthday souvenir booth',
    example: 'Marfs ran a DIY souvenir booth at a birthday party. Ask about offering guests a choice of designs for pouches or tote bags, with printing on the spot.',
    examples: ['Birthday parties', 'Weddings', 'Celebrations', 'Other events'],
  },
  {
    slug: 'bulk-and-custom-orders',
    ink: 'honey',
    name: 'Bulk & Custom Orders',
    tab: 'Bulk orders',
    intro: 'Customized printing for larger orders, packages, and group projects.',
    detail: 'Tell Marfs what you need, how many, and when. The owner can confirm what’s possible.',
    examplesTitle: 'Past bulk orders',
    example: 'These are a few examples of what Marfs has made for groups and celebrations.',
    examples: ['Printed T-shirts', 'Souvenirs', 'Banners', 'Cake toppers', 'Themed party materials'],
  },
  {
    slug: 'school-supplies',
    ink: 'sky',
    name: 'School Supplies',
    tab: 'School',
    intro: 'Personalized notebooks, lanyards, labels, and other classroom essentials.',
    detail: '',
    examplesTitle: '',
    example: '',
    examples: [],
  },
  {
    slug: 'portrait-prints',
    ink: 'peach',
    name: 'Portrait Prints',
    tab: 'Portraits',
    intro: 'Photo printing for family portraits, graduations, and other moments.',
    detail: 'Ask Marfs about printing a photo you want to display, give, or keep.',
    examplesTitle: 'Photos you can print',
    example: '',
    examples: ['Graduation pictures', 'Family portraits', 'Other photos'],
  },
] as const;

export const contactLinks: { label: string; href: string }[] = [];
