export interface DemoMenuVariant {
  id: string;
  name: string;
  price: number;
  isAvailable: boolean;
  isSoldOut: boolean;
}

export interface DemoMenuCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  itemCountLabel: string;
}

export interface DemoMenuItem {
  id: string;
  categorySlug: string;
  categoryName: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  basePrice: number;
  isAvailable: boolean;
  isSoldOut: boolean;
  isFeatured?: boolean;
  variants: DemoMenuVariant[];
}

export interface DemoTestimonial {
  id: string;
  author: string;
  roleLabel: string;
  quote: string;
  rating: number;
}

export interface DemoGalleryItem {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
}

export const DEMO_RESTAURANT_INFO = {
  name: "DineDesk Bistro",
  tagline: "Modern Kitchen, Effortless Table Ordering",
  addressPlaceholder: "[Street Address Placeholder, City, Bangladesh]",
  phonePlaceholder: "+880 1XXX-XXXXXX (Placeholder)",
  emailPlaceholder: "contact@dinedesk-placeholder.example",
  openingHours: [
    { day: "Sunday – Thursday", hours: "11:00 AM – 10:30 PM" },
    { day: "Friday – Saturday", hours: "12:00 PM – 11:30 PM" },
  ],
} as const;

export const DEMO_CATEGORIES: DemoMenuCategory[] = [
  {
    id: "cat-starters",
    name: "Starters & Small Plates",
    slug: "starters",
    description: "Crisp appetizers and warm starters prepared fresh to order.",
    itemCountLabel: "3 Demo Items",
  },
  {
    id: "cat-mains",
    name: "Signature Mains",
    slug: "mains",
    description: "Hearty rice bowls, house curries, and chef-crafted platters.",
    itemCountLabel: "3 Demo Items",
  },
  {
    id: "cat-grills",
    name: "Charcoal Grills",
    slug: "grills",
    description: "Flame-seared skewers, steaks, and smoky house marinades.",
    itemCountLabel: "2 Demo Items",
  },
  {
    id: "cat-beverages",
    name: "Drinks & Desserts",
    slug: "drinks-desserts",
    description: "Freshly brewed coolers, lassi, and house-made sweet finishes.",
    itemCountLabel: "2 Demo Items",
  },
];

