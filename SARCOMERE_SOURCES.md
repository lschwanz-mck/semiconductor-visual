# Inside a Sarcomere: sources, assumptions and limits

Checked 29 December 2026. This covers the numbers in the model and in the text, the scenario model's equations, and the regulatory status of every therapy listed.

**Limit of this check.** The machine this was built on could reach GitHub-hosted sources and a few open documents. PubMed, UniProt, FDA.gov, EMA and Wikipedia were all blocked by the network policy. So the molecular sizes below are standard reference values from muscle physiology, checked for internal consistency against X-ray diffraction spacings in the [BioCAT MuscleX documentation](https://github.com/biocatiit/musclex) where that was possible, rather than re-read from a primary paper. Every clinical and regulatory claim traces to a source listed at the bottom; several of those are curated open datasets rather than the agency's own page. Anything in this file that matters to a decision should be checked against the primary source before it is used for one.

## How the model is drawn, and what is exaggerated

| Direction | Scale | Honest? |
| --- | --- | --- |
| Along the fibre (band widths, filament lengths, repeats) | 1 Blender unit = 100 nm | Yes, true to scale |
| Across the fibre (filament widths, lattice spacing, protein sizes) | 1 unit = 20 nm | Stretched five times, uniformly |

A thin filament is 8 nm wide and 1,270 nm long. Drawn to scale in both directions it is thinner than a hair on screen, so everything across the fibre is stretched by the same factor of five. Relative widths and spacings are therefore still right with respect to one another. Every number quoted in the app is the real one.

Further liberties, each stated on the card under "What is to scale here":

- The sarcoplasmic reticulum, T-tubules and surface membrane are drawn closer to the filaments than they are in a real fibre, where a myofibril is about 1 µm across and the surface membrane may be 25 µm away. Without this they would not fit in one view.
- The cross-bridge view sets the two filaments about 5 nm further apart than in resting muscle so the heads can be seen. It is otherwise close to true shape (1 unit = 4 nm), except that only about 14 nm of the 60 nm tail is drawn.
- The mitochondria and capillary are drawn far smaller than life.
- In the membrane view (1 unit = 10 nm) dystrophin is drawn about 90 nm long, not 125 nm. The nucleus, immune cell and scar are small insets.

## Structure and dimensions

| Claim in the app | Basis |
| --- | --- |
| Resting sarcomere 2.8 µm; human plateau of the length–tension curve 2.64–2.81 µm | Standard human skeletal muscle values; the model's resting length is set inside the plateau |
| Thin filament 1.27 µm from the Z-disc, 8 nm wide | Standard human value |
| Thick filament (A band) 1.6 µm, 15 nm wide, bare zone ~160 nm | Standard |
| Z-disc 50–100 nm wide, narrower in fast fibres | Standard |
| Actin subunit 42 kDa, 5.5 nm; rise 2.73 nm; two strands crossing every 36 nm | Rise confirmed by the 2.73 nm actin meridional reflection, and the 5.9/5.1 nm layer lines, in the MuscleX documentation |
| Myosin crowns every 14.3 nm, turning 40°, repeating every 43 nm | Confirmed by the 14.3 nm third-order and 43 nm myosin repeats in the MuscleX documentation |
| About 300 myosin molecules per thick filament; myosin 520 kDa | Standard |
| Myosin head 16 nm; working stroke 5–10 nm; 1–6 pN per head | Standard single-molecule values |
| Troponin every 38.5 nm; TnC 18 kDa, TnI 24 kDa, TnT 31 kDa | The troponin repeat appears in the MuscleX documentation as a ~38.5–42 nm family of reflections; 38.5 nm is the value used |
| Tropomyosin 2 × 33 kDa, 40 nm, covering seven actins, rolling ~25° | Standard |
| MyBP-C ~130 kDa, 7–9 stripes 43 nm apart | Stripe spacing consistent with the ~45 nm MyBP-C repeat in the MuscleX documentation |
| Titin 3.0–3.7 MDa, spans Z-disc to M-line, six per half thick filament | Standard |
| Nebulin 600–900 kDa, about 1 µm | Standard |
| α-actinin-2 2 × 103 kDa, 35 nm dimer; myomesin 185 kDa | Standard |
| Thick filaments 42 nm apart, each ringed by six thin filaments, two thin per thick | Standard hexagonal lattice; the model's lattice is generated from it |
| RyR1 2.2 MDa (four 565 kDa subunits), 27 nm square foot; two triads per sarcomere at the A–I junctions | Standard |
| CaV1.1 (DHPR) ~430 kDa complex, mechanically coupled to RyR1 in skeletal muscle | Standard |
| SERCA 110 kDa, two calcium ions per ATP; calcium pumping takes roughly a third of contraction energy | Standard |
| Calsequestrin 45 kDa, binding roughly 40–50 calcium ions | Standard |
| Calcium about 100 nM at rest, near 10 µM at the peak; about 1 mM inside the store | Standard |
| Sarcolemma about 5 nm thick; fibres 20–100 µm across | Standard |
| Dystrophin 427 kDa, 3,685 amino acids, about 125 nm long | Standard |
| DMD gene 2.4 Mb, 79 exons, largest human gene, about 16 hours to transcribe | Standard |
| α-dystroglycan 156 kDa, β-dystroglycan 43 kDa; laminin-211 ~800 kDa; nNOS 160 kDa | Standard |
| Muscle makes roughly 20–30 N per cm² of cross-section | Standard whole-muscle specific force |
| Exon 51 skipping suits about 13% of boys, exon 53 about 8%, exon 45 about 8% | Widely cited figures from mutation databases; not re-derived here |

## The mechanism of Duchenne

The chain the app animates — out-of-frame DMD variant → no dystrophin → the dystrophin–glycoprotein complex falls away → membrane fragility → calcium entry → mitochondrial damage and protease activity → fibre necrosis → failed regeneration → scar and fat → loss of function — follows the curated mechanism entry in [monarch-initiative/dismech](https://github.com/monarch-initiative/dismech), `kb/disorders/Duchenne_Muscular_Dystrophy.yaml`, which cites PMID:37435300, PMID:15117830, PMID:1497954 and PMID:23620650 for these steps.

Two points the app states as uncertain are uncertain in that source too:

- Whether raised calcium comes mainly from entry through the damaged membrane or from slower clearance back into the store is an open question; the same entry names both the canonical entry model and a clearance-failure model (PMID:40979067).
- TRPC and store-operated channels are a second route for calcium that does not need a tear: calcium entry through them is sufficient to cause a dystrophy in mice (PMID:19864620).

## The scenario model

The panel runs a reduced version of the open-source quantitative systems pharmacology model of Duchenne in [pipetcpt/qsp](https://github.com/pipetcpt/qsp), `duchenne-muscular-dystrophy/dmd_mrgsolve_model.R`, v2.0 of 18 December 2026. These forms and constants are that model's, unchanged:

| Quantity | Form | Constants |
| --- | --- | --- |
| Effective dystrophin | full + 0.25 × micro-dystrophin | `MICRO_POT = 0.25` |
| Membrane protection | D^1.6 / (D^1.6 + 20^1.6) | `EC50_DYS = 20`, `HILL_DYS = 1.6` |
| Cytosolic calcium | 1 + 1.62 (1 − protection) | `KCA_LEAK = 1.62`, `KCA_OUT = 1` |
| Reactive oxygen | 1 + 0.82 (calcium − 1) | `AROS_CA = 0.82` |
| Necrosis | k (1 − protection) × calcium × ROS × load × (1 − 0.25 × steroid) | `EMAX_GCNE = 0.25` |
| Scar and fat gain | reduced by up to 55% on an HDAC inhibitor | `EMAX_GVF`, `EMAX_GVA = 0.55` |
| Scar and fat in healthy muscle | 8% | `FIB_HLTH = 0.05`, `FAT_HLTH = 0.03` |

Four constants were fitted here, not taken from the source: the necrosis coefficient `k = 0.015`, the regeneration rate `0.13`, the scarring rate `0.8` and the walking threshold at 50% of healthy function. They were set so that the untreated course loses ambulation at 10.1 years and the course with steroids from age 2 at 13.1 years. With the panel's default start at age 5, steroids give 12.0 years. The targets of about 10 and 13 years were set from general knowledge of the natural-history literature. The source model names McDonald 2018, Bello 2016 and Henricson 2013 as its calibration studies, but those papers could not be opened here, so the two target ages still need checking against them. Healthy muscle is an exact standing point of the model: only necrosis above the healthy rate costs muscle.

Dystrophin levels the panel starts from, all from the source model's own calibration anchors:

| Therapy | Dystrophin assumed | Anchor |
| --- | --- | --- |
| Untreated Duchenne | 0.5% of normal | Under ~1% is the usual report |
| Approved exon skipping | 3% of normal | Mendell 2016 eteplirsen 0.93%, Frank 2020 golodirsen 1.02%, Clemens 2020 viltolarsen 5.9% |
| Next-generation exon skipping | 15% of normal | **An assumption.** Company reports are higher than the unconjugated drugs; no approved label |
| Micro-dystrophin gene transfer | 34% of normal, worth 25% per unit | Mendell 2023/2025 EMBARK, week 12, `MICRO_REF = 34` |
| Next-generation gene transfer | 60% micro-dystrophin | **An assumption** |
| Stop-codon readthrough | 5% of normal | **An assumption**, bounded by the registry effect size |
| Fast myosin inhibition | 13% lower force | "even modest decreases of contraction (<15%)" protected mdx muscle, PMID:36995778 |

**What this model is not.** It compares mechanisms under one set of assumptions. It has no pharmacokinetics, no genotype, no cardiac or respiratory compartment, no age-dependent dosing and no uncertainty bands. Loss of ambulation in it is a threshold crossing in a smooth curve, not a clinical event. Scenarios in which a therapy keeps a boy walking past 18 reflect the assumption of full lifetime effect from the chosen start age at the chosen coverage, which no trial has demonstrated.

## Therapies: status as of 29 December 2026

| Therapy | Status in the app | Source |
| --- | --- | --- |
| Corticosteroids (prednisone, deflazacort) | Standard care; deflazacort approved in the US February 2017 | FDA new molecular entity approvals dataset |
| Vamorolone (Agamree) | Approved 26 October 2023 | Same dataset |
| Givinostat (Duvyzat) | Approved 21 March 2024, from age six | Same dataset |
| Eteplirsen, golodirsen, viltolarsen, casimersen | Accelerated approval 2016–2021; FDA decisions on full approval for golodirsen and casimersen due 28 February 2027 | Same dataset; [founden-bot/pdufa-calendar](https://github.com/founden-bot/pdufa-calendar) |
| Next-generation exon skipping (zeleciment rostudirsen) | FDA decision due 21 January 2027 | PDUFA calendar |
| Delandistrogene moxeparvovec (Elevidys) | Approved June 2023; use narrowed as safety reports accumulated; hepatotoxicity including reported deaths | [founden-bot/fda-approved-gene-therapies](https://github.com/founden-bot/fda-approved-gene-therapies); dismech, PMID:41047627 and PMID:41854298 |
| Elevidys efficacy | Micro-dystrophin 34% at week 12; pivotal trial missed its main functional goal (NSAA 2.2 points, p = 0.26); 2026 meta-analysis NSAA +2.48, p = 0.04 | dismech, PMID:42396397; the p = 0.26 figure comes from a third-party analysis of the FDA review, not from the review itself |
| RGX-202, SGT-003, GNT0004 | In Phase 3, no FDA decision; RGX-202 reported meeting its main goal October 2026 | Trial-registry sweep in [coastwatch/cgt-bulletin-site](https://github.com/coastwatch/cgt-bulletin-site); company reports |
| Sevasemten | Phase 3 in Becker missed its main goals 13 November 2026; drug stopped | [founden-bot/clinical-trial-failures-2026](https://github.com/founden-bot/clinical-trial-failures-2026) |
| Deramiocel | FDA refused 20 November 2026 | [founden-bot/fda-complete-response-letters](https://github.com/founden-bot/fda-complete-response-letters); PDUFA calendar |
| Ataluren | Never approved in the US; EU conditional approval not renewed, March 2025; registry reported ambulation delayed about four years | German Federal Constitutional Court press release of 18 March 2026 recording the EMA decision; dismech, PMID:37115359 |
| ACE inhibitors and beta blockers | Standard cardiac care | dismech, PMID:22463839 and PMID:19167641 |

The datasets in that table are third-party compilations that cite the agency documents and company announcements they were read from. They were used because the agencies' own sites were unreachable from this machine. Each is dated December 2026.

## Known soft spots

- Protein masses and lengths could not be re-read from UniProt. They are stable textbook values, but they were not verified against a primary record on this run.
- The share of boys eligible for each exon-skipping drug is widely cited but was not re-derived from a mutation database here.
- "Roughly 20–30 N per cm²" for specific force spans a real range in the literature; it is quoted as a range for that reason.
- The modelled dystrophin levels for the three unapproved approaches are assumptions. The panel says so for the two next-generation approaches; for stop-codon readthrough only this page does.
