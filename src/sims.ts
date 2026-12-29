/** One animation per stop that moves or responds to its control. The name matches the stop's id. */
import * as THREE from 'three';
import { B, Dots, Stages, base, clamp, lerp, line, span, svg, text, type Sim } from './simkit';
import { hex } from './site';
import type { Model } from './viewer';

/** Layout shared with `slats` in blender/stops/pencil.py. */
const HALF = 4.5;

export const SIMS: Record<string, (m: Model) => Sim> = {
  point(m) {
    const group = base(m);
    const mark = m.tagged('line')[0], pale = new THREE.Color('#b9bcbd'), dark = new THREE.Color(hex('graphite'));
    let press = 0;
    const flakes = new Dots(group, 60, hex('graphite'), 0.05, (u, s, out) => {
      out.copy(B(-0.2 - u * (0.6 + s[0] * 1.6), (s[1] - 0.5) * lerp(0.3, 1.1, press), 0.26 + Math.sin(u * Math.PI) * 0.35 * s[2]));
    });
    flakes.speed = 0.4;
    return {
      group,
      set(x) {
        press = x;
        flakes.share = lerp(0.1, 1, x);
        mark.mat.color.copy(pale).lerp(dark, x);
        mark.pivot.scale.z = lerp(0.45, 1.6, x);
      },
      tick(dt, time) { flakes.tick(dt, time); },
      readout: () => (press < 0.33 ? 'Thin, pale line' : press < 0.67 ? 'Everyday writing' : 'Wide, dark line'),
      diagram() {
        const sheet = (y: number, shift: number) => line(`M${60 + shift} ${y} H${190 + shift}`);
        const slide = press * 50;
        return svg('Sheets of graphite sliding over each other', sheet(34, 0) + sheet(54, slide / 2) + sheet(74, slide)
          + text(60, 20, 'sheets of carbon') + text(140, 106, 'harder press, more sheets slide off', 'middle'));
      },
    };
  },

  slats(m) {
    const group = base(m), st = new Stages(m, [4.5, 3, 4, 5]);
    const cutter = m.tagged('cutter');
    return {
      group,
      set(x) { st.set(x); },
      tick(dt, time) {
        st.tick(dt);
        const groove = st.k(0), fill = st.k(1), glue = st.k(2), shape = st.k(3), split = shape > 0.2;
        const cut = clamp((groove - 0.1) / 0.8, 0, 1);
        for (const p of m.tagged('plugs')) { p.pivot.scale.x = Math.max(0.001, 1 - cut); p.mesh.visible = cut < 1; }
        st.show('cutter', st.stage === 0);
        st.move('cutter', lerp(-1.2, 2 * HALF + 1.2, groove), 0, 0);
        for (const p of cutter) p.pivot.rotation.z = -time * 6;
        st.show('slat', !split);
        st.show('leads', st.stage > 0 && !split);
        st.move('leads', 0, 0, 3.4 * (1 - span(fill, 0, 0.8)));
        st.show('glue', st.stage === 2 || (st.stage === 3 && !split));
        for (const p of m.tagged('glue')) p.pivot.scale.x = Math.max(0.001, span(glue, 0, 0.35));
        st.show('lid', st.stage > 1 && !split);
        st.move('lid', 0, 0, 3 * (1 - span(glue, 0.4, 0.9)));
        for (let i = 0; i < 5; i++) {
          st.show(`pencil${i}`, split);
          st.move(`pencil${i}`, 0, (i - 2) * 0.4 * span(shape, 0.3, 0.9), 0);
        }
      },
      readout: () => (st.busy ? ['Cutting grooves', 'Laying in leads', 'Gluing and pressing', 'Cutting apart'] : ['Grooves ready', 'Leads in place', 'Sandwich finished', 'Five pencils'])[st.stage],
    };
  },
};