export const DEMO_MENU_ITEMS: DemoMenuItem[] = [
  {
    id: "item-1",
    categorySlug: "starters",
    categoryName: "Starters & Small Plates",
    name: "Crispy Chicken Wontons",
    slug: "crispy-chicken-wontons",
    description:
      "Golden fried dumplings filled with spiced minced chicken, served with house chili-garlic dip.",
    imageUrl: "/images/dish-placeholder.svg",
    basePrice: 280,
    isAvailable: true,
    isSoldOut: false,
    isFeatured: true,
    variants: [
      { id: "v-1a", name: "6 Pieces", price: 280, isAvailable: true, isSoldOut: false },
      { id: "v-1b", name: "12 Pieces", price: 520, isAvailable: true, isSoldOut: false },
    ],
  },
  {
    id: "item-2",
    categorySlug: "starters",
    categoryName: "Starters & Small Plates",
    name: "Garlic Butter Naan Basket",
    slug: "garlic-butter-naan-basket",
    description:
      "Tandoor-baked flatbread brushed with roasted garlic butter and fresh coriander.",
    imageUrl: "/images/dish-placeholder.svg",
    basePrice: 160,
    isAvailable: true,
    isSoldOut: false,
    variants: [
      { id: "v-2a", name: "Single", price: 160, isAvailable: true, isSoldOut: false },
      { id: "v-2b", name: "Double", price: 300, isAvailable: true, isSoldOut: false },
    ],
  },
  {
    id: "item-3",
    categorySlug: "starters",
    categoryName: "Starters & Small Plates",
    name: "Smoked Lentil Soup",
    slug: "smoked-lentil-soup",
    description:
      "Slow-simmered red lentils finished with cumin tempering and toasted croutons.",
    imageUrl: "/images/dish-placeholder.svg",
    basePrice: 220,
    isAvailable: true,
    isSoldOut: true,
    variants: [],
  },
  {
    id: "item-4",
    categorySlug: "mains",
    categoryName: "Signature Mains",
    name: "House Kacchi Biryani",
    slug: "house-kacchi-biryani",
    description:
      "Aromatic chinigura rice layered with tender marinated mutton, saffron, and caramelized onions.",
    imageUrl: "/images/dish-placeholder.svg",
    basePrice: 540,
    isAvailable: true,
    isSoldOut: false,
    isFeatured: true,
    variants: [
      { id: "v-4a", name: "Regular", price: 540, isAvailable: true, isSoldOut: false },
      { id: "v-4b", name: "Large Platter", price: 890, isAvailable: true, isSoldOut: false },
    ],
  },
  {
    id: "item-5",
    categorySlug: "mains",
    categoryName: "Signature Mains",
    name: "Butter Chicken Bowl",
    slug: "butter-chicken-bowl",
    description:
      "Char-grilled chicken simmered in velvety tomato-cashew gravy, paired with jeera rice.",
    imageUrl: "/images/dish-placeholder.svg",
    basePrice: 460,
    isAvailable: true,
    isSoldOut: false,
    isFeatured: true,
    variants: [
      { id: "v-5a", name: "Regular", price: 460, isAvailable: true, isSoldOut: false },
      { id: "v-5b", name: "Extra Protein", price: 590, isAvailable: true, isSoldOut: false },
    ],
  },
  {
    id: "item-6",
    categorySlug: "mains",
    categoryName: "Signature Mains",
    name: "Roasted Vegetable Rice Bowl",
    slug: "roasted-vegetable-rice-bowl",
    description:
      "Herb-roasted seasonal vegetables, spiced chickpeas, and toasted sesame dressing.",
    imageUrl: "/images/dish-placeholder.svg",
    basePrice: 360,
    isAvailable: true,
    isSoldOut: false,
    variants: [],
  },
  {
    id: "item-7",
    categorySlug: "grills",
    categoryName: "Charcoal Grills",
    name: "Peri-Peri Charcoal Half Chicken",
    slug: "peri-peri-charcoal-chicken",
    description:
      "Flame-grilled chicken marinated in citrus-chili herbs, served with sautéed greens.",
    imageUrl: "/images/dish-placeholder.svg",
    basePrice: 520,
    isAvailable: true,
    isSoldOut: false,
    isFeatured: true,
    variants: [
      { id: "v-7a", name: "Mild", price: 520, isAvailable: true, isSoldOut: false },
      { id: "v-7b", name: "Fiery", price: 520, isAvailable: true, isSoldOut: false },
    ],
  },
  {
    id: "item-8",
    categorySlug: "grills",
    categoryName: "Charcoal Grills",
    name: "Beef Seekh Kebab Platter",
    slug: "beef-seekh-kebab-platter",
    description:
      "Hand-minced spiced beef skewers grilled over charcoal with mint chutney.",
    imageUrl: "/images/dish-placeholder.svg",
    basePrice: 490,
    isAvailable: true,
    isSoldOut: false,
    variants: [],
  },
  {
    id: "item-9",
    categorySlug: "drinks-desserts",
    categoryName: "Drinks & Desserts",
    name: "Mint & Green Mango Cooler",
    slug: "mint-green-mango-cooler",
    description:
      "Chilled seasonal green mango cooler muddled with garden mint and black salt.",
    imageUrl: "/images/dish-placeholder.svg",
    basePrice: 170,
    isAvailable: true,
    isSoldOut: false,
    variants: [
      { id: "v-9a", name: "Regular (300ml)", price: 170, isAvailable: true, isSoldOut: false },
      { id: "v-9b", name: "Large (500ml)", price: 240, isAvailable: true, isSoldOut: false },
    ],
  },
  {
    id: "item-10",
    categorySlug: "drinks-desserts",
    categoryName: "Drinks & Desserts",
    name: "Caramel Custard Pudding",
    slug: "caramel-custard-pudding",
    description:
      "Silky baked vanilla custard glazed with amber caramel.",
    imageUrl: "/images/dish-placeholder.svg",
    basePrice: 210,
    isAvailable: true,
    isSoldOut: false,
    variants: [],
  },
];

export const DEMO_GALLERY_ITEMS: DemoGalleryItem[] = [
  {
    id: "gal-1",
    title: "Warm Dining Room",
    caption: "Placeholder visual representing table seating and evening lighting.",
    imageUrl: "/images/ambience-placeholder.svg",
  },
  {
    id: "gal-2",
    title: "Chef Plating Counter",
    caption: "Placeholder visual representing freshly plated mains.",
    imageUrl: "/images/dish-placeholder.svg",
  },
  {
    id: "gal-3",
    title: "Shared Kiosk Station",
    caption: "Placeholder visual representing quick self-service ordering.",
    imageUrl: "/images/hero-dining.svg",
  },
  {
    id: "gal-4",
    title: "Signature Table Spread",
    caption: "Placeholder visual representing starters, grills, and drinks.",
    imageUrl: "/images/ambience-placeholder.svg",
  },
];

export const DEMO_TESTIMONIALS: DemoTestimonial[] = [
  {
    id: "test-1",
    author: "Demo Guest A",
    roleLabel: "Demo Content • Dine-in Guest",
    quote:
      "Ordering from the table kiosk was effortless, and watching our order move to ready made lunch super smooth.",
    rating: 5,
  },
  {
    id: "test-2",
    author: "Demo Guest B",
    roleLabel: "Demo Content • Weekend Dinner",
    quote:
      "Warm atmosphere, clear BDT pricing on every variant, and attentive counter service.",
    rating: 5,
  },
  {
    id: "test-3",
    author: "Demo Guest C",
    roleLabel: "Demo Content • Family Table",
    quote:
      "Easy menu filtering and fast kitchen turnaround without needing to create an account.",
    rating: 5,
  },
];
