export interface ChecklistItem {
  id: string;
  label: string;
  detail?: string;
}

export interface InfoCard {
  title: string;
  points: string[];
}

export const dailyChecklist: ChecklistItem[] = [
  { id: 'd1', label: 'Opening inspection', detail: 'Lights, water, gas, pest-free counters, hand-wash stocked, first-aid visible.' },
  { id: 'd2', label: 'Ingredient availability', detail: 'Buns, wraps, pasta, pizza bases, salad greens, milk, beans, ice cream, eggs, cheese.' },
  { id: 'd3', label: 'Refrigerator & freezer check', detail: 'Chillers 0–5°C, freezer −18°C, no odor, doors seal, raw chicken on the bottom shelf.' },
  { id: 'd4', label: 'Preparation check', detail: 'Sauces bottled, patties thawed/portioned, wraps covered, espresso warmed, fries soaked.' },
  { id: 'd5', label: 'Cleaning check', detail: 'Boards color-coded, knives sharp and dry, group head back-flushed, fryer skimmer ready.' },
  { id: 'd6', label: 'Equipment check', detail: 'Grill 180–200°C, oven 220°C, blender jars seated, steam wand clear, fryer at 175°C.' },
  { id: 'd7', label: 'Allergen board', detail: 'Nuts, gluten, egg, and dairy flags updated for today’s specials.' },
  { id: 'd8', label: 'Packaging & serviceware', detail: 'Boxes, wraps, cups, lids, napkins, and cutlery stocked at pass.' },
  { id: 'd9', label: 'Closing check', detail: 'Leftovers labeled FIFO, oil filtered, waste logged, surfaces sanitized, machines off.' },
];

export const weeklyChecklist: ChecklistItem[] = [
  { id: 'w1', label: 'Deep cleaning', detail: 'Grill plates, oven trays, blender gaskets, espresso steam wand, floor drains.' },
  { id: 'w2', label: 'Equipment inspection', detail: 'Fryer oil color, oven door seals, fridge gaskets, thermometer calibration.' },
  { id: 'w3', label: 'Stock review', detail: 'Coffee beans, milk, cheese, buns, wraps, pasta, sauces, ice cream, packaging.' },
  { id: 'w4', label: 'Storage review', detail: 'FIFO on sauces and fillings, no unlabeled GN pans, allergen separation intact.' },
  { id: 'w5', label: 'Ingredient organization', detail: 'Dry store labels, spice jars topped up, syrups dated, flour bins sealed.' },
  { id: 'w6', label: 'Expiry checks', detail: 'Mayo, dressings, milk, paneer, marinades, opened ketchup — discard if past date.' },
  { id: 'w7', label: 'Menu station walk', detail: 'Burger, sandwich, pizza, pasta, salad, coffee, and shake stations fully tooled.' },
];

export const monthlyChecklist: ChecklistItem[] = [
  { id: 'm1', label: 'Equipment maintenance', detail: 'Espresso descaling, oven thermostat check, fryer service, blender blade inspection.' },
  { id: 'm2', label: 'Inventory review', detail: 'Full count of proteins, cheeses, produce, beverage bases, and dry goods vs par levels.' },
  { id: 'm3', label: 'Storage audit', detail: 'Cold-room map, allergen cages, chemical storage away from food, pest-control log.' },
  { id: 'm4', label: 'Kitchen organization', detail: 'Update station maps for grill, salad, coffee, dessert, and pass.' },
  { id: 'm5', label: 'Process review', detail: 'Time burgers/sandwiches (60–90s), pasta (8–12 min), fries (5–7 min), salads (<90s).' },
  { id: 'm6', label: 'Training refresh', detail: 'Veg/non-veg board use, handwashing, and reheating-once rule for sauces and fillings.' },
];

export const fillingPrep: InfoCard[] = [
  {
    title: 'Burger patties',
    points: [
      'Veg 80–100 g, chicken 100–120 g. Mix should be firm, not wet.',
      'Coat, rest 10 minutes, then fry on medium heat until the core is cooked.',
      'Cheese-stuffed patties must be fully sealed or they burst in oil.',
      'Hold cooked patties short-term in a covered pan; never stack steaming.',
    ],
  },
  {
    title: 'Sandwich & roll fillings',
    points: [
      'Cook until dry — watery filling soaks bread and wraps.',
      'Mayo mixes stay chilled. Tikka, keema, and BBQ chicken are heated to order.',
      'Portion with a scoop so every sandwich matches the recipe card.',
    ],
  },
  {
    title: 'Pasta mix-ins & pizza toppings',
    points: [
      'Boil pasta in well-salted water; toss only in hot sauce at the pass.',
      'Pizza vegetables must be dry or the base turns soggy.',
      'Proteins for pizza/pasta are pre-cooked, then finished in sauce or oven.',
    ],
  },
  {
    title: 'Salads, eggs & fries',
    points: [
      'Wash greens, spin dry, hold chilled in perforated pans.',
      'Boil eggs 8–10 minutes, cool, peel, slice. Scrambled mix stays whisked and cold.',
      'Fries: soak, first fry pale, second fry to order for crunch.',
    ],
  },
  {
    title: 'Shakes & mocktails',
    points: [
      'Fruit puree, ice cream, and syrups are pre-portioned at the beverage station.',
      'Garnish (mint, rims, drizzle) is set before blending so service stays under a minute.',
    ],
  },
];

