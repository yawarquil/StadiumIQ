/**
 * Static model of the simulated venue (capacity 82,500 — the demo is set at
 * the FIFA World Cup 2026 Final, MetLife Stadium, July 19 2026).
 *
 * Single source of truth for zones, gates, concessions, seat sections and
 * their coordinates. Coordinates are meters in a plan view centered on the
 * pitch: +x = east, +y = south (SVG-friendly), north is up.
 *
 * Everything here is data — no framework imports, no side effects.
 */

/** A 2-D point in the stadium's SVG coordinate space. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** The four compass quadrants the venue is divided into. */
export const DIRECTIONS = ["north", "east", "south", "west"] as const;
/** One of the four stadium quadrants. */
export type Direction = (typeof DIRECTIONS)[number];

/** Compass angle (degrees, math convention: 0 = east, 90 = north). */
const DIRECTION_ANGLES: Readonly<Record<Direction, number>> = {
  north: 90,
  east: 0,
  south: -90,
  west: 180,
};

/** Convert polar (meters, degrees) to plan-view cartesian meters. */
export function polarPoint(radiusM: number, angleDeg: number): Point {
  const radians = (angleDeg * Math.PI) / 180;
  return {
    x: Math.round(radiusM * Math.cos(radians) * 10) / 10,
    y: Math.round(-radiusM * Math.sin(radians) * 10) / 10,
  };
}

// ---------------------------------------------------------------------------
// Gates
// ---------------------------------------------------------------------------

/** The eight entry gates, clockwise from due north. */
export const GATE_IDS = [
  "gate-a",
  "gate-b",
  "gate-c",
  "gate-d",
  "gate-e",
  "gate-f",
  "gate-g",
  "gate-h",
] as const;
/** Identifier for one of the eight entry gates. */
export type GateId = (typeof GATE_IDS)[number];

/** Public-facing letter (A–H) shown to fans for each gate id. */
export const GATE_LETTERS: Readonly<Record<GateId, string>> = {
  "gate-a": "A",
  "gate-b": "B",
  "gate-c": "C",
  "gate-d": "D",
  "gate-e": "E",
  "gate-f": "F",
  "gate-g": "G",
  "gate-h": "H",
};

/** Gate positions around the outer plaza ring (A north, clockwise). */
export const GATE_ANGLES: Readonly<Record<GateId, number>> = {
  "gate-a": 90,
  "gate-b": 45,
  "gate-c": 0,
  "gate-d": -45,
  "gate-e": -90,
  "gate-f": -135,
  "gate-g": 180,
  "gate-h": 135,
};

/**
 * Relative gate demand. Gate C fronts the rail station on the East plaza, so
 * it takes the heaviest arrival share (mirrored in the knowledge base).
 */
export const GATE_POPULARITY: Readonly<Record<GateId, number>> = {
  "gate-a": 1.1,
  "gate-b": 1.0,
  "gate-c": 1.3,
  "gate-d": 0.95,
  "gate-e": 1.05,
  "gate-f": 0.8,
  "gate-g": 0.9,
  "gate-h": 0.9,
};

/** Screening lanes per gate → sustained service rate (people/min). */
export const GATE_THROUGHPUT_PER_MIN: Readonly<Record<GateId, number>> = {
  "gate-a": 62,
  "gate-b": 58,
  "gate-c": 68,
  "gate-d": 55,
  "gate-e": 60,
  "gate-f": 52,
  "gate-g": 55,
  "gate-h": 54,
};

// ---------------------------------------------------------------------------
// Zones (occupancy-tracked areas: 8 gate plazas + 4 concourses + 4 bowl quadrants)
// ---------------------------------------------------------------------------

/** The four concourse rings, one per quadrant. */
export const CONCOURSE_IDS = ["concourse-n", "concourse-e", "concourse-s", "concourse-w"] as const;
/** Identifier for a quadrant's concourse. */
export type ConcourseId = (typeof CONCOURSE_IDS)[number];

/** The four seating-bowl sectors, one per quadrant. */
export const BOWL_IDS = ["bowl-n", "bowl-e", "bowl-s", "bowl-w"] as const;
/** Identifier for a quadrant's seating bowl. */
export type BowlId = (typeof BOWL_IDS)[number];

/** Any congestible zone: a gate, concourse or bowl. */
export type ZoneId = GateId | ConcourseId | BowlId;
/** Which family a zone belongs to (drives capacity + physics). */
export type ZoneKind = "gate" | "concourse" | "bowl";

/** Static definition of a zone: capacity, geometry and kind. */
export interface ZoneDef {
  readonly id: ZoneId;
  readonly kind: ZoneKind;
  readonly capacity: number;
  readonly point: Point;
  /** Present for gates. */
  readonly gateLetter?: string;
  /** Present for concourses and bowl quadrants. */
  readonly direction?: Direction;
}

