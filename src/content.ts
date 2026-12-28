export type Track = 'zoom' | 'make' | 'use';

export interface Part {
  id: string;
  name: string;
  text: string;
}

export interface Control {
  label: string;
  /** Slider: [min, max, step]. */
  range?: [number, number, number];
  ends?: [string, string];
  /** Segmented buttons; the value is the option's index. */
  options?: string[];
  value: number;
}

export interface Stop {
  id: string;
  track: Track;
  name: string;
  title: string;
  /** Width of the view in metres. Places the stop on the scale ruler. */
  metres?: number;
  size?: string;
  compare: string;
  text: string;
  lenses: { chemistry: string; energy: string; engineering: string };
  parts: Part[];
  /** Part that leads to the next, smaller stop. */
  portal?: string;
  control?: Control;
  /** Opening camera azimuth and elevation in degrees. Keep in step with blender/stops. */
  view?: [number, number];
  open?: boolean;
  /** Extra height to keep in frame above the model, for falling or rising particles. */
  headroom?: number;
}

export const TRACKS: { id: Track; name: string; headline: string; about: string }[] = [
  {
    id: 'zoom', name: 'Zoom in', headline: 'From circuit board to single atom',
    about: 'Computers run on tiny silicon switches. Go down seven scales, from board to package, die, wiring, transistor, crystal and atom, to see what each is made of.',
  },
  {
    id: 'make', name: 'Make a chip', headline: 'How sand becomes a chip',
    about: 'Chips are built up in layers on a disc of silicon. Follow seven steps: grow a crystal, slice it, print a pattern, etch, dope, wire it up, then cut and package.',
  },
  {
    id: 'use', name: 'Put it to use', headline: 'One idea, seven jobs',
    about: 'Each device controls where electrons can go. Used in different ways, that steers current, computes, remembers, stores files, makes light, harvests sunlight and delivers power.',
  },
];

