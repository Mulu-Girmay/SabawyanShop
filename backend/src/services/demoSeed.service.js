import Category from "../models/Category.js";
import Collection from "../models/Collection.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import logger from "../utils/logger.js";

const DEMO_SYSTEM_ACCOUNTS = [
  {
    username: "sabawyan_admin",
    email: "admin@sabawyan.et",
    phone: "+251900000001",
    fullName: "Sabawyan Super Admin",
    roles: ["user", "admin", "super_admin"],
    isVerified: true,
    emailVerified: true,
    phoneVerified: true,
    isAdmin: true,
    adminSecurity: {
      adminTier: "super_admin",
      twoFactorEnabled: false,
    },
    password: "AdminPassword123!",
  },
  {
    username: "selam_buyer",
    email: "buyer@demo.sabawyan.et",
    phone: "+251911000002",
    fullName: "Selamawit Tesfaye",
    roles: ["user"],
    isVerified: true,
    emailVerified: true,
    phoneVerified: true,
    password: "DemoPassword123!",
  },
];

const DEMO_SELLERS = [
  {
    username: "shiro_meda_looms",
    email: "shiromeda@demo.sabawyan.et",
    phone: "+251911223344",
    fullName: "Tigist Haile",
    roles: ["user", "seller"],
    isVerified: true,
    emailVerified: true,
    phoneVerified: true,
    isSeller: true,
    password: "DemoPassword123!",
    sellerProfile: {
      shopName: "Shiro Meda Heritage Looms",
      storeName: "Shiro Meda Heritage Looms",
      storeDescription: "Hand-spun cotton garments woven in Shiro Meda, Addis Ababa with traditional telet borders.",
      specialty: "Habesha Kemis, Netela & Gabi",
      cultures: ["Amhara", "Tigray", "Oromo"],
      verificationStatus: "approved",
      verifiedBadge: true,
      autoApproveListings: true,
      rating: 4.9,
      ratingAvg: 4.9,
      ratingCount: 38,
      acceptedPaymentMethods: [
        { method: "telebirr", accountName: "Tigist Haile", accountNumber: "+251911223344", instructions: "Include your order number in the Telebirr note." },
        { method: "bank_transfer", bankName: "Commercial Bank of Ethiopia", accountName: "Shiro Meda Heritage Looms", accountNumber: "1000458923112", instructions: "Upload receipt photo after transfer." },
        { method: "cash", instructions: "Cash accepted at Shiro Meda workshop pickup." },
      ],
      defaultDeliveryAreas: [
        { area: "Addis Ababa (Bole, Kazanchis, Piazza)", fee: 200, estimatedDays: 1 },
        { area: "Regional Courier (Bahir Dar, Hawassa, Mekelle)", fee: 450, estimatedDays: 3 },
      ],
    },
  },
  {
    username: "addis_royal_bridal",
    email: "royalbridal@demo.sabawyan.et",
    phone: "+251922334455",
    fullName: "Dawit Bekele",
    roles: ["user", "seller"],
    isVerified: true,
    emailVerified: true,
    phoneVerified: true,
    isSeller: true,
    password: "DemoPassword123!",
    sellerProfile: {
      shopName: "Addis Royal Ceremonial & Bridal",
      storeName: "Addis Royal Ceremonial & Bridal",
      storeDescription: "Curated bridal tilf kemis, ceremonial kaba capes, and custom couple ensembles for weddings and holidays.",
      specialty: "Wedding Sets, Kaba & Custom Tilf",
      cultures: ["Amhara", "Tigray", "Gurage"],
      verificationStatus: "approved",
      verifiedBadge: true,
      autoApproveListings: true,
      rating: 4.8,
      ratingAvg: 4.8,
      ratingCount: 24,
      acceptedPaymentMethods: [
        { method: "bank_transfer", bankName: "Abyssinia Bank", accountName: "Addis Royal Bridal", accountNumber: "884512093", instructions: "Transfer 50% deposit for rentals or custom quotes." },
        { method: "telebirr", accountName: "Dawit Bekele", accountNumber: "+251922334455" },
      ],
      defaultDeliveryAreas: [
        { area: "Addis Ababa Fitting & Courier", fee: 250, estimatedDays: 1 },
      ],
    },
  },
  {
    username: "lalibela_artisan_guild",
    email: "lalibelaguild@demo.sabawyan.et",
    phone: "+251933445566",
    fullName: "Yohannes Tadesse",
    roles: ["user", "seller"],
    isVerified: true,
    emailVerified: true,
    phoneVerified: true,
    isSeller: true,
    password: "DemoPassword123!",
    sellerProfile: {
      shopName: "Lalibela Silver & Artisan Guild",
      storeName: "Lalibela Silver & Artisan Guild",
      storeDescription: "Traditional Ethiopian musical instruments, carved coffee ceremony sets, woven mesobs, and filigree metalwork.",
      specialty: "Instruments, Coffee Ceremony & Silver",
      cultures: ["Amhara", "Gurage", "Harari"],
      verificationStatus: "approved",
      verifiedBadge: true,
      autoApproveListings: true,
      rating: 4.9,
      ratingAvg: 4.9,
      ratingCount: 19,
      acceptedPaymentMethods: [
        { method: "telebirr", accountName: "Yohannes Tadesse", accountNumber: "+251933445566" },
        { method: "bank_transfer", bankName: "Awash Bank", accountName: "Lalibela Artisan Guild", accountNumber: "013209845100" },
        { method: "cash", instructions: "Pay on local pickup in Addis Ababa or Bahir Dar." },
      ],
      defaultDeliveryAreas: [
        { area: "Addis Ababa", fee: 250, estimatedDays: 2 },
        { area: "Diaspora DHL Express", fee: 3200, estimatedDays: 7, isInternational: true },
      ],
    },
  },
];

