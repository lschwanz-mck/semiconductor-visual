/** Therapies, and the small disease model the scenario panel runs.
 *
 * The model is a reduced version of a published open-source quantitative systems
 * pharmacology model of Duchenne (pipetcpt/qsp, `dmd_mrgsolve_model.R`, v2.0,
 * December 2026). The forms and the constants used here are that model's:
 *
 *   effective dystrophin  D = full + 0.25 x micro-dystrophin   (MICRO_POT)
 *   membrane protection   P = D^1.6 / (D^1.6 + 20^1.6)         (EC50_DYS, HILL_DYS)
 *   cytosolic calcium     C = 1 + 1.62 (1 - P)                 (KCA_LEAK / KCA_OUT)
 *   reactive oxygen       R = 1 + 0.82 (C - 1)                 (AROS_CA)
 *   necrosis flux         N = k (1 - P) C R load                 (NECRO)
 *   scar and fat gain     reduced by up to 55% on an HDAC inhibitor (EMAX_GVF/GVA)
 *   necrosis              reduced by up to 25% on a steroid      (EMAX_GCNE)
 *
 * Muscle and scar are then run from age 2 to 18 and the age at which modelled
 * function falls below a walking threshold is reported. Healthy muscle is an exact
 * standing point: only necrosis above the healthy rate costs muscle. Four constants
 * (k, the regeneration rate, the scarring rate and the threshold) were fitted so
 * that the untreated course gives loss of ambulation at 10.1 years and the
 * course with steroids from age 2 at 13.1 years, close to commonly reported ages. Everything else is
 * taken from the source model.
 *
 * This is a teaching model for comparing mechanisms, not a validated predictor of
 * what any individual will experience.
 */

export type Act = 'gene' | 'message' | 'protein' | 'inflammation' | 'scar' | 'force' | 'heart' | 'none';

export interface Therapy {
  id: string;
  name: string;
  brand?: string;
  kind: string;
  /** Where it acts, as a part id in the membrane view. */
  where: string;
  act: Act;
  status: string;
  /** 'approved' | 'decision' | 'trial' | 'stopped' | 'care' */
  stage: 'approved' | 'decision' | 'trial' | 'stopped' | 'care';
  how: string;
  evidence: string;
  caution?: string;
  /** Fraction of boys the mechanism can reach at all. */
  eligible: number;
  effect: {
    /** Full-length dystrophin, percent of normal. */
    full?: number;
    /** Micro-dystrophin, percent of normal, worth a quarter as much per unit. */
    micro?: number;
    /** Share of the maximum modelled effect on necrosis (steroid-like). */
    antiInflammatory?: number;
    /** Share of the maximum modelled effect on scar and fat. */
    antiFibrotic?: number;
    /** Fractional cut in contractile force, which also cuts the load on the membrane. */
    force?: number;
  };
  /** Set by the user, 0 to 1: how much of the trial-level effect this scenario assumes. */
  dose: number;
}

