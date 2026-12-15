// Original equine nutrition guide & daily ration estimator for horse owners

export const FEED_TYPES = [
  {
    id: 'forage',
    name: 'Grass Hay & Pasture (Forage Base)',
    role: 'Foundation (70–100% of diet)',
    energyLevel: 'Low to Moderate',
    whenToFeed: 'Continuous trickle feeding throughout the day; avoid gaps longer than 4 hours.',
    howMuch: '1.5% to 2.5% of body weight per day in dry forage (roughly 7.5–12.5 kg/day for a 500 kg horse).',
    learnMore:
      'Horses evolved to graze continuously. Fiber keeps hindgut microbes healthy and buffers constant stomach acid.',
    watchOut:
      'Lush spring or frost-stressed grass can spike sugars quickly; soak hay 30–60 minutes for weight-prone or laminitis-prone horses.',
  },
  {
    id: 'lucerne',
    name: 'Lucerne / Alfalfa Hay or Chaff',
    role: 'High-protein, high-calcium forage booster',
    energyLevel: 'Moderate to High',
    whenToFeed: 'A double handful (300–500 g) 20 minutes before riding helps coat stomach acid; also used for lean or working horses.',
    howMuch: 'Typically 10–30% of total forage (0.5–3 kg/day depending on workload and body condition).',
    learnMore:
      'Higher in protein and calcium than grass hay, making it helpful for topline support, older horses, and ulcer-prone horses.',
    watchOut:
      'Too rich as the sole forage for easy-keeping ponies; balance with grass hay.',
  },
  {
    id: 'balancer',
    name: 'Vitamin & Mineral Balancer Pellets',
    role: 'Daily micronutrient top-up (low calorie)',
    energyLevel: 'Very Low',
    whenToFeed: 'Once or twice daily mixed into a small scoop of damp chaff.',
    howMuch: 'Usually 100–500 g/day (check label by horse weight — always weigh rather than guessing by scoop!).',
    learnMore:
      'Pasture and hay alone rarely cover copper, zinc, selenium, and vitamin E needs. Balancers fill those gaps without adding grain calories.',
    watchOut:
      'Do not double-dose selenium or trace minerals by stacking multiple overlapping supplements.',
  },
  {
    id: 'superfibers',
    name: 'Soaked Beet Pulp & Soy Hulls ("Super-Fibers")',
    role: 'Cool, low-starch calories & hydration',
    energyLevel: 'Moderate (slow-release)',
    whenToFeed: 'Split into 1–2 wet meals daily for horses needing extra weight or work fuel without fizzy behavior.',
    howMuch: '0.5–2 kg dry weight per day, always thoroughly soaked until soft and fluffy.',
    learnMore:
      'Delivers digestible fiber energy without high sugar/starch spikes — gentle on sensitive stomachs and older teeth.',
    watchOut:
      'Dry beet pulp pellets swell rapidly and are a major choke hazard. Always soak completely with plenty of water before feeding.',
  },
  {
    id: 'complete',
    name: 'Low-Starch Complete Pellets / Senior Mash',
    role: 'Balanced fiber + energy concentrate',
    energyLevel: 'Moderate to High',
    whenToFeed: 'Split into 2–3 small meals daily when forage + balancer alone cannot maintain weight or workload.',
    howMuch: 'Follow weight chart (typically 1–3 kg/day); keep each individual meal under 1.5–2 kg to protect the small stomach.',
    learnMore:
      'Designed with built-in vitamins and digestible fiber; senior versions can be soaked into a warm mash for horses with worn teeth.',
    watchOut:
      'Feeding less than the bag minimum means you may still need a small vitamin/mineral top-up.',
  },
  {
    id: 'oils',
    name: 'Healthy Oils & Omega-3 (Linseed / Canola / Rice Bran)',
    role: 'Concentrated non-heating calories & coat shine',
    energyLevel: 'High (cool fat energy)',
    whenToFeed: 'Introduce slowly over 2 weeks, mixed into damp meals.',
    howMuch: '30–60 ml/day for coat/omega-3 support; up to 250 ml/day (split) for weight gain.',
    learnMore:
      'Fat supplies dense calories without starch overload, making it useful for underweight or hard-working horses.',
    watchOut:
      'Pair higher oil amounts with natural Vitamin E; avoid rancid oil stored in hot feed rooms.',
  },
  {
    id: 'grains',
    name: 'Whole or Micronized Grains (Oats, Barley, Corn)',
    role: 'Fast-release starch energy',
    energyLevel: 'High (heating)',
    whenToFeed: 'Only for horses in heavy athletic work that genuinely need fast energy.',
    howMuch: 'Keep starch strict and small (under 1 kg per meal); most leisure horses do better without raw grain.',
    learnMore:
      'Oats are the most easily digested cereal grain in the small intestine; raw corn/barley need steam-flaking or micronizing.',
    watchOut:
      'Excess starch spills into the hindgut, raising risk of ulcers, fizzy behavior, colic, and laminitis.',
  },
  {
    id: 'salt',
    name: 'Plain Salt & Electrolytes',
    role: 'Essential daily hydration & nerve function',
    energyLevel: 'Zero',
    whenToFeed: 'Free-choice plain white salt block daily, plus loose table salt in damp feed; add electrolytes after heavy sweating.',
    howMuch: 'Roughly 1–2 tablespoons (20–30 g) plain salt daily for a 500 kg horse at rest; more in hot/sweaty work.',
    learnMore:
      'Salt encourages steady water drinking, which is one of the best defenses against impaction colic.',
    watchOut:
      'Always provide unlimited clean fresh water whenever feeding salt or electrolytes.',
  },
];