export const STOPS: Stop[] = [
  {
    id: 'board', track: 'zoom', name: 'Board', title: 'Computer board', metres: 0.24, size: '24 cm',
    compare: 'A little smaller than a sheet of paper',
    text: 'Every dark square here is a semiconductor with a different job: think, remember, store or deliver power.',
    lenses: {
      chemistry: 'The chips are silicon. The board is glass fibre and epoxy, wired with copper and joined with tin-based solder.',
      energy: 'Almost all the electricity that goes in comes out as heat, so every computer is also a cooling problem.',
      engineering: 'Data lines to memory are matched in length so that signals arrive together.',
    },
    parts: [
      { id: 'cpu', name: 'Processor', text: 'Runs instructions by switching billions of transistors, a few billion times a second.' },
      { id: 'ram', name: 'Memory (DRAM)', text: 'Holds what you are working on now. It forgets when the power goes off.' },
      { id: 'ssd', name: 'Storage (flash)', text: 'Keeps your files with the power off, by trapping electrons inside an insulator.' },
      { id: 'vrm', name: 'Power regulators', text: 'Power transistors chop 12 volts down to about 1 volt. A fast processor can draw over 100 amps.' },
      { id: 'chipset', name: 'Chipset', text: 'Directs traffic between the processor and slower devices such as USB, network and storage.' },
      { id: 'slot', name: 'Expansion slot', text: 'Takes a graphics or AI card: thousands of simple processors working in parallel.' },
      { id: 'clock', name: 'Clock crystal', text: 'A sliver of quartz that vibrates at a steady rate. Everything on the board keeps time with it.' },
      { id: 'ports', name: 'Ports', text: 'Where signals enter and leave. Small chips behind them translate each cable’s language.' },
      { id: 'pcb', name: 'Circuit board', text: 'Several layers of copper wiring, laminated between sheets of glass fibre.' },
    ],
    portal: 'cpu',
  },
  {
    id: 'package', track: 'zoom', name: 'Package', title: 'Chip package', metres: 0.045, size: '4.5 cm',
    compare: 'About a matchbox',
    text: 'The part you can hold is mostly packaging. It feeds the chip power, carries its signals and removes its heat.',
    lenses: {
      chemistry: 'Soft indium or a paste fills the microscopic air gaps above the chip, because air conducts heat badly.',
      energy: 'Heat leaves upward through the lid. Power and data come in from below.',
      engineering: 'The package fans out tiny contacts on the chip to pads large enough for a circuit board.',
    },
    parts: [
      { id: 'lid', name: 'Heat spreader', text: 'Nickel-plated copper. It spreads heat from the small chip across a wider area.' },
      { id: 'tim', name: 'Thermal layer', text: 'A thin, soft filler that lets heat pass from chip to lid.' },
      { id: 'die', name: 'Die', text: 'The actual chip: one rectangle of silicon, mounted face down.' },
      { id: 'bumps', name: 'Solder bumps', text: 'Thousands of tiny solder balls carry power and data between die and package.' },
      { id: 'caps', name: 'Capacitors', text: 'Small charge reserves that steady the voltage when millions of transistors switch at once.' },
      { id: 'substrate', name: 'Substrate', text: 'A miniature circuit board whose copper layers fan the connections outward.' },
      { id: 'lands', name: 'Contact pads', text: 'Gold-plated pads that press against spring pins in the socket.' },
    ],
    portal: 'die', view: [32, 18], open: true,
  },
  {
    id: 'die', track: 'zoom', name: 'Die', title: 'Silicon die', metres: 0.01, size: '1 cm',
    compare: 'About a fingernail',
    text: 'A city of transistors divided into districts. Each block is a specialist.',
    lenses: {
      chemistry: 'It is one continuous crystal. The transistors sit in the top fraction of a micrometre; the rest is support.',
      energy: 'Moving data across the chip can cost more energy than calculating with it, so memory sits beside the cores.',
      engineering: 'Larger dies are more likely to catch a defect, so many designs now join several small “chiplets”.',
    },
    parts: [
      { id: 'core', name: 'Processor cores', text: 'General-purpose workers. Each one can run its own stream of instructions.' },
      { id: 'cache', name: 'Cache', text: 'Very fast memory. The repeating grid is millions of identical cells, six transistors each.' },
      { id: 'gpu', name: 'Graphics', text: 'Many small units doing the same sum on different data. Good for pixels.' },
      { id: 'npu', name: 'AI engine', text: 'A dense grid of multipliers, the main operation in a neural network.' },
      { id: 'memctl', name: 'Memory controller', text: 'Schedules every read and write to the DRAM on the board.' },
      { id: 'io', name: 'Input / output', text: 'Larger, tougher transistors at the edge that drive signals off the chip.' },
      { id: 'body', name: 'Silicon body', text: 'Just under a millimetre thick when made. It gives strength and conducts heat away.' },
    ],
    portal: 'core',
  },
  {
    id: 'wiring', track: 'zoom', name: 'Wiring', title: 'Wiring stack', metres: 2e-6, size: '2 µm',
    compare: 'About the length of an E. coli bacterium',
    text: 'Above the transistors rises a tower of copper. A modern chip holds many kilometres of it.',
    lenses: {
      chemistry: 'Copper atoms wander into silicon and ruin it, so every wire wears a thin barrier such as tantalum nitride.',
      energy: 'Thin wires resist current and neighbouring wires store charge. Both waste energy and slow the signal.',
      engineering: 'Thin wires at the bottom make short local links. Thick ones on top carry power and long-distance signals.',
    },
    parts: [
      { id: 'global', name: 'Global wires', text: 'The thickest wires. Low resistance, so they usually carry power and long signals.' },
      { id: 'middle', name: 'Middle wires', text: 'Connect neighbouring blocks. Each layer runs at right angles to the one below.' },
      { id: 'local', name: 'Local wires', text: 'The finest wires, joining transistors into logic gates.' },
      { id: 'vias', name: 'Vias', text: 'Vertical plugs that link one layer to the next, like lifts between floors.' },
      { id: 'insulator', name: 'Insulator', text: 'Glass-like material, cut away here, that keeps wires from touching.' },
      { id: 'contacts', name: 'Contacts', text: 'Metal posts, often tungsten, that land directly on the transistors.' },
      { id: 'transistors', name: 'Transistors', text: 'The switches themselves. Blue fins carry current; amber gates control it.' },
      { id: 'silicon', name: 'Silicon', text: 'The crystal that everything above is built on.' },
    ],
    portal: 'transistors',
  },
  {
    id: 'transistor', track: 'zoom', name: 'Transistor', title: 'Transistor', metres: 7e-8, size: '70 nm',
    compare: 'About 1,000 times thinner than a hair',
    text: 'A switch with no moving parts. Voltage on the gate decides whether current can cross.',
    lenses: {
      chemistry: 'Source and drain hold added phosphorus or arsenic, which supplies spare electrons.',
      energy: 'With the gate off, electrons face an energy hill. Gate voltage flattens it.',
      engineering: 'The channel stands up as a fin so the gate can grip three sides, which cuts leakage. The newest chips surround it completely.',
    },
    parts: [
      { id: 'gate', name: 'Gate', text: 'The control terminal. Its electric field reaches into the channel without touching it.' },
      { id: 'oxide', name: 'Gate insulator', text: 'A few atoms to a few nanometres thick, often hafnium oxide. Passes the field, blocks the current.' },
      { id: 'channel', name: 'Channel', text: 'The bridge. It conducts only when the gate pulls in enough electrons.' },
      { id: 'source', name: 'Source', text: 'Where electrons enter. Doped to be rich in them.' },
      { id: 'drain', name: 'Drain', text: 'Where electrons leave, pulled by a positive voltage.' },
      { id: 'spacer', name: 'Spacer', text: 'Insulating wall that keeps the gate from shorting to source or drain.' },
      { id: 'contacts', name: 'Contacts', text: 'Metal posts connecting the three terminals to the wiring above.' },
      { id: 'isolation', name: 'Isolation', text: 'Silicon dioxide, essentially glass, that separates neighbouring transistors.' },
      { id: 'body', name: 'Silicon', text: 'The fin is carved from this crystal, not placed on top of it.' },
    ],
    portal: 'channel',
    control: { label: 'Gate voltage', range: [0, 1, 0.01], value: 0.8, ends: ['Off', 'On'] },
  },
  {
    id: 'crystal', track: 'zoom', name: 'Crystal', title: 'Silicon crystal', metres: 1.1e-9, size: '1.1 nm',
    compare: 'Half the width of DNA',
    text: 'Each atom holds four neighbours. Swap in a rare foreign atom and the crystal conducts far better.',
    lenses: {
      chemistry: 'Phosphorus brings five outer electrons, one more than the bonds need. Boron brings three, leaving a hole.',
      energy: 'Electrons need 1.12 eV to break free of a bond. Dopants cut that to about 0.045 eV, so room heat is enough.',
      engineering: 'One phosphorus atom per million silicon atoms raises the number of free electrons several million times.',
    },
    parts: [
      { id: 'atoms', name: 'Silicon atoms', text: 'All identical, in the same pattern as diamond.' },
      { id: 'bonds', name: 'Covalent bonds', text: 'Two shared electrons each. While they stay put, no current flows.' },
      { id: 'dopant', name: 'Dopant site', text: 'One atom swapped for another element. Try phosphorus or boron below.' },
      { id: 'cell', name: 'Unit cell', text: 'The repeating block, 0.543 nanometres wide. Stack it to build the whole wafer.' },
    ],
    portal: 'atoms',
    control: { label: 'Add an impurity', options: ['Pure', 'Phosphorus', 'Boron'], value: 1 },
  },
  {
    id: 'atom', track: 'zoom', name: 'Atom', title: 'Silicon atom', metres: 2.2e-10, size: '0.2 nm',
    compare: 'About 300,000 across a hair',
    text: 'Fourteen electrons, but only the outer four matter. They make silicon a semiconductor.',
    lenses: {
      chemistry: 'Four outer electrons means four bonds. That is why silicon forms such a regular crystal.',
      energy: 'Inner electrons are held tightly. Outer ones are held just loosely enough for heat, light or voltage to free a few.',
      engineering: 'Silicon also won because it is abundant and grows its own excellent insulator, silicon dioxide.',
    },
    parts: [
      { id: 'nucleus', name: 'Nucleus', text: '14 protons and usually 14 neutrons. Drawn hugely oversized: to scale it would be invisible.' },
      { id: 'inner', name: 'Inner electrons', text: 'Ten electrons in two full shells. They take no part in bonding.' },
      { id: 'valence', name: 'Outer electrons', text: 'Four electrons in a shell with room for eight. Sharing with neighbours fills it.' },
      { id: 'lobes', name: 'Bond directions', text: 'Electrons are really clouds, not orbiting dots. These clouds point to the four neighbours.' },
    ],
  },

  {
    id: 'grow', track: 'make', name: 'Grow', title: 'Grow the crystal', compare: 'Step 1. A crystal about 2 m long',
    text: 'Purified sand is melted, then drawn slowly upward into one enormous crystal.',
    lenses: {
      chemistry: 'Quartz sand is silicon dioxide. Carbon strips the oxygen; distillation then takes it past 99.9999999% pure.',
      energy: 'Silicon melts at 1,414 °C. Holding it there for a day or more takes a lot of energy.',
      engineering: 'Pull and spin rates set the diameter. Slower gives a wider crystal.',
    },
    parts: [
      { id: 'seed', name: 'Seed crystal', text: 'A small perfect crystal. Atoms in the melt copy its pattern as they freeze.' },
      { id: 'ingot', name: 'Ingot', text: 'One single crystal, typically 300 mm wide, with every atom in line.' },
      { id: 'melt', name: 'Molten silicon', text: 'Liquid silicon at just over 1,414 °C. A trace of dopant is often mixed in here.' },
      { id: 'crucible', name: 'Quartz crucible', text: 'Holds the melt under argon gas. It slowly dissolves, adding a trace of oxygen to the crystal.' },
      { id: 'heater', name: 'Graphite heater', text: 'Surrounds the crucible and keeps the melt temperature steady.' },
    ],
  },
  {
    id: 'slice', track: 'make', name: 'Slice', title: 'Slice into wafers', compare: 'Step 2. 300 mm wide, 0.8 mm thick',
    text: 'Wire saws cut the ingot into discs, which are polished until they are nearly atom-smooth.',
    lenses: {
      chemistry: 'The final polish is part chemical: a mild alkali softens the surface while fine silica wipes it away.',
      energy: 'Any roughness scatters electrons and blurs the printing, so smoothness pays off later.',
      engineering: 'A bigger wafer holds more chips for nearly the same processing effort. Hence 300 mm.',
    },
    parts: [
      { id: 'ingot', name: 'Ingot', text: 'Ground to an exact diameter before cutting.' },
      { id: 'saw', name: 'Wire saw', text: 'Fast-moving wire and hard grit cut hundreds of wafers in one pass.' },
      { id: 'blanks', name: 'Cut wafers', text: 'Rough discs, still to be ground, etched and polished.' },
      { id: 'wafer', name: 'Polished wafer', text: 'The blank page. Hundreds of chips will be built on it at once.' },
      { id: 'notch', name: 'Notch', text: 'A tiny cut that shows machines which way the crystal points.' },
    ],
  },
  {
    id: 'print', track: 'make', name: 'Print', title: 'Print the pattern', compare: 'Step 3. Features down to 13 nm, or 8 nm on the newest machines',
    text: 'Light shrinks a circuit pattern onto the wafer, much as a projector would in reverse.',
    lenses: {
      chemistry: 'The wafer wears a light-sensitive film called resist. In the common “positive” type, exposed areas wash away in developer.',
      energy: 'Each photon carries 92 eV and is absorbed by almost everything, even air. So the machine runs in vacuum.',
      engineering: 'Finer light draws finer lines. Extreme ultraviolet has a wavelength of just 13.5 nm.',
    },
    parts: [
      { id: 'source', name: 'Light source', text: 'A laser strikes droplets of molten tin about 50,000 times a second. The plasma emits the light.' },
      { id: 'mirrors', name: 'Mirrors', text: 'Lenses would absorb this light, so mirrors do all the focusing. Real machines use more than shown.' },
      { id: 'mask', name: 'Mask', text: 'The master pattern for one layer, drawn four times larger than the chip.' },
      { id: 'beam', name: 'Extreme ultraviolet', text: 'Invisible in life; shown violet here. It carries the pattern from mask to wafer.' },
      { id: 'wafer', name: 'Wafer and resist', text: 'Moves under the beam to expose one chip after another, aligned to a few nanometres.' },
    ],
    view: [18, 16],
  },
  {
    id: 'etch', track: 'make', name: 'Etch', title: 'Etch it away', compare: 'Step 4. Trenches tens of nanometres wide',
    text: 'Plasma eats the silicon wherever the mask leaves it bare, carving fins and trenches.',
    lenses: {
      chemistry: 'Fluorine or chlorine in the plasma bonds with silicon to make a gas, which is pumped away.',
      energy: 'Radio waves tear the gas into charged ions. An electric field then fires them straight down.',
      engineering: 'Straight-down ions give vertical walls. Liquid etching would eat sideways too.',
    },
    parts: [
      { id: 'plasma', name: 'Plasma', text: 'Electrically charged gas, the source of both reactive atoms and fast ions.' },
      { id: 'mask', name: 'Mask', text: 'Patterned film left by the printing step. It shields what must stay.' },
      { id: 'ridges', name: 'Fins', text: 'Silicon that survives. These will become transistor channels.' },
      { id: 'trench', name: 'Exposed silicon', text: 'Turned to gas and removed. Move the slider to etch deeper.' },
      { id: 'silicon', name: 'Wafer', text: 'Etching must stop at an exact depth, before it goes too far.' },
    ],
    control: { label: 'Etch depth', range: [0, 1, 0.01], value: 0.6, ends: ['Start', 'Done'] },
  },
  {
    id: 'dope', track: 'make', name: 'Dope', title: 'Add dopants', compare: 'Step 5. Buried tens of nanometres deep',
    headroom: 2.6,
    text: 'Ions are fired into chosen areas, turning plain silicon into source and drain.',
    lenses: {
      chemistry: 'Phosphorus or arsenic makes n-type silicon, rich in electrons. Boron makes p-type, rich in holes.',
      energy: 'More beam energy buries ions deeper. A brief flash of heat then settles them into the crystal.',
      engineering: 'The gate shields the channel beneath it, so source and drain line up with it automatically.',
    },
    parts: [
      { id: 'gate', name: 'Gate', text: 'Already in place, so it doubles as a shield for the channel.' },
      { id: 'regions', name: 'Source and drain', text: 'Turn blue as phosphorus arrives. Raise the dose to see it.' },
      { id: 'oxide', name: 'Gate insulator', text: 'Thin layer between gate and channel.' },
      { id: 'isolation', name: 'Isolation', text: 'Glass-filled trenches that keep neighbours apart.' },
      { id: 'body', name: 'p-type silicon', text: 'Lightly doped with boron, so it has a few holes and hardly any free electrons.' },
    ],
    control: { label: 'Ion dose', range: [0, 1, 0.01], value: 0.7, ends: ['None', 'Full'] },
  },
  {
    id: 'wire', track: 'make', name: 'Wire', title: 'Wire it up', compare: 'Step 6. Repeated for 10 to 20 layers',
    text: 'Copper is hard to etch, so chipmakers carve the insulator first and fill it with copper.',
    lenses: {
      chemistry: 'Copper is electroplated from solution: ions in the liquid gain electrons and become solid metal.',
      energy: 'Copper replaced aluminium in the late 1990s. It has about 40% less resistance, so it wastes less power.',
      engineering: 'Polishing each layer flat lets the next one be printed in focus.',
    },
    parts: [
      { id: 'copper', name: 'Copper', text: 'Overfilled on purpose, then polished back so it stays only in the trenches.' },
      { id: 'liner', name: 'Barrier liner', text: 'A film a few nanometres thick that stops copper leaking out.' },
      { id: 'insulator', name: 'Insulator', text: 'Etched with the wiring pattern before any metal arrives.' },
      { id: 'pad', name: 'Polishing pad', text: 'Spins with a gritty chemical slurry to grind the surface flat.' },
      { id: 'below', name: 'Layer below', text: 'Vias drop down to connect with it.' },
    ],
    control: { label: 'Stage', options: ['Carve', 'Fill', 'Polish'], value: 2 },
  },
  {
    id: 'pack', track: 'make', name: 'Cut and pack', title: 'Cut and package', compare: 'Step 7. Hundreds of chips per wafer',
    text: 'Each chip is tested, cut free and mounted on a base that connects it to the world.',
    lenses: {
      chemistry: 'The bumps are mostly tin with a little silver. They melt near 220 °C and join in one pass.',
      energy: 'Chip and base expand differently as they warm. A resin underneath absorbs the strain.',
      engineering: 'The share of working chips is called yield. It largely decides what each one costs.',
    },
    parts: [
      { id: 'blade', name: 'Dicing blade', text: 'A diamond-edged wheel about as thin as a hair cuts between the chips.' },
      { id: 'wafer', name: 'Finished wafer', text: 'Up to three months and around a thousand process steps in the making.' },
      { id: 'die', name: 'Good die', text: 'Passed its test, picked up and flipped so that its bumps face down.' },
      { id: 'base', name: 'Package base', text: 'Fans the tiny bumps out to larger solder balls.' },
      { id: 'tape', name: 'Tape and frame', text: 'Holds every chip in place while the wafer is cut.' },
    ],
  },

  {
    id: 'diode', track: 'use', name: 'Diode', title: 'Diode: a one‑way valve', compare: 'Chargers, power supplies, radios',
    text: 'Join n-type to p-type silicon and current flows one way only. Most other devices build on this junction.',
    lenses: {
      chemistry: 'At the border, spare electrons fall into holes. What remains is a zone with almost no free charge.',
      energy: 'The junction makes a step of about 0.7 eV. Forward voltage lowers it; reverse voltage raises it.',
      engineering: 'Four diodes in a bridge turn alternating current from the wall into direct current.',
    },
    parts: [
      { id: 'n', name: 'n-type side', text: 'Doped with phosphorus. Mobile electrons, shown in blue.' },
      { id: 'p', name: 'p-type side', text: 'Doped with boron. Mobile holes, shown in red: missing electrons that act as positive charges.' },
      { id: 'depletion', name: 'Depletion zone', text: 'Empty of mobile charge, so it blocks current. Watch it shrink with forward voltage.' },
      { id: 'anode', name: 'Anode', text: 'Make this side positive and the diode conducts.' },
      { id: 'cathode', name: 'Cathode', text: 'The stripe on a real diode marks this end.' },
    ],
    control: { label: 'Voltage', range: [-1, 0.9, 0.01], value: 0.8, ends: ['Reverse', 'Forward'] },
  },
  {
    id: 'logic', track: 'use', name: 'Logic', title: 'Logic: a NOT gate', compare: 'Processors, phones, everything digital',
    text: 'Two opposite transistors share one input. Once settled, exactly one is on, so the output is always the reverse.',
    lenses: {
      chemistry: 'One transistor is built to carry electrons and the other holes, side by side in the same crystal.',
      energy: 'Power flows mainly while switching. At rest, one of the two is always off, so little is wasted.',
      engineering: 'Add two more transistors and you have NAND. Any computation can be built from NAND alone.',
    },
    parts: [
      { id: 'input', name: 'Input', text: 'One wire to both gates. High voltage means 1, low means 0.' },
      { id: 'pmos', name: 'p-type transistor', text: 'Turns on when the input is 0 and connects the output to power.' },
      { id: 'nmos', name: 'n-type transistor', text: 'Turns on when the input is 1 and connects the output to ground.' },
      { id: 'output', name: 'Output', text: 'Always the opposite of the input. The lamp shows its state.' },
      { id: 'power', name: 'Power rail', text: 'Supplies the voltage that stands for 1.' },
      { id: 'ground', name: 'Ground rail', text: 'Zero volts, which stands for 0.' },
      { id: 'body', name: 'Silicon', text: 'A glass-filled trench separates the two halves.' },
    ],
    control: { label: 'Input', options: ['0', '1'], value: 0 },
  },
  {
    id: 'memory', track: 'use', name: 'Memory', title: 'Memory: a DRAM cell', compare: 'Working memory in every computer',
    text: 'One transistor, one capacitor, one bit. Charge means 1 and no charge means 0.',
    lenses: {
      chemistry: 'The capacitor uses oxides of zirconium or hafnium, which store more charge than plain glass.',
      energy: 'Charge leaks away, so each cell is rewritten every 32 to 64 ms, even when idle.',
      engineering: 'The capacitor is a tall thin cylinder: large surface, tiny footprint.',
    },
    parts: [
      { id: 'capacitor', name: 'Capacitor', text: 'The bucket that holds the bit. Only some tens of thousands of electrons’ worth.' },
      { id: 'dielectric', name: 'Dielectric', text: 'An insulating film a few nanometres thick. Thinner stores more, but leaks more.' },
      { id: 'plate', name: 'Outer plate', text: 'The capacitor’s second electrode, shared by many cells.' },
      { id: 'transistor', name: 'Access transistor', text: 'The tap. Opens to read or write, then closes to hold.' },
      { id: 'wordline', name: 'Word line', text: 'Turns on a whole row of cells at once.' },
      { id: 'bitline', name: 'Bit line', text: 'Carries charge in and out. Reading empties the cell, so it is written straight back.' },
      { id: 'body', name: 'Silicon', text: 'Billions of these cells share one chip.' },
    ],
    control: { label: 'Action', options: ['Write 1', 'Hold', 'Write 0'], value: 0 },
  },
  {
    id: 'storage', track: 'use', name: 'Storage', title: 'Storage: 3D flash', compare: 'SSDs, phones, memory cards',
    text: 'Electrons pushed into an insulating layer stay there for years, with no power at all.',
    lenses: {
      chemistry: 'Silicon nitride contains defects that catch electrons and hold them in place.',
      energy: 'About 20 volts lets electrons tunnel through a barrier they could never climb.',
      engineering: 'Cells are stacked in hundreds of layers. Deep holes are etched through the stack, often in two or three stages.',
    },
    parts: [
      { id: 'wordlines', name: 'Word lines', text: 'Each metal layer controls one cell in every pillar. More layers, more storage.' },
      { id: 'trap', name: 'Charge trap', text: 'The nitride layer where electrons are stored.' },
      { id: 'tunnel', name: 'Tunnel oxide', text: 'Thin glass that electrons cross only under high voltage. It wears out with use.' },
      { id: 'channel', name: 'Channel', text: 'A silicon tube that links the cells from top to bottom.' },
      { id: 'core', name: 'Filler', text: 'Insulator that fills the middle of the pillar.' },
      { id: 'insulator', name: 'Insulator', text: 'Separates the layers and blocks charge from reaching the word lines.' },
      { id: 'bitline', name: 'Bit line', text: 'Reads the pillar: trapped charge changes whether current gets through.' },
      { id: 'sourceline', name: 'Source line', text: 'The shared connection at the base of every pillar.' },
    ],
    control: { label: 'Selected cell', options: ['Program', 'Erase'], value: 0 },
  },
  {
    id: 'light', track: 'use', name: 'Light', title: 'Light: an LED', compare: 'Lighting, screens, optical links',
    headroom: 2.6,
    text: 'When an electron drops into a hole, it can release its energy as light. The drop sets the colour.',
    lenses: {
      chemistry: 'Silicon gives heat instead of light here, so LEDs use gallium nitride with some indium.',
      energy: 'A bigger energy gap means bluer light: wavelength in nm = 1,240 ÷ gap in eV.',
      engineering: 'White LEDs are blue ones coated with a yellow phosphor. Real red LEDs use a different crystal.',
    },
    parts: [
      { id: 'wells', name: 'Quantum wells', text: 'Layers a few nanometres thick where electrons and holes meet and give off light.' },
      { id: 'n', name: 'n-type layer', text: 'Gallium nitride with added silicon. Supplies electrons.' },
      { id: 'p', name: 'p-type layer', text: 'Gallium nitride with added magnesium. Supplies holes.' },
      { id: 'contacts', name: 'Contacts', text: 'Thin metal fingers spread current while blocking little light.' },
      { id: 'base', name: 'Sapphire base', text: 'A clear crystal on which the gallium nitride is grown.' },
    ],
    control: { label: 'Energy gap', range: [1.8, 3.0, 0.01], value: 2.7, ends: ['1.8 eV', '3.0 eV'] },
  },
  {
    id: 'solar', track: 'use', name: 'Solar', title: 'Solar cell', compare: 'Rooftops, calculators, satellites',
    headroom: 3.4,
    text: 'An LED in reverse. Light frees electrons, and the junction sweeps them out as current.',
    lenses: {
      chemistry: 'A thin phosphorus-rich layer on top of boron-doped silicon forms the junction.',
      energy: 'Photons below 1.12 eV pass through; extra energy becomes heat. The best silicon cells turn about 27% of sunlight into electricity.',
      engineering: 'A silicon nitride coating cuts reflection from over 30% to a few percent. It also gives cells their blue tint.',
    },
    parts: [
      { id: 'fingers', name: 'Silver fingers', text: 'Collect electrons. Kept thin so they shade as little as possible.' },
      { id: 'coating', name: 'Anti-reflection coating', text: 'Lets light in instead of bouncing it away.' },
      { id: 'n', name: 'n-type layer', text: 'Very thin, so light reaches the junction just below.' },
      { id: 'p', name: 'p-type base', text: 'Absorbs most of the light. Freed electrons wander until they reach the junction.' },
      { id: 'back', name: 'Back contact', text: 'Completes the circuit by returning electrons.' },
    ],
    control: { label: 'Sunlight', range: [0, 1, 0.01], value: 0.8, ends: ['Dark', 'Full sun'] },
  },
  {
    id: 'power', track: 'use', name: 'Power', title: 'Power transistor', compare: 'Chargers, electric cars, data centres',
    text: 'A big, tough switch. By turning on and off quickly, it sets how much power gets through.',
    lenses: {
      chemistry: 'Silicon carbide and gallium nitride survive higher voltages than silicon, so parts can be smaller.',
      energy: 'Fully on or fully off wastes little. The losses come mostly from the moments in between.',
      engineering: 'A coil and capacitor smooth the pulses: output voltage = input × share of time on.',
    },
    parts: [
      { id: 'gate', name: 'Gate', text: 'Buried in trenches so that many channels fit side by side.' },
      { id: 'oxide', name: 'Gate insulator', text: 'Keeps gate and current apart.' },
      { id: 'source', name: 'Source', text: 'Electrons enter from the top metal through the small blue regions.' },
      { id: 'body', name: 'p-type body', text: 'Blocks the way until the gate opens a channel along the trench wall.' },
      { id: 'drift', name: 'Drift region', text: 'Lightly doped and thick, to withstand high voltage when off.' },
      { id: 'drain', name: 'Drain', text: 'Current leaves through the entire underside, which also carries away heat.' },
    ],
    control: { label: 'Share of time on', range: [0.05, 0.95, 0.01], value: 0.1, ends: ['5%', '95%'] },
  },
];
