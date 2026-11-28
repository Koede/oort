// node modules/homestore.test.js
const HOME = require('./homestore.js');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL', m); } };
const kgOf = id => ({ bread: 0.5, cheese: 1, lumber: 10 }[id] || 1);
const coin = (have) => { const w = { v: have }; return { pay: p => { if (w.v < p) return false; w.v -= p; return true; }, w }; };

// buy and place
HOME.reset();
ok(HOME.place('bed', 1, 1, 0).ok === false, 'cannot place a piece you do not own');
let c = coin(40);
ok(HOME.buy('bed', c.pay).ok === false && c.w.v === 40, 'buy fails without coin, coin untouched');
c = coin(500);
ok(HOME.buy('bed', c.pay).ok && c.w.v === 440, 'buy takes the price');
ok(HOME.inStock('bed') === 1, 'bed in storage');
const bed = HOME.place('bed', 1.02, 1.0, 0);
ok(bed.ok && typeof bed.id === 'number', 'place a bed');
ok(HOME.find(bed.id).x === 1.0, 'position snaps to 0.25 m (1.02 -> 1.0)');
ok(HOME.inStock('bed') === 0, 'placed piece leaves storage');
ok(HOME.place('bed', 1, 1, 0).why === 'none in storage', 'no second bed in storage');

// bounds and overlap on tier 0 (4 x 4 room)
HOME.buy('table', c.pay); HOME.buy('table', c.pay); HOME.buy('chair', c.pay); HOME.buy('rug', c.pay);
ok(HOME.place('table', 0.2, 0.2, 0).why === 'outside the room', 'footprint must sit inside the room');
ok(HOME.place('table', 3.9, 3.9, 0).why === 'outside the room', 'far corner outside');
const bed2 = HOME.find(bed.id);
const t1 = HOME.place('table', 3.0, 3.0, 0);
ok(t1.ok, 'table in the far corner');
ok(HOME.place('table', 3.0, 3.1, 0).why === 'overlaps table', 'second table overlaps the first');
ok(HOME.place('chair', 3.0, 3.0, 0).why === 'overlaps table', 'chair under a table is blocked');
const rug = HOME.place('rug', 3.0, 3.0, 0);
ok(rug.ok, 'rug lies under a table (rugs do not block)');

// rotation swaps the footprint: bed 2 x 1 turned sideways is 1 x 2
ok(HOME.foot('bed', 1).w === 1 && HOME.foot('bed', 1).d === 2, 'quarter turn swaps width and depth');
ok(HOME.place('bed', 0.5, 2.0, 1).ok === false, 'turned bed would stick out only if it were too far in');

// move: the piece does not block itself, and blocked moves stay put
ok(HOME.move(bed.id, 1.0, 1.0, 1).ok && HOME.find(bed.id).rot === 1, 'move and turn a bed');
ok(HOME.move(bed.id, 3.0, 3.0, 0).why === 'overlaps table', 'move into a table is refused');
ok(HOME.find(bed.id).x === 1.0 && HOME.find(bed.id).rot === 1, 'refused move leaves the piece where it was');

// pick returns to storage, nothing refunded
const before = HOME.inStock('table');
ok(HOME.pick(t1.id).ok && HOME.inStock('table') === before + 1, 'pick returns the piece to storage');

// upgrade keeps pieces and grows the room
HOME.reset(); c = coin(1000);
HOME.buy('bed', c.pay); const b = HOME.place('bed', 1, 1, 0);
ok(HOME.upgrade(c.pay).ok && HOME.state.tier === 1, 'upgrade to Kept House');
ok(c.w.v === 1000 - 140 - 0 - 60 - 0 || c.w.v === 1000 - 60 - 140, 'upgrade takes 140 and the bed took 60');
ok(HOME.find(b.id) != null, 'upgrade keeps the bed');
ok(HOME.room().w === 5, 'room grows to 5 wide');
ok(HOME.upgrade(coin(10).pay).ok === false, 'upgrade needs coin');
HOME.upgrade(coin(9999).pay); HOME.upgrade(coin(9999).pay);
ok(HOME.state.tier === 3 && HOME.upgrade(coin(9999).pay).ok === false, 'top tier is 3');

// choose a site: only available sites, room kept
HOME.reset();
ok(HOME.choose('hill-3', ['hill-1', 'hill-2']).ok === false, 'a site not offered cannot be chosen');
ok(HOME.choose('hill-2', ['hill-1', 'hill-2']).ok && HOME.state.site === 'hill-2', 'choose an offered site');

// home chest: weight limit by tier, stash and fetch
HOME.reset();
ok(HOME.chestCap() === 200, 'cottage chest holds 200 kg');
ok(HOME.stash('bread', 300, kgOf) === 300 && HOME.chestKg(kgOf) === 150, 'stash 300 loaves at 0.5 kg');
ok(HOME.stash('cheese', 100, kgOf) === 50, 'stash stops at the weight limit (50 kg left)');
ok(HOME.chestKg(kgOf) === 200, 'chest is full at 200 kg');
ok(HOME.stash('cheese', 1, kgOf) === 0, 'a full chest takes nothing');
ok(HOME.fetch('bread', 100) === 100 && HOME.state.chest.bread === 200, 'fetch 100 loaves');
ok(HOME.fetch('bread', 1000) === 200 && HOME.state.chest.bread === undefined, 'fetch all, the key is removed');
ok(HOME.fetch('bread', 1) === 0, 'fetch from empty gives 0');
HOME.upgrade(coin(9999).pay);
ok(HOME.chestCap() === 400, 'Kept House chest is 400 kg');

// carry limit
ok(HOME.carryCap(40, 10) === 50 && HOME.carryCap(40, 0) === 40, 'carry cap is base plus perk');

// save round trip, pieces that no longer fit go to storage, migrate 0, bad saves
HOME.reset(); c = coin(9999);
HOME.buy('bed', c.pay); HOME.buy('table', c.pay); HOME.upgrade(c.pay);
const p1 = HOME.place('bed', 1, 1, 0); HOME.place('table', 4.0, 3.0, 0);
HOME.stash('bread', 10, kgOf);
const saved = HOME.save();
HOME.reset(); HOME.load(saved);
ok(HOME.state.tier === 1 && HOME.find(p1.id).x === 1, 'save round trip keeps tier and piece');
ok(HOME.state.chest.bread === 10, 'save round trip keeps chest');
ok(HOME.state.nextId >= p1.id + 1, 'nextId keeps ids unique');
// a piece that cannot fit (room drops back to tier 0 in a broken save) goes to storage
const broken = JSON.parse(JSON.stringify(saved)); broken.tier = 0;
HOME.reset(); HOME.load(broken);
ok(HOME.inStock('table') === 1 && HOME.state.pieces.every(p => p.kind !== 'table'), 'table outside the smaller room goes to storage');
HOME.reset(); ok(HOME.load(null) === false && HOME.state.tier === 0, 'null save gives defaults');
HOME.reset(); HOME.load({ v: 0 });
ok(HOME.state.tier === 0 && HOME.state.pieces.length === 0, 'version 0 save migrates to an empty cottage');
HOME.reset(); HOME.load({ v: 1, tier: 99, pieces: [{ id: 1, kind: 'dragon', x: 1, z: 1, rot: 0 }, null, { id: 2, kind: 'chair', x: 'bad', z: 1 }] });
ok(HOME.state.tier === 3 && HOME.state.pieces.length === 0, 'bad tier clamps, bad pieces skipped');

console.log(fails ? fails + ' of ' + n + ' FAILED' : 'homestore: all ' + n + ' checks pass');
process.exitCode = fails ? 1 : 0;
