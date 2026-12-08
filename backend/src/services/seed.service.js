import Category from "../models/Category.js";
import { Culture, Region, Occasion } from "../models/CulturalTaxonomy.js";
import Setting from "../models/Setting.js";
import { DEFAULT_SETTINGS } from "./settings.service.js";
import { seedDemoCatalogData } from "./demoSeed.service.js";
import logger from "../utils/logger.js";

const CATEGORY_TREE = [
  {
    slug: "traditional-clothing",
    name: { en: "Traditional Clothing", am: "ባህላዊ ልብሶች", om: "Uffata Aadaa", ti: "ባህላዊ ክዳውንቲ" },
    order: 1,
    children: [
      { slug: "habesha-kemis", name: { en: "Habesha Kemis", am: "ሐበሻ ቀሚስ" } },
      { slug: "netela-gabi-shamma", name: { en: "Netela / Gabi / Shamma", am: "ነጠላ / ጋቢ / ሸማ" } },
      { slug: "mens-suits-kaba-jebba", name: { en: "Men's Suits (Kaba, Jebba)", am: "የወንዶች ልብስ (ካባ፣ ጀባ)" } },
      { slug: "tilf-wedding-wear", name: { en: "Tilf and Wedding Wear", am: "ጥልፍ እና የሰርግ ልብሶች" } },
      { slug: "regional-attire", name: { en: "Regional Attire", am: "የክልል ባህላዊ ልብሶች" } },
    ],
  },
  {
    slug: "jewelry-accessories",
    name: { en: "Jewelry and Accessories", am: "ጌጣጌጥ እና መለዋወጫዎች" },
    order: 2,
    children: [
      { slug: "crosses", name: { en: "Crosses (Lalibela, Axum)", am: "መስቀሎች (ላሊበላ፣ አክሱም)" }, restricted: true },
      { slug: "beaded-silver-jewelry", name: { en: "Beaded and Silver Jewelry", am: "የዶቃ እና የብር ጌጣጌጥ" } },
      { slug: "scarves", name: { en: "Scarves", am: "ሻርፕ" } },
      { slug: "belts", name: { en: "Belts", am: "ቀበቶ" } },
    ],
  },
  {
    slug: "musical-instruments",
    name: { en: "Musical Instruments", am: "የሙዚቃ መሳሪያዎች" },
    order: 3,
    children: [
      { slug: "masinko", name: { en: "Masinko", am: "ማሲንቆ" } },
      { slug: "krar", name: { en: "Krar", am: "ክራር" } },
      { slug: "washint", name: { en: "Washint", am: "ዋሽንት" } },
      { slug: "kebero", name: { en: "Kebero", am: "ከበሮ" } },
      { slug: "begena", name: { en: "Begena", am: "በገና" }, restricted: true },
      { slug: "sistrum-tsenatsel", name: { en: "Sistrum (Tsenatsel)", am: "ጸናጽል" }, restricted: true },
    ],
  },
  {
    slug: "household-coffee-ceremony",
    name: { en: "Household and Coffee Ceremony", am: "የቤት እና የቡና ሥነ-ሥርዓት ዕቃዎች" },
    order: 4,
    children: [
      { slug: "jebena", name: { en: "Jebena", am: "ጀበና" } },
      { slug: "rekebot", name: { en: "Rekebot", am: "ረከቦት" } },
      { slug: "sini", name: { en: "Sini", am: "ሲኒ" } },
      { slug: "mesob", name: { en: "Mesob", am: "መሶብ" } },
      { slug: "mitad", name: { en: "Mitad", am: "ምጣድ" } },
      { slug: "traditional-baskets", name: { en: "Traditional Baskets", am: "ባህላዊ ቅርጫቶች" } },
    ],
  },
  {
    slug: "art-and-crafts",
    name: { en: "Art and Crafts", am: "ጥበብ እና እደ-ጥበብ" },
    order: 5,
    children: [
      { slug: "paintings", name: { en: "Paintings (Orthodox Icons, Ethiopian Art)", am: "ስዕሎች" } },
      { slug: "pottery", name: { en: "Pottery", am: "ሸክላ" } },
      { slug: "wood-leather-work", name: { en: "Wood and Leather Work", am: "የእንጨት እና የቆዳ ስራዎች" } },
      { slug: "woven-items", name: { en: "Woven Items", am: "የሽመና ውጤቶች" } },
    ],
  },
  {
    slug: "books-and-manuscripts",
    name: { en: "Books and Manuscripts", am: "መጽሐፍት እና ብራናዎች" },
    order: 6,
    children: [
      { slug: "religious-cultural-books", name: { en: "Religious and Cultural Books", am: "ሃይማኖታዊ እና ባህላዊ መጽሐፍት" }, restricted: true },
      { slug: "replicas", name: { en: "Replicas", am: "ቅጂዎች" } },
    ],
  },
  {
    slug: "ceremonial-event-items",
    name: { en: "Ceremonial and Event Items", am: "የበዓል እና የሥነ-ሥርዓት ዕቃዎች" },
    order: 7,
    children: [
      { slug: "wedding-sets", name: { en: "Wedding Sets", am: "የሰርግ ስብስቦች" } },
      { slug: "holiday-decor", name: { en: "Holiday Decor (Meskel, Timket, Genna, Enkutatash)", am: "የበዓል ማስዋቢያዎች" } },
      { slug: "bridal-accessories", name: { en: "Bridal Accessories", am: "የሙሽራ መለዋወጫዎች" } },
    ],
  },
  {
    slug: "food-adjacent-cultural-goods",
    name: { en: "Food-Adjacent Cultural Goods", am: "ባህላዊ የምግብ ነክ ውጤቶች" },
    order: 8,
    children: [
      { slug: "spices", name: { en: "Spices (Berbere, Mitmita)", am: "ቅመማ ቅመም (በርበሬ፣ ሚጥሚጣ)" } },
      { slug: "coffee", name: { en: "Coffee", am: "ቡና" } },
      { slug: "honey", name: { en: "Honey", am: "ማር" } },
      { slug: "tej-equipment", name: { en: "Tej Equipment", am: "የጠጅ መጠጫዎች (ብርሌ)" } },
    ],
  },
];

