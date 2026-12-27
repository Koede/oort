// Opening: Selvari's staged welcome, the 8-stop tour and the first errands.
// Pure state machine, no Three.js, no day numbers, no direct DOM. Every trigger is a player act or a
// REAL-SECOND quiet timer. Under node it is module.exports; in the game closure it declares `const OPENING`.
// Data: dlg/opening.json (new lines, pace, timeouts) plus the OPEN-* and TOUR-* keys already in dialogue.json.
const OPENING = (() => {
  const STOPS = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'];
  // where each stop happens; the wiring file maps these keys to world coordinates in ctx.places
  const STOP_PLACE = { S1: 'gate', S2: 'pillar', S3: 'yard', S4: 'sawpit', S5: 'bakery', S6: 'market', S7: 'grate', S8: 'tower' };
  const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  function create(DATA, SV, ctx) {
    const P = DATA.pace, T = DATA.timeouts, D = DATA.distances;
    const readT = s => Math.max(P.readMin, (s || '').length * P.readPerChar + P.readPad);
    // serialisable state (E4 save: svMod('opening', ..))
    const S = {
      stage: 'gate',     // gate, landing, railing, intro, choice, walk, stop, rest, close, free
      i: 0,              // line index inside a stage
      stop: -1,          // tour stop index
      choice: null,      // 'river' or 'cost' or 'timeout'
      hints: {},         // hint id -> 1 once shown
      quests: {},        // id -> 'offered' | 'active' | 'done' | 'declined'
      qAt: -1e9,         // clock of the last quest offer, real seconds
      tour: 'on',        // on, skipped, done
      moved: 0, walked: 0, clock: 0
    };
    let wait = 0, idle = 0, away = 0, box = null, lineT = 0, queue = [];
    const out = [];      // actions for the wiring file to run this frame: {k:'say'|'walk'|'hint'|'box'|'quest'|'coin', ...}

    const say = (key, raw) => { const t = raw || SV[key] || DATA.lines[key] || ''; if (t) { out.push({ k: 'say', key, text: t }); lineT = P.gap + readT(t); } return t; };
    const hint = id => { if (S.hints[id]) return; S.hints[id] = 1; out.push({ k: 'hint', id, text: DATA.hints[id] }); };
    const goto_ = (st, i) => { S.stage = st; S.i = i || 0; wait = 0; idle = 0; };
    const walkTo = key => out.push({ k: 'walk', key });

    // a timed reply box. Opening it never blocks: timeout or walking off resolves it.
    const openBox = (id, prompt, opts, timeout, onPick, onTimeout) => {
      box = { id, t: timeout, onPick, onTimeout }; out.push({ k: 'box', id, text: prompt, opts, timeout });
    };
    const closeBox = why => { if (box) { out.push({ k: 'boxclose', id: box.id, why }); box = null; } };

    // ----- line sequences -----
    const intro = () => ['OPEN-S3-01', 'OPEN-S3-02', 'OPEN-S3-03', 'OPEN-S3-04'];
    const stopKeys = (st, part) => 'TOUR-' + st + '-' + part;

    function askChoice() {
      goto_('choice');
      hint('H-TALK');
      openBox('open', SV['OPEN-S3-05'], [SV['OPEN-S3-R1'], SV['OPEN-S3-R2']], T.choiceBox,
        n => { S.choice = n ? 'cost' : 'river'; say(n ? 'OPEN-S4-02' : 'OPEN-S4-01'); beginWalk(); },
        () => { S.choice = 'timeout'; say('CHOICE-TIMEOUT'); beginWalk(); });
    }
    function beginWalk() { S.tour = 'on'; goto_('walk'); S.stop = -1; lineT = Math.max(lineT, 0); nextStop(); }
    function nextStop() {
      S.stop++; if (S.stop >= STOPS.length) return closeTour();
      goto_('walk'); walkTo(STOP_PLACE[STOPS[S.stop]]);
    }
    function arrive() {
      const st = STOPS[S.stop]; goto_('stop');
      if (st === 'S2') hint('H-FLOW');
      const sp = SV[stopKeys(st, 'SPEECH')] || ''; say(stopKeys(st, 'SPEECH'), sp);
      queue = [() => openBox('stop' + st, sp, [SV[stopKeys(st, 'R1')], SV[stopKeys(st, 'R2')]], T.stopReply,
        n => { say(stopKeys(st, n ? 'F2' : 'F1')); afterStop(); },
        () => { say(stopKeys(st, 'SILENT')); afterStop(); })];
      wait = readT(sp);
    }
    function afterStop() { goto_('rest'); wait = P.stopRest + lineT; maybeOffer(); }
    function closeTour() { S.tour = 'done'; goto_('close'); say('TOUR-CLOSE-SPEECH'); wait = lineT; queue = [() => { say('TOUR-CLOSE-F2'); goto_('free'); }]; }

    // ----- quests: offered by place, never by clock alone; one at a time; a quiet gap between -----
    const order = () => DATA.questOrder;
    const nextQuest = () => order().find(q => !S.quests[q] || S.quests[q] === 'offered');
    function maybeOffer(place, force) {
      const q = nextQuest(); if (!q) return;
      const Q = DATA.quests[q];
      if (Object.values(S.quests).some(v => v === 'active')) return;
      if (place !== undefined && place !== Q.offerAt) return;
      if (place === undefined && STOP_PLACE[STOPS[S.stop]] !== Q.offerAt) return;
      if (!force && S.clock - S.qAt < T.questGap && S.qAt > 0) return;
      if (q !== DATA.firstQuest && !S.quests[DATA.firstQuest]) return; // the first quest always comes first
      S.quests[q] = 'offered'; S.qAt = S.clock;
      out.push({ k: 'quest', id: q, op: 'offer', quest: Q });
      say(q === 'bread' ? 'BAKER-ASK' : q === 'pillar' ? 'PILLAR-ASK' : 'COURSE-ASK');
    }
    function accept(id) { S.quests[id] = 'active'; out.push({ k: 'quest', id, op: 'start', quest: DATA.quests[id] }); (DATA.quests[id].hints || []).forEach(hint); }
    function decline(id) { S.quests[id] = 'declined'; }
    function complete(id) {
      const Q = DATA.quests[id]; S.quests[id] = 'done'; S.qAt = S.clock;
      out.push({ k: 'quest', id, op: 'done', quest: Q }); out.push({ k: 'coin', drips: Q.reward.drips || 0, loaves: Q.reward.loaves || 0 });
      say(Q.doneLine); if (id === 'bread') queue.push(() => say('SEL-COIN'));
    }

    // ----- events from the game -----
    function on(ev, p) {
      p = p || {};
      if (ev === 'reply') { if (box && box.id === (p.id || box.id)) { const b = box; closeBox('pick'); b.onPick(p.n | 0); } return; }
      if (ev === 'skip') { closeBox('skip'); S.tour = 'skipped'; goto_('free'); say('SKIP-OK'); hint('H-PACE'); return; }
      if (ev === 'talk') {                       // player talked to Selvari
        if (S.stage === 'rest' && S.tour === 'on') { say('RESUME'); nextStop(); }
        else if (S.stage === 'free' && S.tour === 'skipped') { S.tour = 'on'; say('RESUME'); S.stop = Math.max(S.stop, 0); nextStop(); }
        return;
      }
      if (ev === 'questTalk') {                  // player talked to a quest giver or Selvari about a quest
        const q = p.id; if (S.quests[q] === 'offered' && p.accept) accept(q); else if (S.quests[q] === 'offered' && p.decline) decline(q);
        return;
      }
      if (ev === 'questStep') {                  // wiring reports a finished step; last step completes the quest
        if (p.last) complete(p.id); return;
      }
      if (ev === 'place') { maybeOffer(p.key); return; }   // player entered a quest place on their own
    }

    // ----- frame tick: dt in real seconds, W = {px,pz, sx,sz (Selvari), sprint, pad} -----
    function tick(dt, W) {
      S.clock += dt;
      const pl = [W.px, W.pz], se = [W.sx, W.sz], dSel = d2(pl, se);
      if (lineT > 0) lineT -= dt;
      if (box) { box.t -= dt; if (dSel > D.followFar * 1.6 || box.t <= 0) { const b = box; closeBox(box.t <= 0 ? 'timeout' : 'away'); b.onTimeout(); } }
      if (W.moveDelta) S.moved += W.moveDelta; S.walked += (W.sprint ? 0 : (W.moveDelta || 0));
      if (S.walked > D.sprintWalk) hint('H-SPRINT');
      if (S.moved < D.move) { idle += dt; if (idle > T.firstMoveHint) hint(W.pad ? 'H-MOVE-PAD' : 'H-MOVE'); }
      switch (S.stage) {
        case 'gate':                           // quiet start: Selvari says nothing until the player has moved
          if (S.moved >= D.move) { goto_('landing'); say('OPEN-S1-01'); }
          break;
        case 'landing':
          if (lineT <= 0 && S.i === 0) { S.i = 1; say('OPEN-S1-02'); }
          if (S.i === 1 && lineT <= 0 && dSel < D.railing * 2) goto_('railing');
          break;
        case 'railing':                         // S2 lines play once, as written, spaced by the read time
          if (lineT <= 0) { const L = ['OPEN-S2-01', 'OPEN-S2-02', 'OPEN-S2-03']; if (S.i < L.length) say(L[S.i++]); else goto_('intro'); }
          break;
        case 'intro':
          if (lineT <= 0) { const L = intro(); if (S.i < L.length) say(L[S.i++]); else askChoice(); }
          break;
        case 'walk':                            // wait for the player: never leave them behind, never nag
          if (dSel > D.followFar) {
            away += dt;
            if (away > T.waitForPlayer && !S.nag) { S.nag = 1; say('TOUR-REACT-01'); }
            if (away > T.letGo) { away = 0; S.nag = 0; S.tour = 'skipped'; goto_('free'); say('LETGO'); hint('H-PACE'); }
          } else { away = 0; S.nag = 0; if (W.atStop && lineT <= 0) arrive(); }
          break;
        case 'stop': case 'close':
          if (wait > 0) { wait -= dt; if (wait <= 0 && queue.length) queue.shift()(); }
          break;
        case 'rest':
          // at the mason's yard, after her talk of walls: building is slow on purpose (Forest, 27 Dec), and time can run faster
          if (STOPS[S.stop] === 'S3' && !S.hints['H-PACE'] && lineT <= 0 && dSel < D.followFar) {
            if (S.quests.course !== 'offered') { say('PACE-01'); wait = P.stopRest + lineT; }   // an errand box is open: the hint alone
            hint('H-PACE');
          }
          wait -= dt; if (wait <= 0 && dSel < D.followFar) { nextStop(); }
          break;
        case 'free':
          if (queue.length && lineT <= 0) queue.shift()();
          break;
      }
      if (S.stage === 'close' && wait <= 0 && !queue.length && lineT <= 0) goto_('free');
      const r = out.slice(); out.length = 0; return r;
    }

    return { S, tick, on, accept, decline, complete, state: () => JSON.parse(JSON.stringify(S)), load: v => Object.assign(S, v || {}) };
  }

  return { create, STOPS, STOP_PLACE };
})();
if (typeof module !== 'undefined') module.exports = OPENING;
