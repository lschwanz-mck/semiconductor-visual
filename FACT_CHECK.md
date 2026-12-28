# Fact check

Checked 27 December 2026. This covers the numbers and the claims most likely to be wrong. Widely taught basics (for example, that a chipset routes data) were reviewed but are not listed.

**Limit of this check:** the environment it ran in could reach GitHub-hosted references only. ASML, IBM, NIST, Wikipedia and similar sites were blocked. JEDEC [1] is the industry standard itself. Sources [2] to [6] are open course notes and technical references, not peer-reviewed.

## Corrected

| Was | Now | Why |
| --- | --- | --- |
| The quartz crucible holds the melt "without contaminating it" | It slowly dissolves and adds a trace of oxygen | Crystals grown this way contain about 5×10¹⁷ oxygen atoms per cm³ [2] |
| DRAM is rewritten about every 64 ms | Every 32 to 64 ms | DDR4 uses 64 ms; DDR5 uses 32 ms [1] |
| One deep hole is drilled through all flash layers | Holes are etched, often in two or three stages | Makers stack two or three separately etched decks [6] |
| Features down to about 13 nm | 13 nm, or 8 nm on the newest machines | High-NA machines are rated at 8 nm [3] |
| Fins grip the channel on three sides | Adds that the newest chips surround it | Gate-all-around is in production at the 2 nm generation [3] |
| Exposed resist washes away | Only in the common "positive" type | The source describes the positive type only [3]; that negative resist does the opposite is general knowledge |
| Silicon is held molten "for days" | A day or more | About 2 mm per minute [2] over a 2 m crystal is roughly 17 hours of pulling, plus melting and cooling |
| A silicon solar cell tops out near 29% | The best cells reach about 27% | Replaced a theoretical limit I could not source with a measured record, 26.7% in 2017 [2] |
| Freed electrons "drift" to the junction | They wander | In the base they move by diffusion. "Drift" means something else in physics |
| Exactly one transistor in a NOT gate is on | Once settled | Both conduct briefly during switching |
| Doping makes the crystal "start to conduct" | Conduct far better | Pure silicon conducts slightly |
| The depletion zone has no free charge | Almost none | It is a very good approximation, not exactly zero |
| 350,000 atoms across a hair | About 300,000 | 70 µm [3] ÷ 0.22 nm ≈ 320,000 |

Two claims were also softened because they could not be confirmed: diamond grit in wafer saws (now "hard grit"), and a dicing blade "thinner than a hair" (now "about as thin as").

## Confirmed

| Claim | Source |
| --- | --- |
| Silicon: 1.12 eV gap, 0.543 nm cell, 0.045 eV for phosphorus and boron | [2] |
| Silicon melts at 1,414 °C; grown from a seed in a quartz crucible under argon | [2] |
| Purity beyond nine nines; carbon removes the oxygen, distillation purifies | [4] (gives up to eleven nines) |
| Wafers: 300 mm wide, 775 µm thick, hundreds cut at once, notch marks direction | [2] [4] |
| Extreme ultraviolet: 13.5 nm, tin droplets up to 50,000 times a second, mirrors, vacuum, 4× mask | [3] [4] |
| Fluorine plasma etching; ions give vertical walls | [2] |
| More than ten copper layers, thin at the bottom and thick on top; 15 to 19 on recent chips | [4] [5] |
| Copper: barrier layer, electroplating, polish back | [3] |
| Around a thousand steps over about three months; more than 60 printing rounds on advanced chips | [7] |
| A hair is roughly 70,000 nm wide | [3] |
| Hafnium oxide gate insulators since 2007 | [3] |
| Printing rooms use yellow light because white light can expose resist | [4] |
| Extreme ultraviolet carries about 92 eV per photon | [3] |
| Resist is stripped with oxygen plasma; hard masks withstand etching better than resist | [2] [4] |
| The gate shields the channel, so source and drain line up with it | [2] [3] |
| Implanted atoms are activated by heating to about 1,000 °C for seconds | [2] |
| Chips are tested on the wafer, then cut apart, then packaged | [4] |
| Copper arrived in 1997 and is hard to etch because it does not form a gas easily | [2] |
| Moving data can cost more energy than arithmetic: 5 pJ for a small on-chip read, 0.1 pJ for an add | [8] |
| Flash keeps data for about ten years | [3] |
| Red LEDs use a different crystal; white is blue plus phosphor | [2] |
| Processor regulators: 12 V to about 1 V at over 100 A; output = input × share of time on | [5] |
| Silicon carbide and gallium nitride withstand about ten times silicon's field | [2] |
| DNA is 2 nm wide; E. coli is 2 to 4 µm long | OpenStax Biology; [9] |

