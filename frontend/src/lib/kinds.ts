// The thing itself, which says more than the trade: a laptop and a washing machine don't break, get priced or get tested the same way.
// The backend's quotes only hold parts and labour so far, so the lines under them are worked out here.
import { guessTrade, type TradeSlug } from "./campus";

export interface Kind {
  id: string;
  trade: TradeSlug;
  /** Words that mean this thing. */
  is: RegExp;
  /** Its own picture, where there is one. Otherwise the trade's is shown. */
  pic?: "washer" | "fridge" | "tv";
  like: string;
  faults: string[];
  /** What the part is called, by what's wrong with it. The first that fits. */
  parts: [RegExp, string][];
  part: string;
  /** What the work is made of, and how much of it each takes. */
  work: [name: string, share: number][];
  /** How it gets to them, or they to it. */
  how: string;
  /** What comes with the price. */
  with: string[];
  tests: string[];
}

const KINDS: Kind[] = [
  {
    id: "washing-machine", trade: "electrician", is: /wash(ing)? ?machine|washer|dryer/i, pic: "washer", like: "LG washing machine, 8 kg",
    faults: ["Won’t drain", "Leaking", "Won’t spin", "Won’t come on", "Door won’t lock", "Very loud"],
    parts: [[/drain|water/i, "Drain pump"], [/leak/i, "Door seal"], [/spin|drum/i, "Drive belt"], [/door|lock/i, "Door lock"], [/loud|nois/i, "Drum bearings"]], part: "Parts for the machine",
    work: [["Coming to you", 0.25], ["Opening it up to find the fault", 0.25], ["Fitting and a test wash", 0.5]],
    how: "Comes to you. You don’t move it", with: ["A full wash before leaving", "New part covered for 60 days"], tests: ["It fills, washes and spins", "The floor stays dry", "The door locks and opens"],
  },
  {
    id: "fridge", trade: "ac-technician", is: /fridge|freezer|refrigerator|chiller/i, pic: "fridge", like: "Haier fridge, two doors",
    faults: ["Not cold", "Leaking water", "Too much ice", "Won’t come on", "Noisy", "Door won’t close"],
    parts: [[/cold|cool|gas/i, "Gas refill"], [/leak|ice/i, "Defrost part"], [/door|seal/i, "Door rubber"], [/on|power/i, "Starter relay"]], part: "Parts for the fridge",
    work: [["Coming to you", 0.3], ["Finding the fault", 0.2], ["Fitting and cooling it down", 0.5]],
    how: "Comes to you. Take the food out first", with: ["Checks it’s cold before leaving", "New part covered for 60 days"], tests: ["Cold within two hours", "No water under it", "The door shuts by itself"],
  },
  {
    id: "tv", trade: "electrician", is: /\btv\b|television|telly/i, pic: "tv", like: "Samsung TV, 43 inch",
    faults: ["Lines on the screen", "Cracked screen", "Sound but no picture", "Won’t come on", "No sound"],
    parts: [[/crack|line|screen/i, "Screen panel"], [/picture|dark/i, "Backlight strips"], [/sound/i, "Speakers"], [/on|power/i, "Power board"]], part: "Parts for the TV",
    work: [["Picking it up and bringing it back", 0.35], ["Opening it and fitting", 0.65]],
    how: "Collects it and brings it back", with: ["Plays for an hour before it comes back", "New part covered for 30 days"], tests: ["No lines or dark patches", "Sound on both sides", "It comes on with the remote"],
  },
  {
    id: "fan", trade: "electrician", is: /\bfans?\b/i, like: "Standing fan",
    faults: ["Won’t turn", "Hums", "Slow", "Shakes", "Won’t come on"],
    parts: [[/hum|turn|blow|slow/i, "Capacitor"], [/shak|blade/i, "Blade set"], [/on|power/i, "Switch and cord"]], part: "Fan parts",
    work: [["Finding the fault", 0.4], ["Fitting and balancing", 0.6]],
    how: "Fixed where it stands", with: ["Runs on every speed before leaving", "New part covered for 30 days"], tests: ["It runs on every speed", "Nothing gets hot", "No humming"],
  },
  {
    id: "laptop", trade: "laptop-repair", is: /$^/, like: "HP Pavilion 15",
    faults: ["Won’t come on", "Won’t charge", "Broken screen", "Broken hinge", "Keyboard", "Very slow", "Gets hot"],
    parts: [[/hinge|lid/i, "Pair of hinges"], [/screen|display|line/i, "New screen"], [/charg|port/i, "Charging port"], [/batter/i, "New battery"], [/key/i, "New keyboard"], [/slow|ssd|drive/i, "SSD"], [/hot|fan/i, "Fan and paste"]], part: "Laptop parts",
    work: [["Opening it and testing", 0.35], ["Fitting", 0.65]],
    how: "Collects it and brings it back", with: ["Your files stay as they are", "New part covered for 30 days"], tests: ["It starts and stays on", "The lid opens and stays up", "Every key works"],
  },
  {
    id: "phone", trade: "phone-repair", is: /$^/, like: "iPhone 16",
    faults: ["Cracked screen", "Battery dies fast", "Won’t charge", "Won’t come on", "Water got in", "Camera", "Speaker or mic"],
    parts: [[/screen|crack|touch/i, "New screen"], [/batter|dies/i, "New battery"], [/charg|port/i, "Charging port"], [/camera/i, "Camera"], [/speaker|mic|sound/i, "Speaker and mic"], [/water/i, "Cleaning kit and seals"]], part: "Phone parts",
    work: [["Fitting", 0.8], ["Testing it in front of you", 0.2]],
    how: "Done while you wait, about an hour", with: ["You see the old part", "New part covered for 30 days"], tests: ["Touch works in every corner", "No lines or dark spots", "It charges"],
  },
  {
    id: "ac", trade: "ac-technician", is: /$^/, like: "LG split AC",
    faults: ["Not cooling", "Leaking water", "Noisy", "Won’t come on", "Needs servicing"],
    parts: [[/cool|cold|gas/i, "Gas refill"], [/leak|water/i, "Drain pipe"], [/nois/i, "Fan motor"]], part: "Filters and parts",
    work: [["Coming to you with a ladder", 0.3], ["Cleaning both units", 0.3], ["Fixing and testing", 0.4]],
    how: "Comes to you", with: ["Both units cleaned", "Cold air before leaving"], tests: ["Cold air within five minutes", "No water inside", "No smell"],
  },
  {
    id: "generator", trade: "generator", is: /$^/, like: "Tiger 2.5kVA",
    faults: ["Won’t start", "Keeps cutting out", "Pull rope snapped", "Too much smoke", "Needs servicing"],
    parts: [[/rope|pull/i, "Pull rope and spring"], [/start|plug/i, "Spark plug"], [/cut|stop|fuel/i, "Carburettor kit"], [/smok|servic|oil/i, "Oil and filter"]], part: "Generator parts",
    work: [["Stripping and cleaning", 0.4], ["Fitting and a test run", 0.6]],
    how: "Fixed where it stands", with: ["Ten minutes running before leaving", "New part covered for 30 days"], tests: ["It starts on the first pulls", "Runs ten minutes without stopping", "No fuel smell"],
  },
  {
    id: "plumbing", trade: "plumber", is: /$^/, like: "Kitchen sink",
    faults: ["Leaking", "Blocked", "No water", "Won’t stop running", "Needs fitting"],
    parts: [[/toilet|flush|cistern/i, "Flush kit"], [/leak|drip|tap/i, "Washers and tap seals"], [/block|drain/i, "Trap and seal"], [/shower/i, "Shower head"]], part: "Fittings",
    work: [["Coming to you", 0.3], ["Fixing and sealing", 0.7]],
    how: "Comes to you", with: ["Water back on the same day", "Back for free if it leaks in 14 days"], tests: ["No drip after five minutes", "Hot and cold both run", "The floor stayed dry"],
  },
  {
    id: "electrical", trade: "electrician", is: /$^/, like: "Room light",
    faults: ["No power", "Keeps tripping", "Sparks", "Hums", "Needs fitting"],
    parts: [[/socket|plug/i, "New socket"], [/light|bulb/i, "Bulb and holder"], [/trip|breaker/i, "New breaker"], [/switch/i, "New switch"]], part: "Electrical parts",
    work: [["Finding the fault safely", 0.4], ["Fitting and testing", 0.6]],
    how: "Comes to you", with: ["Power off only while working", "New part covered for 30 days"], tests: ["It works every time", "Nothing gets hot", "No sparks or humming"],
  },
  {
    id: "laundry", trade: "laundry", is: /$^/, like: "10 shirts",
    faults: ["Wash", "Iron", "Wash and iron", "Stains", "Bedding"],
    parts: [], part: "Soap and starch",
    work: [["Washing", 0.55], ["Ironing and folding", 0.45]],
    how: "Collected and brought back", with: ["Counted in front of you", "Whites washed apart"], tests: ["Everything came back", "Collars and cuffs are clean", "Fully dry"],
  },
  {
    id: "tailoring", trade: "tailor", is: /$^/, like: "Blue jeans",
    faults: ["Torn", "Broken zip", "Too long", "Too tight", "Too loose"],
    parts: [[/zip/i, "New zip"], [/button/i, "Buttons"]], part: "Thread and cloth",
    work: [["Measuring and pinning", 0.3], ["Sewing and pressing", 0.7]],
    how: "You drop it off", with: ["Thread matched to the cloth", "One free change if it doesn’t fit"], tests: ["The tear is closed", "It fits when you wear it", "The thread matches"],
  },
  {
    id: "cleaning", trade: "cleaner", is: /$^/, like: "One room",
    faults: ["Full clean", "Kitchen", "Bathroom", "After moving out", "Windows"],
    parts: [], part: "Soap and supplies",
    work: [["Sweeping and wiping down", 0.45], ["Scrubbing and mopping", 0.55]],
    how: "Comes to you", with: ["Brings everything needed", "You look round before they leave"], tests: ["Corners and under the bed", "Nothing was moved or lost", "The floor is dry"],
  },
  {
    id: "woodwork", trade: "carpenter", is: /$^/, like: "Wardrobe door",
    faults: ["Broken leg", "Hinge came off", "Drawer stuck", "Won’t lock", "Needs making"],
    parts: [[/hinge|door/i, "New hinges"], [/lock/i, "New lock"], [/leg|wobbl/i, "Wood and brackets"], [/drawer/i, "Drawer runners"]], part: "Wood and screws",
    work: [["Measuring and cutting", 0.4], ["Fitting and finishing", 0.6]],
    how: "Comes to you", with: ["Sawdust cleaned up", "Back for free if it comes loose"], tests: ["It stands without a wobble", "Nothing sharp is sticking out", "Doors and drawers close"],
  },
];

