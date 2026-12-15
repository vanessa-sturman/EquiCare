// Additional plain-English equine guides: Neuro, Infectious, Digestive & Barn Care Skills
// Plus curated reference link map for existing ailments

export const EXTRA_AILMENTS_PART2 = [
  {
    id: 'ryegrass-staggers',
    name: 'Perennial Ryegrass Staggers (Grass Staggers)',
    category: 'Respiratory, Neuro & Infectious',
    severity: 'vet-soon',
    severityLabel: 'Move Off Pasture & Call Vet',
    summary:
      'A common New Zealand seasonal nervous-system condition caused by lolitrem B toxins produced by endophyte fungus living inside stressed perennial ryegrass.',
    causes: [
      'Grazing high-endophyte perennial ryegrass, especially in warm dry late summer/autumn or when pasture is chewed very short (toxins concentrate in the base of the grass and seed heads)',
    ],
    symptoms: [
      'Sudden spookiness, hyper-alertness, jumpiness, or unusual nervousness',
      'Fine muscle trembling, head nodding, ear flicking, or stiff-legged gait',
      'Staggering, swaying behind, "plaiting" front feet, or stumbling/falling when hurried or stressed',
    ],
    firstAid: [
      'Move the horse QUIETLY and SLOWLY off the ryegrass paddock immediately—rushing can trigger a dangerous fall.',
      'Place in a safe flat yard or endophyte-free paddock and feed safe non-ryegrass hay (meadow/lucerne/oaten hay).',
      'Call your vet to rule out other neurological emergencies (like tetanus or spinal injury) and discuss a proven mycotoxin binder.',
      'Most mild-to-moderate cases recover completely within 1–2 weeks once off toxic grass.',
    ],
    redFlags: [
      'Horse collapses, cannot stand safely, shows fever, or develops a stiff locked jaw (rule out tetanus or acute brain/spinal disease immediately)',
    ],
    prevention: [
      'Never let horses chew perennial ryegrass down to the bare base in dry summer/autumn; feed safe hay during high-risk months and consider reseeding paddocks with horse-safe low-endophyte grasses.',
    ],
    keywords: ['ryegrass', 'staggers', 'grass staggers', 'lolitrem', 'endophyte', 'spooky', 'tremors', 'wobbly', 'nz'],
    references: [
      { label: 'Totally Vets NZ: Perennial Ryegrass Staggers', url: 'https://totallyvets.co.nz/perennial-ryegrass-staggers/' },
      { label: 'Mad Barn: Staggers in Horses', url: 'https://madbarn.com/staggers-in-horses/' },
    ],
  },
  {
    id: 'tetanus',
    name: 'Tetanus (Lockjaw)',
    category: 'Respiratory, Neuro & Infectious',
    severity: 'emergency',
    severityLabel: 'Life-Threatening Emergency',
    summary:
      'A deadly bacterial toxin infection that horses are extraordinarily sensitive to, causing severe body-wide muscle rigidity—yet almost 100% preventable with routine vaccination.',
    causes: [
      'Clostridium tetani spores (found everywhere in soil and manure) entering through puncture wounds, hoof abscesses, cuts, or surgical sites in unvaccinated or overdue horses',
    ],
    symptoms: [
      'Stiff "sawhorse" stance with legs braced out and tail held stiffly elevated',
      'Prolapsed third eyelid (pink membrane flashing across the inner corner of the eye when startled)',
      'Flared nostrils, rigid ears, tight jaw ("lockjaw") making eating/drinking impossible, and extreme sensitivity to noise/light',
    ],
    firstAid: [
      'Call your veterinarian IMMEDIATELY—early antitoxin, antibiotics, sedation, and intensive care are critical.',
      'Keep the horse in a quiet, darkened, deeply bedded stall with minimal noise or handling.',
    ],
    redFlags: [
      'Any unvaccinated/overdue horse sustaining a puncture wound, hoof abscess, or deep cut needs an immediate vet-given Tetanus booster/antitoxin BEFORE symptoms ever appear!',
    ],
    prevention: [
      'Keep Tetanus vaccinations strictly current! Every horse needs an initial 2-shot course (4 weeks apart), a 12-month booster, and regular boosters per your vet’s schedule.',
    ],
    keywords: ['tetanus', 'lockjaw', 'sawhorse', 'third eyelid', 'stiff', 'puncture', 'vaccine'],
    references: [
      { label: 'Mad Barn: Tetanus in Horses', url: 'https://madbarn.com/tetanus-in-horses/' },
      { label: 'Totally Vets NZ: Vaccinations', url: 'https://totallyvets.co.nz/vaccinations/' },
    ],
  },
  {
    id: 'sepsis-endotoxemia',
    name: 'Sepsis & Toxic Shock (Endotoxemia)',
    category: 'Respiratory, Neuro & Infectious',
    severity: 'emergency',
    severityLabel: 'Critical Vet Emergency',
    summary:
      'A life-threatening body-wide inflammatory crisis when bacteria or gut toxins spill into the bloodstream, rapidly damaging circulation and hooves.',
    causes: [
      'Severe colic, colitis/diarrhea, grain overload, retained placenta in mares, or deep untreated infections/pneumonia',
    ],
    symptoms: [
      'Dark red, muddy, or purple-tinged gums with a dark "toxic line" above the teeth',
      'Very fast heart rate (>60 bpm), high fever OR abnormally cold ears/legs, sweating, and dullness',
      'Rapid onset acute laminitis (pounding digital pulses) and dehydration',
    ],
    firstAid: [
      'Call your veterinarian IMMEDIATELY — IV fluids, anti-endotoxin therapy, and hospital care are urgent.',
      'Check and record Temperature, Heart Rate, Breathing, and Gum Color while waiting for the vet.',
    ],
    redFlags: [
      'Purple/brick-red gums, heart rate over 60 bpm, trembling, collapse, or severe diarrhea',
    ],
    prevention: [
      'Treat colic, diarrhea, grain raids, and deep wounds early; never leave feed rooms unlocked.',
    ],
    keywords: ['sepsis', 'toxic shock', 'endotoxemia', 'purple gums', 'toxic line', 'high heart rate', 'emergency'],
    references: [
      { label: 'Mad Barn: Sepsis & Toxic Shock in Horses', url: 'https://madbarn.com/sepsis-toxic-shock-in-horses/' },
    ],
  },
  {
    id: 'coughs-colds-respiratory',
    name: 'Coughs, Colds & Performance Airway Disease',
    category: 'Respiratory, Neuro & Infectious',
    severity: 'vet-soon',
    severityLabel: 'Check Temp & Vet Exam',
    summary:
      'Upper and lower airway irritation ranging from contagious viral colds (like Equine Herpesvirus) to dust-triggered airway mucus that limits athletic stamina.',
    causes: [
      'Respiratory viruses spread at shows/barns (EHV-1/4, rhinitis viruses)',
      'Barn dust, moldy hay, arena dust, or ammonia irritating small airways (Mild/Moderate Equine Asthma)',
    ],
    symptoms: [
      'Clear watery or white-yellow nasal discharge and occasional or frequent coughing',
      'Slow recovery after exercise, reduced stamina, or mild fever (if viral/bacterial)',
      'Swollen lymph nodes under the jaw in infectious cases',
    ],
    firstAid: [
      'Check rectal temperature first! If fever (>38.5°C / 101.5°F) or thick yellow pus is present, isolate from other horses and call your vet (rule out Strangles).',
      'Rest the horse from hard riding until coughing and fever completely clear.',
      'Maximize outdoor turnout and soak or steam dry hay to keep inhaled dust minimal.',
    ],
    redFlags: [
      'Fever above 38.5°C (101.5°F), thick creamy yellow nasal pus, painful throat swellings, or labored breathing at rest',
    ],
    prevention: [
      'Quarantine newly arriving horses for 14 days, avoid shared water troughs at events, keep stables airy, and feed clean soaked/dust-free forage.',
    ],
    keywords: ['cough', 'cold', 'snot', 'nasal discharge', 'virus', 'ehv', 'performance', 'airway', 'mucus'],
    references: [
      { label: 'Totally Vets NZ: Coughs & Colds', url: 'https://totallyvets.co.nz/coughs-and-colds/' },
      { label: 'Totally Vets NZ: Respiratory Disease in Performance Horses', url: 'https://totallyvets.co.nz/respiratory-disease-in-performance-horses/' },
    ],
  },
  {
    id: 'lyme-disease',
    name: 'Lyme Disease (Tick-Borne Infection)',
    category: 'Respiratory, Neuro & Infectious',
    severity: 'vet-soon',
    severityLabel: 'Vet Blood Test & Antibiotics',
    summary:
      'A bacterial infection transmitted by infected deer/blacklegged ticks (endemic in parts of North America & Europe; rare/absent in NZ unless imported) causing shifting lameness and skin sensitivity.',
    causes: [
      'Bite from a tick carrying Borrelia burgdorferi bacteria (typically attached for 24+ hours)',
    ],
    symptoms: [
      'Vague shifting-leg lameness, chronic stiffness, or generalized body soreness',
      'Skin hypersensitivity (flinching sharply when brushed or saddled) and mood/behavior changes',
      'Occasional eye inflammation (uveitis) or neurological signs',
    ],
    firstAid: [
      'Remove attached ticks promptly using fine tweezers/tick hook close to the skin without squeezing the tick body.',
      'Consult your vet for targeted blood testing and prescription antibiotic therapy if living in or traveling from a Lyme-endemic region.',
    ],
    redFlags: [
      'Sudden stumbling, head tilt, trouble swallowing, or painful squinting eye',
    ],
    prevention: [
      'Daily tick checks after wooded/brush rides (check chest, belly, ears, and tail), plus vet-recommended tick repellents in endemic areas.',
    ],
    keywords: ['lyme', 'tick', 'shifting lameness', 'skin sensitive', 'borrelia'],
    references: [
      { label: 'Mad Barn: Lyme Disease in Horses', url: 'https://madbarn.com/lyme-disease-in-horses/' },
    ],
  },
  {
    id: 'hindgut-ulcers',
    name: 'Hindgut Ulcers (Right Dorsal Colitis)',
    category: 'Digestive & Metabolic',
    severity: 'vet-soon',
    severityLabel: 'Vet Ultrasound & Diet Adjustment',
    summary:
      'Painful irritation and ulceration in the large intestine (hindgut), distinct from stomach ulcers—often linked to excess painkillers (NSAIDs like Bute) or high-starch grain diets.',
    causes: [
      'High or prolonged doses of anti-inflammatory painkillers (Bute / Flunixin), especially if dehydrated',
      'Large grain/starch meals spilling undigested starch into the hindgut and lowering gut pH',
    ],
    symptoms: [
      'Loose cow-pat manure, diarrhea, or watery liquid alongside normal droppings',
      'Sensitivity around the right flank, girthiness, poor weight, or mild colic after eating',
      'Swelling under the belly/jaw (edema) in severe protein-losing cases',
    ],
    firstAid: [
      'Speak to your vet before giving any more NSAID painkillers (like Bute) — they worsen hindgut ulcers!',
      'Shift to a low-starch, high-digestible-fiber diet (good hay, soaked beet pulp/pelleted fiber, small frequent meals) per veterinary guidance.',
    ],
    redFlags: [
      'Profuse watery diarrhea, fever, lethargy, or belly/jaw swelling (urgent vet care required)',
    ],
    prevention: [
      'Use the lowest effective NSAID dose only as prescribed, keep horses well hydrated, and feed a forage-first, low-starch diet.',
    ],
    keywords: ['hindgut', 'colitis', 'bute', 'nsaid', 'loose manure', 'diarrhea', 'flank sensitive'],
    references: [
      { label: 'Mad Barn: Hindgut Ulcers in Horses', url: 'https://madbarn.com/hindgut-ulcers-in-horses/' },
    ],
  },
  {
    id: 'eye-conditions-overview',
    name: 'Equine Eye Conditions (Uveitis, Conjunctivitis & Injury)',
    category: 'Eyes & Dental',
    severity: 'emergency',
    severityLabel: 'Same-Day Vet Evaluation',
    summary:
      'Horses have large protruding eyes prone to scratches, infections, blocked tear ducts, and Equine Recurrent Uveitis (painful internal eye inflammation). All painful eyes need prompt vet checks.',
    causes: [
      'Hay/twig scratches, summer flies/dust, autoimmune internal inflammation (ERU / Moon Blindness), or eyelid lumps',
    ],
    symptoms: [
      'Squinting, holding the eye closed, excessive watery tearing, or thick yellow-green discharge',
      'Red swollen eyelids, bluish/cloudy surface haze, or a tiny pinpoint pupil',
      'Shying away from bright sunlight or rubbing the face on legs/fences',
    ],
    firstAid: [
      'Book a SAME-DAY vet visit—only a vet with fluorescein dye and an ophthalmoscope can tell a scratch from internal uveitis.',
      'Move the horse into shade or fit a clean UV fly mask to stop rubbing and bright light pain.',
      'NEVER put leftover steroid or human ointments into an unexamined eye.',
    ],
    redFlags: [
      'Eye held tightly shut, cloudiness/white spot, blood inside the eye, or sudden vision loss',
    ],
    prevention: [
      'Clean UV fly masks in summer, low-level hay feeding to reduce falling chaff dust, and regular paddock checks for sharp protruding twigs.',
    ],
    keywords: ['eye', 'uveitis', 'moon blindness', 'conjunctivitis', 'weepy eye', 'squinting', 'cloudy'],
    references: [
      { label: 'Mad Barn: Eye Conditions in Horses', url: 'https://madbarn.com/eye-conditions-in-horses/' },
      { label: 'Totally Vets NZ: Corneal Ulcers of the Eye', url: 'https://totallyvets.co.nz/corneal-ulcers-of-the-eye/' },
    ],
  },
  {
    id: 'assessing-pain',
    name: 'How to Assess Pain in Horses (Barn Skill Guide)',
    category: 'Care Skills & Guides',
    severity: 'manageable',
    severityLabel: 'Essential Owner Skill',
    summary:
      'As prey animals, horses hide pain quietly. Learning the Horse Grimace Scale (facial cues), posture clues, and baseline vitals helps you catch illness early.',
    causes: [
      'Pain can come from hooves, joints, back/saddle, stomach ulcers, teeth, eyes, or colic',
    ],
    symptoms: [
      'Facial cues (Horse Grimace Scale): stiffly backward-angled ears, tight tense eyelids ("worry triangle" above eye), clenched tight mouth/chin, and flared tense nostrils',
      'Body clues: standing isolated facing the back of the stall/paddock, low head, shifting weight constantly, or resting a front hoof forward',
      'Under-saddle clues: pinning ears, tail swishing, hollow back, refusing transitions, or sudden "naughtiness" (often pain, not attitude!)',
    ],
    firstAid: [
      'Check resting TPR vitals (Temp 37.2–38.3°C, Heart Rate 28–44 bpm, Breathing 8–16/min) and compare to your horse’s logged normal baseline.',
      'Check hooves for heat/digital pulses, run hands down all four legs and back, and note appetite and manure output.',
      'Film a short video of the behavior or movement to show your vet.',
    ],
    redFlags: [
      'Heart rate >60 bpm, pawing/rolling, sweating at rest, refusing food/water, or sudden severe lameness — call your vet immediately',
    ],
    prevention: [
      'Log resting vitals and a sound baseline trot video while your horse is healthy so subtle changes jump out right away.',
    ],
    keywords: ['pain', 'grimace scale', 'ears back', 'behavior', 'vitals', 'how to tell if horse is in pain'],
    references: [
      { label: 'Totally Vets NZ: Assessing Pain in Horses', url: 'https://totallyvets.co.nz/assessing-pain-in-horses/' },
      { label: 'Mad Barn: Care & Management Guides', url: 'https://madbarn.com/category/care-management/' },
    ],
  },
  {
    id: 'wound-wise-guide',
    name: 'Wound Wise: Smart Equine Wound Care (Barn Skill Guide)',
    category: 'Care Skills & Guides',
    severity: 'manageable',
    severityLabel: 'Essential First-Aid Guide',
    summary:
      'Knowing which wounds can be cleaned safely at home and which need an immediate vet call saves horses from life-threatening joint infections and proud flesh.',
    causes: [
      'Fencing wire, paddock kicks, branches, nails, or stable hardware',
    ],
    symptoms: [
      'Assess 4 things first: (1) Location (near a joint, tendon sheath, or eye?), (2) Depth (full-thickness skin flap or puncture?), (3) Bleeding (spurting vs. mild ooze?), and (4) Soundness (is the horse lame?).',
    ],
    firstAid: [
      'Control active bleeding with firm steady pressure using clean gauze/towel and a snug bandage.',
      'For shallow grazes away from joints: gently rinse with sterile saline (or clean cool running water) and apply plain wound hydrogel or medical Manuka honey.',
      'Do NOT put hydrogen peroxide, alcohol, purple sprays, or thick greasy creams into wounds a vet may need to stitch!',
      'Always check Tetanus vaccination status in your Care Log.',
    ],
    redFlags: [
      'ANY cut or puncture near a knee, hock, fetlock, stifle, hoof, or eye; sticky straw-colored joint fluid; exposed white tendon/bone; gaping flaps; or lameness',
    ],
    prevention: [
      'Keep a clean stocked equine first-aid kit (sterile saline, non-stick dressings, vet wrap, gamgee, digital thermometer, blunt scissors) and check paddock fences weekly.',
    ],
    keywords: ['wound care', 'first aid kit', 'saline', 'bleeding', 'stitches', 'bandage', 'manuka honey'],
    references: [
      { label: 'Totally Vets NZ: Wound Wise', url: 'https://totallyvets.co.nz/wound-wise/' },
    ],
  },
  {
    id: 'nz-vaccinations-guide',
    name: 'Horse Vaccinations Guide (NZ & Core Schedule)',
    category: 'Care Skills & Guides',
    severity: 'manageable',
    severityLabel: 'Preventative Care Guide',
    summary:
      'Core and lifestyle vaccinations protect horses from fatal soil bacteria (Tetanus) and contagious barn outbreaks (Strangles, Herpesvirus).',
    causes: [
      'Tetanus spores live permanently in NZ soil; Strangles and EHV spread rapidly whenever horses mix at shows, pony club, grazing, or travel',
    ],
    symptoms: [
      'Mild temporary neck stiffness or small warm lump at the injection site for 24–48 hours is normal after vaccination.',
    ],
    firstAid: [
      'Tetanus (CORE for EVERY horse): Initial 2-dose course 4 weeks apart, booster at 1 year, then every 2–5 years (or annually in 2-in-1 boosters) per your vet.',
      'Strangles (Recommended for traveling/grazing/boarding horses): Initial course of 3 injections (2 weeks apart), then annual boosters (often combined with Tetanus as 2-in-1).',
      'Equine Herpesvirus (EHV-1/4): Essential for pregnant mares and traveling competition horses per vet protocol.',
    ],
    redFlags: [
      'High fever, spreading hot neck abscess, hives, or difficulty breathing after an injection — call your vet right away',
    ],
    prevention: [
      'Log every vaccination date and batch number in EquiCare’s Care & Vitals tab so reminders keep your horse protected.',
    ],
    keywords: ['vaccinations', 'vaccine', 'tetanus', 'strangles', 'ehv', '2-in-1', 'nz schedule', 'booster'],
    references: [
      { label: 'Totally Vets NZ: Vaccinations', url: 'https://totallyvets.co.nz/vaccinations/' },
    ],
  },
  {
    id: 'injection-technique-guide',
    name: 'Safe Equine Injection Technique (Vet-Guided Reference)',
    category: 'Care Skills & Guides',
    severity: 'vet-soon',
    severityLabel: 'Only Under Vet Instruction',
    summary:
      'Educational overview of intramuscular (IM) neck injection safety landmarks for owners who have been specifically trained and instructed by their veterinarian.',
    causes: [
      'Poor needle placement, dirty skin, or injecting into a blood vessel can cause severe neck abscesses, nerve damage, or fatal drug reactions',
    ],
    symptoms: [
      'Always confirm with your vet whether a medication is strictly Intramuscular (IM) vs. Intravenous (IV — vet only!).',
    ],
    firstAid: [
      'Locate the safe IM Neck Triangle: below the thick crest/nuchal ligament, above the cervical spine bones, and roughly a hand’s width in front of the shoulder blade.',
      'Use a brand-new sterile needle and syringe on clean, dry skin (never inject through caked mud or wet manure).',
      'CRITICAL SAFETY STEP: Once the needle is seated in the muscle, pull back gently on the plunger (aspirate) for 2–3 seconds. If ANY blood appears, stop, withdraw, and pick a new clean site with a fresh needle!',
      'Dispose of used needles safely in a rigid sharps container.',
    ],
    redFlags: [
      'Sudden staggering, excitement, collapse during/right after injection (accidental blood vessel injection — EMERGENCY!), or hot painful swelling/fever 2–4 days later',
    ],
    prevention: [
      'Ask your vet to demonstrate hands-on before you ever give your first injection, and never give IV injections yourself.',
    ],
    keywords: ['injection', 'needle', 'neck triangle', 'intramuscular', 'aspirate', 'penicillin', 'vaccine shot'],
    references: [
      { label: 'Totally Vets NZ: Injection Technique', url: 'https://totallyvets.co.nz/injection-technique/' },
    ],
  },
  {
    id: 'joint-anatomy-basics',
    name: 'Horse Joint Anatomy & Care Basics',
    category: 'Care Skills & Guides',
    severity: 'manageable',
    severityLabel: 'Educational Reference',
    summary:
      'Understanding how a horse’s key joints (coffin, pastern, fetlock, knee, hock, stifle) are built explains why swelling, heat, or tiny wounds over joints must be taken so seriously.',
    causes: [
      'Every high-motion joint is a sealed capsule lined by a membrane that makes slippery synovial fluid to cushion smooth cartilage over bone ends',
    ],
    symptoms: [
      'Healthy joints feel cool, tight, and dry with matching shape left vs. right.',
      'Early trouble shows up as warm skin, soft puffy fluid pockets ("windpuffs" or joint effusion), or stiffness on tight turns.',
    ],
    firstAid: [
      'Run your hands gently down all four legs daily so you immediately notice new warmth, puffiness, or tiny scabs over a knee, hock, or fetlock.',
      'Compare left vs. right leg side-by-side whenever unsure.',
    ],
    redFlags: [
      'ANY puncture or cut directly over a knee, hock, fetlock, stifle, or coronary band—bacteria inside a sealed joint capsule destroys cartilage within hours',
    ],
    prevention: [
      'Regular balanced farrier trims, steady fitness conditioning, safe footing, and daily leg checks.',
    ],
    keywords: ['joint anatomy', 'fetlock', 'hock', 'knee', 'stifle', 'coffin joint', 'synovial', 'windpuffs'],
    references: [
      { label: 'Mad Barn: Horse Joint Anatomy', url: 'https://madbarn.com/horse-joint-anatomy/' },
      { label: 'Totally Vets NZ: Horses’ Joints & Arthritis', url: 'https://totallyvets.co.nz/horses-joints-and-arthritis/' },
    ],
  },
];

