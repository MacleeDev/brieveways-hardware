// Domain vocabulary for hardware search. Pure data, safe to import anywhere.

/** Default related-terms per category (seeded into Category.keywords, editable by admin). */
export const CATEGORY_KEYWORDS: Record<string, string[]> = {
  "cement-building-materials": [
    "cement", "sand", "ballast", "aggregate", "block", "brick", "concrete", "mortar", "plaster", "putty",
    "skim", "adhesive", "tile adhesive", "foundation", "construction", "building material", "masonry", "wall putty",
    "hollow block", "gypsum",
  ],
  "roofing-materials": [
    "roof", "roofing", "mabati", "iron sheet", "roofing sheet", "corrugated", "box profile", "tile profile", "ridge",
    "ridge cap", "gutter", "polycarbonate", "translucent", "felt", "underlay", "roofing nail", "valley", "fascia",
  ],
  "plumbing-sanitary": [
    "pipe", "pvc", "ppr", "plumbing", "tap", "faucet", "valve", "tank", "water tank", "toilet", "wc", "sink",
    "mixer", "drainage", "waste pipe", "sewer", "fitting", "ptfe", "teflon", "solvent", "sanitary", "bathroom",
    "shower", "water", "gutter downpipe",
  ],
  "electrical-supplies": [
    "cable", "wiring", "socket", "switch", "bulb", "led", "light", "lighting", "breaker", "mcb", "consumer unit",
    "distribution board", "db board", "extension", "insulation tape", "electrical", "power socket", "twin and earth",
  ],
  "power-tools": [
    "drill", "grinder", "angle grinder", "saw", "circular saw", "jigsaw", "hammer drill", "rotary hammer", "sds",
    "power tool", "cordless", "impact drill", "kango", "breaker", "planer", "sander", "electric tool",
  ],
  "hand-tools": [
    "hammer", "spanner", "wrench", "screwdriver", "pliers", "tape measure", "measuring tape", "level",
    "spirit level", "hacksaw", "shovel", "spade", "trowel", "wheelbarrow", "hand tool", "tool", "toolbox",
  ],
  "paints-finishes": [
    "paint", "emulsion", "gloss", "enamel", "varnish", "primer", "undercoat", "thinner", "turpentine", "brush",
    "roller", "exterior", "interior", "finish", "colour", "color", "coating", "masonry paint", "weatherproof",
    "white spirit", "wall paint",
  ],
  "steel-metal-products": [
    "steel", "metal", "rebar", "reinforcement", "bar", "y12", "y10", "y8", "brc", "mesh", "binding wire",
    "hollow section", "square tube", "fence", "fencing", "chain link", "barbed wire", "iron rod", "rod",
  ],
  "timber-wood-products": [
    "timber", "wood", "plank", "lumber", "plywood", "mdf", "board", "blockboard", "hardboard", "cypress", "2x4",
    "2x2", "rafter", "purlin", "beam", "wooden",
  ],
  "fasteners-accessories": [
    "nail", "screw", "bolt", "nut", "washer", "anchor", "rawl plug", "wall plug", "hinge", "padlock", "lock",
    "fastener", "fixing", "rivet", "nails and screws",
  ],
};

/** Term → extra terms it implies (local slang, brand-agnostic synonyms, common misnomers). */
export const SYNONYMS: Record<string, string[]> = {
  mabati: ["iron", "sheet", "roofing"],
  "iron sheet": ["roofing", "sheet"],
  kango: ["rotary", "hammer", "sds"],
  teflon: ["ptfe", "tape"],
  faucet: ["tap"],
  wrench: ["spanner"],
  rebar: ["steel", "bar", "deformed"],
  "iron rod": ["steel", "bar"],
  lumber: ["timber"],
  plank: ["timber"],
  wiring: ["cable"],
  "electric wire": ["cable"],
  bulb: ["led", "bulb"],
  "light bulb": ["led", "bulb"],
  lamp: ["led", "bulb"],
  borehole: ["water", "pipe"],
  ballast: ["ballast", "aggregate"],
  gravel: ["ballast"],
  aggregate: ["ballast"],
  "wall putty": ["putty", "skim"],
  "skim coat": ["skim", "putty"],
  emulsion: ["paint", "emulsion"],
  "exterior wall": ["exterior", "weatherproof", "masonry", "paint"],
  "outside wall": ["exterior", "weatherproof", "masonry", "paint"],
  "exterior walls": ["exterior", "weatherproof", "masonry", "paint"],
  "power drill": ["drill"],
  "electric drill": ["drill"],
  barrow: ["wheelbarrow"],
  "wheel barrow": ["wheelbarrow"],
  cistern: ["toilet"],
  "water closet": ["toilet"],
  loo: ["toilet"],
  "tile adhesive": ["adhesive", "tile"],
  sealant: ["solvent", "ptfe"],
  fixings: ["screw", "plug", "anchor"],
};

/** Words carrying no product meaning (removed after intent parsing). */
export const STOPWORDS = new Set(
  `a an the i im i'm me my we our you your do does did have has had is are was were be been am of for to in on at
  with and or but if so as by from about into over need needs needed want wants looking look show find get give
  buy purchase order some any please can could would should will shall may might where what which who how much
  many there here this that these those it its also just like kindly help suitable good best nice item items
  product products stuff thing things store shop sell selling sold available availability stock stocks something
  im looking recommend recommendation tell know let us one ones kind type types some all list see under below
  above over less more than within between around about upto up budget kes ksh shillings bob price prices cost
  costs cheap cheapest cheaper affordable inexpensive expensive premium new newest latest`.split(/\s+/),
);

/** Words that describe a project rather than a product; softly down-weighted. */
export const SOFT_WORDS = new Set([
  "house", "home", "building", "construction", "project", "bedroom", "three", "two", "four", "room", "rooms",
  "material", "materials", "supply", "supplies", "use", "using", "work", "job", "diy", "site", "repair",
]);