export const saucePrep: InfoCard[] = [
  {
    title: 'Cold mayo sauces',
    points: [
      'Classic burger, garlic mayo, peri-peri, chipotle, mint mayo — mix until smooth, rest 10 minutes.',
      'Hold in dated squeeze bottles at 0–5°C. Shake before service.',
      'Never add hot ingredients into mayonnaise or it splits.',
    ],
  },
  {
    title: 'Hot café sauces',
    points: [
      'Pizza tomato base, pasta red/white, cheese sauce: low heat or bain-marie only.',
      'Reheat once. If skin forms, whisk — do not boil.',
      'Taste salt/sugar/chilli at the start of each shift.',
    ],
  },
  {
    title: 'Beverage syrups & dressings',
    points: [
      'Chocolate, strawberry, grenadine, lime cordial, olive oil, lemon, Caesar, mint chutney.',
      'Keep bottles labeled facing the barista. Salad dressings are shaken, not leftover on greens.',
    ],
  },
  {
    title: 'Allergen & veg marks',
    points: [
      'Egg in mayo, dairy in cheese sauce, nuts in some shakes — mark bottles.',
      'Use a separate spoon for veg and non-veg sauces during rush.',
    ],
  },
];

export const pantryCards: InfoCard[] = [
  {
    title: 'Common ingredients',
    points: [
      'Breads: burger buns, sandwich loaf, wraps, pizza dough balls, pasta.',
      'Proteins: paneer, minced chicken, eggs, salami, tuna (if listed).',
      'Dairy: milk, cheese slices, mozzarella, ice cream, butter, curd.',
      'Produce: lettuce, tomato, onion, capsicum, cucumber, mint, lemon.',
      'Dry: maida, breadcrumbs, coffee beans, spices, sugar, salt, oil.',
    ],
  },
  {
    title: 'Storage locations',
    points: [
      'Dry store: flour, spices, syrups, packaging, beans — off the floor, labeled bins.',
      'Walk-in: dairy, sauces, washed produce, marinated items.',
      'Freezer: patties, chicken, ice cream, frozen fries. Date every bag.',
    ],
  },
  {
    title: 'Stock handling',
    points: [
      'FIFO: new stock behind old. Opened bottles get a prep date immediately.',
      'Allergens (nuts, gluten, dairy, egg) on a separate shelf with signage.',
      'Never store chemicals next to food. Mops and sanitizer live in the utility cupboard.',
    ],
  },
  {
    title: 'Par levels & expiry',
    points: [
      'Check mayo, milk, and marinades twice daily.',
      'Discard unlabeled containers without debate.',
      'Raise a purchase note when buns, milk, or cheese drop below par before evening rush.',
    ],
  },
];

export const cleaningCards: InfoCard[] = [
  {
    title: 'Daily cleaning',
    points: [
      'Wipe stations between tickets. Sanitize boards after raw chicken.',
      'Back-flush espresso, purge steam wand, empty drip trays.',
      'Sweep, then mop with food-safe sanitizer after close.',
    ],
  },
  {
    title: 'Weekly deep cleaning',
    points: [
      'Degrease fryer surround and hood edges.',
      'Soak blender gaskets and nozzle pieces overnight.',
      'Descale steam wand, pull oven trays, mop behind equipment.',
    ],
  },
  {
    title: 'Equipment & workstations',
    points: [
      'Grill: scraper after every rush, oil film only — no burnt carbon.',
      'Salad station stays dry and cold; no standing water in pans.',
      'Pass: crumb-free, sanitizer bottle in reach, separate veg/non-veg tongs.',
    ],
  },
  {
    title: 'Waste management',
    points: [
      'Food waste, used oil, and dry packaging in three bins.',
      'Never pour oil down the drain. Cool, then store in the oil drum.',
      'Break down boxes daily so pests have nowhere to hide.',
    ],
  },
];

export const storageCards: InfoCard[] = [
  {
    title: 'Ingredient storage',
    points: [
      'Raw chicken bottom. Ready-to-eat top. Produce in perforated crates so air moves.',
      'Cover every pan. No mixing veg and non-veg utensils in the same ice well.',
    ],
  },
  {
    title: 'Prepared fillings',
    points: [
      'Covered GN pans, max 4°C, 4-hour hot-hold if already cooked.',
      'Patty trays in a single layer. BBQ/keema fillings moist but not watery.',
    ],
  },
  {
    title: 'Sauce storage',
    points: [
      'Squeeze bottles dated. Hot sauces in bain-marie, lid on between orders.',
      'Reheat only once. Split mayo is discarded, not whisked back.',
    ],
  },
  {
    title: 'Labeling & fridge layout',
    points: [
      'Name, prep date, expiry, veg/non-veg mark on every container.',
      'Do not overpack. Ice cream away from onion. Frozen patties in dated bags.',
    ],
  },
];

export const miscCards: InfoCard[] = [
  {
    title: 'Service time targets',
    points: [
      'Sandwich / burger: 60–90 seconds from ticket.',
      'Pasta: 8–12 minutes. Fries: 5–7 minutes. Salad: under 90 seconds.',
      'Coffee drinks: espresso shot 25–30 seconds; never serve stale shots.',
    ],
  },
  {
    title: 'Allergen calls',
    points: [
      'Nuts in some shakes and garnishes. Gluten in buns, wraps, pasta, fried coating.',
      'Egg in mayo and omelettes. Dairy in cheese sauces, shakes, and pizza.',
      'If a guest asks, check the recipe card — do not guess.',
    ],
  },
  {
    title: 'Peak-hour rules',
    points: [
      'Pre-scoop ice cream, pre-boil pasta to al dente, hold toasted buns 10 minutes max.',
      'Fries only get the second fry on the ticket. Never hold under a lid.',
      'Call “veg board” / “chicken board” out loud when sharing the grill.',
    ],
  },
  {
    title: 'Quality checks',
    points: [
      'Taste sauces at open. Check first pizza of the day for bake and salt.',
      'Cold drinks must look full of ice; salads must be dry and cold.',
      'If a product waits at pass more than 3 minutes, remake fries and refresh garnish.',
    ],
  },
];