const DEMO_PRODUCTS = [
  {
    title: "Habesha Kemis with Indigo Telet Border",
    titleAm: "ሐበሻ ቀሚስ በሰማያዊ ጥለት",
    categorySlug: "habesha-kemis",
    sellerUsername: "shiro_meda_looms",
    mode: "both",
    customDesignEligible: true,
    price: 7500,
    discountPrice: 7200,
    quantity: 11,
    cultures: ["Amhara"],
    regions: ["Addis Ababa", "Amhara"],
    occasions: ["Wedding", "Timket", "Enkutatash"],
    genderAgeGroup: "women",
    material: "Hand-spun 100% Ethiopian cotton (shemma)",
    condition: "new",
    isFeatured: true,
    description: "Handwoven raw cotton Habesha kemis featuring a natural indigo and cream telet woven border. Available to buy ready-made, rent for holidays, or order custom-fitted.",
    story: "Woven over six days on a traditional pit loom in Shiro Meda using unbleached Ethiopian highland cotton and natural indigo-dyed border threads.",
    careInstructions: "Hand wash gently in cool water with mild soap; dry flat in shade.",
    images: [
      "/demo/habesha-kemis.jpg",
      "/demo/netela-gabi.jpg",
    ],
    rentalTerms: {
      dailyRate: 900,
      weeklyRate: 4500,
      deposit: 3000,
      lateFeePerDay: 350,
      cleaningFee: 250,
      minDays: 2,
      maxDays: 14,
      bufferDays: 2,
      bookingMode: "instant",
      cancellationPolicy: "moderate",
      rentToBuyEnabled: true,
      rentToBuyCreditPercent: 50,
    },
    variants: [
      {
        size: "S",
        color: "Raw Cotton / Indigo Telet",
        sku: "HK-IND-S",
        stock: 3,
        salePrice: 7200,
        rentalPricePerDay: 850,
        measurements: { chest: 88, waist: 70, hips: 94, length: 140, unit: "cm" },
      },
      {
        size: "M",
        color: "Raw Cotton / Indigo Telet",
        sku: "HK-IND-M",
        stock: 4,
        salePrice: 7500,
        rentalPricePerDay: 900,
        measurements: { chest: 94, waist: 76, hips: 100, length: 143, unit: "cm" },
      },
      {
        size: "L",
        color: "Ivory / Gold Tilf",
        sku: "HK-GLD-L",
        stock: 2,
        salePrice: 8400,
        rentalPricePerDay: 1050,
        measurements: { chest: 102, waist: 84, hips: 108, length: 146, unit: "cm" },
      },
      {
        size: "XL",
        color: "Ivory / Gold Tilf",
        sku: "HK-GLD-XL",
        stock: 2,
        salePrice: 8800,
        rentalPricePerDay: 1100,
        measurements: { chest: 110, waist: 92, hips: 116, length: 148, unit: "cm" },
      },
    ],
    tags: ["kemis", "telet", "indigo", "cotton", "timket"],
  },
  {
    title: "Royal Ceremonial Kaba & Men's Jebba Suit",
    titleAm: "ንጉሣዊ ካባ እና የወንዶች ባህላዊ ልብስ",
    categorySlug: "mens-suits-kaba-jebba",
    sellerUsername: "addis_royal_bridal",
    mode: "rent",
    customDesignEligible: true,
    price: 0,
    quantity: 5,
    cultures: ["Amhara", "Tigray"],
    regions: ["Addis Ababa"],
    occasions: ["Wedding", "Graduation", "Photoshoot"],
    genderAgeGroup: "men",
    material: "Velvet cape with metallic gold-thread embroidery and cotton tunic",
    condition: "like_new",
    isFeatured: true,
    description: "Regal ceremonial kaba cape paired with a crisp collarless Ethiopian cotton suit. Ideal for grooms, best men, graduations, and formal portraits.",
    story: "Each gold motif is embroidered by master tailors in Addis Ababa, preserving classic court cloak proportions.",
    images: [
      "/demo/royal-kaba.jpg",
      "/demo/habesha-kemis.jpg",
    ],
    rentalTerms: {
      dailyRate: 1450,
      weeklyRate: 6800,
      deposit: 5000,
      lateFeePerDay: 500,
      cleaningFee: 400,
      minDays: 1,
      maxDays: 10,
      bufferDays: 2,
      bookingMode: "request",
      cancellationPolicy: "moderate",
    },
    variants: [
      {
        size: "M",
        color: "Deep Indigo / Gold Embroidery",
        sku: "KB-IND-M",
        stock: 2,
        rentalPricePerDay: 1400,
        measurements: { chest: 100, waist: 86, length: 118, unit: "cm" },
      },
      {
        size: "L",
        color: "Deep Indigo / Gold Embroidery",
        sku: "KB-IND-L",
        stock: 2,
        rentalPricePerDay: 1450,
        measurements: { chest: 108, waist: 94, length: 122, unit: "cm" },
      },
      {
        size: "L",
        color: "Burgundy / Brass Thread",
        sku: "KB-BRG-L",
        stock: 1,
        rentalPricePerDay: 1600,
        measurements: { chest: 108, waist: 94, length: 122, unit: "cm" },
      },
    ],
    tags: ["kaba", "groom", "wedding", "graduation", "cape"],
  },
  {
    title: "Hand-Loomed Netela & Heavy Gabi Shamma",
    titleAm: "በእጅ የተሸመነ ነጠላ እና ጋቢ",
    categorySlug: "netela-gabi-shamma",
    sellerUsername: "shiro_meda_looms",
    mode: "both",
    customDesignEligible: false,
    price: 2400,
    quantity: 21,
    cultures: ["Tigray", "Amhara"],
    regions: ["Tigray", "Addis Ababa"],
    occasions: ["Timket", "Church", "Enkutatash"],
    genderAgeGroup: "unisex",
    material: "Soft combed Ethiopian cotton",
    condition: "new",
    isFeatured: true,
    description: "Choose between a lightweight everyday/holiday Netela shawl or a thick double-layer ceremonial Gabi blanket woven with matching indigo or ochre tibeb borders.",
    story: "Spun from locally grown cotton and finished with hand-twisted fringe tassels.",
    images: [
      "/demo/netela-gabi.jpg",
      "/demo/habesha-kemis.jpg",
    ],
    rentalTerms: {
      dailyRate: 300,
      weeklyRate: 1500,
      deposit: 1200,
      lateFeePerDay: 150,
      cleaningFee: 150,
      minDays: 1,
      maxDays: 14,
      bufferDays: 1,
      bookingMode: "instant",
      cancellationPolicy: "flexible",
    },
    variants: [
      {
        size: "Standard Netela (160x280cm)",
        color: "White / Indigo Telet",
        sku: "NT-IND-STD",
        stock: 10,
        salePrice: 2400,
        rentalPricePerDay: 300,
      },
      {
        size: "Double-Layer Gabi (180x290cm)",
        color: "Natural Cream / Ochre",
        sku: "GB-OCH-DBL",
        stock: 6,
        salePrice: 4100,
        rentalPricePerDay: 450,
      },
      {
        size: "Extra-Wide Gabi (200x310cm)",
        color: "White / Sabawyan Stripes",
        sku: "GB-SBW-XW",
        stock: 5,
        salePrice: 4600,
        rentalPricePerDay: 500,
      },
    ],
    tags: ["netela", "gabi", "shamma", "cotton", "shawl"],
  },
  {
    title: "Bridal Tilf Kemis & Melsi Couple Set",
    titleAm: "የሙሽራ ጥልፍ ቀሚስ እና የመልስ ስብስብ",
    categorySlug: "tilf-wedding-wear",
    sellerUsername: "addis_royal_bridal",
    mode: "both",
    customDesignEligible: true,
    price: 23500,
    discountPrice: 22500,
    quantity: 5,
    cultures: ["Tigray", "Amhara"],
    regions: ["Addis Ababa", "Tigray"],
    occasions: ["Wedding"],
    genderAgeGroup: "women",
    material: "Fine hand-loomed menen cotton with dense silk & gold tilf",
    condition: "new",
    isFeatured: true,
    description: "Heirloom-grade bridal tilf gown with matching men's shirt trim and bridal netela. Available for ready-to-wear purchase, wedding rental, or custom couture tailoring.",
    story: "Intricate cross-and-diamond tilf embroidery inspired by northern Ethiopian ceremonial dress.",
    images: [
      "/demo/bridal-tilf.jpg",
      "/demo/royal-kaba.jpg",
    ],
    rentalTerms: {
      dailyRate: 2800,
      weeklyRate: 12000,
      deposit: 10000,
      lateFeePerDay: 900,
      cleaningFee: 800,
      minDays: 2,
      maxDays: 7,
      bufferDays: 3,
      bookingMode: "request",
      cancellationPolicy: "strict",
      rentToBuyEnabled: true,
      rentToBuyCreditPercent: 40,
    },
    variants: [
      {
        size: "S / 48",
        color: "Cream / Gold Tilf",
        sku: "TLF-GLD-S",
        stock: 2,
        salePrice: 22500,
        rentalPricePerDay: 2800,
        measurements: { chest: 88, waist: 70, hips: 96, length: 145, unit: "cm" },
      },
      {
        size: "M / 50",
        color: "Cream / Gold Tilf",
        sku: "TLF-GLD-M",
        stock: 2,
        salePrice: 23500,
        rentalPricePerDay: 2950,
        measurements: { chest: 94, waist: 76, hips: 102, length: 147, unit: "cm" },
      },
      {
        size: "M / 50",
        color: "White / Sapphire Indigo",
        sku: "TLF-SAP-M",
        stock: 1,
        salePrice: 24900,
        rentalPricePerDay: 3100,
        measurements: { chest: 94, waist: 76, hips: 102, length: 147, unit: "cm" },
      },
    ],
    tags: ["bridal", "melsi", "tilf", "wedding"],
  },
  {
    title: "Oromia Irreecha Embroidered Wandaboo Attire",
    titleAm: "የኦሮሞ የኢሬቻ ባህላዊ ልብስ",
    categorySlug: "regional-attire",
    sellerUsername: "shiro_meda_looms",
    mode: "both",
    customDesignEligible: true,
    price: 7100,
    quantity: 12,
    cultures: ["Oromo"],
    regions: ["Oromia", "Addis Ababa"],
    occasions: ["Irreecha", "Wedding", "Meskel"],
    genderAgeGroup: "women",
    material: "Woven Ethiopian cotton with traditional Oromo geometric trim",
    condition: "new",
    description: "Traditional Oromo celebration dress crafted for Irreecha and cultural gatherings, offered in classic white or ceremonial black cotton with woven belts.",
    story: "Made in collaboration with weavers from Wollega and Jimma motifs.",
    images: [
      "/demo/oromo-irreecha.jpg",
    ],
    rentalTerms: {
      dailyRate: 800,
      weeklyRate: 3900,
      deposit: 2500,
      lateFeePerDay: 300,
      cleaningFee: 250,
      minDays: 1,
      maxDays: 10,
      bufferDays: 2,
      bookingMode: "instant",
      cancellationPolicy: "moderate",
    },
    variants: [
      {
        size: "S",
        color: "Black / Red-Green-White Trim",
        sku: "ORM-IRR-S",
        stock: 4,
        salePrice: 6800,
        rentalPricePerDay: 750,
        measurements: { chest: 88, waist: 72, length: 138, unit: "cm" },
      },
      {
        size: "M",
        color: "White / Woven Heritage Trim",
        sku: "ORM-IRR-M",
        stock: 5,
        salePrice: 7100,
        rentalPricePerDay: 800,
        measurements: { chest: 94, waist: 78, length: 142, unit: "cm" },
      },
      {
        size: "L",
        color: "White / Gold & Crimson Trim",
        sku: "ORM-IRR-L",
        stock: 3,
        salePrice: 7600,
        rentalPricePerDay: 850,
        measurements: { chest: 102, waist: 86, length: 145, unit: "cm" },
      },
    ],
    tags: ["oromo", "irreecha", "wandaboo", "regional"],
  },
  {
    title: "Artisan Gojjam Masinko Bowed Fiddle",
    titleAm: "በእጅ የተሰራ የጎጃም ማሲንቆ",
    categorySlug: "masinko",
    sellerUsername: "lalibela_artisan_guild",
    mode: "sale",
    customDesignEligible: false,
    price: 5400,
    quantity: 9,
    cultures: ["Amhara"],
    regions: ["Amhara", "Addis Ababa"],
    occasions: ["Genna", "Wedding", "Photoshoot"],
    genderAgeGroup: "unisex",
    material: "Seasoned juniper & walnut wood, goat parchment, horsehair string",
    condition: "new",
    isFeatured: true,
    description: "Stage-ready single-string Ethiopian masinko crafted by azmari instrument makers, complete with curved horsehair bow and resin.",
    story: "Resonator diamond box is hand-joined and stretched with cured parchment for rich tonal warmth.",
    images: [
      "/demo/masinko-fiddle.jpg",
    ],
    variants: [
      {
        size: "Standard 65cm",
        color: "Walnut / Goat Parchment",
        sku: "MSK-WAL-65",
        stock: 4,
        salePrice: 5400,
      },
      {
        size: "Concert Carved 72cm",
        color: "Aged Juniper / Horsehair Bow",
        sku: "MSK-JNP-72",
        stock: 2,
        salePrice: 7900,
      },
      {
        size: "Compact Travel 55cm",
        color: "Natural Acacia",
        sku: "MSK-ACA-55",
        stock: 3,
        salePrice: 4600,
      },
    ],
    tags: ["masinko", "instrument", "azmari", "fiddle"],
  },
  {
    title: "Complete Ethiopian Coffee Ceremony Rekebot & Jebena Set",
    titleAm: "ሙሉ የቡና ሥነ-ሥርዓት ረከቦት እና ጀበና",
    categorySlug: "rekebot",
    sellerUsername: "lalibela_artisan_guild",
    mode: "both",
    customDesignEligible: false,
    price: 4800,
    quantity: 8,
    cultures: ["Gurage", "Oromo", "Amhara"],
    regions: ["Central Ethiopia", "Addis Ababa"],
    occasions: ["Coffee Ceremony", "Enkutatash", "Meskel"],
    genderAgeGroup: "unisex",
    material: "Hand-carved olivewood rekebot, black burnished clay jebena, porcelain sini",
    condition: "new",
    description: "Full buna ceremony ensemble with collapsible carved rekebot tray, seasoned clay jebena, sini cups, and incense burner (etanchib).",
    story: "Black clay jebenas are kiln-fired and burnished by women potters outside Addis Ababa.",
    images: [
      "/demo/coffee-jebena.jpg",
      "/demo/harari-mesob.jpg",
    ],
    rentalTerms: {
      dailyRate: 550,
      weeklyRate: 2600,
      deposit: 2000,
      lateFeePerDay: 200,
      cleaningFee: 200,
      minDays: 1,
      maxDays: 7,
      bufferDays: 1,
      bookingMode: "instant",
      cancellationPolicy: "flexible",
    },
    variants: [
      {
        size: "6-Cup Classic Set",
        color: "Carved Olivewood / Black Clay",
        sku: "COF-6-OLV",
        stock: 5,
        salePrice: 4800,
        rentalPricePerDay: 550,
      },
      {
        size: "12-Cup Banquet Set",
        color: "Brass Inlay Wood / Gold Rim Sini",
        sku: "COF-12-BRS",
        stock: 3,
        salePrice: 8200,
        rentalPricePerDay: 900,
      },
    ],
    tags: ["jebena", "rekebot", "sini", "coffee ceremony", "buna"],
  },
  {
    title: "Lalibela Filigree Silver Cross Pendant",
    titleAm: "የላሊበላ ብር መስቀል",
    categorySlug: "crosses",
    sellerUsername: "lalibela_artisan_guild",
    mode: "sale",
    customDesignEligible: false,
    restricted: true,
    heritageExportBlocked: true,
    price: 6500,
    quantity: 5,
    cultures: ["Amhara", "Tigray"],
    regions: ["Amhara"],
    occasions: ["Timket", "Church", "Genna"],
    genderAgeGroup: "unisex",
    material: "Lost-wax cast 925 silver & traditional brass alloy",
    condition: "new",
    description: "Authentic Lalibela-style filigree cross pendant cast using traditional beeswax lost-wax molds. Local Ethiopia delivery/pickup only under cultural heritage rules.",
    story: "Inspired by 12th-century Lalibela processional cross geometry, hand-finished by guild silversmiths.",
    authenticityStatement: "Contemporary artisan replica signed by guild master Yohannes Tadesse; not a historical antique.",
    images: [
      "/demo/lalibela-cross.jpg",
    ],
    variants: [
      {
        size: "Medium (4.5cm)",
        color: "Hand-Forged 925 Silver",
        sku: "CRS-LAL-M",
        stock: 3,
        salePrice: 6500,
      },
      {
        size: "Ceremonial Large (7cm)",
        color: "Aged Brass & Silver",
        sku: "CRS-LAL-L",
        stock: 2,
        salePrice: 9200,
      },
    ],
    tags: ["cross", "lalibela", "silver", "heritage"],
  },
  {
    title: "Handwoven Indigo & Straw Mesob Dining Basket",
    titleAm: "በእጅ የተሰራ መሶብ",
    categorySlug: "mesob",
    sellerUsername: "lalibela_artisan_guild",
    mode: "sale",
    customDesignEligible: true,
    price: 5200,
    quantity: 6,
    cultures: ["Harari", "Oromo"],
    regions: ["Harari", "Oromia"],
    occasions: ["Meskel", "Wedding", "Coffee Ceremony"],
    genderAgeGroup: "unisex",
    material: "Dyed akirma grass coiled with natural palm fiber",
    condition: "new",
    description: "Tightly coiled dining mesob with fitted conical lid, finished in natural cotton straw and indigo/ochre bands.",
    story: "Each mesob takes two to three weeks of tight coil weaving by master basket makers in Harar.",
    images: [
      "/demo/harari-mesob.jpg",
    ],
    variants: [
      {
        size: "Family (65cm diameter)",
        color: "Indigo & Natural Straw",
        sku: "MSB-65-IND",
        stock: 4,
        salePrice: 5200,
      },
      {
        size: "Banquet (85cm diameter)",
        color: "Ochre, Crimson & Indigo",
        sku: "MSB-85-OCH",
        stock: 2,
        salePrice: 7800,
      },
    ],
    tags: ["mesob", "basket", "harari", "dining"],
  },
];

