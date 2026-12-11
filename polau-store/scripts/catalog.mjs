/**
 * Starting catalog. Prices are in minor units (×100): 12000 = ৳120.
 * These are only inserted on first start — afterwards edit prices, stock and text in Admin → Products.
 * To add a NEW product later, add it here (new slug) and restart the container, or insert it in Admin.
 */
export const catalog = [
  {
    slug: "breadboard",
    name: "Breadboard",
    tagline: "Where every idea gets wired.",
    description:
      "Solderless breadboards with crisp, tight-gripping contacts and colour-coded power rails. Prototype a circuit in minutes, pull it apart, and build again.",
    highlights: ["Solderless, reusable", "Red/blue power rails", "Adhesive back", "Fits 22–28 AWG wire"],
    image: "pixel:breadboard",
    theme: "light",
    featured: true,
    variants: [
      { name: "Mini · 170 points", sku: "BB-170", price: 6000, stock: 50 },
      { name: "Half · 400 points", sku: "BB-400", price: 12000, stock: 50 },
      { name: "Full · 830 points", sku: "BB-830", price: 18000, stock: 50 },
    ],
  },
  {
    slug: "jumper-wires",
    name: "Jumper Wires",
    tagline: "Connections. In every colour.",
    description:
      "Flexible 20 cm Dupont jumper wires in a rainbow ribbon. Peel off exactly what you need for breadboards, Arduino and sensor modules.",
    highlights: ["40 wires per ribbon", "20 cm length", "Dupont 2.54 mm", "Peel-apart ribbon"],
    image: "pixel:jumper-wires",
    theme: "dark",
    featured: true,
    variants: [
      { name: "Male–Male · 40 pcs", sku: "JW-MM-40", price: 9000, stock: 40 },
      { name: "Male–Female · 40 pcs", sku: "JW-MF-40", price: 9000, stock: 40 },
      { name: "Female–Female · 40 pcs", sku: "JW-FF-40", price: 9000, stock: 40 },
    ],
  },
  {
    slug: "push-switch",
    name: "Push Switch",
    tagline: "A satisfying click.",
    description:
      "Momentary push-button switches with a big, comfortable cap. Perfect for resets, game controllers and user input on any project.",
    highlights: ["Momentary action", "Breadboard friendly", "2-pin and 4-pin", "12 × 12 mm body (4-pin)"],
    image: "pixel:push-switch",
    theme: "light",
    variants: [
      { name: "2-pin push switch", sku: "PS-2P", price: 1000, stock: 200 },
      { name: "4-pin push switch · 12×12 mm", sku: "PS-4P-12", price: 1500, stock: 200 },
    ],
  },
  {
    slug: "tactile-switch",
    name: "Tactile & On/Off Switches",
    tagline: "Tiny. Tactile. Total control.",
    description:
      "Compact 6 × 6 mm tactile switches for crisp feedback, plus slide on/off switches to power your builds up and down.",
    highlights: ["6 × 6 mm tactile", "2-pin and 4-pin", "Slide on/off switch", "PCB & breadboard ready"],
    image: "pixel:tactile-switch",
    theme: "light",
    variants: [
      { name: "Tactile · 2-pin 6×6 mm", sku: "TS-2P", price: 500, stock: 300 },
      { name: "Tactile · 4-pin 6×6 mm", sku: "TS-4P", price: 600, stock: 300 },
      { name: "On/Off slide switch", sku: "SW-ONOFF", price: 1000, stock: 200 },
    ],
  },
  {
    slug: "logic-gates",
    name: "Logic Gate ICs",
    tagline: "Think in ones and zeros.",
    description:
      "The complete family of 74HC-series logic gates in classic DIP-14 packages. Learn digital logic the hands-on way — from a single NOT to a full adder.",
    highlights: ["74HC series, 2–6 V", "DIP-14, breadboard ready", "AND · OR · NOT · NAND · NOR · XOR · XNOR", "Datasheet-standard pinout"],
    image: "pixel:logic-gates",
    theme: "dark",
    featured: true,
    variants: [
      { name: "AND · 74HC08", sku: "IC-74HC08", price: 3500, stock: 60 },
      { name: "OR · 74HC32", sku: "IC-74HC32", price: 3500, stock: 60 },
      { name: "NOT · 74HC04", sku: "IC-74HC04", price: 3500, stock: 60 },
      { name: "NAND · 74HC00", sku: "IC-74HC00", price: 3500, stock: 60 },
      { name: "NOR · 74HC02", sku: "IC-74HC02", price: 3500, stock: 60 },
      { name: "XOR · 74HC86", sku: "IC-74HC86", price: 4000, stock: 60 },
      { name: "XNOR · 74HC7266", sku: "IC-74HC7266", price: 5000, stock: 40 },
      { name: "Complete set · all 7 gates", sku: "IC-SET-7", price: 22000, stock: 30 },
    ],
  },
  {
    slug: "seven-segment",
    name: "7-Segment Display",
    tagline: "Say it in numbers.",
    description:
      "Bright red 0.56\" seven-segment LED displays. Build counters, clocks and scoreboards that glow.",
    highlights: ["0.56\" digit height", "Bright red LEDs", "Common cathode or anode", "Decimal point"],
    image: "pixel:seven-segment",
    theme: "dark",
    variants: [
      { name: "1-digit · Common Cathode", sku: "7S-1-CC", price: 2500, stock: 80 },
      { name: "1-digit · Common Anode", sku: "7S-1-CA", price: 2500, stock: 80 },
      { name: "4-digit · Common Cathode", sku: "7S-4-CC", price: 8000, stock: 40 },
    ],
  },
  {
    slug: "led-pack",
    name: "LED Colour Pack",
    tagline: "Light up everything.",
    description:
      "Classic 5 mm through-hole LEDs in vivid colours. Sold in packs of 10 — or grab the mixed pack and have every colour on hand.",
    highlights: ["5 mm diffused", "~20 mA, 2–3.2 V", "Long leg = anode", "Packs of 10"],
    image: "pixel:led-pack",
    theme: "light",
    featured: true,
    variants: [
      { name: "Red · 10 pcs", sku: "LED-R-10", price: 2000, stock: 100 },
      { name: "Green · 10 pcs", sku: "LED-G-10", price: 2000, stock: 100 },
      { name: "Blue · 10 pcs", sku: "LED-B-10", price: 2500, stock: 100 },
      { name: "Yellow · 10 pcs", sku: "LED-Y-10", price: 2000, stock: 100 },
      { name: "White · 10 pcs", sku: "LED-W-10", price: 2500, stock: 100 },
      { name: "Mixed pack · 50 pcs", sku: "LED-MIX-50", price: 10000, stock: 50 },
    ],
  },
  {
    slug: "resistors",
    name: "Resistors",
    tagline: "Resistance is useful.",
    description:
      "¼ W metal-film resistors with 1% tolerance. Buy the values you use most, or the 600-piece kit with 30 values in one tidy box.",
    highlights: ["¼ W metal film", "±1% tolerance", "Colour-band coded", "Breadboard-friendly leads"],
    image: "pixel:resistors",
    theme: "light",
    variants: [
      { name: "220 Ω · 10 pcs", sku: "R-220-10", price: 1000, stock: 200 },
      { name: "330 Ω · 10 pcs", sku: "R-330-10", price: 1000, stock: 200 },
      { name: "1 kΩ · 10 pcs", sku: "R-1K-10", price: 1000, stock: 200 },
      { name: "10 kΩ · 10 pcs", sku: "R-10K-10", price: 1000, stock: 200 },
      { name: "Assorted kit · 600 pcs, 30 values", sku: "R-KIT-600", price: 35000, stock: 25 },
    ],
  },
];