const CULTURES = [
  "Oromo", "Amhara", "Tigray", "Gurage", "Sidama", "Wolaita",
  "Afar", "Somali", "Gambela", "Benishangul", "Harari", "Konso", "Hadiya",
];

const REGIONS = [
  "Addis Ababa", "Oromia", "Amhara", "Tigray", "Sidama",
  "South Ethiopia", "Central Ethiopia", "Afar", "Somali",
  "Gambela", "Benishangul-Gumuz", "Harari", "Dire Dawa",
];

const OCCASIONS = [
  "Wedding", "Timket", "Meskel", "Genna", "Enkutatash",
  "Irreecha", "Graduation", "Photoshoot", "Funeral", "Church", "Coffee Ceremony",
];

export const seedCulturalCatalog = async () => {
  try {
    for (const parentDef of CATEGORY_TREE) {
      let parent = await Category.findOne({ slug: parentDef.slug });
      if (!parent) {
        parent = await Category.create({
          slug: parentDef.slug,
          name: parentDef.name,
          order: parentDef.order,
          restricted: Boolean(parentDef.restricted),
        });
      }
      for (let i = 0; i < (parentDef.children || []).length; i++) {
        const childDef = parentDef.children[i];
        const exists = await Category.findOne({ slug: childDef.slug });
        if (!exists) {
          await Category.create({
            parentId: parent._id,
            slug: childDef.slug,
            name: childDef.name,
            order: i + 1,
            restricted: Boolean(childDef.restricted),
          });
        }
      }
    }

    for (let i = 0; i < CULTURES.length; i++) {
      const name = CULTURES[i];
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      await Culture.updateOne(
        { slug },
        { $setOnInsert: { slug, name: { en: name }, order: i + 1 } },
        { upsert: true },
      );
    }

    for (let i = 0; i < REGIONS.length; i++) {
      const name = REGIONS[i];
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      await Region.updateOne(
        { slug },
        { $setOnInsert: { slug, name: { en: name }, order: i + 1 } },
        { upsert: true },
      );
    }

    for (let i = 0; i < OCCASIONS.length; i++) {
      const name = OCCASIONS[i];
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      await Occasion.updateOne(
        { slug },
        { $setOnInsert: { slug, name: { en: name }, order: i + 1 } },
        { upsert: true },
      );
    }

    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      await Setting.updateOne(
        { key },
        { $setOnInsert: { key, value } },
        { upsert: true },
      );
    }

    await seedDemoCatalogData();
    logger.info("Cultural taxonomy and default settings verified/seeded");
  } catch (error) {
    logger.warn("Seed skipped or partial error:", error.message);
  }
};