// Attach curated reference links to our existing 24 core ailments too!
export const EXISTING_AILMENT_REFERENCES = {
  laminitis: [
    { label: 'Mad Barn: Laminitis in Horses', url: 'https://madbarn.com/laminitis-in-horses/' },
    { label: 'Mad Barn: Preventing Laminitis', url: 'https://madbarn.com/preventing-laminitis-in-horses/' },
    { label: 'Mad Barn: Founder in Horses', url: 'https://madbarn.com/founder-in-horses/' },
  ],
  'tendon-strain': [
    { label: 'Mad Barn: Tendon Injuries in Horses', url: 'https://madbarn.com/tendon-injuries-in-horses/' },
    { label: 'Mad Barn: Ligament Injuries in Horses', url: 'https://madbarn.com/ligament-injuries-in-horses/' },
  ],
  'mud-fever': [
    { label: 'Totally Vets NZ: Mud Fever (Dermatophilosis)', url: 'https://totallyvets.co.nz/mud-fever-dermatophiosis/' },
    { label: 'Mad Barn: Equine Pastern Dermatitis', url: 'https://madbarn.com/equine-pastern-dermatitis/' },
  ],
  'rain-scald': [
    { label: 'Mad Barn: Rain Scald in Horses', url: 'https://madbarn.com/rain-scald-in-horses/' },
  ],
  colic: [
    { label: 'Totally Vets NZ: Colic', url: 'https://totallyvets.co.nz/colic/' },
    { label: 'Mad Barn: Colic in Horses', url: 'https://madbarn.com/colic-in-horses/' },
  ],
  'gastric-ulcers': [
    { label: 'Totally Vets NZ: Stomach Ulcers', url: 'https://totallyvets.co.nz/stomach-ulcers/' },
    { label: 'Totally Vets NZ: Tips for Managing Gastric Ulcers', url: 'https://totallyvets.co.nz/tips-for-managing-gastric-ulcers-in-horses/' },
    { label: 'Mad Barn: Equine Gastric Ulcers', url: 'https://madbarn.com/equine-gastric-ulcers/' },
  ],
  ppid: [
    { label: 'Totally Vets NZ: PPID (Cushing’s)', url: 'https://totallyvets.co.nz/ppid/' },
  ],
  sarcoids: [
    { label: 'Totally Vets NZ: Equine Sarcoids', url: 'https://totallyvets.co.nz/equine-sarcoids/' },
  ],
  melanoma: [
    { label: 'Mad Barn: Melanomas in Horses', url: 'https://madbarn.com/melanomas-in-horses/' },
  ],
  ringworm: [
    { label: 'Mad Barn: Ringworm / Girth Itch in Horses', url: 'https://madbarn.com/ringworm-girth-itch-in-horses/' },
  ],
  cellulitis: [
    { label: 'Totally Vets NZ: Cellulitis in the Horse', url: 'https://totallyvets.co.nz/cellulitis-in-the-horse/' },
  ],
  'puncture-wound': [
    { label: 'Totally Vets NZ: Wound Wise', url: 'https://totallyvets.co.nz/wound-wise/' },
  ],
  strangles: [
    { label: 'Totally Vets NZ: Strangles', url: 'https://totallyvets.co.nz/strangles/' },
    { label: 'Mad Barn: Strangles in Horses', url: 'https://madbarn.com/strangles-in-horses/' },
    { label: 'Strangles Handbook (3rd Ed. PDF)', url: 'https://static1.squarespace.com/static/6349ece63f1e2f4dfd4deca9/t/64bb21a742738e3257c65885/1689985462744/Strangles+-+3rd+Ed.pdf' },
  ],
  'corneal-ulcer': [
    { label: 'Totally Vets NZ: Corneal Ulcers of the Eye', url: 'https://totallyvets.co.nz/corneal-ulcers-of-the-eye/' },
    { label: 'Mad Barn: Eye Conditions in Horses', url: 'https://madbarn.com/eye-conditions-in-horses/' },
  ],
};
