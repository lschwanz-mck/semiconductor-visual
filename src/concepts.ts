/** Background ideas for newcomers. Each is written once and linked wherever it comes up. */
export interface Concept {
  /** Completes the button label "Learn more: ...". */
  topic: string;
  text: string[];
  figure?: string;
}

const atom = (x: number, y: number, r: number, label: string, cls = '') =>
  `<circle class="atom ${cls}" cx="${x}" cy="${y}" r="${r}"/><text x="${x}" y="${y + 4}" text-anchor="middle">${label}</text>`;
const cluster = (x: number, symbol: string, cls: string) =>
  `<path class="band thin" d="M${x - 46} 56 H${x + 46} M${x} 14 V98"/>` +
  atom(x - 46, 56, 11, 'Si') + atom(x + 46, 56, 11, 'Si') + atom(x, 14, 11, 'Si') + atom(x, 98, 11, 'Si') + atom(x, 56, 14, symbol, cls);

const DOPING = `<svg viewBox="0 0 280 134" role="img" aria-label="Left: a phosphorus atom among silicon atoms with one spare electron. Right: a boron atom with one electron missing, called a hole.">
${cluster(66, 'P', 'n')}<circle class="e" cx="92" cy="30" r="5"/>
${cluster(210, 'B', 'p')}<circle class="h" cx="234" cy="56" r="5"/>
<text x="66" y="128" text-anchor="middle">n-type: one spare</text><text x="210" y="128" text-anchor="middle">p-type: one missing</text></svg>`;

