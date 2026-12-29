import data from '../site.json';

/** A section of the guide. `ruler` places its stops on a true scale by `metres`; `steps` numbers them. */
export interface Track {
  id: string;
  name: string;
  headline: string;
  /** What one stop is called, such as "level" or "step". */
  unit: string;
  layout: 'ruler' | 'steps';
  /** A labelled bracket beside some of the stops, from one stop id to another. */
  band?: { from: string; to: string; label: string };
}
/** A tab on the card. The one with `diagram` also shows the animation's drawing. */
export interface Lens { id: string; name: string; diagram?: boolean }
interface Site {
  slug: string;
  title: string;
  description: string;
  tracks: Track[];
  lenses: Lens[];
  key: [string, string][];
  materials: Record<string, { color: string }>;
}

export const SITE = data as unknown as Site;

/** The colour of a material in site.json. */
export function hex(name: string): string {
  const m = SITE.materials[name];
  if (!m) throw new Error(`"${name}" is not a material in site.json`);
  return m.color;
}