## Worked out

| Claim | Arithmetic |
| --- | --- |
| About four silicon atoms in a row span a nanometre | 1 nm ÷ 0.235 nm, the distance between bonded atoms in a 0.543 nm cell |
| One phosphorus per million atoms gives several million times more free electrons | 5×10²² × 10⁻⁶ = 5×10¹⁶ per cm³, against 9.65×10⁹ in pure silicon [2] |
| Copper has about 40% less resistance than aluminium | 1.68 against 2.65 µΩ·cm is 37% less, for the pure metals |
| The speck in steps 3 to 7 is about 150 nm across, 2 million times narrower than the wafer | Five fins at 30 nm spacing (a 7 nm chip [3]) = 150 nm; 300 mm ÷ 150 nm = 2 million |
| Many kilometres of wire in a chip | One fully used layer, 1 cm² at 40 nm spacing, holds 2.5 km |
| Tens of thousands of electrons in a DRAM cell | 10 fF [5] × 0.5 to 1 V ≈ 30,000 to 60,000 |
| Bare silicon reflects over 30% | Refractive index about 3.9 gives (2.9 ÷ 4.9)² ≈ 35% |

## Not confirmed here

These match common teaching but had no reachable source. Check them before relying on the exact figure.

- Tin-silver solder melts near 220 °C.
- Flash is programmed at about 20 V.
- Zirconium and hafnium oxides in DRAM capacitors.
- A silicon nitride coating cuts reflection to a few percent.
- A finished crystal is about 2 m long.
- Developer is usually alkaline. [2] names one, TMAH, which is a strong base.
- Fluorine etching glass, and carbon being added to the insulator between wires.

## Simplified in steps 2 to 7

Steps 3 to 6 follow one small patch of silicon. To keep the story clear, the model leaves things out:

- The mask is tiny next to the wafer. In reality it is four times larger than the pattern it makes.
- The light is shown covering the whole patch at once. Real machines scan it across.
- Printing also involves baking the film before and after exposure.
- The narrowest fins are made by printing more than once per layer, not from a single stencil.
- In recent chips the ends of each fin are often regrown with the added atoms already inside, and the first gate is a placeholder that is swapped for metal later.
- Real chips need boron-doped (p-type) ends too. Resist covers one kind while the other is treated.
- Channels and holes in the wiring are cut in separate rounds, each with its own stencil.
- Step 7 draws four wiring layers. Real chips have 10 to 20, and the top ones are far thicker than shown.
- The wafer is drawn with about 90 large chips. Real wafers usually hold hundreds of smaller ones.
- Solder bumps are added to the whole wafer before it is cut. Here they first appear when the chip is turned over.

## "Learn more" topics

These explain textbook ideas in everyday terms, so they simplify. The main shortcuts:

- The tap, bucket and desk comparisons show what a part does, not how the physics works.
- Holes are described as gaps that electrons hop into. Physicists treat them as particles in their own right.
- "Power is volts multiplied by amps" is exact for steady current, which is the case described.

## Sources

1. JEDEC [DDR5 (JESD79-5)](https://raw.githubusercontent.com/RAMGuide/TheRamGuide-WIP-/main/DDR5%20Spec%20JESD79-5.pdf), section 4.13.4, and [DDR4 (JESD79-4C)](https://raw.githubusercontent.com/RAMGuide/TheRamGuide-WIP-/main/DDR4%20Spec%20JESD79-4C.pdf), section 4.9.2
2. [Semiconductor Physics course](https://github.com/dmccreary/semiconductor-physics-course), chapters 17 to 21 and glossary
3. [Transistor Odyssey](https://github.com/Normansrule/transistor-odyssey), process manuals and chapter 7
4. [Semiconductor Manufacturing Introduction](https://github.com/chenwei810/Semiconductor_Manufacturing_Introduction)
5. [Electronics and Computing](https://github.com/The-Studio-of-Sadiq/Electronics-and-Computing), chapters 18, 30 and 34
6. [SSD research: technology roadmap](https://github.com/AlvinYangZF/ssd-research/blob/main/reports/en/05-technology-roadmap-2025-2030.md)
7. [AI supply chain primer](https://github.com/YichengYang-Ethan/YichengYang-Ethan.github.io/blob/main/ai-supply-chain-primer-01.html)
8. M. Horowitz, ISSCC 2014, quoted in [Dally, Hot Chips 2023](https://github.com/bojieli/ai-infra-book/blob/main/references/text/dally-hotchips2023.txt)
9. [Systems Biology notebook, chapter 7](https://github.com/SBRG/masspy/blob/main/docs/education/sb2/chapters/sb2_chapter7.ipynb)