const DEMO_COLLECTIONS = [
  {
    slug: "timket-celebration",
    title: { en: "Timket & Holiday Cotton", am: "የጥምቀት እና የበዓል ልብሶች" },
    description: {
      en: "Freshly loomed Habesha kemis, netela, gabi, and ceremonial crosses for holiday gatherings.",
      am: "ለጥምቀት እና ለበዓላት የተዘጋጁ ሐበሻ ቀሚሶች እና ነጠላዎች።",
    },
    bannerImage: "/demo/habesha-kemis.jpg",
    occasionSlug: "timket",
    order: 1,
    listingTitles: [
      "Habesha Kemis with Indigo Telet Border",
      "Hand-Loomed Netela & Heavy Gabi Shamma",
      "Lalibela Filigree Silver Cross Pendant",
    ],
  },
  {
    slug: "bridal-and-melsi",
    title: { en: "Bridal, Melsi & Kaba Rentals", am: "የሰርግ፣ የመልስ እና የካባ ስብስብ" },
    description: {
      en: "Buy, rent, or commission custom tilf bridal gowns and velvet kaba cloaks.",
      am: "የሰርግ ጥልፍ ልብሶችን ይግዙ፣ ይከራዩ ወይም ያሰሩ።",
    },
    bannerImage: "/demo/bridal-tilf.jpg",
    occasionSlug: "wedding",
    order: 2,
    listingTitles: [
      "Bridal Tilf Kemis & Melsi Couple Set",
      "Royal Ceremonial Kaba & Men's Jebba Suit",
      "Oromia Irreecha Embroidered Wandaboo Attire",
    ],
  },
  {
    slug: "coffee-and-music",
    title: { en: "Coffee Ceremony & Artisan Crafts", am: "የቡና ሥነ-ሥርዓት እና የእደ-ጥበብ ውጤቶች" },
    description: {
      en: "Clay jebena sets, carved rekebots, woven mesobs, and hand-built musical instruments.",
      am: "ጀበና፣ ረከቦት፣ መሶብ እና ባህላዊ የሙዚቃ መሳሪያዎች።",
    },
    bannerImage: "/demo/coffee-jebena.jpg",
    occasionSlug: "coffee-ceremony",
    order: 3,
    listingTitles: [
      "Complete Ethiopian Coffee Ceremony Rekebot & Jebena Set",
      "Artisan Gojjam Masinko Bowed Fiddle",
      "Handwoven Indigo & Straw Mesob Dining Basket",
    ],
  },
];

