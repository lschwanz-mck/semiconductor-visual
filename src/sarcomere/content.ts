/** Text and data for the sarcomere guide. Sources are listed in SARCOMERE_SOURCES.md. */

export type Lens = 'what' | 'numbers' | 'duchenne';

export interface Part {
  id: string;
  name: string;
  /** Real size, never the drawn one. */
  size: string;
  what: string;
  numbers: string;
  duchenne: string;
  /** Set when the part is on screen only in some scenarios, with the reason to show the reader. */
  only?: string;
}

export interface Step {
  name: string;
  headline: string;
  text: string;
  numbers: string;
  duchenne: string;
  /** Colours worth looking for during this step: [colour, meaning]. */
  key: [string, string][];
  /** Seconds the step takes to play. */
  seconds: number;
}

export interface View {
  id: string;
  name: string;
  title: string;
  /** Width of the view in metres, for the scale ruler. */
  metres: number;
  size: string;
  compare: string;
  /** What is true to scale in this model and what is not. Shown on the card. */
  scale: string;
  intro: { headline: string; text: string };
  parts: Part[];
  steps: Step[];
  view: [number, number];
}

const CA = '#ffd23f', ATP = '#5ad1c8', ACTIN = '#9fb8d4', HEAD = '#d4553a', TM = '#3fa37c', TN = '#c2408f',
  TITIN = '#8a5cf0', SR = '#79c9a8', TUBE = '#6fa8dc', RYR = '#7d5bbe', SERCA = '#f08a3c', DYS = '#2fbf71',
  MEM = '#cfa868', FUEL = '#5b8c3a', TEAR = '#d4495e', ZD = '#46565f';

