import { addDaysISO, todayISO } from '../utils/dates.js';

export const CARE_CATEGORIES = [
  {
    id: 'vaccination',
    label: 'Vaccinations',
    shortLabel: 'Vaccines',
    icon: 'syringe',
    isCore: true,
    trackMultipleSchedules: true,
    defaultIntervalDays: 365,
    examples: 'Tetanus, Strangles (2-in-1), Herpesvirus (EHV)',
    providerLabel: 'Veterinarian',
    guide: {
      whatItIs:
        'Routine preventative injections given by your vet (or under vet guidance) to protect your horse against serious infectious diseases.',
      whyItMatters:
        'Horses are uniquely sensitive to Tetanus — bacteria live naturally in NZ paddock soil and can enter through even a tiny puncture wound. Strangles and EHV vaccines also help protect horses that travel, graze at agistment, or attend shows.',
      howOften:
        'Typically every 12 months for Strangles boosters and every 1–5 years for Tetanus depending on the vaccine product and your vet’s schedule (after the initial primary course).',
      watchSigns: [
        'If your horse gets a deep cut or puncture and you’re unsure when their last Tetanus shot was, call your vet straight away.',
        'Check show, Pony Club, or grazing-property rules — many require up-to-date Strangles/Tetanus certificates.',
        'Keep the vaccine brand and batch number recorded so any vet can verify coverage.',
      ],
    },
  },
  {
    id: 'teeth',
    label: 'Teeth & Dentistry',
    shortLabel: 'Teeth',
    icon: 'tooth',
    isCore: true,
    trackMultipleSchedules: false,
    defaultIntervalDays: 180,
    examples: 'Routine float (filing sharp tooth edges), wolf teeth check',
    providerLabel: 'Equine Dentist / Vet',
    guide: {
      whatItIs:
        'A full mouth exam and gentle rasping ("floating") by an equine vet or qualified equine dental technician to smooth sharp enamel points and check for loose, cracked, or uneven teeth.',
      whyItMatters:
        'A horse’s teeth continuously erupt throughout their life and wear unevenly on grass and hay. Sharp edges can slice the cheeks and tongue, making chewing painful, causing weight loss, choke, colic, or resistance to the bit.',
      howOften:
        'Every 6–12 months for most adult horses — and every 6 months for young horses (under 5, shedding baby caps) and seniors (over 18).',
      watchSigns: [
        'Dropping half-chewed balls of hay or grass ("quidding")',
        'Head tossing, tilting, or fighting the bridle when ridden',
        'Unchewed grain or long hay stems in manure, or unexplained weight loss',
        'Bad breath, nasal discharge on one side, or swelling along the jaw',
      ],
    },
  },
  {
    id: 'worming',
    label: 'Worming / Deworming',
    shortLabel: 'Worming',
    icon: 'pill',
    isCore: true,
    trackMultipleSchedules: false,
    defaultIntervalDays: 84,
    examples: 'Ivermectin, Moxidectin, Praziquantel, Faecal Egg Count (manure worm test)',
    providerLabel: 'Product / Active Ingredient',
    guide: {
      whatItIs:
        'Strategic parasite control combining manure worm tests (Faecal Egg Counts) with targeted oral drench pastes for redworms, roundworms, tapeworms, and bots.',
      whyItMatters:
        'Heavy internal worm burdens damage the gut wall and are a leading cause of weight loss, dull coat, scouring, and colic. In New Zealand, testing manure before drenching also prevents drench resistance so wormers keep working.',
      howOften:
        'Every 8–12 weeks for testing or strategic drenching — with key autumn/spring checks for tapeworm and encysted redworm (ask your NZ vet for a property plan).',
      watchSigns: [
        'Pot-bellied appearance, weight loss, or rough/staring coat despite good feed',
        'Tail rubbing (pinworms) or loose, watery manure',
        'Yellow bot eggs stuck to front legs in late summer/autumn',
        'Always dose by an accurate weight estimate so you don’t under-dose',
      ],
    },
  },
  {
    id: 'hooves',
    label: 'Hooves & Farrier',
    shortLabel: 'Hooves',
    icon: 'hoof',
    isCore: true,
    trackMultipleSchedules: false,
    defaultIntervalDays: 42,
    examples: 'Barefoot trim, front shoes, full set, corrective shoeing',
    providerLabel: 'Farrier / Trimmer',
    guide: {
      whatItIs:
        'Regular trimming, balancing, and shoeing (if shod) by a qualified farrier or barefoot trimmer to keep hoof angles, wall length, and sole health on track.',
      whyItMatters:
        '"No hoof, no horse." Overgrown toes or unbalanced heels put extra strain on tendons, ligaments, and lower-leg joints — and make horses far more prone to cracks, seedy toe, bruises, abscesses, and stumbling.',
      howOften:
        'Every 5–7 weeks (typically 6 weeks). Hooves often grow faster in spring/summer on lush NZ pasture and slower in winter.',
      watchSigns: [
        'Long flared toes, chipping/cracking walls, or loose/shifted shoes',
        'Black, smelly discharge in the frog grooves (thrush)',
        'Stumbling more often or feeling footy on gravel',
        'Heat in the hoof wall or a strong digital pulse (call your vet if sudden)',
      ],
    },
  },
  {
    id: 'saddle',
    label: 'Saddle & Tack Fitting',
    shortLabel: 'Tack & Saddle',
    icon: 'saddle',
    isCore: false,
    trackMultipleSchedules: false,
    defaultIntervalDays: 180,
    examples: '6-month saddle fit & flocking check, gullet width check, bridle & bit fit',
    providerLabel: 'Saddle Fitter / Saddlery',
    guide: {
      whatItIs:
        'A hands-on check of your saddle tree width, wither clearance, panel flocking, balance, girth, and bridle/bit fit — both standing still and while ridden.',
      whyItMatters:
        'Horses change shape every season as NZ pasture, workload, age, and topline muscle shift. A pinching or bridging saddle causes back soreness, hollowing, muscle wasting behind the withers, and behavioural issues that often look like "naughtiness."',
      howOften:
        'Every 6 months (spring and autumn) for ridden horses — or every 3–4 months for young horses in training, rehab horses, or after big weight changes.',
      watchSigns: [
        'Ears back, swishing tail, or biting when being girthed or tacked up',
        'White hairs, rubs, or dry uneven sweat patches under the saddle panels',
        'Stiffness, hollow back, reluctance to go forward, or uneven canter leads',
        'Saddle slipping sideways, tipping forward, or sitting too close to the withers',
      ],
    },
  },
  {
    id: 'vet',
    label: 'Vet & Vitals',
    shortLabel: 'Vet & Vitals',
    icon: 'stethoscope',
    isCore: false,
    trackMultipleSchedules: false,
    defaultIntervalDays: 0,
    examples: 'Vet check, Temp 37.6°C / Pulse 34 bpm, weight 540 kg, bodywork / physio',
    providerLabel: 'Vet / Measured By',
    guide: {
      whatItIs:
        'General veterinary wellness checks, baseline resting vitals (temperature, pulse, breathing), blood tests (e.g. selenium/PPID), or bodywork/physio notes.',
      whyItMatters:
        'Knowing your horse’s normal healthy resting vitals makes it dramatically easier to tell your vet when something is genuinely off — especially during colic, fevers, or sudden swelling.',
      howOften:
        'Log resting vitals a couple of times a year while your horse is calm and healthy, plus any vet visits, bloods, or bodywork sessions.',
      watchSigns: [
        'Normal resting temperature: 37.2–38.3°C (over 38.5°C is a fever)',
        'Normal resting pulse: 28–44 beats/min (over 60 bpm at rest is urgent)',
        'Normal resting breathing: 8–16 breaths/min (flared nostrils at rest warrants a vet check)',
        'Pale, bright red, or tacky gums or slow capillary refill (>2 seconds)',
      ],
    },
  },
];