export const THERAPIES: Therapy[] = [
  {
    id: 'steroid', name: 'Corticosteroids', brand: 'prednisone, deflazacort (Emflaza)', kind: 'Daily tablet',
    where: 'immune', act: 'inflammation', stage: 'care', eligible: 1,
    status: 'Standard of care since the 1990s. Deflazacort approved in the United States in February 2017.',
    how: 'Damps the inflammation that follows each round of fibre damage, and slows the loss of muscle, whatever the mutation.',
    evidence: 'Randomised trials show better strength and function in the short term; long-term follow-up shows years of walking gained, but lost function is not recovered.',
    caution: 'Weight gain, stunted growth, bone fragility and behaviour changes with long use.',
    effect: { antiInflammatory: 1 }, dose: 1,
  },
  {
    id: 'vamorolone', name: 'Vamorolone', brand: 'Agamree', kind: 'Daily liquid',
    where: 'immune', act: 'inflammation', stage: 'approved', eligible: 1,
    status: 'Approved in the United States on 26 October 2023, from age two.',
    how: 'A steroid-like molecule changed so that it keeps most of the anti-inflammatory effect with less of the harm to growth and bone.',
    evidence: 'A randomised trial against prednisone showed comparable function with less growth suppression and bone loss.',
    effect: { antiInflammatory: 0.9 }, dose: 1,
  },
  {
    id: 'givinostat', name: 'Givinostat', brand: 'Duvyzat', kind: 'Daily liquid',
    where: 'hdac', act: 'scar', stage: 'approved', eligible: 1,
    status: 'Approved in the United States on 21 March 2024, from age six. Works whatever the mutation is.',
    how: 'Blocks histone deacetylases, pushing the cells that repair muscle away from making scar and fat and back toward making muscle.',
    evidence: 'In its pivotal trial, treated boys lost less function on timed tests and showed less fat replacement on muscle MRI than those on placebo.',
    caution: 'Low platelets and raised triglycerides need monitoring.',
    effect: { antiFibrotic: 1 }, dose: 1,
  },
  {
    id: 'skip', name: 'Exon skipping (approved)', brand: 'eteplirsen, golodirsen, viltolarsen, casimersen', kind: 'Weekly infusion',
    where: 'patch', act: 'message', stage: 'decision', eligible: 0.29,
    status: 'Four drugs hold accelerated approval. The FDA is due to decide on full approval for golodirsen and casimersen on 28 February 2027.',
    how: 'A short synthetic strand masks one exon in the draft message, so splicing leaves it out and the reading frame is restored. The dystrophin made is shorter but partly working.',
    evidence: 'Dystrophin measured in muscle is low: about 0.9% of normal for eteplirsen, 1.0% for golodirsen, 5.9% for viltolarsen. Whether that translates into clinical benefit has not been settled, which is what the confirmatory trials are for.',
    caution: 'Only for the mutations each drug matches: exon 51 suits about 13% of boys, exon 53 about 8%, exon 45 about 8%.',
    effect: { full: 3 }, dose: 1,
  },
  {
    id: 'nextskip', name: 'Exon skipping (next generation)', brand: 'zeleciment rostudirsen and similar', kind: 'Infusion every few weeks',
    where: 'patch', act: 'message', stage: 'decision', eligible: 0.13,
    status: 'A decision from the FDA is due on 21 January 2027 for boys with an exon 51 skipping mutation.',
    how: 'The same masking strand, carried on an antibody that muscle takes up, so far more of each dose reaches muscle nuclei than the bare oligonucleotide does.',
    evidence: 'Reported dystrophin levels are well above those of the unconjugated drugs. The clinical question is the same one: whether more dystrophin means more function.',
    caution: 'Still unapproved; the modelled level here is an assumption, not a measurement in an approved label.',
    effect: { full: 15 }, dose: 1,
  },
  {
    id: 'readthrough', name: 'Stop-codon readthrough', brand: 'ataluren (Translarna)', kind: 'Daily powder',
    where: 'ribosome', act: 'message', stage: 'stopped', eligible: 0.1,
    status: 'Never approved in the United States. Conditional approval in the European Union was not renewed in March 2025.',
    how: 'Makes the ribosome read past a premature stop signal, so a full-length protein is finished rather than abandoned.',
    evidence: 'A registry comparison reported loss of ambulation delayed by about four years against natural history; regulators judged the controlled trial evidence insufficient.',
    caution: 'Only for the roughly one in ten boys whose mutation is a premature stop signal.',
    effect: { full: 5 }, dose: 1,
  },
  {
    id: 'genetx', name: 'Micro-dystrophin gene transfer', brand: 'delandistrogene moxeparvovec (Elevidys)', kind: 'One infusion',
    where: 'vector', act: 'gene', stage: 'approved', eligible: 1,
    status: 'Approved in the United States in June 2023, the first gene therapy for Duchenne. Its use has since been narrowed as safety reports accumulated.',
    how: 'A virus shell delivers a cut-down dystrophin gene to muscle everywhere. Full dystrophin is far too large to fit, so the protein made keeps the two ends and a few of the middle repeats.',
    evidence: 'Micro-dystrophin reached about 34% of normal at week 12 in its pivotal trial, but the trial missed its main functional goal; a 2026 meta-analysis found improvement at one year on several measures. A micro protein is modelled as worth about a quarter of full dystrophin per unit.',
    caution: 'Serious immune reactions, liver injury including reported deaths from acute liver failure, myocarditis. One dose only: an immune response to the shell rules out a second.',
    effect: { micro: 34 }, dose: 1,
  },
  {
    id: 'nextgene', name: 'Next-generation gene transfer', brand: 'RGX-202, SGT-003, GNT0004', kind: 'One infusion',
    where: 'vector', act: 'gene', stage: 'trial', eligible: 1,
    status: 'In Phase 3 as of December 2026, with no FDA decision yet. RGX-202 reported meeting its main goal in October 2026.',
    how: 'The same idea with different cargo and shells: constructs that keep more of the useful parts of dystrophin, including the piece that parks nNOS, and shells aimed more tightly at muscle.',
    evidence: 'Expression results are reported by the companies; functional results are not yet settled. The modelled level here is an assumption.',
    caution: 'Shares the safety questions of all high-dose AAV therapy, and a single lifetime chance at treatment.',
    effect: { micro: 60 }, dose: 1,
  },
  {
    id: 'myosin', name: 'Fast myosin inhibition', brand: 'sevasemten', kind: 'Daily tablet',
    where: 'motor', act: 'force', stage: 'stopped', eligible: 1,
    status: 'Its Phase 3 trial in Becker muscular dystrophy missed its main goals on 13 November 2026 and the drug was stopped.',
    how: 'Lowers the force of the fast fibres that take the worst of the damage, so each contraction asks less of a membrane that cannot take much.',
    evidence: 'In dystrophic mice a force reduction of under 15% protected muscle from damage without costing useful strength, and reduced fibrosis with longer treatment. Early human studies showed large falls in damage markers in blood; the Phase 3 did not show functional benefit.',
    caution: 'Kept here because the mechanism — lower the load rather than fix the protein — is still a live option and the failure is itself a lesson.',
    effect: { force: 0.13 }, dose: 1,
  },
  {
    id: 'cell', name: 'Cell therapy', brand: 'deramiocel', kind: 'Repeat infusions',
    where: 'immune', act: 'inflammation', stage: 'stopped', eligible: 1,
    status: 'The FDA refused the application on 20 November 2026, saying it was not shown to work well enough.',
    how: 'Infused heart-derived cells that act mainly by releasing signals that damp inflammation and scarring rather than by becoming muscle.',
    evidence: 'An advisory panel voted against it in July 2026; the refusal letter cited efficacy and trial conduct.',
    effect: { antiInflammatory: 0.4, antiFibrotic: 0.3 }, dose: 1,
  },
  {
    id: 'heart', name: 'Heart protection', brand: 'ACE inhibitors, beta blockers', kind: 'Daily tablets',
    where: 'immune', act: 'heart', stage: 'care', eligible: 1,
    status: 'Standard care, started before symptoms once heart involvement is expected.',
    how: 'Lowers the load on a heart muscle that is losing fibres for the same reason the limbs are, and slows the fall in pumping function.',
    evidence: 'Studies of early treatment report better heart function and longer survival in boys with heart failure.',
    caution: 'Does nothing for skeletal muscle; this model follows limb muscle only, so the panel shows no change for it.',
    effect: {}, dose: 1,
  },
];

