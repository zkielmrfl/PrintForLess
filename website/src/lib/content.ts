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
  { id: 'facebook', label: 'Facebook', detail: '', href: '' },
  { id: 'instagram', label: 'Instagram', detail: '', href: '' },
  { id: 'email', label: 'Email', detail: '', href: '' },
  { id: 'phone', label: 'Phone', detail: '', href: '' },
] as const;

export const contactLinks = contactChannels.filter(({ href }) => href);
