// Additional plain-English equine guides: Hoof Diseases, Hoof Anatomy & Farrier Skills
// Plus extra curated reference links for existing hoof/leg ailments

export const EXTRA_AILMENTS_PART3 = [
  {
    id: 'white-line-disease',
    name: 'White Line Disease (Seedy Toe)',
    category: 'Hoof, Leg & Back',
    severity: 'vet-soon',
    severityLabel: 'Farrier & Vet Debridement',
    summary:
      'Opportunistic bacteria and fungi tunneling upward inside the non-sensitive inner hoof wall (the white line), leaving a hollow chalky cavity that weakens hoof stability.',
    causes: [
      'Small cracks, stretched white lines (often from past laminitis or long toes), and damp/dirty footing letting microbes invade oxygen-free spaces inside the wall',
    ],
    symptoms: [
      'Chalky, crumbly, grey-white powder when the farrier trims the bottom of the hoof wall',
      'Hollow sound when tapping the outer hoof wall, or a widened dark seam at the toe ("seedy toe")',
      'Usually painless early on, causing lameness only if large sections detach or bacteria reach sensitive layers',
    ],
    firstAid: [
      'Have your farrier (and vet with X-rays in deep cases) resect/open up the undermined outer wall so air reaches the microbes.',
      'Clean exposed cavities with vet/farrier-recommended antimicrobial soaks or hoof clay and keep hooves dry.',
      'Check mineral nutrition (especially Copper, Zinc, and Biotin) to support dense new hoof wall growth.',
    ],
    redFlags: [
      'Sudden lameness, heat/digital pulse, or deep wall separation extending more than halfway up the hoof',
    ],
    prevention: [
      'Regular 6-week balanced trims (avoid long flaring toes), clean dry standing areas, and balanced trace minerals.',
    ],
    keywords: ['white line', 'seedy toe', 'hollow wall', 'chalky hoof', 'crumbling hoof'],
    references: [
      { label: 'Mad Barn: White Line Disease in Horses', url: 'https://madbarn.com/white-line-disease-in-horses/' },
      { label: 'Mad Barn: Hoof Problems in Horses', url: 'https://madbarn.com/hoof-problems-in-horses/' },
    ],
  },
  {
    id: 'hoof-bruise',
    name: 'Hoof Bruise (Stone Bruise)',
    category: 'Hoof, Leg & Back',
    severity: 'manageable',
    severityLabel: 'Monitor — Watch for Abscess',
    summary:
      'Painful bruising of the sensitive sole or frog beneath the hoof—often from stepping on a sharp stone or working on rocky ground—which can occasionally develop into an abscess.',
    causes: [
      'Stepping squarely on rocks/gravel, thin flat soles, overgrown shoes pressing the sole, or concussion on hard tracks',
    ],
    symptoms: [
      'Sudden mild-to-moderate foot soreness (especially on hard or stony ground)',
      'Red or purplish-pink discolored patch visible on light-colored soles (sometimes appears days later)',
      'Mild warmth in the hoof and sensitivity to hoof testers over the bruised spot',
    ],
    firstAid: [
      'Pick out the hoof carefully to make sure no stone or nail is wedged in the sole or shoe.',
      'Rest the horse on soft level ground/deep bedding and cold-hose the hoof for 15 minutes to soothe soreness.',
      'Use padded hoof boots if moving across firm ground, and watch closely over the next 2–4 days in case a hoof abscess develops.',
    ],
    redFlags: [
      'Lameness worsening rapidly to Grade 3–4/5, pounding digital pulse, or swelling up the leg (call vet/farrier to check for abscess or fracture)',
    ],
    prevention: [
      'Hoof boots or protective pads/shoes for rocky trail rides, regular balanced trims, and avoiding over-paring the sole.',
    ],
    keywords: ['stone bruise', 'sole bruise', 'red spot sole', 'tender footed', 'rocky ground', 'foot lameness'],
    references: [
      { label: 'Mad Barn: Hoof Bruise in Horses', url: 'https://madbarn.com/hoof-bruise-in-horses/' },
      { label: 'Mad Barn: Foot Lameness in Horses', url: 'https://madbarn.com/foot-lameness-in-horses/' },
    ],
  },
  {
    id: 'hoof-cracks-shelly-feet',
    name: 'Hoof Cracks & Shelly (Brittle) Feet',
    category: 'Hoof, Leg & Back',
    severity: 'manageable',
    severityLabel: 'Farrier & Nutrition Focus',
    summary:
      'Vertical or horizontal splits and chipping, flaky hoof walls ("shelly feet") caused by hoof imbalance, extreme wet-to-dry cycles, or trace-mineral gaps.',
    causes: [
      'Overgrown/overdue trims letting hoof walls flare and split',
      'Repeated wet-mud-to-dry-baked cycles weakening the hoof horn',
      'Dietary shortages of Zinc, Copper, quality protein (lysine/methionine), or Biotin',
    ],
    symptoms: [
      'Chipping edges around the bottom of the hoof ("shelly feet") or difficulty holding shoe nails',
      'Superficial sand cracks starting at the bottom, or deeper quarter/toe cracks extending upward',
    ],
    firstAid: [
      'Keep farrier visits strictly on a 5–6 week cycle so walls stay balanced and beveled.',
      'Avoid harsh drying hoof dressings; balance Copper, Zinc, and Biotin in the daily diet (remember: new horn takes 9–12 months to grow from hairline to ground!).',
    ],
    redFlags: [
      'Vertical crack reaching the hairline (coronary band), bleeding from the crack, pinching/opening when weighted, or lameness (needs vet + therapeutic farrier stabilization)',
    ],
    prevention: [
      'Consistent 5–6 week trims, dry clean paddocks, and a balanced vitamin/mineral ration.',
    ],
    keywords: ['hoof cracks', 'shelly feet', 'brittle hooves', 'chipping', 'quarter crack', 'toe crack', 'biotin'],
    references: [
      { label: 'Mad Barn: Hoof Cracks in Horses', url: 'https://madbarn.com/hoof-cracks-in-horses/' },
      { label: 'Mad Barn: Shelly Feet in Horses', url: 'https://madbarn.com/shelly-feet-in-horses/' },
    ],
  },
  {
    id: 'hoof-wall-separation',
    name: 'Hoof Wall Separation Disease (HWSD)',
    category: 'Hoof, Leg & Back',
    severity: 'vet-soon',
    severityLabel: 'Genetic Test & Specialized Trim',
    summary:
      'An inherited genetic hoof disorder (best known in Connemara Ponies) where the outer hoof wall breaks away and splits off from the weight-bearing sole edge.',
    causes: [
      'Inherited genetic mutation (SERPINB11) present from birth; symptoms usually appear in the first 6 months of life',
    ],
    symptoms: [
      'Outer hoof wall peeling, fraying, and breaking off horizontally near the ground edge across all four feet',
      'Horse forced to bear weight directly on the sole, leading to sole bruising and foot soreness',
    ],
    firstAid: [
      'Confirm with a simple hair-root DNA genetic test via your vet.',
      'Work closely with a skilled farrier on frequent careful trims, protective glue-on shoes or padded hoof boots, and soft bedding/turnout.',
    ],
    redFlags: [
      'Recurrent abscesses, severe sole bruising, or refusal to walk comfortably',
    ],
    prevention: [
      'Genetic testing of breeding stock (especially Connemara ponies) to avoid breeding two carriers.',
    ],
    keywords: ['hwsd', 'connemara', 'peeling hoof wall', 'genetic hoof', 'wall separation'],
    references: [
      { label: 'Mad Barn: Hoof Wall Separation Disease', url: 'https://madbarn.com/hoof-wall-separation-disease-in-horses/' },
    ],
  },
  {
    id: 'hoof-canker',
    name: 'Hoof Canker (Chronic Frog Overgrowth)',
    category: 'Hoof, Leg & Back',
    severity: 'vet-soon',
    severityLabel: 'Prompt Vet Treatment Essential',
    summary:
      'A stubborn, aggressive proliferative infection of the hoof frog and sole—often mistaken for severe thrush early on—producing smelly, pale cauliflower-like growths that bleed easily.',
    causes: [
      'Complex bacterial/spirochete infection linked to chronic damp, unsanitary conditions (more common in heavy draft breeds, though any breed can get it)',
    ],
    symptoms: [
      'Whitish-grey, moist, spongy "cauliflower" or filamentous tissue growing OUT of the frog (unlike thrush, which eats tissue away)',
      'Foul cottage-cheese-like film and odor; tissue bleeds readily when picked or brushed',
      'Progressive soreness and lameness if left untreated',
    ],
    firstAid: [
      'Call your vet early—unlike thrush, home thrush pastes alone will NOT cure canker!',
      'Treatment typically requires vet surgical trimming/debridement of abnormal tissue, targeted topical antibiotics (e.g., metronidazole), and strict clean, dry bandaging/hospital plates.',
    ],
    redFlags: [
      'Rapid spread across the sole/bars, heavy bleeding, or moderate-to-severe lameness',
    ],
    prevention: [
      'Daily hoof picking, spotless dry stalls/yards, and having a vet check any "thrush" that grows outward or fails to improve within 2 weeks.',
    ],
    keywords: ['canker', 'cauliflower frog', 'bleeding frog', 'stubborn thrush', 'draft hoof'],
    references: [
      { label: 'Mad Barn: Canker in Horses', url: 'https://madbarn.com/canker-in-horses/' },
    ],
  },
  {
    id: 'pedal-osteitis',
    name: 'Pedal Osteitis (Coffin Bone Inflammation)',
    category: 'Hoof, Leg & Back',
    severity: 'vet-soon',
    severityLabel: 'Vet X-Rays & Sole Protection',
    summary:
      'Chronic inflammation and bone remodeling along the bottom rim of the pedal (coffin) bone inside the hoof, typically triggered by repeated sole bruising or past laminitis.',
    causes: [
      'Thin, flat soles with repeated hard-ground concussion, chronic stone bruising, or previous laminitis/abscesses',
    ],
    symptoms: [
      'Chronic intermittent front-foot soreness, especially on firm or gravel surfaces',
      'Short, choppy stride and widespread tenderness across the sole to hoof testers',
    ],
    firstAid: [
      'Schedule veterinary foot X-rays to confirm bone remodeling and measure sole depth.',
      'Work with vet and farrier to protect the sole (wide-web shoes with pour-in pads or cushioned hoof boots) and avoid concussive hard-ground work.',
    ],
    redFlags: [
      'Sudden acute worsening, bounding digital pulses, or heat (rule out active laminitis or abscess)',
    ],
    prevention: [
      'Protect thin-soled horses with pads/boots on stony tracks and never over-pare sole thickness during trimming.',
    ],
    keywords: ['pedal osteitis', 'coffin bone', 'thin soles', 'choppy stride', 'chronic foot pain'],
    references: [
      { label: 'Mad Barn: Pedal Osteitis in Horses', url: 'https://madbarn.com/pedal-osteitis-in-horses/' },
    ],
  },
  {
    id: 'sidebone',
    name: 'Sidebone (Hardened Hoof Cartilages)',
    category: 'Hoof, Leg & Back',
    severity: 'vet-soon',
    severityLabel: 'Vet X-Rays if Sore',
    summary:
      'Gradual hardening (ossification) of the normally flexible shock-absorbing cartilages on either side of the heel above the hairline. Often an incidental finding, but can cause lameness during active formation.',
    causes: [
      'Heavy body weight/breed predisposition (drafts, cobs), repeated road concussion, or uneven mediolateral hoof balance',
    ],
    symptoms: [
      'Firm, bony-feeling ridge just above the hairline (coronary band) toward the heels instead of springy cartilage',
      'Occasional mild lameness when turning tightly on hard ground during active inflammation (many horses remain completely sound once fully hardened)',
    ],
    firstAid: [
      'If the horse is lame or warm at the heel, have your vet X-ray the foot to check for sidebone fracture or other foot pain.',
      'Focus on level side-to-side farrier balance and shock-absorbing footing or pads.',
    ],
    redFlags: [
      'Sudden acute lameness or localized heat/swelling at the heel (rule out sidebone fracture or hoof abscess)',
    ],
    prevention: [
      'Maintain level side-to-side hoof balance and avoid excessive fast trotting on hard tarmac.',
    ],
    keywords: ['sidebone', 'collateral cartilage', 'hard heel', 'draft horse', 'coronary band'],
    references: [
      { label: 'Mad Barn: Sidebone in Horses', url: 'https://madbarn.com/sidebone-in-horses/' },
    ],
  },
  {
    id: 'supporting-limb-laminitis',
    name: 'Supporting-Limb Laminitis (Opposite-Leg Overload)',
    category: 'Hoof, Leg & Back',
    severity: 'emergency',
    severityLabel: 'High-Risk Vet Emergency',
    summary:
      'A dangerous form of laminitis developing in the HEALTHY weight-bearing hoof when a severe injury (fracture, joint infection, deep tendon tear) forces the horse to stand almost entirely on one leg for days.',
    causes: [
      'Prolonged unrelieved weight-bearing reducing blood flow inside the opposite healthy hoof',
    ],
    symptoms: [
      'Developing warmth, bounding digital pulse, or weight-shifting in the GOOD leg opposite an injured limb',
      'Reluctance to stand or increased lying down',
    ],
    firstAid: [
      'Call your veterinarian immediately — prevention starts on Day 1 of any severe non-weight-bearing leg injury!',
      'Deeply bed the stall, apply vet-recommended supportive sole/frog pads on the good foot EARLY, and manage pain in the injured leg strictly under vet supervision.',
    ],
    redFlags: [
      'Any new pulse, heat, or shifting onto the injured leg while recovering from a severe limb injury',
    ],
    prevention: [
      'Whenever a horse has a severe non-weight-bearing injury, proactively cushion the opposite hoof from day one with your vet and farrier.',
    ],
    keywords: ['supporting limb', 'opposite leg', 'laminitis', 'overload', 'founder'],
    references: [
      { label: 'Mad Barn: Supporting-Limb Laminitis', url: 'https://madbarn.com/supporting-limb-laminitis-in-horses/' },
      { label: 'Totally Vets NZ: Laminitis Booklet (PDF)', url: 'https://static1.squarespace.com/static/6349ece63f1e2f4dfd4deca9/t/63758f84d65d5308b50f595c/1668648851325/Laminitis.pdf' },
    ],
  },
  {
    id: 'hoof-anatomy-balance-guide',
    name: 'Healthy Hoof Anatomy, Balance & The Frog (Guide)',
    category: 'Care Skills & Guides',
    severity: 'manageable',
    severityLabel: 'Essential Owner Guide',
    summary:
      '"No hoof, no horse." Learn what a healthy, balanced hoof looks like—including the V-shaped frog (shock absorber & blood pump), sole concavity, white line, and harmless ergots.',
    causes: [
      'Healthy hooves grow ~6–10 mm/month and require balanced wear or regular 6-week trims to keep bones, tendons, and joints aligned',
    ],
    symptoms: [
      'Signs of a healthy hoof: smooth growth rings, tight unstretched white line, wide firm V-shaped frog touching the ground, concave sole, and straight hoof-pastern angle',
      'Ergots & chestnuts: completely normal harmless calloused remnants of ancient toes on the back of the fetlock and inside of legs (only gently flake off loose edges if overly long)',
    ],
    firstAid: [
      'Pick out all four hooves daily (heel-to-toe along both grooves beside the frog), checking for stones, foul odor (thrush), heat, or loose shoes.',
      'Take side-view and sole-view photos right after farrier trims so you learn what balanced angles look like for your horse.',
    ],
    redFlags: [
      'Diverging growth rings (wider at the heel than toe — warning sign of past/subclinical laminitis), strong digital pulse, or sudden heat/tenderness',
    ],
    prevention: [
      'Book farrier visits on a steady 5–7 week rhythm, provide daily movement, keep standing areas dry, and balance trace minerals.',
    ],
    keywords: ['hoof anatomy', 'healthy hoof', 'frog', 'ergots', 'hoof balance', 'hoof care', 'white line'],
    references: [
      { label: 'Totally Vets NZ: Hoof Care & Management Booklet (PDF)', url: 'https://static1.squarespace.com/static/6349ece63f1e2f4dfd4deca9/t/654abd088ca41e4adbc8926b/1699396916176/Hoof+Care+and+Management+Booklet.pdf' },
      { label: 'Mad Barn: Horse Hoof Anatomy', url: 'https://madbarn.com/horse-hoof-anatomy/' },
      { label: 'Mad Barn: What Is a Healthy Hoof?', url: 'https://madbarn.com/what-is-a-healthy-hoof/' },
      { label: 'Mad Barn: Hoof Shape & Balance', url: 'https://madbarn.com/hoof-shape-and-balance-in-horses/' },
      { label: 'Mad Barn: Why Care About the Frog?', url: 'https://madbarn.com/why-should-you-care-about-the-frog/' },
      { label: 'Mad Barn: Why Do Horses Have Ergots?', url: 'https://madbarn.com/why-do-horses-have-ergots/' },
    ],
  },
  {
    id: 'barefoot-shoes-farrier-guide',
    name: 'Barefoot Trimming, Shoes & Corrective Farrier Care',
    category: 'Care Skills & Guides',
    severity: 'manageable',
    severityLabel: 'Farrier Decision Guide',
    summary:
      'Whether a horse stays barefoot (with or without boots), wears standard shoes, or needs corrective therapeutic shoeing depends on hoof horn quality, workload, terrain, and vet imaging.',
    causes: [
      'Many leisure horses thrive barefoot on balanced trims; horses on rocky terrain, heavy competition, or with thin soles/navicular/laminitis often benefit from boots, shoes, or therapeutic support',
    ],
    symptoms: [
      'Signs your horse may need boots, shoes, or a trim adjustment: chipping/excess wear faster than growth, tiptoeing over gravel, tripping/forging, or long toes with under-run heels',
    ],
    firstAid: [
      'Never leave shoes on longer than 6–8 weeks—overgrown toes lever backward and strain flexor tendons and heels.',
      'If transitioning from shoes to barefoot, allow several months of gradual conditioning, use padded hoof boots on gravel, and support hoof growth with balanced Copper/Zinc/Biotin.',
      'For therapeutic/corrective shoeing (laminitis, navicular, arthritis), always pair your farrier with vet X-rays so exact bone angles guide the trim.',
    ],
    redFlags: [
      'Sudden lameness within 1–3 days after shoeing (possible hot/close nail bind — call your farrier or vet right away to pull the shoe and check!)',
    ],
    prevention: [
      'Schedule the next farrier appointment before your farrier leaves the yard, and log every hoof visit in EquiCare’s Care Log.',
    ],
    keywords: ['barefoot', 'shoes', 'farrier', 'corrective shoeing', 'trimming', 'hoof boots', 'nail bind'],
    references: [
      { label: 'Totally Vets NZ: Hoof Care', url: 'https://totallyvets.co.nz/hoof-care/' },
      { label: 'Mad Barn: Do Horses Need Shoes?', url: 'https://madbarn.com/do-horses-need-shoes/' },
      { label: 'Mad Barn: Barefoot Trimming Horses', url: 'https://madbarn.com/barefoot-trimming-horses/' },
      { label: 'Mad Barn: Corrective Shoeing', url: 'https://madbarn.com/corrective-shoeing-for-horses/' },
      { label: 'Mad Barn: Farrier Care for Horses', url: 'https://madbarn.com/farrier-care-for-horses/' },
    ],
  },
  {
    id: 'hoof-poultice-guide',
    name: 'How to Apply a Hoof Poultice (Step-by-Step Guide)',
    category: 'Care Skills & Guides',
    severity: 'manageable',
    severityLabel: 'Barn First-Aid Skill',
    summary:
      'Warm wet poulticing softens tough hoof horn to help draw out a hoof abscess safely, followed by dry protective bandaging once pus begins draining.',
    causes: [
      'Used primarily for suspected or draining hoof abscesses and deep sole bruises (per vet/farrier advice)',
    ],
    symptoms: [
      'Supplies needed: clean hoof pick, warm water + Epsom salts bucket, veterinary poultice pad (e.g., Animalintex), soft cotton/gamgee, self-sticking vet wrap, and heavy duct-tape "boot" squares (or a soaking boot)',
    ],
    firstAid: [
      '1. Scrub the hoof clean and soak in warm Epsom salt water for 15–20 minutes (if horse stands safely).',
      '2. Wet the poultice pad in clean boiled-then-warm water, squeeze gently, and place the shiny plastic backing facing AWAY from the sole (cotton side touching the hoof).',
      '3. Wrap snugly around the hoof with vet wrap (NEVER wrap tightly around the soft coronary band or pastern—keep pressure below the hairline!).',
      '4. Reinforce the bottom with a pre-made duct-tape star pad (or slip on a clean hoof boot) so the horse doesn’t wear through the wrap.',
      '5. Change every 12–24 hours; switch to a DRY poultice once drainage slows so the hoof doesn’t get overly waterlogged.',
    ],
    redFlags: [
      'Never poultice over an embedded nail/wire (call vet first!), and call your vet if no relief occurs within 48 hours or if swelling rises up the leg',
    ],
    prevention: [
      'Keep a poultice pad, vet wrap, and roll of duct tape pre-packed in your barn first-aid kit.',
    ],
    keywords: ['poultice', 'animalintex', 'epsom salt', 'soak hoof', 'hoof wrap', 'duct tape boot', 'abscess'],
    references: [
      { label: 'Mad Barn: Hoof Poultices for Horses', url: 'https://madbarn.com/hoof-poultices-for-horses/' },
      { label: 'Totally Vets NZ: Foot Abscesses', url: 'https://totallyvets.co.nz/foot-abscesses/' },
    ],
  },
];

