// All experience, loot, battles, gate movement, inventory and rewards run
// through game code. Input is sampled twice/sec, 10 Hz during gate battles.
function player80({ profile, seed }) {
  const manual = profile !== "idle",
    active = profile === "active";
  const RealDate = Date;
  let off = 0,
    retries = 0,
    previous = 0,
    attempts = 0,
    breaks = 0,
    dead = 0,
    combat = 0,
    nextZone = 0;
  window.Date = class extends RealDate {
    constructor(...args) {
      super(...(args.length ? args : [RealDate.now() + off]));
    }
    static now() {
      return RealDate.now() + off;
    }
  };
  Math.random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  p.sound = false;
  p.r.ecoMode = true;
  p.r.autoEquip = true;
  travel(1);
  p.r.afk = true;
  window.skipNight80 = (sec) => {
    off += sec * 1000;
    today();
  };
  window.day80 = (seconds) => {
    let consumed = 0;
    while (consumed < seconds) {
      let dt = manual ? 0.5 : Math.min(seconds - consumed, 60);
      if (manual) {
        if (menu) {
          if (W.voyage) {
            if (W.voyage.fallen && p.r.gate80 > previous) breaks++;
            else retries++;
            closePanel();
            leaveVoyage(false);
          } else closePanel();
        }
        if (!W.voyage) {
          if (gateDue80() && combat >= (window.retryAfter80 || 0)) {
            previous = p.r.gate80;
            beginVoyage(previous, 0, false, null, true);
            attempts++;
            window.retryAfter80 = combat + 150;
          } else if (!W.dead && combat >= nextZone) {
            nextZone = combat + 15;
            const z = levelZone();
            if (z !== p.r.zone && canReach(z)) travel(z);
            p.r.afk = true;
          }
        }
        keys.striking = !!(active || W.voyage || W.target?.boss);
        // A person taps the reserved ultimate at an elite or boss.
        if (
          W.target?.alive &&
          (W.target.elite || W.target.boss) &&
          !W.cool[2] &&
          !W.dangers &&
          distance(W.hero, W.target) < 260
        )
          castByHand(2);
        if (W.voyage) {
          dt = 0.1;
          const goal = W.dangers && towardSpot(W.dangers),
            h = W.hero;
          keys.axis = null;
          if (goal) {
            const d = distance(goal, h);
            if (d > 9)
              keys.axis = {
                dx: (goal.x - h.x) / d,
                dy: (goal.y - h.y) / d,
                speed: Math.min(1, d / 40),
              };
          }
          if (!W.dangers && h.hp < W.stats.hp * 0.65 && !W.cool[3])
            castByHand(3);
        } else keys.axis = null;
      }
      if (W.dead > 0) dead += dt;
      fastForward(dt);
      consumed = Math.round((consumed + dt) * 10) / 10;
      combat = Math.round((combat + dt) * 10) / 10;
    }
    return {
      profile,
      lv: p.lv,
      xp: p.xp,
      total: p.kills,
      pool: p.r.pool80,
      gates: p.r.gate80,
      breaks,
      attempts,
      retries,
      dead: Math.round(dead),
      zone: p.r.zone,
      power: worldStats().power,
      expected: region80(W.lv).power,
      gear: p.gear.map((x) => x.g),
      mins: p.r.minutes.toFixed(2),
      menu,
      type: W.type,
    };
  };
}
