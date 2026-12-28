import type { ConceptId } from './concepts';

export type Track = 'zoom' | 'make' | 'use';

export interface Part {
  id: string;
  name: string;
  text: string;
  learn?: ConceptId;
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
  /** Shown above the model: what this is and why it matters, for someone new to the subject. */
  intro: { headline: string; text: string };
  text: string;
  learn?: ConceptId;
  lensLearn?: Partial<Record<'chemistry' | 'energy' | 'engineering', ConceptId>>;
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

export const TRACKS: { id: Track; name: string; headline: string; unit: string }[] = [
  { id: 'zoom', name: 'Zoom in', headline: 'From circuit board to single atom', unit: 'level' },
  { id: 'make', name: 'Make a chip', headline: 'How sand becomes a chip', unit: 'step' },
  { id: 'use', name: 'Put it to use', headline: 'One idea, seven jobs', unit: 'device' },
];

export const STOPS: Stop[] = [
  {
    id: 'board', track: 'zoom', name: 'Board', title: 'Computer board', metres: 0.24, size: '24 cm',
    compare: 'A little smaller than a sheet of paper',
    intro: { headline: 'Start with something familiar', text: 'This is the main board inside a computer. The dark squares are chips, made of silicon: a material that can be made to block electricity or let it through.' },
    text: 'Different chips do different jobs. Some calculate; others remember, store files or deliver power. Click one to meet it.',
    learn: 'semiconductor',
    lenses: {
      chemistry: 'The chips are silicon. The board is glass fibre and epoxy, wired with copper and joined with tin-based solder.',
      energy: 'Almost all the electricity that goes in comes out as heat, so every computer is also a cooling problem.',
      engineering: 'Wires to memory are made the same length, so that signals arrive together.',
    },
    parts: [
      { id: 'cpu', name: 'Processor', text: 'The computer’s brain. It follows instructions by switching billions of transistors, a few billion times a second.', learn: 'transistor' },
      { id: 'ram', name: 'Memory (DRAM)', text: 'Short-term memory. It holds what you are working on now and forgets it when the power goes off.', learn: 'volatile' },
      { id: 'ssd', name: 'Storage (flash)', text: 'Long-term memory. It keeps your files with the power off, by trapping electrons inside an insulator.', learn: 'volatile' },
      { id: 'vrm', name: 'Power regulators', text: 'Lower the supply from 12 volts to about 1 volt. A fast processor can draw over 100 amps.', learn: 'voltage' },
      { id: 'chipset', name: 'Chipset', text: 'A traffic controller. It passes data between the processor and slower things such as USB, network and storage.' },
      { id: 'slot', name: 'Expansion slot', text: 'Space to add a graphics or AI card, which has thousands of simple processors working at once.' },
      { id: 'clock', name: 'Clock crystal', text: 'A sliver of quartz that vibrates at a steady rate. Like a metronome, it keeps the chips in time.' },
      { id: 'ports', name: 'Ports', text: 'Where cables plug in. Small chips behind them translate the signals.' },
      { id: 'pcb', name: 'Circuit board', text: 'Several layers of copper wiring, laminated between sheets of glass fibre.' },
    ],
    portal: 'cpu',
  },
  {
    id: 'package', track: 'zoom', name: 'Package', title: 'Chip package', metres: 0.045, size: '4.5 cm',
    compare: 'About a matchbox',
    intro: { headline: 'What we call “the chip” is mostly its case', text: 'We have zoomed in on the processor, which does the computing. The real chip is the thin slice in the middle. The layers around it power, protect and cool it.' },
    text: 'These layers normally sit tightly together. Here they are lifted apart so you can see each one.',
    lenses: {
      chemistry: 'Air carries heat badly, so a soft metal called indium, or a paste, fills the tiny gaps above the chip.',
      energy: 'Heat leaves upward through the lid. Power and data come in from below.',
      engineering: 'The chip’s connections are too small for a circuit board. The package spreads them out to larger pads.',
    },
    parts: [
      { id: 'lid', name: 'Heat spreader', text: 'A metal lid, usually copper coated in nickel. It spreads heat from the small chip over a wider area.' },
      { id: 'tim', name: 'Thermal layer', text: 'A thin, soft filler. It closes tiny air gaps so that heat can pass from chip to lid.' },
      { id: 'die', name: 'The chip (die)', text: 'The part that does the work: one thin rectangle of silicon, mounted face down.', learn: 'semiconductor' },
      { id: 'bumps', name: 'Solder bumps', text: 'Thousands of tiny solder balls. They carry power and data between the chip and the layers below.' },
      { id: 'caps', name: 'Capacitors', text: 'Small reserves of charge. They steady the voltage when millions of transistors switch at once.', learn: 'capacitor' },
      { id: 'substrate', name: 'Base (substrate)', text: 'A miniature circuit board. It spreads the chip’s tiny connections out to a size a board can use.' },
      { id: 'lands', name: 'Contact pads', text: 'Gold-plated pads that press against spring pins in the computer’s socket.' },
    ],
    portal: 'die', view: [32, 18], open: true,
  },
  {
    id: 'die', track: 'zoom', name: 'Chip', title: 'The chip itself, or “die”', metres: 0.01, size: '1 cm',
    compare: 'About a fingernail',
    intro: { headline: 'The real chip, uncovered', text: 'This sliver of silicon holds billions of tiny switches called transistors. They are grouped into areas, each with its own job.' },
    text: 'Like a city, it is divided into districts. Each coloured block is a specialist.',
    learn: 'transistor',
    lenses: {
      chemistry: 'It is one continuous crystal. The transistors sit in the top fraction of a micrometre; the rest is support.',
      energy: 'Moving data across the chip can cost more energy than calculating with it, so memory sits beside the cores.',
      engineering: 'A bigger chip is more likely to contain a flaw, so many designs now join several small “chiplets”.',
    },
    parts: [
      { id: 'core', name: 'Processor cores', text: 'The general-purpose workers. Each core can follow its own list of instructions.' },
      { id: 'cache', name: 'Cache (fast memory)', text: 'A small, very fast memory for data in constant use. The grid is millions of identical cells, each holding one bit.', learn: 'bits' },
      { id: 'gpu', name: 'Graphics', text: 'Many small units doing the same sum on different data, which suits drawing millions of pixels.' },
      { id: 'npu', name: 'AI engine', text: 'A dense grid of multipliers. AI programs are mostly very large numbers of multiplications.' },
      { id: 'memctl', name: 'Memory controller', text: 'Manages every trip to the main memory on the board.' },
      { id: 'io', name: 'Input / output', text: 'Larger, tougher transistors at the edge. They send signals out of the chip and receive them.' },
      { id: 'body', name: 'Silicon body', text: 'Just under a millimetre thick when made. It gives strength and conducts heat away.' },
    ],
    portal: 'core',
  },
  {
    id: 'wiring', track: 'zoom', name: 'Wiring', title: 'Wiring stack', metres: 2e-6, size: '2 µm',
    compare: 'About the length of an E. coli bacterium',
    intro: { headline: 'Billions of switches need connecting', text: 'We have cut into the chip and are looking at it from the side. The switches sit at the very bottom. Everything above them is wiring.' },
    text: 'A tower of copper wires carries signals and power. A modern chip holds many kilometres of it.',
    learn: 'nano',
    lenses: {
      chemistry: 'Copper atoms can wander into silicon and ruin it, so each wire is wrapped in a thin barrier layer.',
      energy: 'Thin wires resist current and neighbouring wires store charge. Both waste energy and slow the signal.',
      engineering: 'Thin wires at the bottom make short local links. Thick ones on top carry power and long-distance signals.',
    },
    parts: [
      { id: 'global', name: 'Top wires', text: 'The thickest wires. Electricity flows through them easily, so they usually carry power and long signals.' },
      { id: 'middle', name: 'Middle wires', text: 'Connect neighbouring areas. Each layer runs at right angles to the one below.' },
      { id: 'local', name: 'Bottom wires', text: 'The finest wires. They join transistors into small groups that do simple logic.' },
      { id: 'vias', name: 'Vias (vertical links)', text: 'Metal posts that join one layer of wiring to the next, like lifts between floors.' },
      { id: 'insulator', name: 'Insulator', text: 'A glass-like material that blocks electricity, so wires do not touch. Cut away here so you can see in.' },
      { id: 'contacts', name: 'Contacts', text: 'Metal posts, often tungsten, that land directly on the transistors.' },
      { id: 'transistors', name: 'Transistors', text: 'The switches themselves. Current runs along the blue ridges, and the amber gates turn it on or off.', learn: 'transistor' },
      { id: 'silicon', name: 'Silicon', text: 'The crystal that everything above is built on.' },
    ],
    portal: 'transistors',
  },
  {
    id: 'transistor', track: 'zoom', name: 'Transistor', title: 'Transistor', metres: 7e-8, size: '70 nm',
    compare: 'About 1,000 times thinner than a hair',
    intro: { headline: 'The switch behind all computing', text: 'This is one transistor. It turns a flow of electricity on or off, and those two states stand for 1 and 0. Billions of them together can calculate and remember.' },
    text: 'A switch with no moving parts. Voltage on the gate, in amber, decides whether electrons can cross. Try the slider.',
    learn: 'transistor',
    lensLearn: { chemistry: 'doping' },
    lenses: {
      chemistry: 'The two ends, source and drain, have phosphorus or arsenic added. That gives them spare electrons.',
      energy: 'With the gate off, electrons face a hill they cannot climb. Gate voltage flattens it.',
      engineering: 'The channel stands up as a fin so the gate can grip three sides and shut it off more fully. In the newest chips the gate surrounds it completely.',
    },
    parts: [
      { id: 'gate', name: 'Gate', text: 'The control. Its voltage reaches into the channel and turns the current on or off, without touching it.', learn: 'transistor' },
      { id: 'oxide', name: 'Gate insulator', text: 'A barrier a few nanometres thick or less, often hafnium oxide. The gate’s pull passes through; current does not.', learn: 'nano' },
      { id: 'channel', name: 'Channel', text: 'The bridge between the two sides. It conducts only when the gate pulls in enough electrons.', learn: 'transistor' },
      { id: 'source', name: 'Source', text: 'Where electrons enter. It is n-type silicon, which has electrons to spare.', learn: 'doping' },
      { id: 'drain', name: 'Drain', text: 'Where electrons leave, pulled out by a positive voltage. Also n-type.', learn: 'doping' },
      { id: 'spacer', name: 'Spacer', text: 'An insulating wall. It stops current leaking from the gate to either side.' },
      { id: 'contacts', name: 'Contacts', text: 'Metal posts that connect the transistor to the wiring above.' },
      { id: 'isolation', name: 'Isolation', text: 'A form of glass that separates this transistor from its neighbours.' },
      { id: 'body', name: 'Silicon', text: 'The fin is carved from this crystal, not placed on top of it.' },
    ],
    portal: 'channel',
    control: { label: 'Gate voltage', range: [0, 1, 0.01], value: 0.8, ends: ['Off', 'On'] },
  },
  {
    id: 'crystal', track: 'zoom', name: 'Crystal', title: 'Silicon crystal', metres: 1.1e-9, size: '1.1 nm',
    compare: 'Half the width of DNA',
    intro: { headline: 'Why silicon can switch at all', text: 'Inside the transistor is a neat grid of silicon atoms. On its own it barely conducts. Swapping in a few atoms of another element gives it charge that can move.' },
    text: 'Each atom holds on to four neighbours. Swap in a rare foreign atom and the crystal conducts far better.',
    learn: 'doping',
    lensLearn: { energy: 'gap' },
    lenses: {
      chemistry: 'Phosphorus brings five outer electrons, one more than the bonds need. Boron brings three, leaving a hole.',
      energy: 'Breaking a bond takes 1.12 eV of energy. A phosphorus atom’s spare electron needs only about 0.045 eV, so room heat is enough.',
      engineering: 'One phosphorus atom per million silicon atoms raises the number of free electrons several million times.',
    },
    parts: [
      { id: 'atoms', name: 'Silicon atoms', text: 'All identical, and arranged in the same pattern as diamond.', learn: 'crystal' },
      { id: 'bonds', name: 'Bonds', text: 'Each is a pair of shared electrons. While they stay put, no current flows.', learn: 'bonds' },
      { id: 'dopant', name: 'Swapped atom (dopant)', text: 'One atom replaced by another element. Phosphorus brings an extra electron; boron leaves one missing. Try both below.', learn: 'doping' },
      { id: 'cell', name: 'Unit cell', text: 'The repeating block, 0.543 nanometres wide. Stack it to build the whole wafer.' },
    ],
    portal: 'atoms',
    control: { label: 'Swap in an atom', options: ['Pure', 'Phosphorus', 'Boron'], value: 1 },
  },
  {
    id: 'atom', track: 'zoom', name: 'Atom', title: 'Silicon atom', metres: 2.2e-10, size: '0.2 nm',
    compare: 'About 300,000 across a hair',
    intro: { headline: 'It comes down to four electrons', text: 'Everything so far depends on how a single silicon atom behaves. Its four outer electrons link it to its neighbours, and a small push can set one free.' },
    text: 'Of its fourteen electrons, only the outer four take part. They make silicon a semiconductor.',
    learn: 'semiconductor',
    lensLearn: { chemistry: 'bonds' },
    lenses: {
      chemistry: 'Four outer electrons means four bonds. That is why silicon forms such a regular crystal.',
      energy: 'Inner electrons are held tightly. Outer ones are held just loosely enough for heat, light or voltage to free a few.',
      engineering: 'Silicon also won because it is abundant and grows its own excellent insulator, silicon dioxide.',
    },
    parts: [
      { id: 'nucleus', name: 'Nucleus', text: 'The centre: 14 protons and usually 14 neutrons. Drawn hugely oversized; to scale it would be invisible.' },
      { id: 'inner', name: 'Inner electrons', text: 'Ten electrons in two full layers, or shells. They take no part in joining atoms together.' },
      { id: 'valence', name: 'Outer electrons', text: 'Four electrons in a shell with room for eight. Sharing with neighbours fills it.', learn: 'bonds' },
      { id: 'lobes', name: 'Bond directions', text: 'Electrons are really clouds, not orbiting dots. These clouds point toward the four neighbours.', learn: 'bonds' },
    ],
  },

  {
    id: 'grow', track: 'make', name: 'Grow', title: 'Grow the crystal', compare: 'About 2 m long when finished',
    intro: { headline: 'It starts with sand', text: 'Chips are built on silicon, which comes from quartz sand. It has to be made extremely pure, then grown into one giant crystal.' },
    text: 'Purified silicon is melted, then drawn slowly upward. It freezes into a single enormous crystal as it rises.',
    learn: 'crystal',
    lenses: {
      chemistry: 'Quartz sand is silicon dioxide. Carbon strips the oxygen; distillation then takes it past 99.9999999% pure.',
      energy: 'Silicon melts at 1,414 °C. Holding it there for a day or more takes a lot of energy.',
      engineering: 'The speed of pulling sets the width. Slower gives a wider crystal.',
    },
    parts: [
      { id: 'seed', name: 'Seed crystal', text: 'A small, perfect crystal. As the melt freezes onto it, atoms copy its pattern.', learn: 'crystal' },
      { id: 'ingot', name: 'Finished crystal (ingot)', text: 'One single crystal, typically 300 mm wide, with every atom in line.', learn: 'crystal' },
      { id: 'melt', name: 'Molten silicon', text: 'Liquid silicon at just over 1,414 °C. A trace of another element is often mixed in here.', learn: 'doping' },
      { id: 'crucible', name: 'Quartz pot (crucible)', text: 'Holds the melt under argon gas. It slowly dissolves, adding a trace of oxygen to the crystal.' },
      { id: 'heater', name: 'Graphite heater', text: 'Surrounds the pot and keeps the melt at a steady temperature.' },
    ],
  },
  {
    id: 'slice', track: 'make', name: 'Slice', title: 'Slice into wafers', compare: '300 mm wide, 0.8 mm thick',
    intro: { headline: 'Cut the crystal into discs', text: 'Chips are made on thin, round slices called wafers. Each wafer has room for hundreds of chips, so they are all made side by side.' },
    text: 'Wire saws cut the crystal into discs, which are polished until they are nearly atom-smooth.',
    lenses: {
      chemistry: 'The final polish is part chemical: a mild alkali softens the surface while fine silica wipes it away.',
      energy: 'Any roughness scatters electrons and blurs the printing, so smoothness pays off later.',
      engineering: 'A bigger wafer holds more chips for nearly the same processing effort. Hence 300 mm.',
    },
    parts: [
      { id: 'ingot', name: 'Crystal (ingot)', text: 'Ground to an exact diameter before cutting.' },
      { id: 'saw', name: 'Wire saw', text: 'Fast-moving wire and hard grit cut hundreds of wafers in one pass.' },
      { id: 'blanks', name: 'Cut wafers', text: 'Rough discs, still to be ground, etched and polished.' },
      { id: 'wafer', name: 'Polished wafer', text: 'The blank page. Hundreds of chips will be built on it at once.' },
      { id: 'notch', name: 'Notch', text: 'A tiny cut that shows machines which way the crystal points.' },
    ],
  },
  {
    id: 'print', track: 'make', name: 'Print', title: 'Print the pattern', compare: 'Features down to 13 nm, or 8 nm on the newest machines',
    intro: { headline: 'Draw the circuit with light', text: 'The parts are far too small to cut or place with tools. Instead, light projects their pattern onto a light-sensitive coating, a little like printing a photograph.' },
    text: 'Mirrors shrink the pattern and focus it on the wafer. Follow the violet beam from source to wafer.',
    learn: 'litho',
    lensLearn: { energy: 'wavelength', engineering: 'nano' },
    lenses: {
      chemistry: 'The wafer wears a light-sensitive film called resist. In the common type, areas hit by light wash away in a liquid developer.',
      energy: 'This light is so energetic that almost everything absorbs it, even air. So the machine runs in a vacuum.',
      engineering: 'Finer light draws finer lines. Extreme ultraviolet has a wavelength of just 13.5 nm.',
    },
    parts: [
      { id: 'source', name: 'Light source', text: 'A laser strikes droplets of molten tin about 50,000 times a second. They turn to plasma, which gives off the light.', learn: 'plasma' },
      { id: 'mirrors', name: 'Mirrors', text: 'Lenses would absorb this light, so mirrors do all the focusing. Real machines use more than shown.' },
      { id: 'mask', name: 'Mask', text: 'The master pattern for one layer of the chip, drawn four times larger than the result.', learn: 'litho' },
      { id: 'beam', name: 'Extreme ultraviolet', text: 'A kind of light too energetic to see, shown here in violet. It carries the pattern from mask to wafer.', learn: 'wavelength' },
      { id: 'wafer', name: 'Wafer with coating', text: 'Coated with light-sensitive resist. It moves under the beam to expose one chip after another.', learn: 'litho' },
    ],
    view: [18, 16],
  },
  {
    id: 'etch', track: 'make', name: 'Etch', title: 'Etch away the silicon', compare: 'Trenches tens of nanometres wide',
    intro: { headline: 'Carve the pattern into silicon', text: 'The printed pattern is only a stencil. This step removes the silicon left uncovered. The ridges that remain will become the switches.' },
    text: 'A charged gas called plasma eats the bare silicon. Move the slider to carve deeper.',
    learn: 'plasma',
    lenses: {
      chemistry: 'Fluorine or chlorine in the plasma bonds with silicon to make a gas, which is pumped away.',
      energy: 'Radio waves tear the gas into charged ions. An electric field then fires them straight down.',
      engineering: 'Straight-down ions give vertical walls. Liquid etching would eat sideways too.',
    },
    parts: [
      { id: 'plasma', name: 'Plasma', text: 'Electrically charged gas. It supplies the reactive atoms and the fast ions that do the cutting.', learn: 'plasma' },
      { id: 'mask', name: 'Mask (stencil)', text: 'The pattern left by the printing step. It shields the silicon that must stay.', learn: 'litho' },
      { id: 'ridges', name: 'Ridges (fins)', text: 'The silicon that survives. Current will later flow along these.', learn: 'transistor' },
      { id: 'trench', name: 'Exposed silicon', text: 'Turned to gas and removed. Move the slider to etch deeper.' },
      { id: 'silicon', name: 'Wafer', text: 'Etching must stop at an exact depth, before it goes too far.' },
    ],
    control: { label: 'Etch depth', range: [0, 1, 0.01], value: 0.6, ends: ['Start', 'Done'] },
  },
  {
    id: 'dope', track: 'make', name: 'Dope', title: 'Add other elements, or “dope”', compare: 'Buried tens of nanometres deep',
    headroom: 2.6,
    intro: { headline: 'Give silicon its electrical character', text: 'Pure silicon barely conducts. Adding a few atoms of another element creates areas that do. Each transistor needs two of them, one on each side of its gate.' },
    text: 'Charged atoms are fired into chosen areas. Raise the dose and watch the two sides turn blue.',
    learn: 'doping',
    lenses: {
      chemistry: 'Phosphorus or arsenic makes n-type silicon, rich in electrons. Boron makes p-type, rich in holes.',
      energy: 'More beam energy buries ions deeper. A brief flash of heat then settles them into the crystal.',
      engineering: 'The gate shields the channel beneath it, so source and drain line up with it automatically.',
    },
    parts: [
      { id: 'gate', name: 'Gate', text: 'The transistor’s control, already in place. It also shields the silicon beneath it.', learn: 'transistor' },
      { id: 'regions', name: 'Source and drain', text: 'The two ends of the switch. They turn blue, n-type, as phosphorus atoms arrive.', learn: 'doping' },
      { id: 'oxide', name: 'Gate insulator', text: 'A thin barrier between the gate and the silicon below.' },
      { id: 'isolation', name: 'Isolation', text: 'Trenches filled with glass that keep neighbouring transistors apart.' },
      { id: 'body', name: 'p-type silicon', text: 'Contains a little boron, so it has a few holes (missing electrons) and hardly any free electrons.', learn: 'doping' },
    ],
    control: { label: 'Ion dose', range: [0, 1, 0.01], value: 0.7, ends: ['None', 'Full'] },
  },
  {
    id: 'wire', track: 'make', name: 'Wire', title: 'Wire it up', compare: 'Repeated for 10 to 20 layers',
    intro: { headline: 'Connect everything with copper', text: 'The switches are finished, but not yet joined. Copper wiring is now built on top, one flat layer at a time.' },
    text: 'Copper is hard to carve, so chipmakers cut channels in an insulator and fill them with it. Step through the three stages.',
    lenses: {
      chemistry: 'Copper is electroplated from solution: ions in the liquid gain electrons and become solid metal.',
      energy: 'Copper replaced aluminium in the late 1990s. It has about 40% less resistance, so it wastes less power.',
      engineering: 'Polishing each layer flat lets the next one be printed in focus.',
    },
    parts: [
      { id: 'copper', name: 'Copper', text: 'Overfilled on purpose, then polished back so it stays only in the trenches.' },
      { id: 'liner', name: 'Barrier lining', text: 'A film a few nanometres thick. It stops copper leaking out, which would ruin the silicon.' },
      { id: 'insulator', name: 'Insulator', text: 'Blocks electricity between wires. The wiring pattern is cut into it before any metal arrives.' },
      { id: 'pad', name: 'Polishing pad', text: 'Spins with a gritty chemical slurry to grind the surface flat.' },
      { id: 'below', name: 'Layer below', text: 'Vertical links called vias drop down to connect with it.' },
    ],
    control: { label: 'Stage', options: ['Carve', 'Fill', 'Polish'], value: 2 },
  },
  {
    id: 'pack', track: 'make', name: 'Cut and pack', title: 'Cut and package', compare: 'Hundreds of chips per wafer',
    intro: { headline: 'From wafer to finished chips', text: 'The wafer is now covered in complete chips. They are tested, cut apart and put into packages, ready to go onto a board.' },
    text: 'Good chips are lifted out, flipped over and mounted on a base that connects them to the world.',
    lenses: {
      chemistry: 'The bumps are mostly tin with a little silver. They melt near 220 °C and join in one pass.',
      energy: 'Chip and base expand differently as they warm. A resin underneath absorbs the strain.',
      engineering: 'The share of working chips is called yield. It largely decides what each one costs.',
    },
    parts: [
      { id: 'blade', name: 'Dicing blade', text: 'A diamond-edged wheel about as thin as a hair cuts between the chips.' },
      { id: 'wafer', name: 'Finished wafer', text: 'Up to three months and around a thousand process steps in the making.' },
      { id: 'die', name: 'Good chip (die)', text: 'It passed its test, so it is picked up and flipped with its solder bumps facing down.' },
      { id: 'base', name: 'Package base', text: 'Spreads the chip’s tiny bumps out to larger solder balls.' },
      { id: 'tape', name: 'Tape and frame', text: 'Holds every chip in place while the wafer is cut.' },
    ],
  },

  {
    id: 'diode', track: 'use', name: 'Diode', title: 'Diode: a one‑way valve', compare: 'Chargers, power supplies, radios',
    intro: { headline: 'The simplest device: a one-way valve', text: 'Put two kinds of silicon side by side and electricity crosses in only one direction. That is useful in itself, and it is a building block for the devices that follow.' },
    text: 'n-type silicon has spare electrons, in blue. p-type has gaps for them, in red. Current flows only when the voltage pushes the two together.',
    learn: 'doping',
    lensLearn: { chemistry: 'junction', energy: 'gap' },
    lenses: {
      chemistry: 'Where they meet, spare electrons fill holes. That leaves a zone with almost no charge free to move.',
      energy: 'The junction acts like a step about 0.7 eV high. Forward voltage lowers it; reverse voltage raises it.',
      engineering: 'Four diodes in a bridge turn alternating current from the wall into direct current.',
    },
    parts: [
      { id: 'n', name: 'n-type side', text: 'Has a little phosphorus added, which gives it spare electrons, shown in blue.', learn: 'doping' },
      { id: 'p', name: 'p-type side', text: 'Has a little boron added, which leaves holes, shown in red. A hole is a missing electron and acts like a positive charge.', learn: 'doping' },
      { id: 'depletion', name: 'Barrier (depletion zone)', text: 'Almost empty of moving charge, so it blocks current. It shrinks as you raise the voltage.', learn: 'junction' },
      { id: 'anode', name: 'Anode (+ end)', text: 'Make this end positive and the diode conducts.' },
      { id: 'cathode', name: 'Cathode (− end)', text: 'A stripe on a real diode marks this end.' },
    ],
    control: { label: 'Voltage', range: [-1, 0.9, 0.01], value: 0.8, ends: ['Reverse', 'Forward'] },
  },
  {
    id: 'logic', track: 'use', name: 'Logic', title: 'Logic: a NOT gate', compare: 'Processors, phones, everything digital',
    intro: { headline: 'Switches that make decisions', text: 'Computers treat everything as 1s and 0s. Two transistors make the simplest decision there is: turn a 1 into a 0, or a 0 into a 1.' },
    text: 'Both transistors share one input. Once settled, exactly one is on, so the output is always the reverse. Try both inputs.',
    learn: 'bits',
    lensLearn: { chemistry: 'cmos', energy: 'cmos' },
    lenses: {
      chemistry: 'One transistor is built to carry electrons and the other holes, side by side in the same crystal.',
      energy: 'Power flows mainly while switching. At rest, one of the two is always off, so little is wasted.',
      engineering: 'Two more transistors make a gate called NAND. Any calculation can be built from NAND gates alone.',
    },
    parts: [
      { id: 'input', name: 'Input', text: 'One wire that controls both transistors. High voltage means 1; low means 0.', learn: 'bits' },
      { id: 'pmos', name: 'p-type transistor', text: 'Turns on when the input is 0. It then connects the output to power, making a 1.', learn: 'cmos' },
      { id: 'nmos', name: 'n-type transistor', text: 'Turns on when the input is 1. It then connects the output to ground, making a 0.', learn: 'cmos' },
      { id: 'output', name: 'Output', text: 'Always the opposite of the input. The lamp shows its state.' },
      { id: 'power', name: 'Power rail', text: 'Supplies the voltage that stands for 1.' },
      { id: 'ground', name: 'Ground rail', text: 'Zero volts, which stands for 0.' },
      { id: 'body', name: 'Silicon', text: 'A glass-filled trench separates the two halves.' },
    ],
    control: { label: 'Input', options: ['0', '1'], value: 0 },
  },
  {
    id: 'memory', track: 'use', name: 'Memory', title: 'Memory: a DRAM cell', compare: 'Working memory in every computer',
    intro: { headline: 'Remembering for a moment', text: 'A computer needs somewhere to keep what it is using right now. Each 1 or 0 is held as a tiny amount of charge, which leaks and has to be topped up.' },
    text: 'One transistor and one capacitor hold one bit. Charged means 1; empty means 0.',
    learn: 'capacitor',
    lenses: {
      chemistry: 'The capacitor uses oxides of zirconium or hafnium, which store more charge than plain glass.',
      energy: 'Charge leaks away, so each cell is rewritten every 32 to 64 ms, even when idle.',
      engineering: 'The capacitor is a tall thin cylinder: large surface, tiny footprint.',
    },
    parts: [
      { id: 'capacitor', name: 'Capacitor', text: 'The bucket that holds the bit. When full it stores only some tens of thousands of electrons’ worth of charge.', learn: 'capacitor' },
      { id: 'dielectric', name: 'Insulating film', text: 'Keeps the charge in. A thinner film stores more, but leaks more. Engineers call it a dielectric.', learn: 'capacitor' },
      { id: 'plate', name: 'Outer plate', text: 'The other half of the capacitor, shared by many cells.' },
      { id: 'transistor', name: 'Access transistor', text: 'The tap. It opens to read or write the bit, then closes to hold it.', learn: 'transistor' },
      { id: 'wordline', name: 'Row wire (word line)', text: 'Opens a whole row of cells at once.' },
      { id: 'bitline', name: 'Column wire (bit line)', text: 'Carries charge in and out. Reading empties the cell, so the bit is written straight back.', learn: 'bits' },
      { id: 'body', name: 'Silicon', text: 'Billions of these cells share one chip.' },
    ],
    control: { label: 'Action', options: ['Write 1', 'Hold', 'Write 0'], value: 0 },
  },
  {
    id: 'storage', track: 'use', name: 'Storage', title: 'Storage: 3D flash', compare: 'SSDs, phones, memory cards',
    intro: { headline: 'Remembering with the power off', text: 'Photos and files must survive being switched off. Flash does this by trapping electrons inside an insulator, a material they cannot easily leave.' },
    text: 'Trapped electrons stay for years with no power at all. Try storing and erasing one cell.',
    learn: 'volatile',
    lensLearn: { energy: 'tunnel' },
    lenses: {
      chemistry: 'Silicon nitride contains defects that catch electrons and hold them in place.',
      energy: 'About 20 volts lets electrons tunnel through a barrier they could never climb.',
      engineering: 'Cells are stacked in hundreds of layers. Deep holes are etched through the stack, often in two or three stages.',
    },
    parts: [
      { id: 'wordlines', name: 'Control layers (word lines)', text: 'Each metal layer controls one cell in every pillar. More layers mean more storage.' },
      { id: 'trap', name: 'Charge trap', text: 'The layer that catches electrons and holds them. This is where your data lives.' },
      { id: 'tunnel', name: 'Crossing layer (tunnel oxide)', text: 'Thin glass that electrons cross only under high voltage. It slowly wears out with use.', learn: 'tunnel' },
      { id: 'channel', name: 'Channel', text: 'A tube of silicon that carries current past every cell, from top to bottom.' },
      { id: 'core', name: 'Filler', text: 'Insulator that fills the middle of the pillar.' },
      { id: 'insulator', name: 'Insulator', text: 'Separates the layers and stops trapped charge escaping to them.' },
      { id: 'bitline', name: 'Reading wire (bit line)', text: 'Reads a cell by testing the pillar: trapped electrons change whether current gets through.', learn: 'bits' },
      { id: 'sourceline', name: 'Source line', text: 'The shared connection at the base of every pillar.' },
    ],
    control: { label: 'Selected cell', options: ['Store', 'Erase'], value: 0 },
  },
  {
    id: 'light', track: 'use', name: 'Light', title: 'Light: an LED', compare: 'Lighting, screens, optical links',
    headroom: 2.6,
    intro: { headline: 'Turning electricity into light', text: 'When an electron loses energy inside the right material, the energy comes out as light. That is how an LED works.' },
    text: 'An electron drops into a hole, a gap where one is missing, and gives off light. The size of the drop sets the colour.',
    learn: 'gap',
    lensLearn: { energy: 'wavelength' },
    lenses: {
      chemistry: 'Silicon gives heat instead of light here, so LEDs use gallium nitride with some indium.',
      energy: 'A bigger energy gap means bluer light: wavelength in nm = 1,240 ÷ gap in eV.',
      engineering: 'White LEDs are blue ones coated with a yellow phosphor. Real red LEDs use a different crystal.',
    },
    parts: [
      { id: 'wells', name: 'Glowing layers (quantum wells)', text: 'Layers a few nanometres thick where electrons and holes meet and give off light.', learn: 'well' },
      { id: 'n', name: 'n-type layer', text: 'Supplies the electrons. Made of gallium nitride with a little silicon added.', learn: 'doping' },
      { id: 'p', name: 'p-type layer', text: 'Supplies the holes, the gaps electrons drop into. Made of gallium nitride with a little magnesium added.', learn: 'doping' },
      { id: 'contacts', name: 'Contacts', text: 'Thin metal fingers spread current while blocking little light.' },
      { id: 'base', name: 'Sapphire base', text: 'A clear crystal on which the gallium nitride is grown.' },
    ],
    control: { label: 'Energy gap', range: [1.8, 3.0, 0.01], value: 2.7, ends: ['1.8 eV', '3.0 eV'] },
  },
  {
    id: 'solar', track: 'use', name: 'Solar', title: 'Solar cell', compare: 'Rooftops, calculators, satellites',
    headroom: 3.4,
    intro: { headline: 'Turning light into electricity', text: 'This is the LED idea in reverse. Sunlight knocks electrons loose, and the join between two kinds of silicon pushes them all one way.' },
    text: 'Light comes in from above and frees electrons. The join, called a junction, sweeps them out as current.',
    learn: 'junction',
    lensLearn: { energy: 'gap' },
    lenses: {
      chemistry: 'A thin phosphorus-rich layer on top of boron-doped silicon forms the junction.',
      energy: 'Light with less than 1.12 eV passes straight through, and any extra becomes heat. The best silicon cells turn about 27% of sunlight into electricity.',
      engineering: 'A silicon nitride coating cuts reflection from over 30% to a few percent. It also gives cells their blue tint.',
    },
    parts: [
      { id: 'fingers', name: 'Silver fingers', text: 'Collect electrons. Kept thin so they shade as little as possible.' },
      { id: 'coating', name: 'Anti-reflection coating', text: 'Lets light in instead of bouncing it away.' },
      { id: 'n', name: 'n-type layer', text: 'Has electrons to spare. It is very thin, so light reaches the junction just below.', learn: 'doping' },
      { id: 'p', name: 'p-type base', text: 'Absorbs most of the light. Freed electrons wander until they reach the junction.', learn: 'doping' },
      { id: 'back', name: 'Back contact', text: 'Completes the circuit, so electrons can return after doing their work.' },
    ],
    control: { label: 'Sunlight', range: [0, 1, 0.01], value: 0.8, ends: ['Dark', 'Full sun'] },
  },
  {
    id: 'power', track: 'use', name: 'Power', title: 'Power transistor', compare: 'Chargers, electric cars, data centres',
    intro: { headline: 'Handling serious amounts of power', text: 'This is the same kind of switch as in a processor, but built much bigger. It handles the heavy current in chargers and electric cars.' },
    text: 'By turning on and off quickly, it sets how much power gets through. Watch the output change as you move the slider.',
    learn: 'pulses',
    lenses: {
      chemistry: 'Silicon carbide and gallium nitride survive higher voltages than silicon, so parts can be smaller.',
      energy: 'Fully on or fully off wastes little. The losses come mostly from the moments in between.',
      engineering: 'A coil and capacitor smooth the pulses: output voltage = input × share of time on.',
    },
    parts: [
      { id: 'gate', name: 'Gate', text: 'The control. It is buried in trenches so that many switches fit side by side.', learn: 'transistor' },
      { id: 'oxide', name: 'Gate insulator', text: 'Keeps gate and current apart.' },
      { id: 'source', name: 'Source', text: 'Electrons enter here, through the small blue regions under the metal.' },
      { id: 'body', name: 'p-type body', text: 'Blocks the way until the gate opens a path along the trench wall.', learn: 'doping' },
      { id: 'drift', name: 'Thick middle layer (drift region)', text: 'Lightly doped and thick, so it can hold back high voltage when the switch is off.', learn: 'doping' },
      { id: 'drain', name: 'Drain', text: 'Current leaves through the whole underside, which also carries heat away.' },
    ],
    control: { label: 'Share of time on', range: [0.05, 0.95, 0.01], value: 0.1, ends: ['5%', '95%'] },
  },
];