// Additional curated links to merge onto existing ailments in ailments.js + extraAilments1.js
export const ADDITIONAL_AILMENT_REFERENCES = {
  laminitis: [
    { label: 'Totally Vets NZ: Laminitis Booklet (PDF)', url: 'https://static1.squarespace.com/static/6349ece63f1e2f4dfd4deca9/t/63758f84d65d5308b50f595c/1668648851325/Laminitis.pdf' },
    { label: 'Totally Vets NZ: Laminitis / Founder', url: 'https://totallyvets.co.nz/laminitis-founder/' },
    { label: 'Totally Vets NZ: Laminitis', url: 'https://totallyvets.co.nz/laminitis/' },
    { label: 'Totally Vets NZ: Grass Founder', url: 'https://totallyvets.co.nz/grass-founder/' },
    { label: 'Mad Barn: Acute Laminitis', url: 'https://madbarn.com/acute-laminitis-in-horses/' },
    { label: 'Mad Barn: Signs of Laminitis', url: 'https://madbarn.com/signs-of-laminitis-in-horses/' },
  ],
  'hoof-abscess': [
    { label: 'Totally Vets NZ: Foot Abscesses', url: 'https://totallyvets.co.nz/foot-abscesses/' },
    { label: 'Mad Barn: Hoof Abscess', url: 'https://madbarn.com/hoof-abscess/' },
    { label: 'Mad Barn: Hoof Poultices', url: 'https://madbarn.com/hoof-poultices-for-horses/' },
  ],
  thrush: [
    { label: 'Mad Barn: Thrush in Horses', url: 'https://madbarn.com/thrush-in-horses/' },
  ],
  navicular: [
    { label: 'Mad Barn: Podotrochlear Syndrome (Navicular)', url: 'https://madbarn.com/podotrochlear-syndrome-in-horses/' },
  ],
  splints: [
    { label: 'Totally Vets NZ: Splints', url: 'https://totallyvets.co.nz/splints/' },
  ],
  'tendon-strain': [
    { label: 'Totally Vets NZ: Tendon Injuries', url: 'https://totallyvets.co.nz/tendon-injuries/' },
  ],
};
