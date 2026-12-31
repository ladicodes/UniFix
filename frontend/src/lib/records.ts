// Demo work records for the profile page, built from the people in ./campus until the backend stores jobs and reviews by kind of work.
import { PROS, type CampusPro, type TradeSlug } from "./campus";

export interface Review {
  by: string;
  when: string;
  item: string;
  text: string;
  stars: number;
}

/** One kind of work a person does, with only the reviews for that work. */
export interface Work {
  name: string;
  /** Fits "About ...". */
  about: string;
  jobs: number;
  rating: number;
  low: number;
  high: number;
  hint: string;
  reviews: Review[];
}

type Note = [item: string, stars: number, text: string];
interface Kind {
  name: string;
  about: string;
  /** Price range, as multiples of the person's lowest price. */
  price: [number, number];
  hint: string;
  notes: Note[];
}

const KINDS: Record<TradeSlug, Kind[]> = {
  "phone-repair": [
    { name: "Screens", about: "a screen", price: [2.25, 4.5], hint: "My Redmi Note 12 fell. The screen is cracked but it still comes on.", notes: [
      ["Redmi Note 12 screen", 5, "Changed while I waited. I tested touch in every corner before I released the money."],
      ["iPhone XR screen", 5, "Told me the difference between the two screens and let me pick the cheaper one."],
      ["Samsung A14 screen", 4, "Good screen, no lines. It took an evening longer than we agreed."],
    ] },
    { name: "Batteries", about: "a battery", price: [1.25, 2.5], hint: "My iPhone 11 dies at 30%. I think it needs a new battery.", notes: [
      ["iPhone 11 battery", 5, "It lasts through a full day of lectures again. I got the old battery back too."],
      ["Tecno Camon 19 battery", 4, "Works well. I had to buy new back cover glue, and I was told that before paying."],
    ] },
    { name: "Charging ports", about: "a charging port", price: [1, 1.75], hint: "My charger only works when I hold it at an angle.", notes: [
      ["Infinix Hot 12 port", 5, "It was only dirt. Cleaned it out and charged me the lowest price, not for a new port."],
      ["Samsung A32 port", 5, "Charges properly now, and fast charging came back."],
    ] },
    { name: "Water damage", about: "water damage", price: [1.5, 5], hint: "My phone fell in water last night and won’t come on.", notes: [
      ["Phone dropped in a bucket", 4, "The phone came back on, but one speaker is still quiet. I knew the risk before we started."],
      ["Rain got into an itel", 5, "Saved my photos first, then fixed the phone."],
    ] },
  ],
  "laptop-repair": [
    { name: "Charging", about: "charging", price: [1, 3], hint: "My HP stopped charging. The light doesn’t come on.", notes: [
      ["HP 250 not charging", 5, "It was the port, not the battery. That saved me the price of a battery."],
      ["Dell Latitude battery", 4, "Holds charge for four hours now. The part took two days to arrive."],
    ] },
    { name: "Keyboards", about: "a keyboard", price: [1.5, 2.75], hint: "Some keys on my Lenovo stopped working after I spilled tea.", notes: [
      ["Lenovo keyboard after a spill", 5, "Every key works. Cleaned the inside as well and showed me photos."],
      ["Three dead keys on an Acer", 4, "Fixed. The new keyboard is a slightly different shade, which I was shown first."],
    ] },
    { name: "SSD upgrades", about: "an SSD upgrade", price: [2.5, 6], hint: "My laptop takes ten minutes to start. Can an SSD help?", notes: [
      ["Hard drive swapped for an SSD", 5, "Starts in seconds. My project files were all there."],
      ["256GB SSD in a ThinkPad", 5, "Moved everything across and gave me the old drive."],
    ] },
    { name: "Windows", about: "Windows", price: [1, 1.5], hint: "Windows keeps restarting and won’t finish updating.", notes: [
      ["Windows stuck on update", 5, "Back the same evening with my files untouched."],
      ["Fresh install", 4, "Clean and quick. I had to set up my printer again myself."],
    ] },
  ],
  electrician: [
    { name: "Lights", about: "a light", price: [1, 2], hint: "The light in my room trips the breaker when I switch it on.", notes: [
      ["Light that kept tripping", 5, "Found the bad joint in the ceiling in ten minutes. No more tripping."],
      ["Two bulb holders", 4, "Neat work. Came an hour late but called ahead."],
    ] },
    { name: "Sockets", about: "a socket", price: [1, 1.75], hint: "One wall socket sparks when I plug in my iron.", notes: [
      ["Socket that sparked", 5, "Turned off the power first and showed me the burnt wire."],
      ["Extra socket by a desk", 5, "Straight, firm, and the wall was left clean."],
    ] },
    { name: "Fans", about: "a fan", price: [1.25, 2.5], hint: "My ceiling fan hums but turns very slowly.", notes: [
      ["Ceiling fan rewired", 5, "It runs on every speed now and the noise is gone."],
      ["Slow standing fan", 4, "Needed a new capacitor. Works, though speed one is still a bit slow."],
    ] },
  ],
  plumber: [
    { name: "Taps", about: "a tap", price: [1, 1.75], hint: "The tap on my basin won’t stop dripping.", notes: [
      ["Leaking basin tap", 5, "Stopped the drip in one visit and brought the right washer along."],
      ["Kitchen tap replaced", 4, "Good tap, no leaks. I had to wipe up the floor myself."],
    ] },
    { name: "Drains", about: "a drain", price: [1.25, 2.5], hint: "My sink is blocked and water is coming back up.", notes: [
      ["Blocked kitchen sink", 5, "Cleared it properly, not with chemicals. It has stayed clear."],
      ["Slow shower drain", 5, "Quick, and told me how to stop it happening again."],
    ] },
    { name: "Toilets", about: "a toilet", price: [1.5, 3], hint: "The toilet tank keeps running after every flush.", notes: [
      ["Tank that kept running", 5, "Changed one small part and the water bill dropped."],
      ["Loose toilet seat and leak", 4, "Both fixed. It took a second visit for the leak."],
    ] },
  ],
  laundry: [
    { name: "Wash and iron", about: "your laundry", price: [1.25, 2], hint: "18 shirts, wash and iron. Can you pick up from my hall?", notes: [
      ["14 shirts", 5, "Counted at my door and counted again on return. Collars came out clean."],
      ["A week of clothes", 4, "Everything clean. One pair of trousers had a double crease."],
    ] },
    { name: "Bedding", about: "bedding", price: [1, 1.75], hint: "Two bedsheets, a duvet and four pillowcases.", notes: [
      ["Duvet and two sheets", 5, "Fully dry when it came back, even in the rain."],
      ["Full set of bedding", 5, "Picked up in the morning, back before bed."],
    ] },
    { name: "Ironing only", about: "ironing", price: [1, 1.25], hint: "Ten shirts, already washed. I need them by Friday.", notes: [
      ["Suit for a presentation", 5, "Sharp, and on a hanger. No shine on the jacket."],
      ["Ten work shirts", 4, "Well done, but come with your own hangers."],
    ] },
  ],
  tailor: [
    { name: "Mending", about: "mending", price: [1, 2], hint: "My shirt tore under the arm. Can it be saved?", notes: [
      ["Torn work shirt", 5, "I can’t find where the tear was."],
      ["Ripped bag strap", 4, "Strong stitching. The thread is a little darker than the bag."],
    ] },
    { name: "Zips", about: "a zip", price: [1.25, 2], hint: "The zip on my jeans is broken. I need them this week.", notes: [
      ["Zip on a pair of jeans", 5, "A better zip than the one it came with."],
      ["Dress zip", 5, "Done the night before my event. Smooth all the way up."],
    ] },
    { name: "Hems and fitting", about: "a hem or a fitting", price: [1, 2.5], hint: "My trousers are two inches too long.", notes: [
      ["Trousers shortened", 5, "Measured me with my shoes on. Perfect length."],
      ["Gown taken in", 4, "Fits well now. It took two fittings to get there."],
    ] },
  ],
  cleaner: [
    { name: "Move-in cleans", about: "a move-in clean", price: [1.25, 2.5], hint: "Two-person room. I move in on Saturday.", notes: [
      ["Two-person room", 5, "Even the inside of the wardrobe. We moved in the same afternoon."],
      ["Self-contained flat", 4, "Very clean. The window outside was too high to reach."],
    ] },
    { name: "Kitchens", about: "a kitchen", price: [1, 1.75], hint: "Shared kitchen, four people. The cooker is bad.", notes: [
      ["Shared kitchen", 5, "The cooker looks new. Nobody in the flat believed it."],
      ["Fridge and cupboards", 5, "Careful with our things and put everything back."],
    ] },
    { name: "Bathrooms", about: "a bathroom", price: [1, 1.5], hint: "The tiles have gone brown and won’t come clean.", notes: [
      ["Brown shower tiles", 5, "White again. Left the window open for the smell."],
      ["Bathroom before a visit", 4, "Good job, though the mirror needed a second wipe."],
    ] },
  ],
  carpenter: [
    { name: "Doors", about: "a door", price: [1, 2.25], hint: "My wardrobe door came off its hinge.", notes: [
      ["Wardrobe door rehung", 5, "Closes with one finger now. Used longer screws so it holds."],
      ["Room door that scraped", 4, "Fixed the scrape. The shaved edge still needs paint."],
    ] },
    { name: "Beds", about: "a bed", price: [1.25, 3], hint: "One side of my bed frame has cracked.", notes: [
      ["Cracked bed frame", 5, "Stronger than when I bought it, and it no longer creaks."],
      ["Missing slats", 5, "Cut to size and fitted the same day."],
    ] },
    { name: "Desks, chairs", about: "a chair or desk", price: [1, 1.75], hint: "My reading chair wobbles and one leg is loose.", notes: [
      ["Wobbly reading chair", 5, "Steady again. Fixed all four legs, not just the loose one."],
      ["Desk drawer", 4, "The drawer slides well. The handle is a different one."],
    ] },
  ],
  "ac-technician": [
    { name: "Gas refills", about: "a gas refill", price: [1.5, 2.5], hint: "My 1HP AC blows air but it isn’t cold.", notes: [
      ["1HP unit", 5, "Checked for a leak before adding gas. Cold in five minutes."],
      ["1.5HP unit in a shop", 4, "Cooling well. Came the day after we planned."],
    ] },
    { name: "Servicing", about: "a service", price: [1, 1.5], hint: "It hasn’t been serviced in a year and it smells.", notes: [
      ["Yearly service", 5, "Covered my bed before opening it up. The smell is gone."],
      ["Two units", 5, "Showed me the filters before and after."],
    ] },
    { name: "Water leaks", about: "a leaking AC", price: [1, 2], hint: "Water drips from the indoor unit onto my desk.", notes: [
      ["Indoor unit dripping", 5, "The drain pipe was blocked. Dry since then."],
      ["Leak above a window", 4, "Stopped the leak. The stain on the wall is mine to paint."],
    ] },
  ],
  generator: [
    { name: "Servicing", about: "a service", price: [1, 1.75], hint: "My 2.5kVA keeps cutting out after a few minutes.", notes: [
      ["2.5kVA that kept cutting out", 5, "Runs through the night now. Changed the oil and the plug."],
      ["Small generator service", 4, "Starts well. Still a bit loud, but it’s an old one."],
    ] },
    { name: "Carburettors", about: "a carburettor", price: [1.25, 2.25], hint: "It only runs when the choke is on.", notes: [
      ["Runs only on choke", 5, "Cleaned it instead of selling me a new one."],
      ["Fuel leaking", 5, "No more petrol smell in the corridor."],
    ] },
    { name: "Starting trouble", about: "starting trouble", price: [1, 2], hint: "I pull and pull and it won’t start.", notes: [
      ["Broken pull rope", 5, "New rope, first pull. Came with the part."],
      ["No spark", 4, "Took two tries to find the fault. I paid for one."],
    ] },
  ],
};