const QUADRANT_OF: Readonly<Record<Direction, { concourse: ConcourseId; bowl: BowlId }>> = {
  north: { concourse: "concourse-n", bowl: "bowl-n" },
  east: { concourse: "concourse-e", bowl: "bowl-e" },
  south: { concourse: "concourse-s", bowl: "bowl-s" },
  west: { concourse: "concourse-w", bowl: "bowl-w" },
};

const GATE_ZONE_CAPACITY = 900;
const CONCOURSE_CAPACITY = 6500;
const BOWL_QUADRANT_CAPACITY = 20_625; // × 4 = 82,500

function buildZones(): Record<ZoneId, ZoneDef> {
  const zones = {} as Record<ZoneId, ZoneDef>;
  for (const id of GATE_IDS) {
    zones[id] = {
      id,
      kind: "gate",
      capacity: GATE_ZONE_CAPACITY,
      point: polarPoint(180, GATE_ANGLES[id]),
      gateLetter: GATE_LETTERS[id],
    };
  }
  for (const direction of DIRECTIONS) {
    const { concourse, bowl } = QUADRANT_OF[direction];
    zones[concourse] = {
      id: concourse,
      kind: "concourse",
      capacity: CONCOURSE_CAPACITY,
      point: polarPoint(150, DIRECTION_ANGLES[direction]),
      direction,
    };
    zones[bowl] = {
      id: bowl,
      kind: "bowl",
      capacity: BOWL_QUADRANT_CAPACITY,
      point: polarPoint(90, DIRECTION_ANGLES[direction]),
      direction,
    };
  }
  return zones;
}

/** Lookup of every zone's static definition by id. */
export const ZONES: Readonly<Record<ZoneId, ZoneDef>> = buildZones();

/** Flat list of every zone id for iteration and validation. */
export const ZONE_IDS: readonly ZoneId[] = [...GATE_IDS, ...CONCOURSE_IDS, ...BOWL_IDS];

/** Type guard for zone ids arriving over the wire. */
export function isZoneId(value: string): value is ZoneId {
  return (ZONE_IDS as readonly string[]).includes(value);
}

/** Type guard for gate ids (e.g. the volunteer's assigned post from the JWT). */
export function isGateId(value: string): value is GateId {
  return (GATE_IDS as readonly string[]).includes(value);
}

/** Type guard for concourse ids (e.g. cross-route mitigation targets). */
export function isConcourseId(value: string): value is ConcourseId {
  return (CONCOURSE_IDS as readonly string[]).includes(value);
}

// ---------------------------------------------------------------------------
// Concessions (24 stands — six archetypes per concourse quadrant)
// ---------------------------------------------------------------------------

/** Dietary tag surfaced on concession menu items. */
export type Dietary = "halal" | "vegetarian" | "vegan";

/** A single purchasable concession item. */
export interface MenuItem {
  readonly id: string;
  readonly name: string;
  readonly priceUsd: number;
  readonly dietary: readonly Dietary[];
}

/** Concession stand template that fixes its menu and speed. */
export type StandArchetype = "grill" | "halal" | "garden" | "pizza" | "snacks" | "coffee";

interface ArchetypeDef {
  readonly label: string;
  readonly serviceRatePerMin: number;
  readonly menu: readonly Omit<MenuItem, "id">[];
}

const STAND_ARCHETYPES: Readonly<Record<StandArchetype, ArchetypeDef>> = {
  grill: {
    label: "Grill House",
    serviceRatePerMin: 6,
    menu: [
      { name: "Classic Burger", priceUsd: 14, dietary: [] },
      { name: "Chicken Tenders", priceUsd: 12, dietary: [] },
      { name: "Loaded Fries", priceUsd: 9, dietary: ["vegetarian"] },
      { name: "Soft Drink", priceUsd: 6, dietary: ["vegetarian", "vegan"] },
    ],
  },
  halal: {
    label: "Halal Kitchen",
    serviceRatePerMin: 6,
    menu: [
      { name: "Halal Chicken Shawarma", priceUsd: 13, dietary: ["halal"] },
      { name: "Halal Beef Kofta Wrap", priceUsd: 14, dietary: ["halal"] },
      { name: "Falafel Bowl", priceUsd: 11, dietary: ["halal", "vegetarian", "vegan"] },
      { name: "Mint Lemonade", priceUsd: 7, dietary: ["halal", "vegetarian", "vegan"] },
    ],
  },
  garden: {
    label: "Garden Stand",
    serviceRatePerMin: 5,
    menu: [
      { name: "Veggie Burger", priceUsd: 12, dietary: ["vegetarian"] },
      { name: "Vegan Buddha Bowl", priceUsd: 13, dietary: ["vegetarian", "vegan"] },
      { name: "Caprese Sandwich", priceUsd: 11, dietary: ["vegetarian"] },
      { name: "Fresh Juice", priceUsd: 7, dietary: ["vegetarian", "vegan"] },
    ],
  },
  pizza: {
    label: "Pizza Corner",
    serviceRatePerMin: 8,
    menu: [
      { name: "Margherita Slice", priceUsd: 8, dietary: ["vegetarian"] },
      { name: "Pepperoni Slice", priceUsd: 9, dietary: [] },
      { name: "Garden Veggie Slice", priceUsd: 9, dietary: ["vegetarian"] },
      { name: "Soft Drink", priceUsd: 6, dietary: ["vegetarian", "vegan"] },
    ],
  },
  snacks: {
    label: "Snack Shack",
    serviceRatePerMin: 10,
    menu: [
      { name: "Stadium Popcorn", priceUsd: 7, dietary: ["vegetarian", "vegan"] },
      { name: "Nachos & Salsa", priceUsd: 9, dietary: ["vegetarian"] },
      { name: "Soft Pretzel", priceUsd: 6, dietary: ["vegetarian"] },
      { name: "Candy Mix", priceUsd: 5, dietary: ["vegetarian"] },
    ],
  },
  coffee: {
    label: "Coffee Bar",
    serviceRatePerMin: 7,
    menu: [
      { name: "Espresso", priceUsd: 5, dietary: ["vegetarian", "vegan"] },
      { name: "Cappuccino", priceUsd: 6, dietary: ["vegetarian"] },
      { name: "Iced Latte", priceUsd: 7, dietary: ["vegetarian"] },
      { name: "Butter Croissant", priceUsd: 6, dietary: ["vegetarian"] },
    ],
  },
};

