import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import type { BulkSample } from './bulk-samples';
import type { CatalogEntry } from './catalog';
import { bulkSampleGroups, products, schoolSupplies } from './content';

const photos = import.meta.glob<ImageMetadata>(
  '../../../assets/product-photos/*/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}',
  { eager: true, import: 'default' },
);
const categoryNames = new Map<string, string>(products);
const schoolCategoryNames = new Map<string, string>(schoolSupplies);

const schoolFolderCategories = new Map([
  ['lanyard', 'lanyards'],
  ['pen', 'pens'],
]);

const schoolPhotoCategories = new Map([
  ['503272519_1024455569851206_6324701877463098913_n.jpg', 'name-tags'],
  ['518313271_1050935127203250_5965725616786144331_n.jpg', 'practice-materials'],
  ['615465027_1199884072308354_4558268580474557689_n.jpg', 'practice-materials'],
  ['616818377_1199884122308349_2362773775062719325_n.jpg', 'practice-materials'],
  ['720398860_1321334796829947_5398383446814239800_n.jpg', 'name-stickers'],
  ['722408796_1321334933496600_1975990682787981835_n.jpg', 'name-stickers'],
  ['843976376_1428993029397456_7157800026331345551_n.jpg', 'notebooks'],
  ['844220330_1428993089397450_3246436843637003637_n.jpg', 'notebooks'],
]);

const portraitSampleFiles = [
  ['portrait-prints/love-yourself-portrait.webp', 'personal'],
  ['portrait-prints/graduation-portrait-cap.webp', 'graduation'],
  ['portrait-prints/graduation-portrait-gown.webp', 'graduation'],
  ['portrait-prints/baby-birthday-portrait.webp', 'milestones'],
  ['portrait-prints/child-portrait.webp', 'milestones'],
  ['portrait-prints/commemorative-portrait.webp', 'commemorative'],
  ['portrait-prints/family-portrait-prints.webp', 'family'],
  ['portrait-prints/graduation-photo-prints.webp', 'graduation'],
  ['portrait-prints/graduation-portrait-cards.webp', 'graduation'],
  ['personalized_decor/844105488_1428342266129199_8424451817336830350_n.jpg', 'family'],
  ['personalized_decor/536273275_1084725560490873_3672114365845407691_n.jpg', 'personal'],
  ['personalized_decor/547370330_1103530431943719_8876337599138755533_n.jpg', 'graduation'],
  ['personalized_decor/595141887_1172578815038880_268429123838868266_n.jpg', 'personal'],
] as const;