export const VIEWS: View[] = [
  {
    id: 'sarcomere',
    name: 'Sarcomere',
    title: 'One sarcomere',
    metres: 2.8e-6,
    size: '2.8 µm',
    compare: 'About three of them end to end would cross a red blood cell',
    scale: 'True to scale along the fibre: every band, filament and repeat is its real length. Across the fibre the model is stretched five times, or a thin filament would be thinner than a hair on screen. The calcium store, the T-tubules and the surface membrane really sit further away, and the mitochondria and the capillary are drawn far smaller than life, so that one view can hold the whole chain from fuel to force.',
    intro: {
      headline: 'The engine every muscle is built from',
      text: 'A sarcomere is the smallest piece of muscle that can shorten. Two sets of filaments slide past each other, pulling the dark Z-discs at the ends toward one another. Your biceps is about 100,000 of them end to end, and billions side by side.',
    },
    parts: [
      {
        id: 'actin', name: 'Thin filament (actin)', size: '8 nm wide, 1.27 µm long',
        what: 'The rope myosin pulls on. About 360 actin beads join into two strands that twist around each other, anchored in the Z-disc at one end and free at the other.',
        numbers: 'Each actin bead is 42 kDa and 5.5 nm across. The beads rise 2.73 nm along the filament and turn about 167°, so the two strands cross every 36 nm.',
        duchenne: 'Normal in Duchenne. The filaments themselves are fine; what fails is the membrane they ultimately pull against.',
      },
      {
        id: 'myosin', name: 'Thick filament (myosin)', size: '15 nm wide, 1.6 µm long',
        what: 'The motor. About 300 myosin molecules pack tail-to-tail into one filament, with their heads pointing out toward the thin filaments on both sides and a bare patch in the middle.',
        numbers: 'Each myosin is 520 kDa: two heavy chains and four light chains. Heads leave the filament in threes, a trio every 14.3 nm, each trio turned 40° from the last, so the pattern repeats every 43 nm.',
        duchenne: 'Normal in Duchenne, and for a while that was the point of attacking it with a drug: a myosin inhibitor can lower the force the fragile membrane has to survive.',
      },
      {
        id: 'head', name: 'Myosin head', size: '16 nm long, about 1–6 pN of force',
        what: 'The part that grips actin, swings, lets go, and resets. One head is attached only a small part of each cycle, so hundreds take turns and the pull stays smooth.',
        numbers: 'A single head moves the filament about 5–10 nm per stroke and uses one ATP each time. One sarcomere of 2.8 µm shortening to 2.4 µm needs roughly thirty strokes per head.',
        duchenne: 'Unchanged. The force it makes is what tears an unprotected membrane, which is why lowering force was tried as a treatment.',
      },
      {
        id: 'tropomyosin', name: 'Tropomyosin', size: '40 nm long, 2 × 33 kDa',
        what: 'A long thread lying in the groove of the thin filament. At rest it sits over the places myosin would grab, so nothing can happen.',
        numbers: 'One tropomyosin covers seven actins. When calcium arrives it rolls about 25° around the filament and uncovers them; a single uncovering switches on a whole run of seven.',
        duchenne: 'Normal in Duchenne, and that matters: the switch works, so the muscle contracts at full strength onto a membrane that cannot take it.',
      },
      {
        id: 'troponin', name: 'Troponin', size: 'One complex every 38.5 nm',
        what: 'The calcium switch. Three proteins together: troponin C catches calcium, troponin I holds the brake on, troponin T grips tropomyosin.',
        numbers: 'Troponin C is 18 kDa, troponin I 24 kDa, troponin T 31 kDa. Two regulatory sites on troponin C catch calcium as it rises from about 100 nM at rest toward 10 µM.',
        duchenne: 'Normal, but troponin leaking into blood is one of the signs used to follow muscle damage.',
      },
      {
        id: 'nebulin', name: 'Nebulin', size: '600–900 kDa, about 1 µm long',
        what: 'A ruler. It runs along the thin filament and sets how long it is allowed to grow, which keeps every sarcomere in a muscle matched.',
        numbers: 'One of the longest proteins known, with around 185 repeats, each matched to one actin bead.',
        duchenne: 'Normal in Duchenne. Mutations in nebulin cause a different disease, nemaline myopathy.',
      },
      {
        id: 'titin', name: 'Titin', size: '3.0–3.7 MDa, spans about 1 µm',
        what: 'The spring. One molecule reaches all the way from the Z-disc to the middle of the sarcomere. It pulls a stretched sarcomere back and stops it from being pulled apart.',
        numbers: 'The largest protein in the body: up to 35,000 amino acids from one gene. Six titins run along each half of a thick filament.',
        duchenne: 'Normal, but useful: broken-off pieces of titin appear in urine and track how fast muscle is being destroyed, including after gene therapy.',
      },
      {
        id: 'zdisc', name: 'Z-disc', size: '50–100 nm wide',
        what: 'The wall at each end, and the place force leaves the sarcomere. α-actinin crosslinks the thin filaments of neighbouring sarcomeres into one continuous chain.',
        numbers: 'α-actinin-2 is a 35 nm antiparallel pair of 103 kDa proteins. Desmin filaments tie neighbouring Z-discs together and to the membrane.',
        duchenne: 'The chain holds, but the sideways path from the Z-disc out to the membrane is the one that fails.',
      },
      {
        id: 'mline', name: 'M-line', size: 'Myomesin, 185 kDa',
        what: 'The middle. Crosslinks hold the thick filaments in their hexagonal pattern so they pull evenly rather than buckling.',
        numbers: 'Thick filaments sit 42 nm apart, each ringed by six thin filaments: two thin for every thick.',
        duchenne: 'Normal in Duchenne. The filaments keep their lattice; it is the path out of the cell that gives way.',
      },
      {
        id: 'mybpc', name: 'Myosin-binding protein C', size: '~130 kDa, 7–9 stripes 43 nm apart',
        what: 'A brake and a tuner. It binds both the thick filament and actin, holding some heads back so they are released gradually rather than all at once.',
        numbers: 'The stripes sit in the middle third of each half of the thick filament, 43 nm apart, matching the myosin repeat.',
        duchenne: 'Normal in Duchenne; mutations in the heart form cause hypertrophic cardiomyopathy.',
      },
      {
        id: 'ttubule', name: 'T-tubule', size: '20–40 nm across',
        what: 'A finger of the surface membrane that dives into the fibre, so an electrical signal reaches the middle of a cell too thick for the surface alone to serve.',
        numbers: 'Two per sarcomere, at the junctions between the A and I bands. Each is flanked by two calcium stores, making a triad.',
        duchenne: 'T-tubules become disordered in dystrophic muscle, which slows the calcium signal.',
      },
      {
        id: 'dhpr', name: 'Voltage sensor (CaV1.1)', size: '~430 kDa complex',
        what: 'The trigger in the T-tubule wall. It feels the voltage change of a nerve signal and pushes directly on the calcium gate opposite it.',
        numbers: 'In skeletal muscle the push is mechanical, not chemical, which is why the response takes only a couple of milliseconds.',
        duchenne: 'Not the primary problem, but the whole triad is disturbed in dystrophic fibres.',
      },
      {
        id: 'ryr', name: 'Calcium gate (RyR1)', size: '2.2 MDa, a 27 nm square foot',
        what: 'The biggest ion channel known. It opens for a few milliseconds and lets stored calcium flood into the sarcomere.',
        numbers: 'Four 565 kDa proteins make one gate. Calcium goes from about 100 nM to around 10 µM in a few milliseconds, which is roughly a hundredfold rise.',
        duchenne: 'In dystrophic muscle these gates leak between contractions, adding to the calcium that drives damage.',
      },
      {
        id: 'sr', name: 'Sarcoplasmic reticulum', size: 'Wraps every myofibril',
        what: 'The calcium store. It holds calcium away from the filaments, dumps it on command, and pumps it back.',
        numbers: 'Calcium inside the store reaches about 1 mM, ten thousand times the resting level in the sarcomere.',
        duchenne: 'Calcium handling is disturbed throughout: more leak in, slower clearance back.',
      },
      {
        id: 'calsequestrin', name: 'Calsequestrin', size: '45 kDa',
        what: 'A sponge inside the store. It holds calcium loosely so a large amount can be kept ready without filling the store with free calcium.',
        numbers: 'Each molecule binds roughly 40–50 calcium ions.',
        duchenne: 'Levels change in dystrophic muscle as the whole store is remodelled.',
      },
      {
        id: 'serca', name: 'Calcium pump (SERCA)', size: '110 kDa',
        what: 'The reset. It pumps calcium back into the store against a steep gradient, which is what makes a muscle relax.',
        numbers: 'Two calcium ions per ATP. Pumping calcium back can take about a third of the energy a contraction costs.',
        duchenne: 'Clearing calcium is slower in dystrophic muscle, so the resting level stays high. Raising pump activity is one experimental approach.',
      },
      {
        id: 'membrane', name: 'Sarcolemma', size: 'About 5 nm thick',
        what: 'The skin of the muscle fibre. It carries the electrical signal and has to survive the pull of every contraction.',
        numbers: 'A fibre is 20–100 µm thick and can run the whole length of a muscle, so this membrane covers an enormous area.',
        duchenne: 'This is where Duchenne happens: without dystrophin the membrane tears during contraction, calcium floods in, and enzymes leak out.',
      },
      {
        id: 'dystrophin', name: 'Dystrophin', size: '427 kDa, about 125 nm long',
        what: 'A shock absorber. It ties the filaments to the membrane, spreading each pull sideways across a wide patch instead of letting it concentrate.',
        numbers: 'Its gene is the largest in the body: 2.4 million bases and 79 exons, taking about 16 hours to transcribe once.',
        duchenne: 'Absent. Everything else in Duchenne follows from that.',
      },
      {
        id: 'dgc', name: 'Dystrophin–glycoprotein complex', size: 'Seven proteins spanning the membrane',
        what: 'The bolt through the wall. β-dystroglycan holds dystrophin inside, α-dystroglycan holds the matrix outside, and the sarcoglycans brace the joint.',
        numbers: 'α-dystroglycan is 156 kDa and heavily sugared; β-dystroglycan is 43 kDa. Syntrophin parks nNOS here, which widens blood vessels during exercise.',
        duchenne: 'Without dystrophin the whole complex falls away from the membrane. Losing nNOS also means working muscle cannot open its own blood supply.',
      },
      {
        id: 'basal', name: 'Basal lamina', size: 'Laminin-211, ~800 kDa',
        what: 'The mat the fibre is glued to, and the outer anchor for every pull that leaves the cell sideways.',
        numbers: 'Laminin-211 is three chains in a cross. Mutations in its α2 chain cause a congenital muscular dystrophy of their own.',
        duchenne: 'Intact, but no longer firmly attached to the fibre inside.',
      },
      {
        id: 'mito', name: 'Mitochondria', size: '0.5–2 µm long',
        what: 'The power stations, packed between the myofibrils and under the membrane so ATP has a short trip to make.',
        numbers: 'Muscle holds only a few seconds of ATP, so supply must match demand almost exactly, up to a hundredfold above rest.',
        duchenne: 'Damaged early. Calcium overload swells mitochondria and they make less ATP and more reactive oxygen.',
      },
      {
        id: 'capillary', name: 'Capillary', size: '5–10 µm across',
        what: 'Delivery. Oxygen and fuel arrive here and diffuse the last few micrometres into the fibre.',
        numbers: 'Each fibre is served by several capillaries, and blood flow through them rises many times over during exercise.',
        duchenne: 'Blood flow fails to rise properly during exercise because nNOS is lost from the membrane, so working muscle is left short of oxygen.',
      },
      {
        id: 'glut4', name: 'Glucose gate (GLUT4)', size: '~55 kDa',
        what: 'The door for fuel. Contraction and insulin both bring these gates up to the surface so glucose can come in.',
        numbers: 'Muscle stores glucose as glycogen, enough for roughly an hour of hard work.',
        duchenne: 'Fuel handling shifts as muscle is replaced, and steroid treatment adds its own effects on glucose.',
      },
      {
        id: 'scar', name: 'Scar and fat', size: 'Grows over years', only: 'Shown when Duchenne is switched on.',
        what: 'What replaces muscle that cannot be rebuilt: collagen scar and fat cells. It is the reason strength keeps falling even between bouts of damage.',
        numbers: 'Healthy muscle is about 5% connective tissue and 3% fat; in Duchenne this climbs steadily and MRI tracks it as fat fraction.',
        duchenne: 'The end state of the cycle. Treatments that only protect the membrane cannot undo it, which is why starting early matters so much.',
      },
    ],
    steps: [
      {
        name: 'Rest', headline: 'Loaded and waiting', seconds: 2.4,
        text: 'Calcium is locked in the store. Tropomyosin lies over the places myosin would grab, so the heads, already cocked, have nothing to hold. Titin keeps the filaments centred.',
        numbers: 'Calcium in the sarcomere is about 100 nM, around ten thousand times lower than inside the store. Sarcomere length here is 2.8 µm: A band 1.6 µm, each I band 0.6 µm.',
        duchenne: 'At rest a dystrophic fibre already sits with more calcium inside it than a healthy one, so damage is running slowly even before the muscle is used.',
        key: [[CA, 'Calcium'], [TM, 'Tropomyosin, covering'], [TITIN, 'Titin']],
      },
      {
        name: 'Fuel', headline: 'Fuel and oxygen arrive', seconds: 3.6,
        text: 'Glucose and fatty acids come out of the capillary and through the gates in the membrane; oxygen diffuses straight in. Mitochondria turn them into ATP, and each myosin head uses one ATP to cock itself ready.',
        numbers: 'Muscle holds only a few seconds of ATP, backed by a larger store of creatine phosphate. Demand can rise a hundredfold within a second of starting work.',
        duchenne: 'Mitochondria in dystrophic fibres are swollen and make less ATP, and blood flow does not open up as it should, so the supply line is weak before the work even starts.',
        key: [[FUEL, 'Glucose'], [ATP, 'ATP'], ['#b5793c', 'Mitochondria']],
      },
      {
        name: 'Signal', headline: 'The nerve signal dives inside', seconds: 3.0,
        text: 'A nerve fires and a wave of voltage sweeps along the membrane. Where the T-tubules dive inward it travels to the middle of the fibre, so the whole cell is told at once.',
        numbers: 'The wave travels a few metres per second and reaches the deepest filaments in about two milliseconds.',
        duchenne: 'The signal still arrives, but disordered T-tubules make it less tidy, and the membrane carrying it is the part most at risk.',
        key: [[TUBE, 'T-tubule'], ['#b58adf', 'Voltage sensor'], [MEM, 'Membrane']],
      },
      {
        name: 'Calcium', headline: 'The store opens', seconds: 3.0,
        text: 'The voltage sensor pushes directly on the calcium gate opposite it. The gate opens and calcium floods out of the store into the space around the filaments.',
        numbers: 'Calcium rises about a hundredfold, from roughly 100 nM to near 10 µM, in a few milliseconds.',
        duchenne: 'In dystrophic muscle these gates also leak between contractions, and calcium is cleared more slowly afterwards, so the baseline creeps up.',
        key: [[RYR, 'Calcium gate'], [CA, 'Calcium'], [SR, 'Store']],
      },
      {
        name: 'Switch on', headline: 'Calcium throws the switch', seconds: 2.6,
        text: 'Calcium binds troponin C. Troponin lets go of its grip, tropomyosin rolls aside, and a run of seven binding sites opens on every thin filament.',
        numbers: 'The roll is about 25° around the filament. One switch opens seven sites, so the muscle turns on steeply rather than gradually.',
        duchenne: 'This step works normally, which is why Duchenne muscle can still contract hard. That is also the trouble: the contraction is what does the damage.',
        key: [[TN, 'Troponin'], [TM, 'Tropomyosin, rolled aside'], [ACTIN, 'Binding sites open']],
      },
      {
        name: 'Pull', headline: 'The filaments slide', seconds: 5.0,
        text: 'Heads grab, swing, let go and reset, hundreds of them out of step with each other. The thin filaments are drawn inward and the Z-discs come together. The filaments themselves never shorten.',
        numbers: 'Each stroke is 5–10 nm and about 1–6 pN. The A band stays 1.6 µm throughout; the I bands and the central H zone are what shrink.',
        duchenne: 'The pull is normal. What is different is where it ends up: with no dystrophin, the force concentrates on small patches of membrane instead of spreading out.',
        key: [[HEAD, 'Myosin heads'], [ACTIN, 'Thin filaments'], [ZD, 'Z-discs closing']],
      },
      {
        name: 'Force out', headline: 'Force leaves the cell', seconds: 4.4,
        text: 'Pull reaches the Z-disc, then takes two paths: lengthwise to the next sarcomere and on to the tendon, and sideways through dystrophin and its complex into the matrix the fibre is glued to.',
        numbers: 'Muscle makes roughly 20–30 newtons per square centimetre of cross-section. The sideways path carries a substantial share, which is why losing it is so damaging.',
        duchenne: 'Without dystrophin the sideways path is missing. Membrane tears, calcium pours in, creatine kinase pours out, and the fibre starts down the road to necrosis. Lengthening contractions, like walking downstairs, do the most harm.',
        key: [[DYS, 'Dystrophin'], [TEAR, 'Tearing'], [MEM, 'Membrane']],
      },
      {
        name: 'Relax', headline: 'Pumping calcium back', seconds: 4.0,
        text: 'The nerve stops, the gates shut, and the pumps work the calcium back into the store. Tropomyosin covers the sites again, the heads let go, and titin pulls the sarcomere back out to length.',
        numbers: 'Two calcium ions per ATP. Clearing calcium takes about a third of the energy of a contraction, which is why relaxing is not free.',
        duchenne: 'Clearance is slower and the store leaks, so calcium does not come all the way down. The enzymes that calcium switches on stay active between contractions.',
        key: [[SERCA, 'Calcium pumps'], [CA, 'Calcium returning'], [TITIN, 'Titin recoil']],
      },
    ],
    view: [28, 20],
  },
  {
    id: 'bridge',
    name: 'Cross-bridge',
    title: 'One myosin head on actin',
    metres: 1.2e-7,
    size: '120 nm',
    compare: 'A thousandth of the width of a hair',
    scale: 'Close to true shape in every direction, at 4 nm per unit: the head, its lever and the two filaments are all at their real sizes. Two liberties: the filaments are set about 5 nm further apart than in resting muscle so the heads can be seen, and the neck and tail are drawn as the short stretch between filament and head rather than their full 60 nm, most of which lies along the thick filament.',
    intro: {
      headline: 'The stroke itself, one head at a time',
      text: 'Shortening is the sum of billions of tiny grabs. One head attaches, swings about 5–10 nm, lets go and resets, burning one ATP each turn. Here the model is at true shape in every direction.',
    },
    parts: [
      {
        id: 'motor', name: 'Motor domain', size: 'About 16 nm long',
        what: 'The gripping end. A cleft between its two lobes closes when the head binds actin firmly, and that closing is what starts the stroke.',
        numbers: 'A head is attached for only a small fraction of each cycle during fast shortening, so most heads are free at any moment and the filaments never lose their grip.',
        duchenne: 'Normal in Duchenne. A drug that slows this motor slightly was tested as a way to spare fragile fibres.',
      },
      {
        id: 'pocket', name: 'ATP pocket', size: 'Binds one ATP',
        what: 'The fuel socket. ATP binding makes the head let go of actin; splitting ATP cocks it; losing the leftover phosphate fires the stroke.',
        numbers: 'One ATP per stroke. A working muscle can turn over its entire ATP pool several times a second.',
        duchenne: 'Unchanged, but the ATP supply feeding it is poorer.',
      },
      {
        id: 'lever', name: 'Lever arm', size: 'About 8.8 nm',
        what: 'The amplifier. A small change at the ATP pocket is turned into a swing of several nanometres at the far end, which is the stroke.',
        numbers: 'The swing moves the filament 5–10 nm. Making the lever longer in the laboratory makes the stroke longer, which is how its role was proved.',
        duchenne: 'Normal in Duchenne. Shortening the swing with a drug was the idea behind fast myosin inhibition.',
      },
      {
        id: 'chains', name: 'Light chains', size: '2 per head, ~20 kDa each',
        what: 'A splint. Two light chains wrap the lever arm and stiffen it, so the swing moves the filament instead of bending.',
        numbers: 'One essential and one regulatory light chain per head; in smooth and cardiac muscle the regulatory one is a control point.',
        duchenne: 'Normal in Duchenne; the light chains are a control point in heart and smooth muscle rather than in dystrophy.',
      },
      {
        id: 'tail', name: 'Neck and tail (S2)', size: 'About 60 nm of coiled coil',
        what: 'The tether. It lets the head reach out to a thin filament that is not quite in line, and pulls back on the thick filament when the head swings.',
        numbers: 'Two helices wound around each other. The tails of around 300 myosins pack together to make the thick filament backbone.',
        duchenne: 'Normal in Duchenne, and the reason force from one filament is shared across many heads.',
      },
      {
        id: 'actin', name: 'Actin filament', size: '8 nm wide',
        what: 'The track. Every actin bead offers the same grip, and the two strands twist so there is always a bead facing any nearby head.',
        numbers: 'Beads rise 2.73 nm and turn about 167° each, giving a crossover every 36 nm.',
        duchenne: 'Normal in Duchenne. The filaments themselves are fine; what fails is the membrane they ultimately pull against.',
      },
      {
        id: 'tropomyosin', name: 'Tropomyosin', size: '40 nm long',
        what: 'The cover. In the off state it sits over the grip; calcium moves it aside, and a bound head pushes it further still, so one attachment makes the next one easier.',
        numbers: 'Covers seven actins at a time, and the cover is shared along the filament rather than per site.',
        duchenne: 'Normal in Duchenne, and that matters: the switch works, so the muscle contracts at full strength onto a membrane that cannot take it.',
      },
      {
        id: 'troponin', name: 'Troponin complex', size: 'Every 38.5 nm',
        what: 'The switch that holds tropomyosin in place: troponin C for calcium, troponin I for the brake, troponin T to grip tropomyosin.',
        numbers: 'Two regulatory calcium sites per troponin C, filled as calcium rises toward 10 µM.',
        duchenne: 'Normal, though fast-fibre troponin in the blood is used as a damage marker.',
      },
      {
        id: 'myosin', name: 'Thick filament backbone', size: '15 nm wide',
        what: 'The frame the heads push against. Tails pack in a staggered pattern that sets where every head can be.',
        numbers: 'Heads come out in trios every 14.3 nm, turning 40° each time, so the pattern repeats every 43 nm.',
        duchenne: 'Normal in Duchenne, and the frame a myosin inhibitor works against rather than on.',
      },
      {
        id: 'drug', name: 'Myosin inhibitor', size: 'A small molecule',
        only: 'Shown when Duchenne is on and fast myosin inhibition is chosen in the scenario panel.',
        what: 'A drug that sits on the motor domain and makes a share of heads stay in a weak, non-pulling state, lowering force a little.',
        numbers: 'In dystrophic mice, cutting force by less than 15% was enough to protect muscle from damage without taking away useful strength.',
        duchenne: 'Tested in Becker and Duchenne as sevasemten. Its Phase 3 in Becker missed its main goals in November 2026 and the drug was stopped, but the idea — lower the load the fragile membrane must survive — is still live.',
      },
    ],
    steps: [
      {
        name: 'Attached', headline: 'Holding on', seconds: 2.0,
        text: 'The head is bound to actin with nothing in its ATP pocket, holding whatever position the last stroke reached. This is the grip that makes a dead muscle stiff.',
        numbers: 'The strongest-bound state, and brief in working muscle: ATP arrives within milliseconds.',
        duchenne: 'The same in Duchenne. Every step of this cycle is normal; the disease is in what happens to the membrane at the end of the pull.',
        key: [[HEAD, 'Head, bound'], [ACTIN, 'Actin']],
      },
      {
        name: 'Let go', headline: 'ATP opens the grip', seconds: 2.0,
        text: 'ATP drops into the pocket. The head releases actin almost at once — the only step in the cycle that needs fresh fuel just to let go.',
        numbers: 'Without ATP the head cannot release. That is rigor mortis, and the reason it eventually passes is that the proteins themselves break down.',
        duchenne: 'Normal, but a fibre short of ATP releases less readily, which adds to its stiffness.',
        key: [[ATP, 'ATP'], [HEAD, 'Head, free']],
      },
      {
        name: 'Cock', headline: 'Splitting ATP cocks the head', seconds: 2.4,
        text: 'The head splits ATP into ADP and phosphate and keeps both. The energy goes into rotating the lever arm back into a cocked position, like drawing a bow.',
        numbers: 'The cocked head stores most of the energy of one ATP, around 20 kJ per mole under cell conditions.',
        duchenne: 'The same in Duchenne, though a fibre whose mitochondria are damaged has less ATP to spend on cocking heads.',
        key: [[ATP, 'ADP and phosphate, held'], [HEAD, 'Head, cocked']],
      },
      {
        name: 'Bind', headline: 'A weak touch becomes a firm grip', seconds: 2.2,
        text: 'If calcium has moved tropomyosin aside, the cocked head touches actin weakly, then locks on. Phosphate leaves, and that is the trigger.',
        numbers: 'Binding is a search: the head reaches out on its tether until a bead is in the right place, which is why the two filaments are offset by only about 20 nm.',
        duchenne: 'The same in Duchenne. A myosin inhibitor works here, holding a share of heads in this weak state so they never pull.',
        key: [[TM, 'Tropomyosin aside'], [HEAD, 'Head binding'], [ACTIN, 'Actin']],
      },
      {
        name: 'Stroke', headline: 'The swing', seconds: 2.6,
        text: 'The lever arm swings and drags the thin filament a few nanometres. ADP leaves, the head sits firm again, and the cycle can start over.',
        numbers: 'About 5–10 nm per stroke, 1–6 pN per head. With a drug bound, a share of heads skip the stroke, so the muscle pulls a little less hard.',
        duchenne: 'The stroke is normal in Duchenne, and in a fibre without dystrophin it is also the thing doing the damage.',
        key: [[HEAD, 'Stroke'], [ACTIN, 'Filament moves'], ['#1f55f5', 'Drug, when on']],
      },
    ],
    view: [14, 10],
  },
  {
    id: 'membrane',
    name: 'Membrane',
    title: 'Where Duchenne happens',
    metres: 2.6e-7,
    size: '260 nm',
    compare: 'About the size of a large virus',
    scale: 'Proteins are close to true shape, at 10 nm per unit: the membrane is 5 nm thick, an actin bead 5.5 nm, the virus shell 25 nm. Dystrophin is drawn at about three quarters of its 125 nm so that both of its ends fit in the view, and the nucleus, the immune cell and the scar are far larger in life and are drawn as insets.',
    intro: {
      headline: 'One missing protein, and the chain that follows',
      text: 'Dystrophin ties the filaments inside the fibre to the matrix outside. Without it, each contraction tears the membrane a little. This view holds the damage chain and the places where every current drug acts.',
    },
    parts: [
      {
        id: 'dystrophin', name: 'Dystrophin', size: '427 kDa, about 125 nm long',
        what: 'A rod of 24 spring-like repeats with a hand at each end: one grips actin inside, the other holds β-dystroglycan in the membrane. It takes the force out sideways and absorbs it.',
        numbers: 'Its gene has 79 exons across 2.4 million bases. Most Duchenne mutations are deletions that break the reading frame; the same gene with an in-frame deletion gives the milder Becker form, which is the clue every exon-skipping drug is built on.',
        duchenne: 'Missing. Measured dystrophin in untreated Duchenne muscle is under about 1% of normal.',
      },
      {
        id: 'actin', name: 'Costameric actin', size: '8 nm wide',
        what: 'The filament dystrophin holds, which runs back to the nearest Z-disc. This is the inside end of the sideways force path.',
        numbers: 'Dystrophin binds along roughly 20 actin beads rather than at a single point, which spreads the load.',
        duchenne: 'Present, but no longer connected to anything outside the cell.',
      },
      {
        id: 'dystroglycan', name: 'Dystroglycan', size: 'α 156 kDa, β 43 kDa',
        what: 'The bolt through the membrane. β-dystroglycan holds dystrophin inside; α-dystroglycan, coated in sugars, holds laminin outside.',
        numbers: 'The sugar coat does the binding; several other muscular dystrophies are caused by faults in the enzymes that add it.',
        duchenne: 'Left without its inside partner, the whole complex drops away from the membrane.',
      },
      {
        id: 'sarcoglycan', name: 'Sarcoglycans', size: 'Four proteins, 35–50 kDa',
        what: 'A brace around the bolt, holding the complex together while the membrane deforms.',
        numbers: 'Mutations in single sarcoglycans cause limb-girdle muscular dystrophies with a Duchenne-like picture.',
        duchenne: 'Lost from the membrane along with everything else in the complex.',
      },
      {
        id: 'syntrophin', name: 'Syntrophin', size: '~58 kDa',
        what: 'An adaptor on the inside face. It parks signalling proteins where the force is, most importantly nNOS.',
        numbers: 'Several syntrophins bind along dystrophin\'s tail region.',
        duchenne: 'Lost with dystrophin, taking nNOS with it.',
      },
      {
        id: 'nnos', name: 'nNOS', size: '160 kDa',
        what: 'Makes nitric oxide during exercise, which opens the small vessels feeding the working fibre.',
        numbers: 'Without it, blood flow does not rise as it should, so exercising dystrophic muscle is short of oxygen on top of everything else.',
        duchenne: 'Mislocated. Restoring it needs a dystrophin that keeps the part of the rod it binds to, which not every short replacement does.',
      },
      {
        id: 'laminin', name: 'Laminin-211', size: '~800 kDa',
        what: 'The outside anchor, part of the mat around every fibre. Force that leaves sideways ends up here, and from here in the tissue around the muscle.',
        numbers: 'Three chains in a cross shape, joined into a sheet with collagen IV and nidogen.',
        duchenne: 'Intact, but no longer firmly held to the fibre.',
      },
      {
        id: 'membrane', name: 'Sarcolemma', size: 'About 5 nm thick',
        what: 'The membrane itself: a lipid bilayer that behaves like a fluid and must not be allowed to tear.',
        numbers: 'Small tears are normal and are patched within seconds; it is the rate of tearing that matters.',
        duchenne: 'Tears far more often, especially in lengthening contractions. Creatine kinase in the blood, often 10–100 times normal, is the leak made visible.',
      },
      {
        id: 'channel', name: 'Stretch-activated channels', size: 'TRPC family',
        what: 'Channels that open when the membrane is stretched or the store runs low, letting more calcium in.',
        numbers: 'In mice, calcium entry through these channels alone is enough to cause a dystrophy, even with dystrophin present.',
        duchenne: 'A second route for calcium besides the tears themselves, and a target that has been explored but has no approved drug.',
      },
      {
        id: 'nucleus', name: 'Nucleus and the DMD gene', size: '2.4 Mb, 79 exons',
        what: 'Where the message for dystrophin is made. Muscle fibres have many nuclei, each serving the stretch of fibre around it.',
        numbers: 'Transcribing the gene once takes about 16 hours, which limits how fast any treatment acting here can work.',
        duchenne: 'The mutation sits here. Which exons are missing decides which drugs a given boy is eligible for.',
      },
      {
        id: 'message', name: 'Dystrophin message (pre-mRNA)', size: '79 exons spliced together',
        what: 'The draft message. Exons are joined in order; if a deletion leaves the join out of frame, translation stops early and no dystrophin is made.',
        numbers: 'Deletions around exons 45–55 are the most common. Exon 51 skipping suits about 13% of boys, exon 53 about 8%, exon 45 about 8%.',
        duchenne: 'The reading frame is the whole story: out of frame gives Duchenne, in frame gives the milder Becker.',
      },
      {
        id: 'patch', name: 'Exon-skipping oligonucleotide', size: '20–30 bases',
        only: 'Shown at the treating step, when an exon-skipping therapy is chosen.',
        what: 'A short synthetic strand that sticks over one exon in the draft message so the splicing machinery leaves it out, putting the reading frame back together.',
        numbers: 'The dystrophin it makes is shorter but partly working. Measured levels in muscle have been low: about 0.9% of normal for eteplirsen, 1.0% for golodirsen, 5.9% for viltolarsen.',
        duchenne: 'Four of these are approved in the United States under accelerated approval; newer versions carry an antibody to get more of the drug into muscle.',
      },
      {
        id: 'ribosome', name: 'Ribosome', size: 'About 25 nm',
        what: 'Where the message is read and dystrophin is built. A drug that makes the ribosome read through a premature stop signal works here.',
        numbers: 'Dystrophin is 3,685 amino acids, so building one takes minutes.',
        duchenne: 'In boys whose mutation is a premature stop signal — about one in ten — readthrough is the relevant approach.',
      },
      {
        id: 'hdac', name: 'HDAC and the switches on the gene', size: 'Enzymes on chromatin',
        what: 'Enzymes that tighten chromatin and so change which genes a cell uses. In dystrophic muscle their activity pushes repair cells toward making scar and fat instead of muscle.',
        numbers: 'Blocking them is the mechanism of givinostat, approved in 2024 for Duchenne from age six.',
        duchenne: 'Not the cause, but a lever on the response to the cause, and it works whatever the mutation is.',
      },
      {
        id: 'vector', name: 'AAV vector', size: 'About 25 nm across',
        only: 'Shown at the treating step, when a gene transfer therapy is chosen.',
        what: 'A virus shell emptied of its own genes and filled with a shortened dystrophin gene. It is injected into the blood and taken up by muscle everywhere.',
        numbers: 'The shell holds under 5,000 bases, and full dystrophin needs 11,000, so only a cut-down version fits.',
        duchenne: 'One such therapy is approved in the United States; several more are in late trials. The dose is enormous, which is where the safety problems come from.',
      },
      {
        id: 'immune', name: 'Immune cells', size: '10–20 µm',
        only: 'Shown from the damage step onward.',
        what: 'Cells that clear damaged fibres. In Duchenne they are called in again and again, and the long inflammation becomes part of the damage.',
        numbers: 'Steroids act mainly here, and remain the backbone of care decades after they were introduced.',
        duchenne: 'Also the risk in gene therapy: the immune system can react to the vector or to the new protein.',
      },
      {
        id: 'scar', name: 'Scar and fat', size: 'Replaces lost fibres',
        only: 'Shown from the scarring step onward.',
        what: 'What fills in when repair fails: collagen and fat where muscle used to be.',
        numbers: 'Healthy muscle is around 5% connective tissue and 3% fat. The rise is measurable on MRI years before strength collapses.',
        duchenne: 'The part no current drug reverses. Everything in the field is about reaching fibres before this happens.',
      },
    ],
    steps: [
      {
        name: 'Anchored', headline: 'The healthy arrangement', seconds: 2.6,
        text: 'Dystrophin runs from a filament inside the fibre to β-dystroglycan in the membrane, and on through the sugar coat of α-dystroglycan to laminin in the mat outside. Pull is spread over a wide patch.',
        numbers: 'A 125 nm rod of 24 spring-like repeats: long enough to deform and spring back rather than snap.',
        duchenne: 'In Duchenne this whole arrangement is missing, and the membrane is on its own.',
        key: [[DYS, 'Dystrophin'], ['#3f8fd4', 'Dystroglycan'], ['#b8c7a8', 'Laminin']],
      },
      {
        name: 'Missing', headline: 'Without dystrophin the complex falls apart', seconds: 3.0,
        text: 'With no dystrophin to hold it, the complex drops away from the membrane, sarcoglycans and all, and nNOS loses its parking place.',
        numbers: 'Untreated Duchenne muscle has under about 1% of normal dystrophin, and the rest of the complex falls with it.',
        duchenne: 'This is the state every drug on this page is trying to change, directly or indirectly.',
        key: [[DYS, 'Dystrophin, absent'], ['#9d7fd4', 'Sarcoglycans adrift'], ['#f2d06b', 'nNOS lost']],
      },
      {
        name: 'Tearing', headline: 'Contraction tears the membrane', seconds: 3.4,
        text: 'Each pull now lands on small patches of unprotected membrane. Tears open, calcium pours in, and creatine kinase pours out into the blood.',
        numbers: 'Lengthening contractions do the most harm, which is why walking downhill or down stairs is worse than walking up.',
        duchenne: 'Creatine kinase in the blood is typically 10–100 times normal, and is often what first points to the diagnosis.',
        key: [[TEAR, 'Tears'], [CA, 'Calcium entering'], [MEM, 'Membrane']],
      },
      {
        name: 'Damage', headline: 'Calcium starts the destruction', seconds: 3.2,
        text: 'Calcium switches on proteases, overloads mitochondria, and raises reactive oxygen. Fibres die, inflammation is called in, and repair cells are sent in to rebuild.',
        numbers: 'A model of this chain, published as a set of equations, is what the scenario panel on this page follows.',
        duchenne: 'Early on, repair keeps up. The disease is what happens when, year after year, it does not.',
        key: [[CA, 'Calcium'], ['#e6b8c8', 'Immune cells'], ['#b5793c', 'Mitochondria']],
      },
      {
        name: 'Scarring', headline: 'Repair runs out', seconds: 3.4,
        text: 'The cells that rebuild muscle are used up, and the ones that remain lay down collagen and fat instead. Strength falls whether or not any new damage happens that week.',
        numbers: 'Fat fraction on MRI climbs steadily through childhood and tracks the loss of function closely.',
        duchenne: 'This is why a therapy given at three is worth far more than the same therapy given at twelve.',
        key: [['#b9b2a0', 'Scar'], ['#f0e2b0', 'Fat'], [ZD, 'Muscle lost']],
      },
      {
        name: 'Treating', headline: 'Where the drugs act', seconds: 4.0,
        text: 'Choose a therapy in the scenario panel and the model shows where it acts: in the nucleus on the message, at the membrane with a replacement protein, on the immune response, or on the scarring itself.',
        numbers: 'The panel reports modelled dystrophin, membrane protection, calcium, scarring and strength, and marks what is measured against what is assumed.',
        duchenne: 'Scenario planning starts here: what a drug does to the mechanism, and what the trials actually showed.',
        key: [['#1f55f5', 'Drug action'], [DYS, 'Dystrophin restored'], [ATP, 'Message repaired']],
      },
    ],
    view: [16, 12],
  },
];

export const LENSES: [Lens, string][] = [['what', 'What it does'], ['numbers', 'Size and numbers'], ['duchenne', 'In Duchenne']];