export const seedDemoCatalogData = async ({ forceUpsert = false } = {}) => {
  // Always ensure demo admin, buyer, and verified sellers exist
  for (const acct of DEMO_SYSTEM_ACCOUNTS) {
    const existingAcct = await User.findOne({
      $or: [{ username: acct.username }, { email: acct.email }],
    });
    if (!existingAcct) {
      await User.create(acct);
    }
  }

  const existingProducts = await Product.countDocuments();
  if (!forceUpsert && existingProducts > 0) {
    return { skipped: true, existingProducts };
  }

  // 1. Ensure verified sellers exist with valid passwords
  const sellerMap = new Map();
  for (const s of DEMO_SELLERS) {
    let user = await User.findOne({ username: s.username }).select("+password");
    if (!user) {
      user = await User.create(s);
    } else if (!user.password || forceUpsert) {
      user.password = s.password;
      user.emailVerified = true;
      user.phoneVerified = true;
      await user.save();
    }
    sellerMap.set(s.username, user);
  }

  // 2. Load categories by slug
  const categories = await Category.find({}).lean();
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));

  // 3. Upsert demo products with multi-variant arrays
  const productMap = new Map();
  let createdCount = 0;
  let updatedCount = 0;

  for (const item of DEMO_PRODUCTS) {
    const seller = sellerMap.get(item.sellerUsername);
    const cat = catBySlug.get(item.categorySlug);
    const { categorySlug, sellerUsername, ...fields } = item;
    const totalStock = (fields.variants || []).reduce((acc, v) => acc + (v.stock || 0), 0);

    const payload = {
      ...fields,
      seller: seller._id,
      categoryId: cat?._id || null,
      category: cat?.name?.en || "Traditional Clothing",
      quantity: totalStock || fields.quantity || 1,
      moderationStatus: "approved",
      isActive: true,
    };

    const existing = await Product.findOne({ title: item.title, seller: seller._id });
    if (existing) {
      Object.assign(existing, payload);
      await existing.save();
      productMap.set(item.title, existing);
      updatedCount++;
    } else {
      const created = await Product.create(payload);
      productMap.set(item.title, created);
      createdCount++;
    }
  }

  // 4. Upsert curated collections
  for (const col of DEMO_COLLECTIONS) {
    const listingIds = col.listingTitles
      .map((t) => productMap.get(t)?._id)
      .filter(Boolean);
    const existingCol = await Collection.findOne({ slug: col.slug });
    if (existingCol) {
      existingCol.title = col.title;
      existingCol.description = col.description;
      existingCol.bannerImage = col.bannerImage;
      existingCol.occasionSlug = col.occasionSlug;
      existingCol.order = col.order;
      existingCol.listings = listingIds;
      existingCol.isActive = true;
      await existingCol.save();
    } else {
      await Collection.create({
        slug: col.slug,
        title: col.title,
        description: col.description,
        bannerImage: col.bannerImage,
        occasionSlug: col.occasionSlug,
        order: col.order,
        listings: listingIds,
        isActive: true,
      });
    }
  }

  logger.info(
    `Demo products seeded: ${createdCount} created, ${updatedCount} updated across ${DEMO_SELLERS.length} sellers`,
  );
  return { createdCount, updatedCount, collectionsCount: DEMO_COLLECTIONS.length };
};