const ARCHETYPE_ORDER: readonly StandArchetype[] = [
  "grill",
  "halal",
  "garden",
  "pizza",
  "snacks",
  "coffee",
];

/** Static definition of one concession stand. */
export interface ConcessionDef {
  readonly id: string;
  readonly name: string;
  readonly archetype: StandArchetype;
  readonly concourse: ConcourseId;
  readonly direction: Direction;
  readonly point: Point;
  readonly baseServiceRatePerMin: number;
  readonly menu: readonly MenuItem[];
  /** 0-2 attach to the quadrant's first walkway node, 3-5 to the second. */
  readonly quadrantSlot: number;
}

const DIRECTION_LABELS: Readonly<Record<Direction, string>> = {
  north: "North",
  east: "East",
  south: "South",
  west: "West",
};

function buildConcessions(): readonly ConcessionDef[] {
  const stands: ConcessionDef[] = [];
  for (const direction of DIRECTIONS) {
    const concourse = QUADRANT_OF[direction].concourse;
    const shortDir = concourse.slice(-1);
    ARCHETYPE_ORDER.forEach((archetype, index) => {
      const def = STAND_ARCHETYPES[archetype];
      const angle = DIRECTION_ANGLES[direction] - 30 + index * 12;
      stands.push({
        id: `stand-${shortDir}-${index + 1}`,
        name: `${DIRECTION_LABELS[direction]} ${def.label}`,
        archetype,
        concourse,
        direction,
        point: polarPoint(154, angle),
        baseServiceRatePerMin: def.serviceRatePerMin,
        menu: def.menu.map((item, itemIndex) => ({
          ...item,
          id: `stand-${shortDir}-${index + 1}-item-${itemIndex + 1}`,
        })),
        quadrantSlot: index,
      });
    });
  }
  return stands;
}

/** Every concession stand in the venue. */
export const CONCESSIONS: readonly ConcessionDef[] = buildConcessions();

/** Look up a concession stand by id (undefined if unknown). */
export function concessionById(id: string): ConcessionDef | undefined {
  return CONCESSIONS.find((stand) => stand.id === id);
}

// ---------------------------------------------------------------------------
// Seat sections (16 — four per bowl quadrant, for "find my seat")
// ---------------------------------------------------------------------------

/** A seating section with its bowl and walking distance from entry. */
export interface SeatSection {
  readonly id: string;
  readonly bowl: BowlId;
  readonly direction: Direction;
  readonly point: Point;
  /** Walk from the quadrant vomitory to the row (meters). */
  readonly entryDistanceM: number;
}

function buildSections(): readonly SeatSection[] {
  const sections: SeatSection[] = [];
  let sectionNumber = 101;
  for (const direction of DIRECTIONS) {
    const bowl = QUADRANT_OF[direction].bowl;
    for (let i = 0; i < 4; i++) {
      const angle = DIRECTION_ANGLES[direction] - 27 + i * 18;
      sections.push({
        id: String(sectionNumber),
        bowl,
        direction,
        point: polarPoint(95, angle),
        entryDistanceM: 25 + i * 10,
      });
      sectionNumber += 1;
    }
  }
  return sections;
}

/** Every seating section, used for find-my-seat routing. */
export const SEAT_SECTIONS: readonly SeatSection[] = buildSections();

/** Look up a seating section by id (undefined if unknown). */
export function sectionById(id: string): SeatSection | undefined {
  return SEAT_SECTIONS.find((section) => section.id === id);
}