export interface Load {
  id: string;
  name: string;
  /** Mechanical load on the membrane, 1 = ordinary daily activity. */
  value: number;
  note: string;
}

export const LOADS: Load[] = [
  { id: 'rest', name: 'Resting', value: 0.5, note: 'Sitting, little lengthening of loaded muscle.' },
  { id: 'daily', name: 'Daily activity', value: 1, note: 'Walking on the level, ordinary play.' },
  { id: 'eccentric', name: 'Downhill and stairs', value: 1.9, note: 'Lengthening contractions, which do the most damage to an unprotected membrane.' },
];

export interface Scenario {
  disease: boolean;
  /** Ids of the therapies that are on. */
  on: string[];
  /** Age at which treatment starts, in years. */
  start: number;
  load: number;
  /** Share of muscle fibres a therapy actually reaches. */
  coverage: number;
}

export interface Outcome {
  dystrophin: number;
  protection: number;
  calcium: number;
  necrosis: number;
  force: number;
  scar: number;
  /** Modelled function, percent of a healthy boy of the same age. */
  functionNow: number;
  /** Modelled age at which walking is lost; null when it is not lost by 18. */
  walking: number | null;
  /** Function from age 2 to 18, for the chart. */
  curve: { age: number; fn: number }[];
  /** Modelled tears per thousand contractions, relative to healthy muscle. */
  tears: number;
}

