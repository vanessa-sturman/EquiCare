// Additional plain-English equine guides: Joints, Back, Legs & Parasites/Pests

export const EXTRA_AILMENTS_PART1 = [
  {
    id: 'arthritis',
    name: 'Arthritis (Joint Wear & Inflammation)',
    category: 'Hoof, Leg & Back',
    severity: 'vet-soon',
    severityLabel: 'Vet Exam & Long-Term Plan',
    summary:
      'Gradual wear and inflammation inside a joint (most commonly hocks, fetlocks, knees, pasterns, or coffin joints), causing stiffness and reduced comfort.',
    causes: [
      'Normal athletic wear over time, past joint injuries or chips, or uneven hoof balance',
      'Heavy concussive work on hard or deep footing, or poor limb conformation',
    ],
    symptoms: [
      'Stiffness at the start of a ride that sometimes eases slightly after warming up',
      'Shorter stride, reluctance to pick up a canter lead, or dragging hind toes',
      'Mild fluid puffiness around the joint, or trouble holding a leg up for the farrier',
    ],
    firstAid: [
      'Book a vet exam (often flexion checks and X-rays) to pinpoint which joint is sore.',
      'Keep the horse moving gently with plenty of paddock turnout rather than long box rest.',
      'Use thorough 10–15 minute walk warm-ups and talk to your vet about joint support (injections, pain relief, or proven supplements).',
    ],
    redFlags: [
      'Sudden hot, painfully swollen joint or severe sudden limp (rule out joint infection or fracture immediately)',
    ],
    prevention: [
      'Balanced farrier trims every 6–8 weeks, healthy body weight, good arena footing, and steady fitness conditioning.',
    ],
    keywords: ['arthritis', 'stiff', 'hock', 'fetlock', 'joint pain', 'osteoarthritis', 'dragging toes'],
    references: [
      { label: 'Totally Vets NZ: Horses’ Joints & Arthritis', url: 'https://totallyvets.co.nz/horses-joints-and-arthritis/' },
      { label: 'Mad Barn: Arthritis in Horses', url: 'https://madbarn.com/arthritis-in-horses/' },
      { label: 'Mad Barn: Horse Joint Anatomy', url: 'https://madbarn.com/horse-joint-anatomy/' },
    ],
  },
  {
    id: 'kissing-spines',
    name: 'Kissing Spines (Touching Vertebrae)',
    category: 'Hoof, Leg & Back',
    severity: 'vet-soon',
    severityLabel: 'Vet X-Rays & Rehab Plan',
    summary:
      'Narrowing of the spaces between the upward bony fins along the spine beneath the saddle area, causing adjacent vertebrae to touch, rub, or irritate surrounding ligaments.',
    causes: [
      'Spinal conformation, weak core and topline muscles letting the back hollow',
      'Poorly fitting saddles or chronic tension during ridden work',
    ],
    symptoms: [
      'Pinning ears, flinching, dipping away, or biting when groomed or saddled ("cold-backed")',
      'Hollowing the back, bucking, cross-cantering, rushing, or refusing to stretch down',
      'Difficulty engaging the hindquarters or sudden attitude changes under saddle',
    ],
    firstAid: [
      'Pause riding and schedule a vet back exam (palpation, side-view X-rays, ultrasound, and sometimes local numbing blocks to confirm pain).',
      'Have a qualified saddle fitter check your saddle width, tree shape, and balance.',
      'Work with your vet and equine physio on ground-work core exercises (carrot stretches, raised poles, long-and-low lunging).',
    ],
    redFlags: [
      'Severe bucking/bolting under saddle, hind-leg stumbling, or intense pain on light back touch',
    ],
    prevention: [
      'Build strong core and topline muscles gradually, check saddle fit twice a year as weight/muscle changes, and avoid riding with a tight hollow back.',
    ],
    keywords: ['kissing spine', 'odsp', 'bucking', 'cold backed', 'saddle sore', 'spine', 'back pain'],
    references: [
      { label: 'Totally Vets NZ: Kissing Spines', url: 'https://totallyvets.co.nz/kissing-spines/' },
      { label: 'Mad Barn: Kissing Spine in Horses', url: 'https://madbarn.com/kissing-spine-in-horses/' },
    ],
  },
  {
    id: 'back-pain',
    name: 'Back Pain & Muscle Soreness',
    category: 'Hoof, Leg & Back',
    severity: 'vet-soon',
    severityLabel: 'Check Saddle, Teeth & Vet',
    summary:
      'General soreness along the muscles or ligaments of the back, frequently secondary to a pinching saddle, subtle hind-leg lameness, or spinal issues.',
    causes: [
      'Pinching, bridging, or asymmetrical saddle fit or unbalanced rider weight',
      'Compensating for subtle hock, stifle, hoof, or dental discomfort',
      'Paddock slip, cast in a stall, or sudden jump in exercise intensity',
    ],
    symptoms: [
      'Sinking away or rippling skin when you run firm fingers along either side of the spine',
      'Stiff turns, tail swishing, girthy behavior, or reluctance to stand at the mounting block',
      'Dry sweat patches or white hairs forming under the saddle panels',
    ],
    firstAid: [
      'Give the horse a break from ridden work and check the saddle fit carefully.',
      'Have your vet rule out underlying leg lameness or kissing spines before starting bodywork.',
      'Gentle in-hand walking, heat/massage (if not acutely swollen), and core stretches help once cleared.',
    ],
    redFlags: [
      'Sudden severe back spasm, hind-end weakness/wobbling, or visible swelling over the spine',
    ],
    prevention: [
      'Routine saddle fit checks, mounting from a block (not pulling from the ground), and proper warm-up/cool-down.',
    ],
    keywords: ['sore back', 'saddle fit', 'mounting block', 'girthy', 'muscle tension', 'white hairs'],
    references: [
      { label: 'Mad Barn: Back Pain in Horses', url: 'https://madbarn.com/back-pain-in-horses/' },
    ],
  },
  {
    id: 'splints',
    name: 'Splints (Cannon Bone Bumps)',
    category: 'Hoof, Leg & Back',
    severity: 'vet-soon',
    severityLabel: 'Vet Check to Rule Out Fracture',
    summary:
      'A firm, bony bump along the inner (or outer) side of the lower leg caused by irritation of the ligament joining the small splint bone to the main cannon bone.',
    causes: [
      'Knocking the leg with the opposite hoof (interference) or a paddock kick',
      'Concussion on hard ground, especially in young horses starting work',
      'Unbalanced hooves placing extra twist on the lower leg',
    ],
    symptoms: [
      'Hot, slightly soft, tender swelling along the inside of the front cannon bone when fresh',
      'Mild to moderate trot lameness (often worse on hard surfaces)',
      'Over weeks, hardens into a permanent, cold, painless bony lump ("cold splint")',
    ],
    firstAid: [
      'Rest from ridden work and cold-hose/ice the fresh warm bump 15–20 minutes twice daily.',
      'Have your vet examine it (and X-ray if painful or swollen) to rule out a splint bone fracture or suspensory irritation.',
    ],
    redFlags: [
      'Open skin wound over the bump, severe lameness, or swelling extending back onto the suspensory ligament',
    ],
    prevention: [
      'Protective brushing boots during schooling, balanced farrier trims, and avoiding pounding young legs on hard ground.',
    ],
    keywords: ['splint', 'cannon bone lump', 'hard bump leg', 'interference', 'brushing'],
    references: [
      { label: 'Mad Barn: Splints in Horses', url: 'https://madbarn.com/splints-in-horses/' },
    ],
  },
  {
    id: 'bone-bruises',
    name: 'Bone Bruises (Deep Bone Concussion)',
    category: 'Hoof, Leg & Back',
    severity: 'vet-soon',
    severityLabel: 'Vet Diagnosis & Controlled Rest',
    summary:
      'Deep bruising and fluid buildup inside the dense bone beneath joint cartilage (often in the fetlock, knee, or coffin bone), invisible on standard X-rays.',
    causes: [
      'Single hard impact (kick, landing awkwardly from a jump) or repeated heavy pounding on hard footing',
    ],
    symptoms: [
      'Persistent or recurring lameness that improves with joint nerve blocks yet shows normal X-rays',
      'Mild joint fullness and discomfort worsening after fast or hard-ground work',
    ],
    firstAid: [
      'Stop concussive work immediately and consult your vet (MRI or bone scan is often needed for confirmation).',
      'Follow a strict, gradual rest and hand-walking rehab program so the bone remodels safely.',
    ],
    redFlags: [
      'Sudden severe non-weight-bearing lameness (risk of stress fracture)',
    ],
    prevention: [
      'Well-maintained arena footing, balanced hoof care, and sensible conditioning schedules.',
    ],
    keywords: ['bone bruise', 'subchondral', 'mystery lameness', 'concussion', 'mri', 'coffin bone'],
    references: [
      { label: 'Mad Barn: Bone Bruises in Horses', url: 'https://madbarn.com/bone-bruises-in-horses/' },
    ],
  },
  {
    id: 'ligament-injuries',
    name: 'Ligament Injuries (Suspensory & Check Ligaments)',
    category: 'Hoof, Leg & Back',
    severity: 'vet-soon',
    severityLabel: 'Vet Ultrasound & Strict Rehab',
    summary:
      'Stretching or tearing of the strong fibrous bands supporting the joints and lower leg (especially the suspensory ligament behind the cannon bone).',
    causes: [
      'Deep heavy arena sand, slippery turns, sudden stops, fatigue, or long-toe/low-heel hooves',
    ],
    symptoms: [
      'Subtle to moderate lameness (often worse on soft arena footing or circles)',
      'Mild warmth, thickening, or sensitivity when pressing deep behind the cannon bone or above the fetlock',
      'In severe cases, the fetlock sinks lower than normal when standing',
    ],
    firstAid: [
      'Stop riding immediately and confine to a stall or tiny flat yard.',
      'Cold-hose or apply ice boots 15–20 minutes 3 times daily until your vet evaluates and ultrasounds the leg.',
      'Do not turn out loose in a big paddock — running can turn a minor tear into a career-ending injury.',
    ],
    redFlags: [
      'Dropped fetlock, severe acute swelling, or inability to bear full weight',
    ],
    prevention: [
      'Consistent balanced trims, avoiding overly deep loose sand, gradual fitness increases, and thorough warm-ups.',
    ],
    keywords: ['suspensory', 'check ligament', 'soft tissue', 'ultrasound', 'soft ground lame', 'swollen leg'],
    references: [
      { label: 'Mad Barn: Ligament Injuries in Horses', url: 'https://madbarn.com/ligament-injuries-in-horses/' },
      { label: 'Mad Barn: Tendon Injuries in Horses', url: 'https://madbarn.com/tendon-injuries-in-horses/' },
    ],
  },
  {
    id: 'strategic-worming',
    name: 'Internal Parasites & Strategic Worming (NZ)',
    category: 'Parasites & Pests',
    severity: 'manageable',
    severityLabel: 'Test-First Parasite Plan',
    summary:
      'Worms (especially small strongyles/cyathostomins and roundworms) live in the gut and can cause weight loss or colic—but over-worming creates drug-resistant super-worms.',
    causes: [
      'Grazing manure-contaminated paddocks where worm larvae hatch in damp mild weather',
      'Calendar-only blanket drenching without manure testing, accelerating wormer resistance',
    ],
    symptoms: [
      'Dull rough coat, pot-bellied look, weight loss, or rubbing the tail',
      'Loose manure, diarrhea, or recurring mild gas/impaction colic',
      'Many infected horses look completely normal until burdens grow heavy',
    ],
    firstAid: [
      'Take a fresh manure sample to your vet for a Faecal Egg Count (FEC) before choosing a wormer.',
      'Always weigh or weight-tape your horse first—under-dosing breeds resistant worms.',
      'Discuss an annual autumn/winter treatment for encysted larvae and tapeworms with your vet.',
    ],
    redFlags: [
      'Sudden watery diarrhea, rapid weight loss, or colic in a young horse (risk of larval cyathostominosis or impaction — call vet urgently)',
    ],
    prevention: [
      'Pick up paddock manure at least twice a week (the single best worm control!), avoid overcrowding, and cross-graze paddocks with sheep or cattle.',
    ],
    keywords: ['worms', 'worming', 'drench', 'fec', 'faecal egg count', 'strongyles', 'parasites', 'poo picking'],
    references: [
      { label: 'Totally Vets NZ: Strategic Worming', url: 'https://totallyvets.co.nz/strategic-worming/' },
      { label: 'Mad Barn: Internal Parasites in Horses', url: 'https://madbarn.com/internal-parasites-in-horses/' },
    ],
  },
  {
    id: 'tapeworms',
    name: 'Tapeworms',
    category: 'Parasites & Pests',
    severity: 'vet-soon',
    severityLabel: 'Targeted Autumn/Spring Treatment',
    summary:
      'Flat, ribbon-like intestinal parasites that cluster right at the valve between the small and large intestine—a common trigger for spasmodic and impaction colic.',
    causes: [
      'Horses accidentally swallowing tiny pasture mites that carry tapeworm larvae while grazing',
    ],
    symptoms: [
      'Often invisible on standard Faecal Egg Count (FEC) manure tests!',
      'Recurrent mild colic episodes, dull coat, or gradual loss of condition',
    ],
    firstAid: [
      'Use a wormer containing Praziquantel (or double-dose pyrantel where vet-advised) at least once or twice yearly (typically late autumn).',
      'Call your vet promptly if the horse shows any colic signs after worming a heavy burden.',
    ],
    redFlags: [
      'Acute abdominal pain, pawing, rolling, or elevated heart rate (treat as emergency colic)',
    ],
    prevention: [
      'Include a tapeworm-active ingredient (praziquantel) in your vet-approved annual autumn worming plan and keep paddocks clean.',
    ],
    keywords: ['tapeworm', 'praziquantel', 'colic', 'mites', 'wormer', 'autumn drench'],
    references: [
      { label: 'Mad Barn: Tapeworms in Horses', url: 'https://madbarn.com/tapeworms-in-horses/' },
    ],
  },
  {
    id: 'botflies',
    name: 'Botflies (Yellow Eggs on Legs)',
    category: 'Parasites & Pests',
    severity: 'manageable',
    severityLabel: 'Groom Eggs & Seasonal Wormer',
    summary:
      'Buzzing bee-like summer/autumn flies that glue tiny pale-yellow eggs to horses’ front legs, chest, and chin; when licked, larvae travel to the stomach lining.',
    causes: [
      'Adult botflies laying eggs on coat hairs in warm late-summer and autumn weather',
    ],
    symptoms: [
      'Specks of tiny pale-yellow or white eggs glued tightly to hairs on the front legs, shoulders, or jaw',
      'Head tossing, stamping, or running around the paddock trying to escape hovering flies',
      'Mild mouth/gum irritation or occasional stomach irritation if heavily infested',
    ],
    firstAid: [
      'Scrape eggs off legs regularly with a bot knife or grooming block (dispose of eggs away from the paddock).',
      'Include an ivermectin or moxidectin wormer after the first hard frost (or late autumn per vet advice) to clear stomach larvae.',
    ],
    redFlags: [
      'Drooling, trouble eating, or colic signs',
    ],
    prevention: [
      'Remove yellow bot eggs weekly during fly season, use breathable fly boots/masks, and follow a targeted late-autumn worming plan.',
    ],
    keywords: ['botfly', 'bots', 'yellow eggs', 'leg eggs', 'bot knife', 'flies'],
    references: [
      { label: 'Mad Barn: Botflies in Horses', url: 'https://madbarn.com/botflies-in-horses/' },
    ],
  },
  {
    id: 'lungworm',
    name: 'Lungworm (Donkey-Linked Cough)',
    category: 'Parasites & Pests',
    severity: 'vet-soon',
    severityLabel: 'Vet Diagnosis & Targeted Drench',
    summary:
      'Airway parasites causing a persistent dry cough in horses that share pasture with donkeys (donkeys carry lungworm silently without coughing).',
    causes: [
      'Grazing paddocks shared with or recently grazed by untreated donkeys or mules',
    ],
    symptoms: [
      'Persistent chronic cough (often mistaken for equine asthma / dusty hay)',
      'Mild nasal discharge, faster breathing rate, or tiring faster during rides',
    ],
    firstAid: [
      'Tell your vet if your horse shares pasture with donkeys; a targeted ivermectin/moxidectin drench clears lungworms effectively.',
      'Keep dust low and rest the horse from heavy work while inflamed airways settle.',
    ],
    redFlags: [
      'Labored breathing at rest, fever, or flared nostrils',
    ],
    prevention: [
      'Treat companion donkeys on a vet-guided worming schedule before sharing paddocks with horses, and poo-pick regularly.',
    ],
    keywords: ['lungworm', 'donkey', 'chronic cough', 'airway parasite'],
    references: [
      { label: 'Mad Barn: Lungworm in Horses', url: 'https://madbarn.com/lungworm-in-horses/' },
    ],
  },
  {
    id: 'lice',
    name: 'Lice (Itchy Winter Coat Pests)',
    category: 'Parasites & Pests',
    severity: 'manageable',
    severityLabel: 'Manageable — Treat Twice & Disinfect',
    summary:
      'Tiny wingless insects living in thick winter coats—especially along the mane, forelock, neck, and tail—causing intense itching and patchy rubbed hair.',
    causes: [
      'Close contact with infested horses or shared rugs, brushes, and saddle pads, peaking in late winter/early spring',
    ],
    symptoms: [
      'Relentless rubbing of neck, mane, shoulders, and tail against fences or posts',
      'Moth-eaten bald patches, flaky dander, and dull scruffy coat',
      'Parting the hair in bright sunlight reveals tiny moving pinhead-sized specks or white nits glued to hair shafts',
    ],
    firstAid: [
      'Treat with a vet- or saddlery-recommended equine lice wash/powder/pour-on (e.g., permethrin/pyrethroid), treating ALL in-contact horses at the same time.',
      'Repeat treatment 10–14 days later to kill newly hatched eggs!',
      'Wash rugs, saddle pads, halters, and brushes in hot soapy water or insecticide wash.',
    ],
    redFlags: [
      'Open bleeding rub sores with pus, pale gums, or severe weakness in young/elderly horses (sucking lice can cause anemia)',
    ],
    prevention: [
      'Groom thoroughly through winter, inspect new arrivals before mixing, and avoid sharing rugs/brushes.',
    ],
    keywords: ['lice', 'itchy winter', 'rubbing neck', 'bald patches', 'nits', 'dander'],
    references: [
      { label: 'Mad Barn: Lice in Horses', url: 'https://madbarn.com/lice-in-horses/' },
    ],
  },
  {
    id: 'insect-stings',
    name: 'Insect Stings & Spider Bites',
    category: 'Parasites & Pests',
    severity: 'vet-soon',
    severityLabel: 'Monitor — Emergency if Swollen Face/Breathing',
    summary:
      'Painful localized welts, hives, or sudden swelling triggered by bees, wasps, hornets, biting flies, or venomous spiders.',
    causes: [
      'Disturbing wasp/bee nests in paddocks/hedges, spider bites in dark stalls/hay, or heavy biting-fly exposure',
    ],
    symptoms: [
      'Sudden single hot, tender lump or widespread flat-topped welts (hives)',
      'Head shaking, stamping, pawing, or sudden restlessness',
      'Swollen muzzle, lips, or eyelids if stung on the face',
    ],
    firstAid: [
      'Check breathing immediately! If nostrils, throat, or muzzle are swelling or breathing sounds noisy, call a vet IMMEDIATELY.',
      'Check gently for a bee stinger and scrape it sideways with a flat card (don’t squeeze the venom sac).',
      'Apply a cool wet compress or gentle cold-hosing for 10–15 minutes to reduce pain and swelling.',
    ],
    redFlags: [
      'Swollen muzzle/throat/eyelids, noisy breathing, trembling, collapse, or multiple wasp stings (anaphylaxis emergency!)',
      'Darkening/blistering skin around a suspected spider bite',
    ],
    prevention: [
      'Inspect stalls, feed bins, and paddock shelters for wasp nests and spiders; use fly masks and repellents in summer.',
    ],
    keywords: ['bee sting', 'wasp', 'spider bite', 'swollen muzzle', 'welts', 'allergic reaction'],
    references: [
      { label: 'Mad Barn: Insect Stings & Spider Bites', url: 'https://madbarn.com/insect-stings-and-spider-bites-in-horses/' },
    ],
  },
];