export const FEEDING_GOLDEN_RULES = [
  'Weigh every feed with a kitchen or luggage scale — different pellets and chaffs have totally different weights per scoop.',
  'Make every feed or hay change gradually over 10–14 days so hindgut bacteria can adapt safely.',
  'Keep bucket meals small (maximum ~1.5–2 kg dry weight per meal) because a horse’s stomach is roughly the size of a rugby ball.',
  'Provide clean fresh water 24/7 — an average 500 kg horse drinks 25–45 liters daily, and more in summer or work.',
  'Feed forage first, or offer a handful of lucerne chaff before riding, to reduce acid splash in the stomach.',
  'Wait 45–60 minutes after a large bucket meal before intense work (light grazing/hay beforehand is fine).',
];

export function calculateSuggestedRation({
  weightKg = 500,
  bcs = 'ideal',
  workload = 'light',
  sensitivity = 'none',
}) {
  const w = Math.max(100, Math.min(1100, Number(weightKg) || 500));

  // Target total dry-matter intake % of body weight
  let foragePct = 0.02;
  if (bcs === 'overweight') foragePct = 0.015;
  if (bcs === 'underweight') foragePct = 0.023;
  if (workload === 'heavy' && bcs !== 'overweight') foragePct = Math.max(foragePct, 0.022);

  const forageKg = Number((w * foragePct).toFixed(1));
  const waterMinL = Math.round(w * 0.05);
  const waterMaxL = Math.round(w * 0.09);
  const saltGrams = workload === 'heavy' ? Math.round(w * 0.09) : workload === 'moderate' ? Math.round(w * 0.07) : Math.round(w * 0.05);

  const formulaTitle =
    sensitivity === 'metabolic'
      ? 'Low-Sugar Metabolic-Safe Ration'
      : sensitivity === 'ulcers'
      ? 'Ulcer-Friendly High-Fiber Ration'
      : sensitivity === 'senior'
      ? 'Easy-Chew Senior Mash Ration'
      : sensitivity === 'ottb'
      ? 'OTTB / Hard-Keeper High-Fiber & Cool Fat Ration'
      : bcs === 'overweight'
      ? 'Weight-Control Forage + Balancer Ration'
      : bcs === 'underweight'
      ? 'Cool-Calorie Condition Building Ration'
      : workload === 'heavy'
      ? 'Performance Fiber + Cool Energy Ration'
      : 'Balanced Everyday Forage-First Ration';

  const meals = [];

  // 1. Forage line
  if (sensitivity === 'metabolic' || bcs === 'overweight') {
    meals.push({
      item: 'Low-sugar grass hay (soaked 30–60 min, fed in slow-feeder nets)',
      amount: `${forageKg} kg / day (split across 3–4 small portions)`,
      why: 'Keeps the gut moving safely while lowering sugars and calories.',
    });
  } else if (sensitivity === 'senior') {
    meals.push({
      item: 'Soft leafy hay / pasture + soaked hay cubes if chewing is difficult',
      amount: `${forageKg} kg / day`,
      why: 'Soaked fiber cubes replace long hay stems when older molars wear down.',
    });
  } else {
    meals.push({
      item: 'Good-quality grass hay / pasture',
      amount: `${forageKg} kg / day (free-choice or split so gaps stay under 4 hrs)`,
      why: 'Core fiber base for gut health, warmth, and stomach acid buffering.',
    });
  }

  // 2. Bucket base / chaff (chopped hay)
  const chaffKg = Number((w * 0.0012).toFixed(2));
  if (sensitivity === 'ulcers') {
    meals.push({
      item: 'Lucerne / alfalfa chaff (chopped hay, dampened)',
      amount: `${Math.max(0.4, chaffKg)} kg/day (give 1–2 handfuls 20 min before riding)`,
      why: 'Natural calcium & protein buffer stomach acid during exercise.',
    });
  } else if (sensitivity === 'metabolic' || bcs === 'overweight') {
    meals.push({
      item: 'Low-sugar grass chaff (chopped hay) or rinsed unmolassed beet pulp',
      amount: `${Math.max(0.25, Number((w * 0.0006).toFixed(2)))} kg/day (dampened)`,
      why: 'Just enough low-calorie fiber to mix in daily vitamins and salt.',
    });
  } else {
    meals.push({
      item: 'Grass or mixed chaff (chopped hay, dampened)',
      amount: `${Math.max(0.4, chaffKg)} kg/day split into bucket meals`,
      why: 'Slows eating speed and encourages chewing and saliva.',
    });
  }

  // 3. Concentrate / energy / balancer (Senior always gets easy-chew soaked mash!)
  let totalBucketKg = chaffKg;
  if (sensitivity === 'senior') {
    const mashKg = Number((w * (bcs === 'overweight' ? 0.001 : bcs === 'underweight' ? 0.003 : 0.0018)).toFixed(2));
    const pulpKg = Number((w * (bcs === 'overweight' ? 0.0005 : 0.0015)).toFixed(2));
    totalBucketKg += mashKg + pulpKg;
    const splits = Math.max(2, Math.ceil(totalBucketKg / 1.8));
    meals.push({
      item: 'Warm soaked senior complete mash + thoroughly soaked unmolassed beet pulp',
      amount: `${mashKg} kg senior pellets + ${pulpKg} kg dry-weight soaked pulp/day (split into ${splits} small meals)`,
      why: 'Easy to chew and digest for worn molars while delivering balanced vitamins and gentle fiber calories.',
    });
  } else if (sensitivity === 'ottb') {
    const pulpKg = Number((w * 0.0025).toFixed(2));
    const pelletKg = Number((w * 0.003).toFixed(2));
    totalBucketKg += pulpKg + pelletKg;
    const splits = Math.max(2, Math.ceil(totalBucketKg / 1.8));
    const oilMin = Math.round(w * 0.2);
    const oilMax = Math.round(w * 0.35);
    meals.push({
      item: 'Low-starch high-fat cool pellets + thoroughly soaked unmolassed beet pulp + lucerne/alfalfa hay',
      amount: `${pelletKg} kg pellets + ${pulpKg} kg dry-weight soaked pulp/day (split into ${splits} meals, max ~1.8 kg/meal)`,
      why: 'Thoroughbreds & hard keepers often have sensitive stomachs — calorie-dense super-fibers and lucerne build weight safely without hot grain.',
    });
    meals.push({
      item: 'Cold-pressed canola or flaxseed/linseed oil (+ natural Vitamin E)',
      amount: `${oilMin}–${oilMax} ml/day split across meals (introduce over 14 days)`,
      why: 'Adds concentrated calm fat calories and Omega-3 coat & ulcer-friendly support.',
    });
  } else if (bcs === 'overweight' || ((workload === 'rest' || workload === 'light') && bcs === 'ideal')) {
    const balG = Math.round(w * 0.35);
    meals.push({
      item: 'Low-calorie Vitamin & Mineral Balancer',
      amount: `~${balG} g/day (check your specific bag label for ${w} kg)`,
      why: 'Supplies essential trace minerals and vitamins without adding unnecessary grain calories.',
    });
  } else {
    const pulpKg = Number((w * (bcs === 'underweight' ? 0.0025 : 0.0015)).toFixed(2));
    const pelletKg = Number((w * (workload === 'heavy' ? 0.004 : workload === 'moderate' ? 0.0025 : 0.0015)).toFixed(2));
    totalBucketKg += pulpKg + pelletKg;
    const splits = Math.max(2, Math.ceil(totalBucketKg / 1.8));
    meals.push({
      item:
        sensitivity === 'metabolic' || sensitivity === 'ulcers'
          ? 'Low-starch (<10% sugar+starch) fiber pellets + thoroughly soaked unmolassed beet pulp'
          : 'Balanced low-starch cool (non-excitable) pellets + soaked beet pulp',
      amount: `${pelletKg} kg pellets + ${pulpKg} kg dry-weight soaked pulp/day (split into ${splits} meals, max ~1.8 kg/meal)`,
      why: 'Provides steady digestible calories while staying gentle on the stomach and hindgut.',
    });
    if (bcs === 'underweight' || workload === 'heavy') {
      const oilMin = Math.round(w * (bcs === 'underweight' ? 0.2 : 0.12));
      const oilMax = Math.round(w * (bcs === 'underweight' ? 0.35 : 0.24));
      meals.push({
        item: 'Cold-pressed linseed / canola oil (introduce slowly over 14 days)',
        amount: `${oilMin}–${oilMax} ml/day split across meals`,
        why: 'Adds dense cool (non-fizzy) fat calories and Omega-3 coat support scaled safely to body weight.',
      });
    }
  }

  // 4. Salt & hydration
  meals.push({
    item: 'Plain white salt (+ electrolytes after heavy sweating)',
    amount: `~${saltGrams} g/day mixed into damp feed + free-choice plain salt block`,
    why: `Encourages drinking (${waterMinL}–${waterMaxL} L water/day) and replaces sweat losses.`,
  });

  const isRestrictedGrass = sensitivity === 'metabolic' || bcs === 'overweight';
  const middayPlan = isRestrictedGrass
    ? 'Measured soaked hay in a slow-feeder net (limit lush pasture with strip grazing or a grazing muzzle).'
    : workload === 'rest'
    ? 'Steady grazing or slow-feed hay net throughout the day so the stomach stays comfortable.'
    : 'Steady grazing or slow-feed hay net; offer a small handful of lucerne chaff (chopped hay) 20 min before riding to buffer stomach acid.';

  const schedule = [
    { time: 'Morning', plan: 'Forage / hay first, then first portion of daily bucket ration (dampened) + fresh water check.' },
    { time: 'Midday / Pre-Ride', plan: middayPlan },
    { time: 'Evening', plan: 'Remaining bucket ration (keep each meal under 1.8 kg dry weight) + overnight hay ration so stomach never sits empty.' },
  ];

  const cautions = [];
  if (sensitivity === 'metabolic' || bcs === 'overweight') {
    cautions.push('Avoid sweet feeds, molasses, raw grains, carrots/apples, and unrestricted lush grass.');
  }
  if (sensitivity === 'ulcers') {
    cautions.push('Never ride on an empty stomach and keep grain starch very low.');
  }
  if (sensitivity === 'senior') {
    cautions.push('Schedule dental checks every 6 months and watch for quidding (dropping chewed hay balls).');
  }
  cautions.push('Educational estimate only — consult an equine nutritionist or vet for medical diets, foals, or pregnant mares.');

  return {
    formulaTitle,
    weightKg: w,
    forageKg,
    waterRange: `${waterMinL}–${waterMaxL} L / day`,
    saltGrams,
    meals,
    schedule,
    cautions,
  };
}
