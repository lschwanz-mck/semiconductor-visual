/** Background ideas for newcomers. Each is written once and linked wherever it comes up. */
export interface Concept {
  /** Completes the button label "Learn more: ...". */
  topic: string;
  text: string[];
  /** An SVG drawing. Classes such as `band`, `thin` and `e` are styled under `.figure` in style.css. */
  figure?: string;
}

export const CONCEPTS = {
  graphite: {
    topic: 'graphite',
    text: [
      'Graphite is a form of carbon. Its atoms are joined in flat sheets, stacked like a deck of cards.',
      'Each sheet is strong, but the sheets hold on to each other only weakly. They slide apart easily, and that is what leaves a mark.',
    ],
  },
  grades: {
    topic: 'hard and soft pencils',
    text: [
      'Pencil lead is graphite mixed with clay. More clay makes a harder lead and a paler line. More graphite makes it softer and darker.',
      'H means hard and B means black. HB sits in the middle.',
    ],
  },
} satisfies Record<string, Concept>;

export type ConceptId = keyof typeof CONCEPTS;
