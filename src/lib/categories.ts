// src/lib/categories.ts
// Complete Official Nepal Driving License Vehicle Categories Breakdown (DOTM Nepal)

export type VehicleIconKey =
  | 'bike'
  | 'scooter'
  | 'car'
  | 'auto'
  | 'erickshaw'
  | 'tiller'
  | 'tractor'
  | 'bus'
  | 'truck'
  | 'rollerDozer'
  | 'dozer'
  | 'roller'
  | 'craneFireLoader'
  | 'crane'
  | 'firetruck'
  | 'loader'
  | 'heavyCombo'
  | 'excavator'
  | 'backhoe'
  | 'grader'
  | 'forklift'
  | 'gear'

export interface VehicleCategory {
  code: string
  nameEn: string
  nameNe: string
  vehiclesEn: string
  vehiclesNe: string
  minAge: number
  color: string
  icon: VehicleIconKey
}

export const VEHICLE_CATEGORIES: Record<string, VehicleCategory> = {
  A: {
    code: 'A',
    nameEn: 'Motorcycle, Scooter, Moped',
    nameNe: 'मोटरसाइकल, स्कुटर, मोपेड',
    vehiclesEn: 'Motorcycle, scooter, moped (geared & gearless)',
    vehiclesNe: 'गियर वा बिना गियरका दुई पाङ्ग्रे सवारी',
    minAge: 16,
    color: '#EF4444',
    icon: 'bike',
  },
  K: {
    code: 'K',
    nameEn: 'Scooter, Moped (Gearless)',
    nameNe: 'स्कुटर, मोपेड (गियर नभएको)',
    vehiclesEn: 'Scooter, moped (gearless / small-class only)',
    vehiclesNe: 'गियर नभएको स्कुटर वा सानो मोपेड मात्र',
    minAge: 16,
    color: '#F97316',
    icon: 'scooter',
  },
  B: {
    code: 'B',
    nameEn: 'Car, Jeep, Delivery Van',
    nameNe: 'कार, जीप, डेलिभरी भ्यान',
    vehiclesEn: 'Car, jeep, delivery van (light private 4-wheeler)',
    vehiclesNe: '४ पाङ्ग्रे साना निजी सवारी साधन',
    minAge: 18,
    color: '#3B82F6',
    icon: 'car',
  },
  C: {
    code: 'C',
    nameEn: 'Tempo, Auto-Rickshaw',
    nameNe: 'टेम्पो, अटो रिक्सा',
    vehiclesEn: 'Three-wheelers (Tempo, Auto-Rickshaw)',
    vehiclesNe: 'तीन पाङ्ग्रे सवारी (टेम्पो, अटो रिक्सा)',
    minAge: 21,
    color: '#10B981',
    icon: 'auto',
  },
  C1: {
    code: 'C1',
    nameEn: 'E-Rickshaw (Electric)',
    nameNe: 'इ-रिक्सा (विद्युतीय)',
    vehiclesEn: 'E-rickshaw (electric three-wheeler)',
    vehiclesNe: 'विद्युतीय तीन पाङ्ग्रे सफारी / इ-रिक्सा',
    minAge: 21,
    color: '#06B6D4',
    icon: 'erickshaw',
  },
  D: {
    code: 'D',
    nameEn: 'Power Tiller',
    nameNe: 'पावर टिलर',
    vehiclesEn: 'Agricultural power tiller',
    vehiclesNe: 'कृषि प्रयोजनको पावर टिलर',
    minAge: 21,
    color: '#84CC16',
    icon: 'tiller',
  },
  E: {
    code: 'E',
    nameEn: 'Tractor',
    nameNe: 'ट्र्याक्टर',
    vehiclesEn: 'Agricultural / Industrial tractor',
    vehiclesNe: 'कृषि तथा औद्योगिक ट्र्याक्टर',
    minAge: 21,
    color: '#22C55E',
    icon: 'tractor',
  },
  F: {
    code: 'F',
    nameEn: 'Minibus, Mini Truck',
    nameNe: 'मिनीबस, मिनी ट्रक',
    vehiclesEn: 'Medium commercial passenger & cargo vehicles',
    vehiclesNe: 'मध्यम व्यावसायिक सवारी साधन (मिनीबस/मिनीट्रक)',
    minAge: 21,
    color: '#8B5CF6',
    icon: 'bus',
  },
  G: {
    code: 'G',
    nameEn: 'Truck, Bus, Lorry',
    nameNe: 'ट्रक, बस, लरी',
    vehiclesEn: 'Truck, bus, lorry (heavy vehicles)',
    vehiclesNe: 'ठूला सार्वजनिक तथा मालवाहक सवारी',
    minAge: 21,
    color: '#6366F1',
    icon: 'truck',
  },
  H: {
    code: 'H',
    nameEn: 'Road Roller, Dozer (Combined)',
    nameNe: 'रोड रोलर, डोजर (संयुक्त)',
    vehiclesEn: 'Road roller & bulldozer combined class',
    vehiclesNe: 'रोड रोलर र डोजर संयुक्त वर्ग',
    minAge: 21,
    color: '#EAB308',
    icon: 'rollerDozer',
  },
  H1: {
    code: 'H1',
    nameEn: 'Dozer (Bulldozer)',
    nameNe: 'डोजर (बुलडोजर)',
    vehiclesEn: 'Tracked bulldozer earthmoving equipment',
    vehiclesNe: 'माटो सम्याउने डोजर / बुलडोजर',
    minAge: 21,
    color: '#F59E0B',
    icon: 'dozer',
  },
  H2: {
    code: 'H2',
    nameEn: 'Road Roller',
    nameNe: 'रोड रोलर',
    vehiclesEn: 'Road roller compaction machinery',
    vehiclesNe: 'सडक पेल्ने रोड रोलर मेसिन',
    minAge: 21,
    color: '#D97706',
    icon: 'roller',
  },
  I: {
    code: 'I',
    nameEn: 'Crane, Fire Brigade, Loader (Combined)',
    nameNe: 'क्रेन, दमकल, लोडर (संयुक्त)',
    vehiclesEn: 'Crane, fire brigade & loader combined class',
    vehiclesNe: 'क्रेन, दमकल र लोडर संयुक्त वर्ग',
    minAge: 21,
    color: '#EC4899',
    icon: 'craneFireLoader',
  },
  I1: {
    code: 'I1',
    nameEn: 'Crane',
    nameNe: 'क्रेन',
    vehiclesEn: 'Mobile & heavy lifting crane',
    vehiclesNe: 'भार उठाउने क्रेन मेसिन',
    minAge: 21,
    color: '#F43F5E',
    icon: 'crane',
  },
  I2: {
    code: 'I2',
    nameEn: 'Fire Brigade (Fire Truck)',
    nameNe: 'दमकल (अग्नि नियन्त्रक गाडी)',
    vehiclesEn: 'Emergency fire brigade / fire engine',
    vehiclesNe: 'आपतकालीन अग्नि नियन्त्रक दमकल',
    minAge: 21,
    color: '#DC2626',
    icon: 'firetruck',
  },
  I3: {
    code: 'I3',
    nameEn: 'Loader',
    nameNe: 'लोडर',
    vehiclesEn: 'Front-end wheel loader machinery',
    vehiclesNe: 'सामग्री लोड गर्ने लोडर मेसिन',
    minAge: 21,
    color: '#FB923C',
    icon: 'loader',
  },
  J: {
    code: 'J',
    nameEn: 'Excavator, Backhoe, Grader, Forklift (Combined)',
    nameNe: 'एस्काभेटर, ब्याकहो, ग्रेडर, फोर्कलिफ्ट (संयुक्त)',
    vehiclesEn: 'Excavator, backhoe, grader & forklift combined',
    vehiclesNe: 'एस्काभेटर, ब्याकहो, ग्रेडर र फोर्कलिफ्ट संयुक्त',
    minAge: 21,
    color: '#14B8A6',
    icon: 'heavyCombo',
  },
  J1: {
    code: 'J1',
    nameEn: 'Excavator',
    nameNe: 'एस्काभेटर',
    vehiclesEn: 'Hydraulic crawler excavator',
    vehiclesNe: 'खन्ने तथा निर्माण कार्यको एस्काभेटर',
    minAge: 21,
    color: '#0D9488',
    icon: 'excavator',
  },
  J2: {
    code: 'J2',
    nameEn: 'Backhoe Loader',
    nameNe: 'ब्याकहो लोडर (जेसीबी)',
    vehiclesEn: 'Dual-end backhoe loader',
    vehiclesNe: 'अगाडि लोडर र पछाडि खन्ने ब्याकहो लोडर',
    minAge: 21,
    color: '#0EA5E9',
    icon: 'backhoe',
  },
  J3: {
    code: 'J3',
    nameEn: 'Grader',
    nameNe: 'ग्रेडर',
    vehiclesEn: 'Motor grader for road leveling',
    vehiclesNe: 'सडक सम्याउने मोटर ग्रेडर',
    minAge: 21,
    color: '#A855F7',
    icon: 'grader',
  },
  J4: {
    code: 'J4',
    nameEn: 'Forklift',
    nameNe: 'फोर्कलिफ्ट',
    vehiclesEn: 'Industrial material-handling forklift',
    vehiclesNe: 'गोदाम र उद्योगमा सामान उठाउने फोर्कलिफ्ट',
    minAge: 21,
    color: '#E11D48',
    icon: 'forklift',
  },
  J5: {
    code: 'J5',
    nameEn: 'Other Heavy Equipment',
    nameNe: 'अन्य भारी मेसिनरी उपकरण',
    vehiclesEn: 'Other specialized heavy machinery',
    vehiclesNe: 'अन्य विशेष भारी निर्माण उपकरणहरू',
    minAge: 21,
    color: '#64748B',
    icon: 'gear',
  },
}