export const CONCEPTS = {
  semiconductor: {
    topic: 'semiconductors',
    text: [
      'Copper lets electricity through easily. Glass blocks it. Silicon sits in between, and we can choose which way it behaves.',
      'Adding traces of other elements, or applying a voltage, switches tiny areas between blocking and conducting. Every chip relies on that control.',
    ],
  },
  transistor: {
    topic: 'transistors',
    text: [
      'Think of a tap. Electrons wait on one side, called the source. They want to reach the other side, the drain. The gate is the handle between them.',
      'A voltage on the gate draws electrons into the gap, so current flows. Remove the voltage and the flow stops. Only electrons move.',
    ],
  },
  doping: {
    topic: 'n-type and p-type',
    figure: DOPING,
    text: [
      'Pure silicon has almost no charge that is free to move. Swapping a few of its atoms for another element fixes that. This is called doping.',
      'n-type (negative) uses atoms with one electron to spare, and the spare can move. p-type (positive) uses atoms with one too few. The gap is called a hole.',
      'Neighbouring electrons hop into a hole, which shifts the hole along. So it acts like a moving positive charge. Overall, both types stay electrically neutral.',
    ],
  },
  junction: {
    topic: 'where n meets p',
    text: [
      'Where the two types touch, spare electrons from the n-side fill holes on the p-side. Both run out there, leaving a thin barrier that current cannot easily cross.',
      'Voltage one way thins the barrier until current gets through. Voltage the other way widens it. That makes it a one-way valve.',
    ],
  },
  gap: {
    topic: 'energy gaps and eV',
    text: [
      'An electron in silicon is either held in a bond or free to move. Breaking free takes a fixed amount of energy, called the energy gap.',
      'It is measured in electronvolts (eV), a unit sized for single electrons. When an electron falls back, it gives the energy up again as heat or light.',
    ],
  },
  bits: {
    topic: 'bits, 1s and 0s',
    text: [
      'A switch is either on or off, and the two are easy to tell apart. Call them 1 and 0. Each one is a bit.',
      'Put enough bits together and they can stand for anything: eight for a letter, millions for a photo.',
    ],
  },
  capacitor: {
    topic: 'capacitors',
    text: [
      'A capacitor is two pieces of metal with a thin insulator between them. Charge builds up but cannot cross, a little like water held in a bucket.',
      'In memory, full means 1 and empty means 0. Beside a processor, capacitors act as small, very fast reserves of power.',
    ],
  },
  volatile: {
    topic: 'memory and storage',
    text: [
      'Memory is like a desk: quick to reach, but cleared when the power goes off. Storage is like a filing cabinet: slower, but it keeps everything.',
      'Opening a file copies it from storage into memory, where the processor can work on it.',
    ],
  },
  nano: {
    topic: 'nanometres',
    text: [
      'A nanometre (nm) is a millionth of a millimetre. A micrometre (µm) is a thousand nanometres. A hair is roughly 70,000 nm wide.',
      'About four silicon atoms in a row span one nanometre, so the smallest parts of a chip are only tens of atoms across.',
    ],
  },
  bonds: {
    topic: 'how atoms bond',
    text: [
      'Atoms like silicon are most stable with eight electrons in their outer shell. Silicon has only four.',
      'So each atom shares one electron with each of four neighbours, and each neighbour shares one back. A shared pair is called a covalent bond.',
    ],
  },
  crystal: {
    topic: 'why one crystal',
    text: [
      'In a crystal, atoms repeat in a regular pattern, and electrons travel through it smoothly.',
      'Where two crystals meet, the pattern breaks. That scatters electrons, so transistors there would behave unpredictably. One flawless crystal avoids it.',
    ],
  },
  litho: {
    topic: 'printing with light',
    text: [
      'The wafer is coated with resist, a film that changes where light hits it. A mask carries the pattern, so light reaches only some areas.',
      'A liquid then washes part of the film away. What remains is a stencil for the next step. An advanced chip repeats this more than 60 times.',
    ],
  },
  reuse: {
    topic: 'the stencil trick',
    text: [
      'Nearly every layer of a chip is made the same way: cover the wafer, open gaps in the cover, treat whatever shows, then take the cover off.',
      'Only the treatment changes. Etching takes material away. Doping adds a few atoms. Filling adds metal.',
    ],
  },
  wavelength: {
    topic: 'light and wavelength',
    text: [
      'Light travels as waves, in packets called photons. Shorter waves carry more energy: blue is shorter than red, and ultraviolet is shorter still.',
      'Light struggles to draw detail much finer than its own wavelength. That is why the smallest circuits need extreme ultraviolet.',
    ],
  },
  plasma: {
    topic: 'plasma',
    text: [
      'Give a gas enough energy and some atoms split into electrons and charged atoms, called ions. That mixture is plasma. Lightning is one example.',
      'Because ions are charged, a voltage can aim them. That is how etching cuts straight down.',
    ],
  },
  tunnel: {
    topic: 'tunnelling',
    text: [
      'Electrons behave partly like waves. If a barrier is only a few nanometres thick, an electron has a small chance of turning up on the far side.',
      'A high voltage makes that far more likely, so many cross. Turn it off and almost none do, so the trapped electrons stay put.',
    ],
  },
  cmos: {
    topic: 'why use two types',
    text: [
      'An n-type transistor turns on when its gate voltage is high. A p-type one does the opposite and turns on when it is low.',
      'Paired up, one is always off, so current has no clear path from power to ground. That saves a great deal of energy.',
    ],
  },
  voltage: {
    topic: 'volts, amps and power',
    text: [
      'Voltage is like water pressure: the push. Current, in amps, is how much charge flows. Power is the two multiplied together.',
      'At only 1 volt, a processor needs a very large current to get the power it uses.',
    ],
  },
  pulses: {
    topic: 'power by switching',
    text: [
      'If a switch is on for a tenth of the time, the average voltage is a tenth of the input. More time on means more voltage.',
      'A coil and capacitor smooth the pulses into a steady supply. Little is wasted, because the switch is rarely half on.',
    ],
  },
  well: {
    topic: 'quantum wells',
    text: [
      'A quantum well is a layer so thin that electrons and holes get trapped in it, like balls in a ditch.',
      'Held in the same place, they meet more often. Each meeting can release light.',
    ],
  },
} satisfies Record<string, Concept>;

export type ConceptId = keyof typeof CONCEPTS;