export const CORE_CARE_CATEGORIES = CARE_CATEGORIES.filter((c) => c.isCore);

export function getCategoryMeta(id) {
  return CARE_CATEGORIES.find((c) => c.id === id) || CARE_CATEGORIES[CARE_CATEGORIES.length - 1];
}

export function createSeedData() {
  const today = todayISO();
  const horseId = 'horse_willow_demo';

  return {
    activeHorseId: horseId,
    horses: [
      {
        id: horseId,
        name: 'Willow',
        breed: 'Warmblood Cross',
        age: '9 years',
        sex: 'Mare',
        color: 'Bay with star',
        height: '16.1 hh',
        microchip: '956000012849302',
        vetName: 'Dr. Claire Harper — Meadowbrook Equine Vet',
        vetPhone: '021 555 0148',
        farrierName: 'Sam Reid — Master Farrier',
        farrierPhone: '021 555 0192',
        notes: 'Barefoot behind, front steel shoes. Gains weight easily — limit rich spring grass.',
        avatarDataUrl: '',
        isSample: true,
      },
    ],
    careRecords: [
      {
        id: 'rec_hoof_1',
        horseId,
        category: 'hooves',
        title: 'Front Shoes & Hind Barefoot Trim',
        date: addDaysISO(today, -47),
        nextDueDate: addDaysISO(today, -5),
        intervalDays: 42,
        provider: 'Sam Reid',
        cost: '165',
        notes: 'Good hoof growth. Minor outer wall splay (flare) on left hind filed smooth; frogs healthy.',
      },
      {
        id: 'rec_worm_1',
        horseId,
        category: 'worming',
        title: 'Broad-Spectrum Paste (Ivermectin + Praziquantel)',
        date: addDaysISO(today, -76),
        nextDueDate: addDaysISO(today, 8),
        intervalDays: 84,
        provider: 'Equimax LV (550 kg dose)',
        cost: '32',
        notes: 'Manure worm test (Faecal Egg Count) was low (under 50 eggs/gram) prior to autumn tapeworm dose.',
      },
      {
        id: 'rec_teeth_1',
        horseId,
        category: 'teeth',
        title: 'Annual Dental Exam & Routine Float (Filing)',
        date: addDaysISO(today, -125),
        nextDueDate: addDaysISO(today, 55),
        intervalDays: 180,
        provider: 'Dr. Claire Harper',
        cost: '145',
        notes: 'Mild sharp cheek-side tooth edges smoothed down. No painful gaps between teeth or loose teeth.',
      },
      {
        id: 'rec_vax_1',
        horseId,
        category: 'vaccination',
        title: 'Tetanus & Strangles Booster (2-in-1)',
        date: addDaysISO(today, -210),
        nextDueDate: addDaysISO(today, 155),
        intervalDays: 365,
        provider: 'Meadowbrook Equine Vet',
        cost: '95',
        notes: 'Given in left neck muscle. Batch #EQ-2026-44B. Zero swelling afterward.',
      },
      {
        id: 'rec_vitals_1',
        horseId,
        category: 'vet',
        title: 'Resting Baseline Vitals & Weight',
        date: addDaysISO(today, -14),
        nextDueDate: '',
        intervalDays: 0,
        provider: 'Owner',
        cost: '',
        notes: 'Temp: 37.6°C (99.7°F) | Heart Rate: 34 bpm | Breathing: 12/min | Weight tape: 540 kg. Gums pale pink & moist.',
      },
    ],
    gaitAnalyses: [],
    woundAssessments: [],
    healthCheckins: [],
    preferences: { weatherPlace: null, rugProfiles: {}, feedPrefs: {} },
  };
}