const photoTitles: Record<string, string> = {
  '844190417_1430090659287693_6929275013869425619_n.jpg': 'Printed Christmas Angpao',
  '846612788_1430090732621019_1917524729480257262_n.jpg': 'Personalized Holiday Angpao',
  '561799762_1129476182682477_3816031407983438915_n.jpg': 'Spiral Desk Calendars',
  '565358094_1129475982682497_6347812455079403640_n.jpg': 'Personalized Photo Desk Calendar',
  '843839880_1428342646129161_8211662210743507993_n.jpg': 'Christmas Stationery Set',
  '846485900_1431422679154491_6144223157801823481_n.jpg': 'Christmas Treat Packs',
  '852759604_1432909542339138_5815936116088176635_n.jpg': 'Personalized Christmas Ornaments',
  '567891606_1130250982604997_9108217325655742186_n.jpg': 'Custom Birthday Treat Packaging',
  '658140915_1256430193320408_7598834936944369664_n.jpg': 'Custom Event Rosettes',
  '846705026_1431398509156908_3086494738733342776_n.jpg': 'Custom Holographic Cake Toppers',
  '842087199_1428342769462482_57267939663676804_n.jpg': 'Custom Name Fridge Magnets',
  '769222509_1372112108418882_6766667655961586776_n.jpg': 'Custom Printed Lanyards',
  '843976376_1428993029397456_7157800026331345551_n.jpg': 'Personalized Butterfly Notebook',
  '844220330_1428993089397450_3246436843637003637_n.jpg': 'Personalized Notebooks',
  '844444977_1430295635933862_7571369014376996553_n.jpg': 'Personalized Notepads',
  '848481897_1431049742525118_5899066698480739881_n.jpg': 'Orange Stationery Set',
  '848833533_1431049855858440_8560562325147190120_n.jpg': 'Pink Stationery Set',
  '849427779_1431049792525113_9195661959244212698_n.jpg': 'Purple Stationery Set',
  '838650681_1423965459900213_7573512608971257854_n.jpg': 'Pastel Novelty Pens',
  '840264598_1423965603233532_2140679364828614086_n.jpg': 'Personalized Name Pens',
  '536273275_1084725560490873_3672114365845407691_n.jpg': 'Custom Portrait Display',
  '547370330_1103530431943719_8876337599138755533_n.jpg': 'Printed Portrait Sheets',
  '595141887_1172578815038880_268429123838868266_n.jpg': 'Round Portrait Keepsakes',
  '842717798_1428342136129212_2107301469160625047_n.jpg': 'Holographic Photo Magnet',
  '843041950_1428342352795857_2623202779130650539_n.jpg': 'Social Media Photo Magnets',
  '844105488_1428342266129199_8424451817336830350_n.jpg': 'Illustrated Family Photo Prints',
  '844138209_1428342049462554_2865923575032262918_n.jpg': 'Custom Party Photo Magnets',
  '802460003_1400099375620155_4212004347892314329_n.jpg': 'Teachers’ Day Printed Pouches',
  '802680801_1400099445620148_7622251786796398948_n.jpg': 'Custom Teacher Gift Pouches',
  '503272519_1024455569851206_6324701877463098913_n.jpg': 'Personalized School Name Tags',
  '518313271_1050935127203250_5965725616786144331_n.jpg': 'Alphabet Flashcards',
  '615465027_1199884072308354_4558268580474557689_n.jpg': 'Multiplication Charts',
  '616818377_1199884122308349_2362773775062719325_n.jpg': 'Illustrated Math Practice Sheets',
  '720398860_1321334796829947_5398383446814239800_n.jpg': 'Classroom Subject Labels',
  '722408796_1321334933496600_1975990682787981835_n.jpg': 'Personalized School Name Labels',
  'family-portrait-prints.webp': 'Family Portrait Prints',
  'graduation-photo-prints.webp': 'Graduation Photo Prints',
  'graduation-portrait-cards.webp': 'Graduation Portrait Cards',
  'love-yourself-portrait.webp': 'Love Yourself Portrait Print',
  'graduation-portrait-cap.webp': 'Graduation Portrait in Cap and Gown',
  'graduation-portrait-gown.webp': 'Graduation Portrait with Cap',
  'baby-birthday-portrait.webp': 'Baby Milestone Portrait',
  'child-portrait.webp': 'Child Portrait',
  'commemorative-portrait.webp': 'In Loving Memory Portrait',
};

function optimizedPhoto(source: ImageMetadata, width: number) {
  return getImage({ src: source, width: Math.min(width, source.width), format: 'webp', quality: 84 });
}

async function makeCatalogPhoto(
  source: ImageMetadata,
  title: string,
  kind: CatalogEntry['kind'],
  categories: string[] = [],
): Promise<CatalogEntry> {
  const squareSize = Math.min(560, source.width, source.height);
  const [thumbnail, image, trayThumbnail] = await Promise.all([
    optimizedPhoto(source, 560),
    optimizedPhoto(source, 1440),
    kind === 'product' ? getImage({
      src: source,
      width: squareSize,
      height: squareSize,
      widths: [240, 400, 560].map(width => Math.min(width, squareSize)),
      format: 'webp',
      fit: 'cover',
      quality: 84,
    }) : undefined,
  ]);
  return {
    title,
    kind,
    image: image.src,
    thumbnail: thumbnail.src,
    thumbnailSrcSet: trayThumbnail?.srcSet.attribute,
    categories,
  };
}

