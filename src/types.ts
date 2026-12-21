export type PageRoute =
  | 'home'
  | 'about'
  | 'menu'
  | 'tasting-menu'
  | 'reserve'
  | 'gallery'
  | 'contact'
  | 'admin';

export type MenuCategory =
  | 'All'
  | 'Small Plates'
  | 'From the Hearth'
  | 'Mains'
  | 'Breads & Sides'
  | 'Desserts'
  | 'Elixirs & Cocktails';

export type DietaryTag = 'Veg' | 'Non-Veg' | 'Vegan' | 'Signature';

export type SpiceLevel = 'None' | 'Mild' | 'Medium' | 'Bold';

export interface Dish {
  id: string;
  name: string;
  category: Exclude<MenuCategory, 'All'>;
  price: number;
  dietary: DietaryTag[];
  primaryDiet: 'Veg' | 'Non-Veg' | 'Vegan';
  image: string;
  imagePosition?: string;
  shortNote: string;
  story: string;
  tastingNotes: string;
  ingredients: string[];
  spiceLevel: SpiceLevel;
  allergens: string[];
  pairing: string;
  ordersThisMonth: number;
}

export interface TastingCourse {
  number: string;
  title: string;
  subtitle: string;
  description: string;
  winePairing: string;
  elixirPairing: string;
  image: string;
  imagePosition?: string;
  allergens: string[];
}

export type DiningViewName =
  | 'The Main Open Hearth'
  | 'The Starlight Terrace'
  | 'The Glass Conservatory'
  | 'The Private Wine Vault'
  | 'The Salon Alcoves'
  | "The Chef's Library Table";

export type SeatingPreference =
  | DiningViewName
  | 'Main Dining Room'
  | 'Open Hearth Counter'
  | 'Private Emerald Lounge'
  | 'Terrace';

export interface ChefProfile {
  id: string;
  monogram: string;
  name: string;
  role: string;
  discipline: string;
  tenure: string;
  portrait: string;
  portraitPosition?: string;
  shortBio: string;
  fullStory: string;
  philosophy: string;
  signatureDish: string;
  awards: string[];
  quote: string;
}

export interface DiningViewPhoto {
  id: string;
  title: string;
  angle: string;
  caption: string;
  image: string;
  imagePosition?: string;
  filterStyle?: string;
  photographerNote: string;
}

export interface DiningView {
  id: string;
  name: DiningViewName;
  shortTab: string;
  accentLabel: string;
  moodTag: string;
  teaser: string;
  tagline: string;
  description: string;
  lighting: string;
  acoustics: string;
  seatingLayout: string;
  capacity: string;
  atmosphere: string;
  bestTime: string;
  idealFor: string;
  estimatedPerGuest: number;
  cardImage: string;
  photos: DiningViewPhoto[];
}

export interface Reservation {
  id: string;
  reference: string;
  guestName: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  partySize: number;
  seating: SeatingPreference;
  occasion: string;
  status: 'Confirmed' | 'Pending' | 'Seated' | 'Completed';
  createdAt: string;
  isLiveBooking?: boolean;
  estimatedSpend: number;
}

export type GalleryCategory = 'All' | 'Interiors' | 'Plating Artistry' | 'Open Hearth' | 'Drinks';

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  caption: string;
  image: string;
  imagePosition?: string;
  filterStyle?: string;
  aspectClass: string;
  photographerNote: string;
  viewName?: DiningViewName;
}

export interface TableNode {
  id: string;
  label: string;
  zone: SeatingPreference;
  seats: number;
  status: 'Available' | 'Occupied' | 'Reserved';
  guestOrNote: string;
  timeInfo: string;
}

export type RevenuePeriod = '7D' | '30D' | '12M';
