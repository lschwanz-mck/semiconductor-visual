import type { ConceptId } from './concepts';

export interface Part {
  /** Matches the part id given to `geo` in blender/stops. */
  id: string;
  name: string;
  text: string;
  learn?: ConceptId;
  /** Stages in which the part is on screen. Omit when it always is. */
  stages?: number[];
}

/** The text and notes on a card. */
export interface Story {
  text: string;
  learn?: ConceptId;
  /** One note for each tab listed under `lenses` in site.json. */
  lenses: Record<string, string>;
  lensLearn?: Record<string, ConceptId>;
}

/** One moment in a process. The card, colour key and model all follow the chosen stage. */
export interface Stage extends Story {
  name: string;
  /** Colours to look for in the model: [material in site.json, meaning]. */
  key: [string, string][];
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

interface StopBase {
  /** Names the model (src/models/<id>.glb) and its animation in sims.ts. */
  id: string;
  track: string;
  name: string;
  title: string;
  /** Width of the view in metres. Places the stop on a ruler. */
  metres?: number;
  size?: string;
  compare: string;
  /** Shown above the model: what this is and why it matters, for someone new to the subject. */
  intro: { headline: string; text: string };
  parts: Part[];
  /** Part that leads to the next, smaller stop. */
  portal?: string;
  /** A slider or buttons that drive the animation. Stops with stages get theirs automatically. */
  control?: Control;
}
export type Stop = StopBase & ((Story & { stages?: undefined }) | { stages: Stage[] });

/** The words to show now: the current stage's if the stop has stages, otherwise its own. */
export const story = (s: Stop): Story => (s.stages ? s.stages[s.control?.value ?? 0] : s);

export const STOPS: Stop[] = [
  {
    id: 'pencil', track: 'look', name: 'Pencil', title: 'A pencil', metres: 0.18, size: '18 cm',
    compare: 'About as long as a hand',
    intro: { headline: 'A simple tool with a hidden seam', text: 'A pencil looks like one piece of wood with a hole down the middle. It is really two pieces, glued together around the lead.' },
    text: 'Choose “Take apart” to lift the layers away, or click a part to meet it.',
    lenses: {
      materials: 'Cedar is a common choice. It is soft enough to sharpen cleanly and does not splinter much.',
      physics: 'The lead is brittle. The wood around it takes the strain when you press.',
      making: 'Six flat sides stop the pencil from rolling away, and pack together with little waste.',
    },
    parts: [
      { id: 'lead', name: 'Lead', text: 'Not the metal lead at all, but graphite mixed with clay.', learn: 'graphite' },
      { id: 'upper', name: 'Upper half', text: 'One of the two pieces of wood, with a groove for the lead.' },
      { id: 'lower', name: 'Lower half', text: 'The matching piece. Once glued and painted, the seam is hard to see.' },
      { id: 'paint', name: 'Paint', text: 'Several thin coats seal the wood and hide the seam.' },
      { id: 'ferrule', name: 'Metal band', text: 'Called a ferrule. It is squeezed around the wood to hold the eraser.' },
      { id: 'eraser', name: 'Eraser', text: 'Soft rubber or vinyl. Rubbing lifts the graphite off the paper.' },
    ],
    portal: 'lead',
  },
  {
    id: 'point', track: 'look', name: 'Point', title: 'The point on paper', metres: 0.004, size: '4 mm',
    compare: 'About half the width of a pencil',
    intro: { headline: 'Writing is wearing away', text: 'A pencil has no ink. As the point moves, paper scrapes tiny flakes from it, and the flakes stay behind as a line.' },
    text: 'Press harder with the slider and watch the line change.',
    learn: 'grades',
    lenses: {
      materials: 'Graphite gives the colour. Clay holds it together and sets how hard the lead is.',
      physics: 'Graphite is made of flat sheets that slide over each other easily. Pressing harder leaves more of them behind.',
      making: 'The lead is baked to harden it, then soaked in wax so that it glides.',
    },
    lensLearn: { physics: 'graphite' },
    control: { label: 'Pressure', range: [0, 1, 0.01], ends: ['Light', 'Heavy'], value: 0.4 },
    parts: [
      { id: 'lead', name: 'Lead', text: 'Its tip wears flat as you write, so the line slowly gets wider.', learn: 'grades' },
      { id: 'line', name: 'Pencil line', text: 'Flakes of graphite caught on the surface of the paper.' },
      { id: 'paper', name: 'Paper', text: 'It feels smooth, but it is a mat of fibres, rough enough to catch the flakes.' },
      { id: 'wood', name: 'Wood', text: 'Cut back by the sharpener so that only the lead touches the page.' },
    ],
  },
  {
    id: 'slats', track: 'make', name: 'Sandwich', title: 'Make a pencil sandwich', compare: 'Several pencils are made at once',
    intro: { headline: 'How does the lead get inside?', text: 'Nobody drills a hole. The lead is laid in a groove, and a second piece of wood is glued on top.' },
    stages: [
      {
        name: 'Groove', key: [['wood', 'Wooden slat'], ['steel', 'Cutter']],
        text: 'A spinning cutter carves shallow grooves along a thin slat of wood, one for each pencil.',
        lenses: {
          materials: 'The slats are dried first, so that they will not warp later.',
          physics: 'Cutting along the grain takes less force and leaves a smoother groove.',
          making: 'Each groove is half as deep as the lead is thick. The other slat holds the other half.',
        },
      },
      {
        name: 'Fill', key: [['graphite', 'Pencil leads'], ['wood', 'Wooden slat']],
        text: 'A lead is laid in each groove. It has already been shaped and baked hard.',
        learn: 'graphite',
        lenses: {
          materials: 'The leads are a baked mix of graphite and clay, a little like pottery.',
          physics: 'On its own, a thin lead snaps easily. In the groove it is supported all along its length.',
          making: 'All the grooves are filled at the same time, which keeps the line moving.',
        },
      },
      {
        name: 'Glue', key: [['glue', 'Glue'], ['wood_light', 'Second slat'], ['graphite', 'Leads']],
        text: 'Glue is spread on the wood, and a second grooved slat is pressed on top.',
        lenses: {
          materials: 'Wood glue soaks into the fibres on both sides, so the joint can be as strong as the wood.',
          physics: 'The sandwich is clamped while it dries. Pressure squeezes out gaps that would weaken it.',
          making: 'Both slats have the same grooves, so one kind of slat does both jobs.',
        },
      },
      {
        name: 'Shape', key: [['wood', 'Pencils'], ['graphite', 'Leads']],
        text: 'Cutters shape both faces of the sandwich, and it comes apart as separate pencils, ready to paint.',
        learn: 'grades',
        lenses: {
          materials: 'The pencils are still bare wood. Paint comes next, in several coats.',
          physics: 'Six sides give your fingers flat faces to grip.',
          making: 'One pass shapes every pencil in the sandwich. This example draws five.',
        },
      },
    ],
    parts: [
      { id: 'slat', name: 'First slat', text: 'A thin piece of wood, as long as a pencil.', stages: [0, 1, 2] },
      { id: 'cutter', name: 'Cutter', text: 'A row of rounded blades on one spinning shaft.', stages: [0] },
      { id: 'leads', name: 'Leads', text: 'One for each pencil.', learn: 'graphite', stages: [1, 2] },
      { id: 'glue', name: 'Glue', text: 'Spread on the wood between the grooves.', stages: [2] },
      { id: 'lid', name: 'Second slat', text: 'The same as the first, turned over.', stages: [2] },
      { id: 'pencils', name: 'Pencils', text: 'Six-sided, with the lead locked in the middle.', stages: [3] },
    ],
  },
];