/** What kind of thing it is, from how it's described. The last of a trade is its plain kind. */
export function kindOf(what: string, trade: TradeSlug): Kind {
  return KINDS.find((k) => k.trade === trade && k.is.test(what)) ?? KINDS.findLast((k) => k.trade === trade && k.is.source === "$^")!;
}
/** The picture for something described in words, or nothing if its trade's will do. */
export const picOf = (what: string, trade: TradeSlug) => KINDS.find((k) => k.trade === trade && k.pic && k.is.test(what))?.pic;
/** The same, before anyone knows the trade. */
export function kindIn(what: string) {
  const trade = guessTrade(what);
  return trade && kindOf(what, trade);
}

/** What a repairer sends: the lines, and everything that comes with them. */
export interface Price {
  lines: Line[];
  when: string;
  how: string;
  with: string[];
  note?: string;
}
export const sumOfLines = (lines: Line[]) => lines.reduce((n, l) => n + l.sum, 0);

export interface Line {
  name: string;
  sum: number;
  part: boolean;
}
/** A price, line by line. The lines always add up to it. */
export function linesOf(what: string, trade: TradeSlug, parts: number, labour: number): Line[] {
  const kind = kindOf(what, trade);
  // "Kitchen sink: leaking" names the thing first, and what's wrong after.
  const wrong = what.includes(":") ? what.slice(what.indexOf(":") + 1) : what;
  const part = kind.parts.find(([is]) => is.test(wrong))?.[1] ?? kind.part;
  let left = labour;
  const work = kind.work.map(([name, share], i) => {
    const sum = i === kind.work.length - 1 ? left : Math.min(left, Math.round((labour * share) / 100) * 100);
    left -= sum;
    return { name, sum, part: false };
  });
  return [...(parts ? [{ name: part, sum: parts, part: true }] : []), ...work].filter((l) => l.sum > 0);
}
