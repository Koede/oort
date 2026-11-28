// node modules/pskills.test.js
const PSK = require('./pskills.js');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL', m); } };
const fresh = (day) => { PSK.reset(); PSK.ENV.day = () => day || 0; PSK.ENV.craftLevel = null; PSK.ENV.emit = null; };

// gain and levels
fresh(1);
ok(PSK.level('haggle') === 0, 'starts at level 0');
ok(PSK.act('haggleWin') === 6, 'haggle win gives 6 xp');
ok(PSK.level('haggle') === 0, 'still level 0 at 6 xp');
PSK.act('haggleWin'); PSK.act('haggleWin'); PSK.act('haggleWin');   // 24 xp total
ok(PSK.level('haggle') === 1, 'level 1 at 20 xp');
ok(PSK.act('nope') === 0, 'unknown event gives nothing');
ok(PSK.gain('hunt', -5) === 0, 'negative gain gives nothing');

// daily cap: a day only pays DAY_CAP per skill
fresh(2);
let got = 0; for (let i = 0; i < 20; i++) got += PSK.act('huntKill');   // 5 each, cap 25
ok(got === 25, 'daily cap stops grinding at 25 (got ' + got + ')');
ok(PSK.act('huntTrack') === 0, 'cap holds for the rest of the day');
ok(PSK.act('climbLedge') === 1, 'other skills have their own cap');
PSK.ENV.day = () => 3;
ok(PSK.act('huntKill') === 5, 'cap resets on a new day');

// level-up event
fresh(1);
const seen = [];
PSK.ENV.emit = (name, p) => seen.push([name, p.skill, p.level]);
for (let i = 0; i < 4; i++) PSK.act('craftDone');   // 3 each = 12 xp, not yet level 1
ok(seen.length === 0, 'no level event before 20 xp');
PSK.act('craftDone'); PSK.act('craftDone');        // 18
PSK.act('craftDone');                              // 21
ok(seen.length === 1 && seen[0][0] === 'pskill.level' && seen[0][1] === 'craft' && seen[0][2] === 1, 'one level event when craft hits 1');

// perks: unlock at the level, not before
fresh(1);
ok(PSK.effect('haggleWin') === 0, 'no perk before level 2');
for (let i = 0; i < 4; i++) { PSK.gain('haggle', 6, 't'); const dd = i + 2; PSK.ENV.day = () => dd; }   // 24 xp
ok(PSK.level('haggle') === 1, 'still level 1 at 24 xp (needs 60 for level 2)');
ok(PSK.effect('haggleWin') === 0, 'Tongue for Coin not yet');
PSK.reset(); PSK.ENV.day = () => 0;
PSK.gain('haggle', 25, 't'); PSK.ENV.day = () => 1; PSK.gain('haggle', 25, 't'); PSK.ENV.day = () => 2; PSK.gain('haggle', 25, 't');   // 75 xp
ok(PSK.level('haggle') === 2, 'level 2 at 75 xp');
ok(PSK.effect('haggleWin') === 5, 'Tongue for Coin gives +5');
ok(PSK.effect('haggleDisc') === 0, 'Old Dealer needs level 4');
ok(PSK.effect('fleeMul') === 0 || PSK.effect('fleeMul') === 1, 'hunt mul perk not unlocked gives neutral-or-zero (level 0 hunt)');

// multiplicative perk with several unlocked
fresh(1);
PSK.ENV.craftLevel = () => 0;
PSK.reset(); PSK.ENV.day = () => 0;
PSK.gain('hunt', 25, 't'); PSK.ENV.day = () => 1; PSK.gain('hunt', 25, 't'); PSK.ENV.day = () => 2; PSK.gain('hunt', 25, 't');
ok(PSK.level('hunt') === 2, 'hunt level 2');
ok(Math.abs(PSK.effect('fleeMul') - 0.9) < 1e-9, 'Quiet Step multiplies flee by 0.9');
ok(PSK.effect('yieldBonus') === 0, 'Clean Shot not yet');

// craft level can come from crafting lines (ENV.craftLevel), max of own and lines, capped at 5
fresh(1);
PSK.ENV.craftLevel = () => 3;
ok(PSK.level('craft') === 3, 'craft level reads crafting lines');
ok(PSK.effect('fineChance') === 0.1, 'Fine Hands from crafting lines');
PSK.ENV.craftLevel = () => 9;
ok(PSK.level('craft') === 5, 'craft level capped at 5');
PSK.ENV.craftLevel = () => NaN;
ok(PSK.level('craft') === 0, 'bad crafting level ignored');

// save round trip, version 0 migration and bad saves
fresh(4);
PSK.reset(); PSK.ENV.day = () => 4;
PSK.gain('climb', 25, 't');
const d = PSK.save();
PSK.reset(); PSK.load(d);
ok(PSK.save().xp.climb === 25, 'save round trip keeps climb xp');
ok(PSK.save().today.gained.climb === 25, 'save round trip keeps today cap');
PSK.reset(); ok(PSK.load({ xp: { haggle: 40 } }) === true, 'version 0 save migrates');
ok(PSK.save().xp.haggle === 40, 'version 0 xp kept');
PSK.reset(); ok(PSK.load(null) === false, 'null save gives defaults');
ok(PSK.save().xp.haggle === 0, 'null save leaves xp at 0');
PSK.reset(); PSK.load({ v: 1, xp: { haggle: -5, climb: 'x', hunt: 1e9, craft: 20 } });
ok(PSK.save().xp.haggle === 0 && PSK.save().xp.climb === 0 && PSK.save().xp.hunt === 300 && PSK.save().xp.craft === 20, 'bad xp clamped');

// summary for the Skills tab
fresh(1); PSK.reset(); PSK.gain('climb', 30, 't');   // capped at 25 for the day
const s = PSK.summary().find(x => x.skill === 'climb');
ok(s.level === 1 && s.toNext === 35, 'summary shows xp to next level');

// optional hooks: base passes through when no perk applies
PSK.reset(); PSK.ENV.day = () => 0;
ok(PSK.hooks.haggleWin(35) === 35 && PSK.hooks.fleeMul(1) === 1 && PSK.hooks.fineChance(0.2) === 0.2, 'hooks pass base through with no perks');
PSK.gain('haggle', 25, 't'); PSK.ENV.day = () => 1; PSK.gain('haggle', 25, 't'); PSK.ENV.day = () => 2; PSK.gain('haggle', 25, 't');
ok(PSK.hooks.haggleWin(35) === 40, 'Tongue for Coin adds 5 points');
ok(PSK.hooks.fineChance(0.95) === 0.95, 'fine chance unchanged with no craft perk');

console.log(fails ? fails + ' of ' + n + ' FAILED' : 'pskills: all ' + n + ' checks pass');
process.exitCode = fails ? 1 : 0;