function listCatalogPhotos(
  names: ReadonlyMap<string, string>,
  categoryFor: (folder: string, filename: string) => string | undefined,
) {
  return Object.entries(photos).flatMap(([path, source]) => {
    const [folder, filename] = path.split('/').slice(-2);
    const category = categoryFor(folder.toLowerCase().replaceAll('_', '-'), filename);
    if (!category) return [];
    const label = names.get(category);
    return label ? [{ id: folder + '/' + filename, source, title: photoTitles[filename] ?? label, category }] : [];
  });
}

async function loadCatalogPhotos(
  names: ReadonlyMap<string, string>,
  categoryFor: (folder: string, filename: string) => string | undefined,
): Promise<CatalogEntry[]> {
  return Promise.all(listCatalogPhotos(names, categoryFor).map(async ({ id, source, title, category }) => ({
    ...await makeCatalogPhoto(source, title, 'product', [category]),
    id,
  })));
}

export function loadLocalProducts(categoryFilter?: string) {
  return loadCatalogPhotos(categoryNames, (category) => {
    return !categoryFilter || category === categoryFilter ? category : undefined;
  });
}

function schoolCategoryFor(folder: string, filename: string) {
  return schoolPhotoCategories.get(filename) ?? schoolFolderCategories.get(folder);
}

export function loadLocalSchoolSupplies() {
  return loadCatalogPhotos(schoolCategoryNames, schoolCategoryFor);
}

export function loadLocalPortraitSamples() {
  const entries = portraitSampleFiles.flatMap(([file, category]) => {
    const source = photos[`../../../assets/product-photos/${file}`];
    const filename = file.split('/').at(-1) ?? '';
    return source ? [makeCatalogPhoto(source, photoTitles[filename] ?? 'Portrait Print', 'work', [category])
      .then(entry => ({ ...entry, id: file }))] : [];
  });
  return Promise.all(entries);
}

export async function loadLocalBulkSamples(): Promise<BulkSample[]> {
  const samples = await Promise.all(bulkSampleGroups.map(async ({ title, description, files }) => {
    const available = files.flatMap(file => {
      const source = photos[`../../../assets/product-photos/${file}`];
      const filename = file.split('/').at(-1) ?? '';
      return source ? [{ source, alt: photoTitles[filename] ?? title, id: file }] : [];
    });
    const cover = available[0];
    if (!cover) return undefined;

    const [thumbnail, ...images] = await Promise.all([
      optimizedPhoto(cover.source, 560),
      ...available.map(({ source }) => optimizedPhoto(source, 1440)),
    ]);
    return {
      title,
      description,
      thumbnail: thumbnail.src,
      photos: available.map(({ alt, id }, index) => ({
        id: 'bulk-and-custom-orders/' + id, src: images[index].src, alt,
      })),
    };
  }));
  return samples.filter(sample => sample !== undefined);
}

export async function loadLocalServiceHighlights() {
  const byService = {
    'event-booking': listCatalogPhotos(categoryNames, folder => folder === 'event' ? folder : undefined),
    'bulk-and-custom-orders': bulkSampleGroups.flatMap(({ title, files }) => files.map(id => ({ id, title }))),
    'school-supplies': listCatalogPhotos(schoolCategoryNames, schoolCategoryFor),
    'portrait-prints': portraitSampleFiles.map(([id]) => ({ id, title: 'Portrait Print' })),
  };

  const entries = Object.entries(byService).flatMap(([serviceId, files]) => files.flatMap(({ id, title }) => {
    const source = photos[`../../../assets/product-photos/${id}`];
    if (!source) return [];
    const filename = id.split('/').at(-1) ?? '';
    return [{ id: serviceId + '/' + id, serviceId, title: photoTitles[filename] ?? title, source }];
  }));

  return Promise.all(entries.map(async ({ source, ...entry }) => ({
    ...entry,
    thumbnail: (await optimizedPhoto(source, 256)).src,
  })));
}