const BASE_FULL = 0.5;      // dystrophin in untreated Duchenne muscle, percent of normal
const MICRO_POT = 0.25;     // a unit of micro-dystrophin is worth a quarter of a unit of full
const EC50 = 20, HILL = 1.6;
const CA_LEAK = 1.62, ROS_CA = 0.82;
const NEC_K = 0.015;        // fitted: see the note above
const GC_NEC = 0.25, GIV_FF = 0.55;
const FIB_HEALTHY = 0.08;   // scar and fat in healthy muscle: 5% connective tissue, 3% fat
const REGEN = 0.13;         // fitted
const FF_GAIN = 0.8, WALK = 50;

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function protection(dystrophin: number) {
  const d = Math.pow(Math.max(dystrophin, 0), HILL);
  return d / (d + Math.pow(EC50, HILL));
}

/** Run the scenario from age 2 to 18. */
export function run(s: Scenario, therapies = THERAPIES): Outcome {
  const picked = therapies.filter((t) => s.on.includes(t.id));
  const share = (get: (t: Therapy) => number | undefined) =>
    picked.reduce((m, t) => Math.max(m, (get(t) ?? 0) * t.dose), 0);
  const reach = s.disease ? clamp(s.coverage, 0, 1) : 1;
  const full = s.disease ? BASE_FULL + share((t) => t.effect.full) * reach : 100;
  const micro = s.disease ? share((t) => t.effect.micro) * reach : 0;
  const dystrophin = full + MICRO_POT * micro;
  const steroid = share((t) => t.effect.antiInflammatory);
  const antiFibrotic = share((t) => t.effect.antiFibrotic);
  const forceCut = share((t) => t.effect.force);

  const prot = protection(dystrophin);
  const calcium = 1 + CA_LEAK * (1 - prot);
  const ros = 1 + ROS_CA * (calcium - 1);
  const load = s.load * (1 - forceCut);
  const necrosis = NEC_K * (1 - prot) * calcium * ros * load * (1 - GC_NEC * steroid);
  // Healthy muscle at ordinary daily load is the standing point: only necrosis above that rate costs
  // muscle. Heavier load is measured against it, so lengthening contractions do show as more damage.
  const healthyNec = NEC_K * (1 - protection(100));
  const untreated = (() => {
    const p = protection(BASE_FULL), c = 1 + CA_LEAK * (1 - p);
    return NEC_K * (1 - p) * c * (1 + ROS_CA * (c - 1)) * s.load;
  })();

  let muscle = 1 - FIB_HEALTHY, ff = FIB_HEALTHY, walking: number | null = null;
  const curve: { age: number; fn: number }[] = [];
  const dt = 0.05;
  for (let age = 2; age <= 18.001; age += dt) {
    const treated = !s.disease || age >= s.start;
    const nec = treated ? necrosis : untreated;
    const excess = Math.max(0, nec - healthyNec);
    const room = Math.max(0, 1 - ff - muscle);
    muscle += dt * (-excess * muscle + REGEN * room * Math.max(0, 1 - ff / 0.62));
    ff += dt * (FF_GAIN * excess * (1 - ff) * (1 - (treated ? GIV_FF * antiFibrotic : 0)) - 0.02 * Math.max(0, ff - FIB_HEALTHY));
    muscle = clamp(muscle, 0, 1 - FIB_HEALTHY);
    ff = clamp(ff, FIB_HEALTHY, 0.98);
    const fn = clamp(100 * (muscle / (1 - FIB_HEALTHY)) * (1 - forceCut), 0, 100);
    if (Math.round(age * 20) % 10 === 0) curve.push({ age: Math.round(age * 10) / 10, fn });
    if (walking === null && fn < WALK) walking = Math.round(age * 10) / 10;
  }
  return {
    dystrophin, protection: prot, calcium, necrosis, scar: ff,
    force: clamp(100 * (1 - forceCut) * (muscle / (1 - FIB_HEALTHY)), 0, 100),
    functionNow: curve[curve.length - 1]?.fn ?? 0,
    walking, curve,
    tears: necrosis / healthyNec,
  };
}