export interface NepalLicenseCategoryItem {
  code: string
  vehicle: string
  minAge: number
  color: string
  svg: string
}

const CATEGORY_SVG_PATHS: Record<VehicleIconKey, string> = {
  bike: `<circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5V14l-3-3 4-3 2 3h2"/>`,
  scooter: `<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 14h6l2-6h3"/><path d="M14 8l2 6h2"/>`,
  car: `<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>`,
  auto: `<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M4 15V8a2 2 0 0 1 2-2h7l4 5v4H4z"/><path d="M11 6v9"/>`,
  erickshaw: `<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M4 15V7h9l4 5v3H4z"/><path d="M10 9l-1.5 2.5h2L9 14"/>`,
  tiller: `<circle cx="8" cy="16" r="4"/><path d="M12 15h6l3-4"/><path d="M4 12h8v3"/><path d="M18 15v3"/>`,
  tractor: `<circle cx="7" cy="16" r="4"/><circle cx="18" cy="17.5" r="2.5"/><path d="M11 16h4.5"/><path d="M5 12V7h6v5h7l1 3"/><path d="M15 7v5"/>`,
  bus: `<rect x="2" y="6" width="18" height="10" rx="2"/><circle cx="7" cy="18" r="2"/><circle cx="16" cy="18" r="2"/><path d="M2 11h18"/><path d="M8 6v5"/><path d="M14 6v5"/>`,
  truck: `<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>`,
  rollerDozer: `<circle cx="7" cy="16" r="3.5"/><circle cx="17" cy="16.5" r="3"/><path d="M5 12V7h7v6h6"/>`,
  dozer: `<rect x="3" y="14" width="12" height="4" rx="2"/><path d="M5 14V8h7v6"/><path d="M15 16h4l2-5v7h-2"/>`,
  roller: `<circle cx="6.5" cy="16" r="3.5"/><circle cx="17.5" cy="16" r="3.5"/><path d="M6.5 12.5V8h7v4.5h4"/>`,
  craneFireLoader: `<path d="M3 17h18v-5H3v5z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/><path d="M6 12L17 4v5"/>`,
  crane: `<rect x="3" y="14" width="14" height="4" rx="1"/><circle cx="6" cy="19" r="1.5"/><circle cx="14" cy="19" r="1.5"/><path d="M8 14L19 4v6"/><path d="M19 10v3"/>`,
  firetruck: `<rect x="2" y="10" width="19" height="7" rx="1"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/><path d="M4 10l12-4"/><path d="M15 10v7"/>`,
  loader: `<circle cx="6" cy="17" r="2.5"/><circle cx="13" cy="17" r="2.5"/><path d="M4 14V9h7v5"/><path d="M11 12l6-2 3 6h-4"/>`,
  heavyCombo: `<rect x="3" y="15" width="11" height="4" rx="2"/><path d="M5 15V9h5v6"/><path d="M10 11l6-5 4 5-2 2"/>`,
  excavator: `<rect x="2" y="16" width="11" height="3.5" rx="1.75"/><path d="M4 16v-6h5v6"/><path d="M9 12l6-7 5 6-2 3"/>`,
  backhoe: `<circle cx="8" cy="17" r="2.5"/><circle cx="15" cy="17" r="2.5"/><path d="M7 14V9h6v5"/><path d="M7 12L3 7 2 11"/><path d="M13 13l5-1 2 4"/>`,
  grader: `<circle cx="5" cy="17" r="2"/><circle cx="19" cy="17" r="2"/><path d="M4 15V9h5v4h10v2"/><path d="M11 15l2 3h3"/>`,
  forklift: `<circle cx="6" cy="17" r="2"/><circle cx="13" cy="17" r="2"/><path d="M4 15V9h6l2 6"/><path d="M16 6v12h5"/>`,
  gear: `<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>`,
}

export const nepalLicenseCategories: NepalLicenseCategoryItem[] = Object.values(
  VEHICLE_CATEGORIES
).map((cat) => ({
  code: cat.code,
  vehicle: cat.nameEn,
  minAge: cat.minAge,
  color: cat.color,
  svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${cat.color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${CATEGORY_SVG_PATHS[cat.icon]}</svg>`,
}))

export function parseCategoryCodes(categoryStr: string): VehicleCategory[] {
  if (!categoryStr) return []
  const tokens = categoryStr
    .toUpperCase()
    .split(/[,/ ]+/)
    .map(t => t.trim())
    .filter(Boolean)

  const result: VehicleCategory[] = []
  for (const token of tokens) {
    if (VEHICLE_CATEGORIES[token]) {
      result.push(VEHICLE_CATEGORIES[token])
    } else {
      // Fallback custom entry
      result.push({
        code: token,
        nameEn: `Category ${token}`,
        nameNe: `वर्ग ${token}`,
        vehiclesEn: 'Authorized vehicle class',
        vehiclesNe: 'स्वीकृत सवारी वर्ग',
        minAge: 18,
        color: '#64748B',
        icon: 'car',
      })
    }
  }
  return result
}