/** What each person does most, when it isn't the first on the list. */
const MOST: Record<string, number> = { "david-u": 1, "tope-s": 2, "ife-a": 2, "sadiq-y": 2, "hauwa-m": 1, "ngozi-c": 1 };
const SHARE = { 3: [0.69, 0.2, 0.11], 4: [0.667, 0.167, 0.103, 0.063] } as Record<number, number[]>;
const PEOPLE = ["Adaeze", "Ibrahim", "Tolu", "Chiamaka", "Yusuf", "Bisi", "Emeka", "Zainab", "Dami", "Efe", "Halima", "Kunle", "Ada"];
const WHEN = ["This week", "Last week", "2 weeks ago", "Last month", "2 months ago"];

export const proOf = (id: string) => PROS.find((p) => p.id === id);

/** Everything they have done, most often first. The jobs add up to the number of people who rated them. */
export function workOf(pro: CampusPro): Work[] {
  const kinds = KINDS[pro.trade];
  const most = MOST[pro.id] ?? 0;
  const seed = PROS.indexOf(pro);
  const share = SHARE[kinds.length];
  const price = (times: number) => Math.round((pro.startingPrice * times) / 100) * 100;
  let left = pro.reviewCount;
  return [kinds[most], ...kinds.filter((_, i) => i !== most)].map((k, i, all) => {
    const jobs = i === all.length - 1 ? left : Math.round(pro.reviewCount * share[i]);
    left -= jobs;
    return {
      name: k.name,
      about: k.about,
      jobs,
      rating: Math.min(5, Math.round((pro.rating + [0, 0.1, -0.1, 0][i]) * 10) / 10),
      low: price(k.price[0]),
      high: price(k.price[1]),
      hint: k.hint,
      reviews: k.notes.map(([item, stars, text], n) => ({ item, stars, text, by: PEOPLE[(seed * 5 + i * 3 + n) % PEOPLE.length], when: WHEN[Math.min(WHEN.length - 1, i + n)] })),
    };
  });
}
