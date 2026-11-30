/* GobbleGobbleGadgets — browser-side game state for Play & Learn.
   Pure data + persistence (localStorage, wrapped so the game still works without it). No DOM code here. */
(function () {
  const G = (window.GGG = window.GGG || {});
  const KEY = 'ggg-play-v1';

  const fresh = () => ({
    v: 1,
    stage: 'welcome',
    guided: false,        // a guided run was started from the Welcome screen
    skipped: false,       // the player jumped past an unfinished station during a guided run
    startedAt: null, finishedAt: null,
    picks: [],            // [{ id, qty }]
    cursor: 0, qty: 1, door: false,
    fridgeDone: false, mixerDone: false,
    oven: null,           // { zone, points, label }
    ovenTries: 0,
    treatDone: false,     // results revealed
    treatEarned: false,   // a treat was dispensed (see treatEarned())
    completed: [],        // stage ids
    insight: null,        // last relevant insight key
    seen: [],             // insight history, oldest first
    dialogue: -1
  });

  let s;
  try { s = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); }
  catch (e) { s = fresh(); }
  if (s.v !== 1) s = fresh();

  const OVEN_POINTS = { green: 50, yellow: 20, red: 5, burnt: 0 };

  G.Game = {
    get s() { return s; },
    fresh,
    OVEN_POINTS,
    save() { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage unavailable: keep playing in memory */ } },
    reset(keepHistory) {
      const seen = s.seen;
      s = fresh();
      if (keepHistory) s.seen = seen;
      this.save();
    },
    complete(stage, done = true) {
      s.completed = s.completed.filter(x => x !== stage);
      if (done) s.completed.push(stage);
      this.save();
    },
    setInsight(key) {
      s.insight = key;
      s.seen = s.seen.filter(k => k !== key);
      s.seen.push(key);
      if (s.seen.length > 14) s.seen.shift();
      this.save();
    },
    stageDone(stage) {
      return { welcome: s.guided, fridge: s.fridgeDone, mixer: s.mixerDone, oven: !!s.oven, results: s.treatDone }[stage];
    },
    firstIncomplete() {
      return G.STAGE_ORDER.find(st => !this.stageDone(st)) || 'results';
    },
    mode() {
      if (s.guided && !s.skipped) return s.treatDone ? 'complete' : 'guided';
      if (s.guided || s.completed.length || s.picks.length) return 'explore';
      return 'idle';
    },
    /* Treat rule from the approved Function description: a treat is dispensed only for a perfect score
       across all scoring components, or a perfect fridge score plus an oven stop in the yellow phase. */
    treatEarned() {
      const fridgePerfect = this.score().fridge === G.RECIPE.length * 10;
      const zone = s.oven && s.oven.zone;
      return !!(fridgePerfect && (zone === 'green' || zone === 'yellow'));
    },
    /* Illustrative browser scoring (not verified against the PIC32 implementation). Max 100. */
    score() {
      let fridge = 0;
      const detail = G.RECIPE.map(r => {
        const p = s.picks.find(x => x.id === r.id);
        let pts = 0;
        if (p) { pts += 6; if (p.qty === r.qty) pts += 4; }
        fridge += pts;
        return { r, p, pts };
      });
      const mixer = s.mixerDone ? 20 : 0;
      const oven = s.oven ? s.oven.points : 0;
      return { fridge, detail, mixer, oven, total: fridge + mixer + oven };
    }
  };
})();
