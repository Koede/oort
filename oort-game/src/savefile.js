// ---------- savefile.js: save to file, load from file, GAME_VERSION checks, house save section ----------
// Inlined INSIDE the game's IIFE, just before `const WORLD_SEED` (see savefile.ADOPT.md): it must run before the boot resume
// is read, and it needs the game's own names (qsHtml, home, log). This file is one self-contained IIFE; it adds no globals but
// window.OORT_GAME_VERSION and window.OORT_SAVEFILE.
(function () {
  'use strict';
  if (typeof OORT === 'undefined' || !OORT.save) return;
  var SV = OORT.save;
  // Single source of truth for the game version. The game's own `const GAME_VERSION` should read this (see ADOPT).
  window.OORT_GAME_VERSION = window.OORT_GAME_VERSION || 'v27';
  var GV = function () { try { if (typeof GAME_VERSION !== 'undefined') return String(GAME_VERSION); } catch (e) {} return String(window.OORT_GAME_VERSION); };
  var major = function (v) { var m = /^v?(\d+)/i.exec(String(v == null ? '' : v)); return m ? +m[1] : null; };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var SF = window.OORT_SAVEFILE = { msg: '', bad: 0, refused: null, GV: GV };

  // ---- version check: 'ok' | 'older'/'differs' (warn, still load) | 'newer' (refuse) ----
  function vcheck(game) {
    var cur = GV(), a = major(game), b = major(cur);
    if (game === cur) return { k: 'ok' };
    if (a == null || b == null) return { k: 'differs', text: 'This save has no recognisable version (' + game + '). Loading it anyway; this game is ' + cur + '.' };
    if (a > b) return { k: 'newer', text: 'This save was made by a newer game (' + game + '; this is ' + cur + '). It cannot be loaded here. Update the game first.' };
    return { k: 'differs', text: 'This save was made by ' + game + ' and this is ' + cur + '. Loading it anyway; some things may look different.' };
  }
  SF.check = vcheck;
  function say(t, bad) {
    SF.msg = t; SF.bad = bad ? 1 : 0;
    try { var e = document.getElementById('sf-msg'); if (e) { e.textContent = t; e.style.color = bad ? '#e2a04f' : ''; } } catch (e) {}
    try { if (typeof log === 'function') log(esc(t)); } catch (e) {}
  }

  // ---- 1. GAME_VERSION into the save, and checked on every load ----
  SV.setGame(GV());
  var snap0 = SV.snapshot;
  SV.snapshot = function (extra) {
    var env = snap0.call(SV, extra);
    env.game = GV(); env.gameVersion = GV(); env.meta = Object.assign({}, env.meta, { gameVersion: GV() });
    return env;
  };
  var apply0 = SV.apply;
  SV.apply = function (env) {
    var c = vcheck(env && env.game);
    if (c.k === 'newer') throw new Error(c.text);
    if (c.k === 'differs') { console.warn('[OORT save] ' + c.text); setTimeout(function () { say(c.text, 1); }, 0); }
    return apply0.call(SV, env);
  };
  // A boot resume must be refused BEFORE the world is seeded from the save, so guard bootResume itself.
  var boot0 = SV.bootResume;
  SV.bootResume = function () {
    var m = boot0.apply(SV, arguments);
    if (m) {
      var c = vcheck(m.game);
      if (c.k === 'newer') { SF.refused = c.text; SV.resuming = null; console.warn('[OORT save] ' + c.text); return null; }
      if (c.k === 'differs') SF.warn = c.text;
    }
    return m;
  };
  // While a newer-version save is being refused, do not let autosave rotate it away.
  var write0 = SV.write;
  SV.write = function (slot) { if (SF.refused && slot === 'auto') return Promise.resolve(null); return write0.apply(SV, arguments); };

  // ---- 2. download ----
  function stamp(env) { return 'oort-day' + (env.day || 0) + '-' + (env.seed || 0) + '.oort'; }
  async function dlNamespace() {
    try { var c = window.claude; if (!c) return null; if (c.downloads && c.downloads.save) return c.downloads; if (typeof c.use === 'function') { var d = await c.use('downloads'); if (d && d.save) return d; } } catch (e) {}
    return null;
  }
  function blobDownload(text, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' }));
    a.download = name; a.style.display = 'none'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  SF.download = async function () {
    try {
      var env = SV.snapshot(), text = await SV.encode(env), name = stamp(env), dl = await dlNamespace();
      if (dl) {
        try { await dl.save({ filename: name, data: new Blob([text]) }); say('Save written: ' + name); return text; }
        catch (e) {
          var code = e && e.code;
          if (code === 'declined') { say('Download cancelled.'); return text; }
          if (code === 'rejected_extension') { // the viewer only allows a few extensions: keep .oort in the name, end in .txt
            try { await dl.save({ filename: name + '.txt', data: new Blob([text]) }); say('Save written: ' + name + '.txt (load it with Load save as it is)'); return text; }
            catch (e2) { if (e2 && e2.code === 'declined') { say('Download cancelled.'); return text; } }
          }
          console.warn('[OORT savefile] downloads.save failed, using a plain download', e);
        }
      }
      blobDownload(text, name); say('Save written: ' + name); return text;
    } catch (e) { console.error(e); say('Could not make a save file: ' + (e && e.message || e), 1); }
  };

  // ---- 3. load ----
  SF.load = async function (file) {
    try {
      if (!file) return;
      if (file.size > 60 * 1024 * 1024) throw new Error('too large');
      var text = await file.text(), env;
      try { env = await SV.decode(text); }
      catch (e) { var m = String(e && e.message || e); if (/newer than this game/.test(m)) { say('This file uses a newer save format than this game understands. Update the game first.', 1); return; } throw e; }
      var meta = env.meta || {};
      if (!env.sections || typeof env.sections !== 'object' || !env.sections.world || !env.sections.clock || !env.sections.world.data || env.sections.world.data.worldSeed == null)
        throw new Error('missing world data');
      if (meta.worldSeed == null) meta.worldSeed = env.sections.world.data.worldSeed;
      env.meta = meta;
      var c = vcheck(env.game);
      if (c.k === 'newer') { say(c.text, 1); return; }
      await write0.call(SV, 'import', env);
      SV.resumeNext('import');
      say((c.k === 'differs' ? c.text + ' ' : '') + 'Save file accepted (day ' + (env.day || 0) + '). Reloading the game...', c.k === 'differs');
      var s = location.search || '';
      setTimeout(function () { if (/(^|[?&])(new|resume)\b/.test(s)) location.replace(location.pathname + '?resume=import'); else location.reload(); }, 700);
    } catch (e) {
      console.error('[OORT savefile] load failed', e);
      say('That file is not a readable Oort save (it is damaged or from something else). Nothing was changed.', 1);
    }
  };

  // ---- 4. buttons in the settings panel (O) ----
  var inp = null;
  function input() {
    if (inp) return inp;
    inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.oort,.txt,application/octet-stream,text/plain'; inp.style.display = 'none';
    inp.onchange = function () { var f = inp.files && inp.files[0]; SF.load(f).then(function () { inp.value = ''; }, function () { inp.value = ''; }); };
    document.body.appendChild(inp); return inp;
  }
  function html() {
    var b = 'margin:2px;', cur = GV();
    return '<div style="margin-top:8px"><b>Save file</b> <span style="opacity:.7">(game ' + esc(cur) + ')</span><br>' +
      '<button data-sf="dl" style="' + b + '">Download save</button><button data-sf="ld" style="' + b + '">Load save</button>' +
      '<div id="sf-msg" style="opacity:.85;font-size:13px">' + esc(SF.msg || SF.refused || '') + '</div></div>';
  }
  function wire() {
    if (SF.wired) return; SF.wired = 1;
    // settings.js (stgHtml) replaces the old O panel: put the Save file block just above its closing button row.
    // If that module is not in the build, fall back to the old qol.js panel (qsHtml).
    var done = 0;
    try { var g = stgHtml; stgHtml = function () { var h = g.apply(this, arguments), i = h.lastIndexOf('<div class="r"'); return i < 0 ? h + html() : h.slice(0, i) + html() + h.slice(i); }; done = 1; } catch (e) {}
    if (!done) try { var q = qsHtml; qsHtml = function () { return q.apply(this, arguments) + html(); }; } catch (e) { console.warn('[OORT savefile] settings panel not found', e); }
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest && e.target.closest('[data-sf]'); if (!t) return;
      e.preventDefault(); e.stopPropagation();
      if (t.dataset.sf === 'dl') SF.download(); else input().click();
    }, true);
    if (SF.refused) setTimeout(function () { say(SF.refused, 1); }, 500);
    else if (SF.warn) setTimeout(function () { say(SF.warn, 1); }, 1500);
  }
  wire();

  // ---- 5. house save section ----
  // The Town Hall's extensions (garden, tower, pond, bridge...) live inside oort-house.js and the water module, not only in HU.
  // 'hall' (hallup.py, order 47) already saves HU; this saves what the house and the water actually show, as a second
  // source, so a house that is built is also built after a reload even if HU and the house ever disagree.
  var H = function () { try { return typeof home !== 'undefined' ? home : null; } catch (e) { return null; } };
  var W = function () { return window.OORT_WATER || null; };
  SV.register('house', {
    version: 1, order: 49,
    save: function () {
      var h = H(), w = W(), o = { ext: {}, water: {} };
      try { if (h && h.ext) o.ext = h.ext(); } catch (e) {}
      try { if (w && w.get) o.water = w.get(); } catch (e) {}
      return o;
    },
    load: function (d) {
      if (!d) return; var h = H(), w = W();
      try { if (h && h.setExt && d.ext) for (var k in d.ext) if (typeof d.ext[k] === 'number') h.setExt(k, d.ext[k]); } catch (e) { console.warn('[OORT house] ext', e); }
      try { if (w && w.set && d.water) for (var k2 in d.water) w.set(k2, d.water[k2]); } catch (e) { console.warn('[OORT house] water', e); }
    }
  });
})();
