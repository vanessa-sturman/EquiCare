import { EXTRA_AILMENTS_PART1 } from './extraAilments1.js';
import { EXISTING_AILMENT_REFERENCES, EXTRA_AILMENTS_PART2 } from './extraAilments2.js';
import { ADDITIONAL_AILMENT_REFERENCES, EXTRA_AILMENTS_PART3 } from './extraAilments3.js';

export const AILMENT_CATEGORIES = [
  'All',
  'Hoof, Leg & Back',
  'Digestive & Metabolic',
  'Skin, Lumps & Wounds',
  'Parasites & Pests',
  'Respiratory, Neuro & Infectious',
  'Eyes & Dental',
  'Care Skills & Guides',
];

const CORE_EQUINE_AILMENTS = [
  {
    id: 'laminitis',
    name: 'Laminitis (Founder)',
    category: 'Hoof & Leg',
    severity: 'emergency',
    severityLabel: 'Veterinary Emergency',
    summary:
      'Painful inflammation and weakening of the sensitive laminae inside the hoof that suspend the pedal bone. Without rapid treatment, the pedal bone can rotate or sink.',
    causes: [
      'Excess lush spring/autumn pasture rich in sugars/fructans or grain overload',
      'Underlying metabolic conditions: Equine Metabolic Syndrome (EMS) or PPID (Cushing’s)',
      'Severe systemic illness, retained placenta, or high fever',
      'Concussion ("road founder") or overloading one leg due to injury in the opposite limb',
    ],
    symptoms: [
      'Strong, bounding digital pulse at the back of the fetlock/pastern',
      'Reluctance to walk or turn tightly, especially on hard ground ("walking on eggshells")',
      'Classic rocked-back stance: front feet stretched forward, weight shifted onto hind legs',
      'Warm hoof walls and pain when pressing the sole near the toe',
      'Lying down more than usual',
    ],
    firstAid: [
      'Call your veterinarian immediately — early intervention prevents permanent rotation.',
      'Move the horse as little as possible; house in a deeply bedded stall (thick shavings or sand) to cushion the frogs and soles.',
      'Remove all grain, sweet feed, treats, and lush grass immediately. Offer soaked grass hay only until the vet advises.',
      'Cold-hose or ice the lower legs/hooves if in the very early acute phase (as directed by your vet).',
    ],
    redFlags: [
      'Horse refuses to stand or shift weight',
      'Depression or bulging at the coronary band',
      'Rapid heart rate, sweating, or trembling from severe pain',
    ],
    prevention: [
      'Manage body condition score (avoid obesity) and restrict lush grass with grazing muzzles or strip grazing.',
      'Test susceptible or older horses for EMS and PPID.',
      'Maintain regular farrier trims every 6–8 weeks.',
    ],
    keywords: ['founder', 'digital pulse', 'hot hooves', 'rocked back', 'spring grass', 'laminae', 'lame'],
  },
  {
    id: 'hoof-abscess',
    name: 'Hoof Abscess',
    category: 'Hoof & Leg',
    severity: 'vet-soon',
    severityLabel: 'Vet / Farrier Needed',
    summary:
      'A localized pocket of pus trapped inside the rigid hoof capsule, causing sudden, intense pressure and dramatic lameness — often mistaken for a broken leg.',
    causes: [
      'Bacteria entering through a white-line crack, sole bruise, close nail, or tiny puncture',
      'Alternating wet and dry paddock conditions softening and cracking the hoof wall',
    ],
    symptoms: [
      'Sudden onset severe lameness (often Grade 3–4/5, barely bearing weight or resting the toe)',
      'Strong pounding digital pulse in the affected leg',
      'Heat in the hoof wall and mild swelling up the pastern/fetlock',
      'Sharp flinching to hoof testers over a specific spot',
    ],
    firstAid: [
      'Pick out the hoof carefully and check for embedded nails, thorns, or stones. If a nail is still in the frog/sole, DO NOT pull it out — call a vet immediately so X-rays can show its depth.',
      'Have a vet or experienced farrier locate and establish safe drainage.',
      'Soak the hoof in warm water with Epsom salts (15–20 min) and apply a clean wet/drawing poultice boot (e.g., Animalintex) to encourage rupture.',
      'Verify Tetanus vaccination is up to date!',
    ],
    redFlags: [
      'Foreign object (nail/wire) embedded in the frog or central sole (risk of navicular bursa or joint sepsis)',
      'No improvement after 48–72 hours or fever above 38.5°C (101.5°F)',
      'Severe swelling spreading up the cannon bone',
    ],
    prevention: [
      'Pick hooves daily, maintain balanced trims, and keep paddocks/stalls well-drained and free of scrap metal.',
      'Keep tetanus vaccinations strictly current.',
    ],
    keywords: ['pus', 'three legged lame', 'poultice', 'epsom salt', 'digital pulse', 'sole', 'lame'],
  },
  {
    id: 'thrush',
    name: 'Thrush',
    category: 'Hoof & Leg',
    severity: 'manageable',
    severityLabel: 'Manageable Home Care',
    summary:
      'A common anaerobic bacterial and fungal infection of the hoof frog, recognizable by black, foul-smelling discharge in the collateral grooves and central sulcus.',
    causes: [
      'Prolonged standing in wet mud, manure, or soiled bedding',
      'Deep, narrow frog crevices or overgrown/untrimmed hooves trapping debris',
    ],
    symptoms: [
      'Distinctive rotten odor when picking out the hooves',
      'Black, tarry, crumbling tissue in the grooves alongside or in the center of the frog',
      'Sensitivity when picking the central cleft; mild heel lameness in deep cases',
    ],
    firstAid: [
      'Pick out hooves thoroughly daily and scrub clean with a stiff brush and mild antiseptic wash (dilute chlorhexidine).',
      'Dry the frog well and apply an equine thrush treatment (zinc/copper sulfate paste, clay-based thrush paste, or vet-recommended solution).',
      'Have your farrier trim away loose necrotic flaps so air can reach the frog tissue.',
    ],
    redFlags: [
      'Deep bleeding cleft extending between the heel bulbs',
      'Lameness or heat/swelling in the pastern',
    ],
    prevention: [
      'Daily hoof picking, dry standing areas/stalls, and regular 6–8 week farrier maintenance.',
    ],
    keywords: ['smelly hoof', 'black frog', 'foul odor', 'mud', 'heel', 'sulcus'],
  },
  {
    id: 'tendon-strain',
    name: 'Tendon or Ligament Strain (Bowed Tendon)',
    category: 'Hoof & Leg',
    severity: 'vet-soon',
    severityLabel: 'Vet Exam & Ultrasound',
    summary:
      'Tearing or stretching of the flexor tendons (SDFT/DDFT) or suspensory ligament running down the back of the cannon bone, causing heat, swelling, and lameness.',
    causes: [
      'Overexertion, fatigue during fast work/jumping, or poor deep/slippery footing',
      'Unbalanced hoof trim (long toe / low heel) increasing strain on the flexor tendons',
      'Direct strike from another hoof (overreach) or paddock slip',
    ],
    symptoms: [
      'Localized swelling along the back of the cannon bone ("bowed" profile)',
      'Heat and pain when palpating the tendon with the leg lifted',
      'Mild to moderate lameness, often worse on soft ground or circles',
    ],
    firstAid: [
      'Stop work immediately and confine the horse to strict stall rest.',
      'Cold-hose or apply ice boots for 15–20 minutes, 3–4 times daily to reduce inflammation.',
      'Do NOT turn out in a paddock or give painkillers before a vet assesses the leg.',
      'Arrange a veterinary ultrasound (usually best 5–7 days post-injury) to grade fiber damage and set a controlled rehab plan.',
    ],
    redFlags: [
      'Dropped fetlock (fetlock sinking toward the ground — indicates severe tendon rupture)',
      'Open wound over the back of the tendon (risk of tendon sheath infection)',
    ],
    prevention: [
      'Proper fitness conditioning, thorough warm-up/cool-down, supportive footing, and balanced shoeing/trimming.',
    ],
    keywords: ['bowed tendon', 'suspensory', 'swollen leg', 'heat', 'cannon bone', 'lame'],
  },
  {
    id: 'navicular',
    name: 'Navicular Syndrome (Palmar Foot Pain)',
    category: 'Hoof & Leg',
    severity: 'vet-soon',
    severityLabel: 'Vet Diagnosis Required',
    summary:
      'Chronic degeneration or inflammation of the navicular bone, bursa, and deep digital flexor tendon inside the heel region of the front hooves.',
    causes: [
      'Long-toe/under-run heel conformation causing excessive biomechanical pressure on the heel',
      'Repeated concussion on hard surfaces or hereditary predisposition',
    ],
    symptoms: [
      'Chronic, intermittent bilateral front-limb lameness (short, choppy stride)',
      'Stumbling, reluctance to work on circles or hard ground',
      'Pointing one front toe forward while standing at rest; landing toe-first',
    ],
    firstAid: [
      'Reduce concussive work on hard ground and schedule a veterinary lameness workup (nerve blocks and radiographs).',
      'Work closely with vet and farrier on therapeutic trimming/shoeing (improving breakover and heel support).',
    ],
    redFlags: [
      'Sudden severe lameness (rule out acute abscess or fracture first)',
    ],
    prevention: [
      'Maintain correct hoof balance and angle from a young age; avoid excessive pounding on hard surfaces.',
    ],
    keywords: ['heel pain', 'pointing toe', 'stumbling', 'choppy stride', 'front lameness'],
  },
  {
    id: 'mud-fever',
    name: 'Mud Fever (Pastern Dermatitis / Scratches)',
    category: 'Skin, Lumps & Wounds',
    severity: 'manageable',
    severityLabel: 'Manageable — Watch for Infection',
    summary:
      'Painful bacterial/fungal skin inflammation of the lower legs and heels, especially common on white, pink-skinned pasterns in wet, muddy conditions.',
    causes: [
      'Prolonged moisture softening the skin barrier, allowing Dermatophilus congolensis or Staph bacteria to invade',
      'Micro-abrasions from mud, sand, prickly pasture, or mites in feathered legs',
    ],
    symptoms: [
      'Crusty, matted scabs around the back of the pastern, heel bulbs, and fetlock',
      'Pink, raw, weeping, or cracked skin beneath crusts',
      'Sensitivity, stamping, or mild swelling of the lower leg',
    ],
    firstAid: [
      'Wash gently with warm water and dilute chlorhexidine (or mild antiseptic shampoo), letting lather sit 5–10 minutes to soften scabs.',
      'Gently remove ONLY loose scabs — never rip off tight crusts, which causes bleeding and deeper infection.',
      'Pat completely dry with a clean disposable towel (moisture fuels mud fever!).',
      'Apply a breathable zinc-based barrier or vet-prescribed antibacterial cream, and keep the horse in a dry area while healing.',
    ],
    redFlags: [
      'Rapid, hot, painful swelling up the cannon bone (possible Cellulitis — call vet urgently)',
      'Lameness, pus, or fever',
    ],
    prevention: [
      'Avoid washing legs unless drying them thoroughly afterward; allow mud to dry and brush off gently.',
      'Provide dry loafing areas and use barrier creams before turnout in wet weather.',
    ],
    keywords: ['scratches', 'greasy heel', 'pastern', 'scabs', 'crusty', 'white socks', 'mud'],
  },
  {
    id: 'rain-scald',
    name: 'Rain Scald (Rain Rot)',
    category: 'Skin, Lumps & Wounds',
    severity: 'manageable',
    severityLabel: 'Manageable Home Care',
    summary:
      'A bacterial skin infection (Dermatophilus congolensis) causing tufted, paintbrush-like scabs along the back, rump, and neck after prolonged wet weather.',
    causes: [
      'Prolonged rain soaking through the coat or sweating under unbreathable/damp rugs',
    ],
    symptoms: [
      'Small raised bumps that lift off as crusty scabs with tufts of hair attached ("paintbrush" lesions)',
      'Smooth grey/pink raw spots underneath the scabs; sometimes tender to grooming',
    ],
    firstAid: [
      'Keep the horse dry (shelter or clean, dry breathable rug once coat is completely dry).',
      'Wash affected areas gently with dilute chlorhexidine or antibacterial wash, rinse well, and towel/air dry completely.',
      'Disinfect brushes, saddle pads, and rugs to avoid reinfection or spreading to other horses.',
    ],
    redFlags: [
      'Widespread weeping skin, severe swelling, or secondary infection',
    ],
    prevention: [
      'Never put a rug on a wet horse; provide shelter in prolonged rain and keep grooming tools clean.',
    ],
    keywords: ['rain rot', 'paintbrush scabs', 'back bumps', 'crusts', 'hair loss', 'wet rug'],
  },
  {
    id: 'colic',
    name: 'Colic (Abdominal Pain)',
    category: 'Digestive & Metabolic',
    severity: 'emergency',
    severityLabel: 'Veterinary Emergency',
    summary:
      'Abdominal pain ranging from mild gas spasms to life-threatening intestinal impactions or twists (torsion). Always treat colic seriously until evaluated.',
    causes: [
      'Sudden feed or hay changes, dehydration, or sand ingestion',
      'Heavy worm burden (especially tapeworms or encysted small strongyles)',
      'Stress, dental issues causing poor chewing, or gas buildup',
    ],
    symptoms: [
      'Pawing the ground, looking/biting at the flanks, stretching out as if to urinate',
      'Repeatedly lying down, getting up, or violently rolling',
      'Refusing food/water, sweating, elevated heart rate (>44 bpm), reduced or absent gut sounds',
      'Lack of manure production or very dry/mucus-coated droppings',
    ],
    firstAid: [
      'Remove all food immediately (leave water available unless vet advises otherwise).',
      'Check vital signs: heart rate (normal 28–44 bpm), gum color (normal pale pink & moist), temperature (37.2–38.3°C / 99–101°F).',
      'Call your veterinarian promptly and report vitals and behavior.',
      'Gentle hand-walking for 15–20 minutes can help gas pass, ONLY if the horse is calm and safe to handle. Do NOT force an exhausted horse to walk endlessly or give random painkillers before speaking to your vet (they can mask a surgical twist).',
    ],
    redFlags: [
      'Heart rate over 60 bpm or bright red/purple/pale white gums',
      'Uncontrollable rolling or thrashing (stay safe — do not get trapped)',
      'Sweating profusely, bloat, or reflux from the nostrils',
    ],
    prevention: [
      'Constant access to clean water, forage-first diet, gradual feed transitions over 10–14 days, regular dental care and FEC-guided worming.',
    ],
    keywords: ['stomach pain', 'rolling', 'pawing', 'flanks', 'no manure', 'gut sounds', 'emergency'],
  },
  {
    id: 'choke',
    name: 'Choke (Esophageal Obstruction)',
    category: 'Digestive & Metabolic',
    severity: 'emergency',
    severityLabel: 'Veterinary Emergency',
    summary:
      'Blockage of the esophagus (food pipe) by dry feed or unchewed food. Unlike humans, horses can still breathe, but risk fatal aspiration pneumonia.',
    causes: [
      'Bolting dry pelleted feed, unsoaked beet pulp, or large chunks of carrot/apple',
      'Dental pain preventing proper chewing or dehydration',
    ],
    symptoms: [
      'Green, frothy feed-stained saliva and mucus draining from BOTH nostrils',
      'Coughing, retching, extending head and neck low',
      'Anxious behavior, sweating, inability to swallow',
    ],
    firstAid: [
      'Remove all food and water immediately (drinking can flush feed into the lungs!).',
      'Keep the horse calm with head lowered to help saliva drain safely.',
      'Call your vet — they can sedate the horse to relax the esophagus and gently flush the blockage with a stomach tube.',
      'NEVER push a garden hose down the horse’s throat!',
    ],
    redFlags: [
      'Blockage lasting longer than 30–45 minutes',
      'Coughing, noisy breathing, or fever over the next 24–48 hours (sign of aspiration pneumonia)',
    ],
    prevention: [
      'Always soak beet pulp/pellets well, place large smooth rocks in the feed bin to slow fast eaters, cut treats into small flat strips, and keep teeth floated.',
    ],
    keywords: ['green snot', 'nasal discharge', 'feed from nose', 'gagging', 'drooling', 'esophagus'],
  },
  {
    id: 'gastric-ulcers',
    name: 'Equine Gastric Ulcer Syndrome (EGUS)',
    category: 'Digestive & Metabolic',
    severity: 'vet-soon',
    severityLabel: 'Vet Gastroscopy & Treatment',
    summary:
      'Painful erosions in the stomach lining caused by constant gastric acid production when the stomach sits empty.',
    causes: [
      'Long periods (>4 hours) without forage/hay',
      'High-starch grain diets, intense exercise/travel stress, or prolonged NSAID use (e.g., Bute)',
    ],
    symptoms: [
      'Girthiness (pinning ears, biting when saddling/tightening girth)',
      'Picky appetite, leaving grain, dull coat, or weight loss',
      'Reluctance to go forward, grinding teeth, or mild recurrent colic after meals',
    ],
    firstAid: [
      'Consult your vet about diagnosis (gastroscopy) and proven acid-suppressing medication (omeprazole / sucralfate).',
      'Increase continuous access to hay/forage and offer a small scoop of alfalfa/lucerne chaff 20–30 minutes before riding to buffer stomach acid.',
    ],
    redFlags: [
      'Acute colic symptoms or sudden refusal to eat/drink',
    ],
    prevention: [
      'Ad-lib forage or slow-feed hay nets, low-starch/high-fiber feed, pasture turnout, and minimizing stress.',
    ],
    keywords: ['ulcers', 'girthy', 'grinding teeth', 'picky eater', 'stomach', 'omeprazole'],
  },
  {
    id: 'ems',
    name: 'Equine Metabolic Syndrome (EMS)',
    category: 'Digestive & Metabolic',
    severity: 'vet-soon',
    severityLabel: 'Vet Blood Test & Diet Plan',
    summary:
      'A hormonal and metabolic disorder characterized by insulin dysregulation, regional fat deposits, and high risk of laminitis.',
    causes: [
      'Genetic predisposition ("good doer" breeds like ponies, Morgans, Warmbloods, Arabians) combined with excess calories and low exercise',
    ],
    symptoms: [
      'Cresty neck (hard fat deposit along the top of the neck) and fat pads behind shoulders or tailhead',
      'Recurrent mild foot soreness or full laminitis episodes',
      'Gaining weight easily on very little feed',
    ],
    firstAid: [
      'Arrange veterinary blood testing for resting/dynamic insulin levels.',
      'Transition to a low-NSC (<10% sugar+starch) soaked hay diet with a balanced vitamin/mineral balancer and regular exercise (if sound).',
    ],
    redFlags: [
      'Bounding digital pulses or foot tenderness — treat as acute laminitis immediately.',
    ],
    prevention: [
      'Maintain a healthy body condition score (4.5–5/9), restrict lush pasture, and keep horse in regular work.',
    ],
    keywords: ['cresty neck', 'overweight', 'insulin', 'good doer', 'laminitis risk', 'fat pads'],
  },
  {
    id: 'ppid',
    name: 'PPID (Equine Cushing’s Disease)',
    category: 'Digestive & Metabolic',
    severity: 'vet-soon',
    severityLabel: 'Vet Blood Test & Management',
    summary:
      'A common age-related pituitary gland disorder (usually horses 15+) causing hormone imbalance, delayed coat shedding, muscle loss, and laminitis risk.',
    causes: [
      'Age-related degeneration of dopamine-producing neurons regulating the pituitary gland',
    ],
    symptoms: [
      'Long, curly coat that fails to shed properly in spring (or patchy shedding)',
      'Loss of topline muscle ("pot-bellied" appearance)',
      'Increased drinking and urination, excessive sweating, lethargy',
      'Recurrent hoof abscesses, skin infections, or unexplained autumn laminitis',
    ],
    firstAid: [
      'Book an ACTH blood test with your vet — PPID is very manageable with daily medication (pergolide / Prascend).',
      'Clip heavy coats in warm weather and monitor hooves and teeth closely.',
    ],
    redFlags: [
      'Acute laminitis signs or rapid weight loss',
    ],
    prevention: [
      'Routine senior wellness checks and ACTH screening once horses reach their mid-teens.',
    ],
    keywords: ['cushings', 'curly coat', 'not shedding', 'pot belly', 'senior horse', 'excessive drinking'],
  },
  {
    id: 'sarcoids',
    name: 'Equine Sarcoids',
    category: 'Skin, Lumps & Wounds',
    severity: 'vet-soon',
    severityLabel: 'Vet Evaluation Recommended',
    summary:
      'The most common locally invasive skin tumor in horses (linked to Bovine Papillomavirus). They do not spread to internal organs but can grow aggressively if irritated.',
    causes: [
      'Bovine Papillomavirus (BPV) entering minor skin wounds, often carried by biting flies, combined with genetic susceptibility',
    ],
    symptoms: [
      'Occult: flat, hairless, slightly scaly grey circle (often mistaken for ringworm or rub marks)',
      'Verrucose: warty, crusty grey thickened patches',
      'Nodular / Fibroblastic: firm smooth lumps under skin OR fleshy, raw, bleeding ulcerated growths',
      'Common on inner thighs, groin, chest, sheath/udder, ears, or around eyes',
    ],
    firstAid: [
      'DO NOT cut, tie off, burn, or apply random over-the-counter creams — irritating a sarcoid can trigger aggressive explosive regrowth!',
      'Photograph the lump next to a ruler monthly to track size/shape changes.',
      'Have a vet evaluate and select targeted therapy (prescription topical cream, laser excision, or ligation).',
    ],
    redFlags: [
      'Rapid growth, ulceration/bleeding, or location near the eye or girth/bridle contact areas',
    ],
    prevention: [
      'Strong fly control and prompt, clean protection of minor summer wounds.',
    ],
    keywords: ['lump', 'tumor', 'wart', 'growth', 'nodule', 'hairless patch', 'fleshy'],
  },
  {
    id: 'melanoma',
    name: 'Equine Melanoma',
    category: 'Skin, Lumps & Wounds',
    severity: 'vet-soon',
    severityLabel: 'Vet Monitoring Recommended',
    summary:
      'Slow-growing dark pigment tumors very common in grey horses (affecting up to 80% of older greys). Often benign initially but can become problematic as they enlarge.',
    causes: [
      'Genetic mutation responsible for the greying coat gene causing pigment cell proliferation',
    ],
    symptoms: [
      'Firm, smooth, round dark/black nodules beneath the skin',
      'Most frequent under the dock of the tail, around the anus, sheath/vulva, lips, and parotid gland behind the jaw',
    ],
    firstAid: [
      'Measure and photograph nodules every 3–6 months.',
      'Have your vet inspect them at annual visits — early small lesions are far easier to treat or remove than large clusters.',
    ],
    redFlags: [
      'Ulcerated/bleeding lumps, difficulty passing manure (tail/anal obstruction), or lumps interfering with bridle/breathing',
    ],
    prevention: [
      'Cannot be prevented in grey horses, but early veterinary monitoring allows proactive management.',
    ],
    keywords: ['grey horse', 'black lump', 'under tail', 'nodule', 'tumor', 'jaw lump'],
  },
  {
    id: 'ringworm',
    name: 'Ringworm (Dermatophytosis)',
    category: 'Skin, Lumps & Wounds',
    severity: 'manageable',
    severityLabel: 'Contagious — Manageable',
    summary:
      'A contagious fungal skin infection (not an actual worm) causing circular hairless, flaky patches. Can spread to other horses and humans.',
    causes: [
      'Fungal spores (Trichophyton / Microsporum) spread by shared tack, rugs, grooming kits, or fence posts',
    ],
    symptoms: [
      'Distinct circular or oval patches of hair loss with grey, scaly crusts ("ash-like" skin)',
      'Usually non-itchy; common around girth, saddle area, face, and neck',
    ],
    firstAid: [
      'Wear gloves when handling and isolate grooming gear, saddle pads, and rugs.',
      'Wash affected areas with an equine antifungal wash (enilconazole / miconazole / chlorhexidine) per label/vet guidance.',
      'Disinfect tack, brushes, and stable surfaces with antifungal disinfectant.',
    ],
    redFlags: [
      'Secondary bacterial infection (pus, oozing, marked pain) or failure to improve after 2–3 weeks',
    ],
    prevention: [
      'Avoid sharing grooming kits and saddle pads between horses; wash hands after touching affected areas.',
    ],
    keywords: ['circular hair loss', 'fungal', 'scaly', 'contagious', 'girth patch', 'bald spots'],
  },
  {
    id: 'sweet-itch',
    name: 'Sweet Itch (Queensland Itch / Culicoides)',
    category: 'Skin, Lumps & Wounds',
    severity: 'manageable',
    severityLabel: 'Manageable Seasonal Allergy',
    summary:
      'Intense allergic reaction to the saliva of biting midges (Culicoides), causing relentless rubbing of the mane, tail, and midline.',
    causes: [
      'Hypersensitivity to biting midges, which are most active at dawn and dusk near still water in warmer months',
    ],
    symptoms: [
      'Rubbed-out mane ("hogged" patches) and broken/bald tailhead ("rat tail")',
      'Thickened, ridged, scabby, or bleeding skin along the crest, tail dock, and belly midline',
      'Constant itching against fences, trees, or stalls',
    ],
    firstAid: [
      'Break the itch-scratch cycle with a full-coverage breathable sweet-itch rug (with neck & belly flap) and fly mask.',
      'Soothe broken skin with gentle calamine/aloe/oatmeal washes or vet-prescribed anti-inflammatory creams.',
      'Apply effective midge repellent (permethrin/benzyl benzoate as advised) before dawn and dusk.',
    ],
    redFlags: [
      'Raw, oozing, infected open sores from rubbing',
    ],
    prevention: [
      'Start fly-rugging BEFORE midge season begins, stable at dawn/dusk with fans, and feed omega-3 (linseed/flax) supplementation.',
    ],
    keywords: ['rubbing tail', 'rubbing mane', 'itchy', 'midges', 'allergy', 'queensland itch'],
  },
  {
    id: 'hives',
    name: 'Hives (Urticaria)',
    category: 'Skin, Lumps & Wounds',
    severity: 'vet-soon',
    severityLabel: 'Monitor — Urgent if Breathing Affected',
    summary:
      'Sudden outbreak of soft, raised, flat-topped skin welts caused by an allergic reaction.',
    causes: [
      'Insect bites, new feed/supplement, fly spray/shampoo, bedding, plants, or medication reaction',
    ],
    symptoms: [
      'Multiple soft, raised circular lumps (pea to saucer sized) appearing rapidly across neck, shoulders, or body',
      'May indent briefly when pressed with a fingertip; occasionally itchy or oozing serum',
    ],
    firstAid: [
      'Check breathing immediately — ensure nostrils/throat are NOT swollen.',
      'Remove any suspected trigger (wash off new spray/shampoo with cool plain water; pause new feeds/supplements).',
      'Cold-hose to soothe mild hives; call your vet if hives persist beyond 24 hours, worsen, or cause discomfort.',
    ],
    redFlags: [
      'Swelling of lips, eyelids, muzzle, or noisy/labored breathing (anaphylaxis — EMERGENCY!)',
      'Hives accompanied by fever or lethargy',
    ],
    prevention: [
      'Introduce new products and feeds one at a time and patch-test topical sprays.',
    ],
    keywords: ['welts', 'bumps all over', 'allergic reaction', 'lumps', 'urticaria', 'sudden lumps'],
  },
  {
    id: 'cellulitis',
    name: 'Cellulitis / Lymphangitis',
    category: 'Skin, Lumps & Wounds',
    severity: 'emergency',
    severityLabel: 'Urgent Vet Required',
    summary:
      'Rapid, severe bacterial infection of the deep tissue beneath the skin (often a hind leg), causing dramatic painful "stovepipe" swelling.',
    causes: [
      'Bacteria entering through even a tiny invisible scratch, insect bite, or mud-fever crack',
    ],
    symptoms: [
      'Sudden, massive swelling of one leg (often from hock/knee down to fetlock)',
      'Extreme heat and pain when touching the skin; serum oozing through pores',
      'Moderate to severe lameness and fever (>38.5°C / 101.5°F)',
    ],
    firstAid: [
      'Call your veterinarian promptly — systemic antibiotics and anti-inflammatories are essential.',
      'Cold-hose gently for 15–20 minutes if the horse tolerates it.',
      'Do NOT bandage tightly over acutely swollen skin without vet guidance.',
    ],
    redFlags: [
      'High fever, non-weight-bearing lameness, or skin starting to split/slough',
    ],
    prevention: [
      'Keep lower-leg scratches clean and dry; inspect legs daily for small nicks or warmth.',
    ],
    keywords: ['stovepipe leg', 'swollen leg', 'hot leg', 'fever', 'oozing', 'infection', 'lymphangitis'],
  },
  {
    id: 'proud-flesh',
    name: 'Proud Flesh (Bulging Wound Overgrowth)',
    category: 'Skin, Lumps & Wounds',
    severity: 'vet-soon',
    severityLabel: 'Vet Trimming Needed',
    summary:
      'Overgrowth of bumpy, pink-red fleshy healing tissue bulging above the skin edges of lower-leg wounds, preventing normal skin closure.',
    causes: [
      'High movement and minimal soft tissue on horses’ lower legs (below knee/hock), wound contamination, or irritating caustics/ointments',
    ],
    symptoms: [
      'Cauliflower-like, moist, pale-pink or red spongy tissue rising above the surrounding wound edge',
      'Bleeds very easily when bumped, yet has NO nerve endings (not painful itself)',
    ],
    firstAid: [
      'Keep the wound clean and protected with non-stick sterile dressings and supportive bandaging.',
      'Avoid caustic home remedies (like copper sulfate powder) which damage healthy skin edges.',
      'Have a vet trim back excess granulation tissue cleanly (painless to the horse) and prescribe targeted topical treatment.',
    ],
    redFlags: [
      'Foul pus, swelling, lameness, or wound located over a joint/tendon',
    ],
    prevention: [
      'Prompt veterinary suturing/care for lower-leg wounds, clean moist wound bandaging, and restricting excessive movement.',
    ],
    keywords: ['wound overgrowth', 'fleshy lump', 'lower leg wound', 'cauliflower', 'not healing'],
  },
  {
    id: 'puncture-wound',
    name: 'Puncture & Joint-Proximity Wounds',
    category: 'Skin, Lumps & Wounds',
    severity: 'emergency',
    severityLabel: 'Veterinary Emergency',
    summary:
      'Deep narrow wounds (nails, wire, splinters, kicks) that look tiny on the outside but can seed deadly infection into joints, tendon sheaths, or cavities.',
    causes: [
      'Stepping on nails/metal, staking on branches/fencing, kicks from shod hooves',
    ],
    symptoms: [
      'Small entry hole that may barely bleed initially',
      'Clear sticky straw-colored/amber fluid dripping (possible synovial joint fluid!)',
      'Rapid onset lameness, heat, or swelling around a knee, hock, fetlock, or pastern',
    ],
    firstAid: [
      'If a penetrating object (nail/stick) is STILL embedded, leave it in place if safe and call your vet immediately.',
      'Flush gently with sterile saline (or clean cool water) ONLY on the surface — do NOT squirt harsh antiseptics like peroxide or undiluted iodine inside.',
      'Cover with a clean sterile dressing and call your vet right away for any wound near a joint or tendon sheath.',
      'Check tetanus vaccination status immediately.',
    ],
    redFlags: [
      'ANY puncture or cut over a joint (knee, hock, fetlock, stifle, coffin joint) or tendon sheath',
      'Sticky yellow/clear fluid leaking or worsening lameness',
    ],
    prevention: [
      'Regularly walk paddocks to clear nails, wire, broken boards, and sharp debris; keep tetanus boosters up to date.',
    ],
    keywords: ['puncture', 'nail', 'wire cut', 'joint fluid', 'deep wound', 'kick', 'synovial'],
  },
  {
    id: 'equine-asthma',
    name: 'Equine Asthma (Heaves)',
    category: 'Respiratory & Infectious',
    severity: 'vet-soon',
    severityLabel: 'Vet Diagnosis & Dust Control',
    summary:
      'Chronic allergic airway inflammation triggered by dust, mold spores, and barn ammonia — similar to human asthma.',
    causes: [
      'Dusty or moldy hay, straw bedding, poorly ventilated barns, or seasonal pollen',
    ],
    symptoms: [
      'Frequent coughing (especially at start of exercise or when eating hay)',
      'Flared nostrils, rapid breathing at rest, or visible abdominal effort ("heave line")',
      'White mucus from nostrils and reduced stamina/exercise intolerance',
    ],
    firstAid: [
      'Maximize 24/7 outdoor pasture turnout whenever possible.',
      'Soak or steam all hay before feeding (or switch to dust-free haylage) and feed from the ground so airways drain.',
      'Consult your vet for airway-opening medications (bronchodilators) or inhaled steroids for flare-ups.',
    ],
    redFlags: [
      'Severe labored breathing at rest, flared nostrils, bluish/pale gums, or fever (rule out pneumonia)',
    ],
    prevention: [
      'Never feed moldy hay, soak dry hay, use low-dust shavings, and sweep barns only when horses are outside.',
    ],
    keywords: ['cough', 'heaves', 'breathing', 'dusty hay', 'wheezing', 'snot', 'asthma'],
  },
  {
    id: 'strangles',
    name: 'Strangles (Streptococcus equi)',
    category: 'Respiratory & Infectious',
    severity: 'emergency',
    severityLabel: 'Highly Contagious — Isolate & Call Vet',
    summary:
      'A highly contagious bacterial upper-respiratory infection causing high fever, thick nasal discharge, and abscessed lymph nodes around the throat and jaw.',
    causes: [
      'Streptococcus equi bacteria spread nose-to-nose or via shared water troughs, buckets, hands, and gear',
    ],
    symptoms: [
      'High fever (often 39.5–41°C / 103–106°F) and dull appetite',
      'Thick yellow-white creamy pus draining from nostrils',
      'Painful hot swelling under the jaw or behind the cheeks that ruptures into abscesses',
      'Standing with head/neck extended due to sore throat',
    ],
    firstAid: [
      'ISOLATE the horse immediately from all other horses and stop all barn movement!',
      'Call your vet for nasal swab/PCR confirmation and biosecurity protocol.',
      'Use dedicated buckets, boots, and coveralls; wash hands and disinfect thoroughly after handling.',
    ],
    redFlags: [
      'Noisy, labored breathing ("strangling" sound) from swollen throat lymph nodes — urgent emergency!',
    ],
    prevention: [
      'Quarantine new arrivals for 14–21 days with twice-daily temperature checks; avoid communal water troughs at shows; vaccinate per vet advice.',
    ],
    keywords: ['fever', 'yellow snot', 'swollen throat', 'jaw abscess', 'contagious', 'lymph nodes'],
  },
  {
    id: 'corneal-ulcer',
    name: 'Corneal Ulcer & Eye Injury',
    category: 'Eyes & Dental',
    severity: 'emergency',
    severityLabel: 'Same-Day Vet Emergency',
    summary:
      'A scratch or erosion on the clear surface of the eye. Horse eyes deteriorate very rapidly and can develop severe "melting" ulcers within 24 hours.',
    causes: [
      'Scratch from hay stalks, branches, dust/grit, fly irritation, or trauma',
    ],
    symptoms: [
      'Squinting or holding one eye tightly shut',
      'Excessive tearing, swollen eyelids, light sensitivity',
      'Cloudy, bluish, or white haze on the eye surface',
    ],
    firstAid: [
      'Call your vet the SAME DAY for a quick green-dye eye scratch test (fluorescein stain).',
      'NEVER put leftover human or steroid eye ointments into an unexamined eye — steroids can catastrophically worsen corneal ulcers!',
      'Move the horse out of bright sunlight into a shaded area or fit a clean UV fly mask to prevent rubbing.',
    ],
    redFlags: [
      'Cloudy/white spot on eye, constricted pinpoint pupil, yellow pus, or eye held completely closed',
    ],
    prevention: [
      'Use well-fitted fly masks in summer, feed hay at lower levels to reduce dust falling into eyes, and check paddocks for low protruding twigs.',
    ],
    keywords: ['squinting', 'weepy eye', 'cloudy eye', 'swollen eyelid', 'eye injury', 'blindness'],
  },
  {
    id: 'dental-points',
    name: 'Sharp Dental Points & Hooks',
    category: 'Eyes & Dental',
    severity: 'manageable',
    severityLabel: 'Equine Dentist / Vet Float',
    summary:
      'Because horse teeth erupt continuously and wear unevenly, razor-sharp enamel edges form along the molars, cutting the cheeks and tongue.',
    causes: [
      'Normal continuous tooth eruption combined with softer processed feeds requiring less side-to-side grinding',
    ],
    symptoms: [
      'Quidding (dropping half-chewed balls of hay/grass from the mouth)',
      'Head tossing, fighting the bit, stiffness on one rein',
      'Whole undigested grain in manure, foul breath, or cheek swelling',
    ],
    firstAid: [
      'Book a qualified equine vet or certified equine dental technician (EDT) for a full speculum exam and float.',
      'Check the mouth/gums gently for lodged sticks or thorns if symptoms started suddenly.',
    ],
    redFlags: [
      'Foul one-sided nasal discharge (possible tooth root abscess), facial swelling, or inability to eat',
    ],
    prevention: [
      'Routine dental checks every 6–12 months (every 6 months for young horses under 5 and seniors over 18).',
    ],
    keywords: ['teeth', 'quidding', 'dropping feed', 'head tossing', 'bit resistance', 'float', 'bad breath'],
  },
];

const CATEGORY_REMAP = {
  'Hoof & Leg': 'Hoof, Leg & Back',
  'Respiratory & Infectious': 'Respiratory, Neuro & Infectious',
};

function mergeRefs(...lists) {
  const seen = new Set();
  const out = [];
  for (const list of lists) {
    for (const ref of list || []) {
      if (ref?.url && !seen.has(ref.url)) {
        seen.add(ref.url);
        out.push(ref);
      }
    }
  }
  return out;
}

const ENRICHED_CORE = CORE_EQUINE_AILMENTS.map((item) => ({
  ...item,
  category: CATEGORY_REMAP[item.category] || item.category,
  references: mergeRefs(item.references, EXISTING_AILMENT_REFERENCES[item.id], ADDITIONAL_AILMENT_REFERENCES[item.id]),
}));

const ENRICHED_PART1 = EXTRA_AILMENTS_PART1.map((item) => ({
  ...item,
  references: mergeRefs(item.references, ADDITIONAL_AILMENT_REFERENCES[item.id]),
}));

export const EQUINE_AILMENTS = [
  ...ENRICHED_CORE,
  ...ENRICHED_PART1,
  ...EXTRA_AILMENTS_PART2,
  ...EXTRA_AILMENTS_PART3,
];
