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
    oven: null,           // { zone, label }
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


  G.Game = {
    get s() { return s; },
    fresh,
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
      return { welcome: s.guided && !!s.startedAt, fridge: s.fridgeDone, mixer: s.mixerDone, oven: !!s.oven, results: s.treatDone }[stage];
    },
    firstIncomplete() {
      return G.STAGE_ORDER.find(st => !this.stageDone(st)) || 'results';
    },
    mode() {
      if (s.guided && !s.skipped) return s.treatDone ? 'complete' : 'guided';
      if (s.guided || s.completed.length || s.picks.length) return 'explore';
      return 'idle';
    },
    /* Scoring as in the kitchen: three stars, one per check. Fridge score = 10 (right ingredients)
       + 1 (right amounts); oven score = 2 yellow, 20 green, 200 red. The sum picks Chef Gobbles' reaction,
       and a treat drops for 31 (all three stars) or 13 (both fridge stars, oven stopped on yellow). */
    score() {
      const picked = s.picks.filter(p => p.qty > 0), need = G.RECIPE;
      const ingredients = need.every(r => picked.some(p => p.id === r.id)) && picked.every(p => need.some(r => r.id === p.id));
      const right = need.map(r => ({ r, p: picked.find(x => x.id === r.id) })).filter(x => x.p);
      const quantities = right.length > 0 && right.every(x => x.p.qty === x.r.qty);
      const zone = s.oven && s.oven.zone;
      const oven = zone === 'green';
      const fridge = (ingredients ? 10 : 0) + (quantities ? 1 : 0);
      const ovenScore = zone ? { yellow: 2, green: 20, red: 200, burnt: 200 }[zone] : 0;
      return { ingredients, quantities, oven, zone, stars: [ingredients, quantities, oven], fridge, ovenScore, total: fridge + ovenScore };
    },
    treatEarned() {
      const t = this.score();
      return !!t.zone && (t.total === 31 || t.total === 13);
    }
  };
})();
