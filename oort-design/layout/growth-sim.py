"""Prototype of the organic growth algorithm (design sketch, not game code).
Runs on the prototype heightfield, seeds anchors, wears paths, places plots along paths,
then measures "organic" metrics and compares with a grid baseline.
Usage: python3 growth-sim.py [out_dir]"""
import numpy as np, heapq, json, sys, math
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon
from matplotlib.colors import LightSource
from skimage import measure
from scipy.ndimage import distance_transform_edt, gaussian_filter

OUT = sys.argv[1] if len(sys.argv) > 1 else '/mnt/project-files/oort-design/layout/'
H = np.load(OUT + 'heights.npy'); NZ, NX = H.shape; C = 2
X0, Z0 = -200, -300
gy, gx = np.gradient(H, C); SL = np.hypot(gx, gy)
def cell(x, z): return int(round((z - Z0) / C)), int(round((x - X0) / C))
def world(r, c): return X0 + c * C, Z0 + r * C
RIVER = np.array([(84,-222),(88,-185),(90,-150),(86,-118),(78,-92),(66,-66),(50,-46),(34,-32),(22,-24)], float)
def riv_dist():
    zz, xx = np.mgrid[0:NZ, 0:NX]; X = X0 + xx * C; Z = Z0 + zz * C; best = np.full(X.shape, 1e9)
    for a, b in zip(RIVER[:-1], RIVER[1:]):
        d = b - a; L2 = d @ d; t = np.clip(((X - a[0]) * d[0] + (Z - a[1]) * d[1]) / L2, 0, 1)
        best = np.minimum(best, np.hypot(X - a[0] - t * d[0], Z - a[1] - t * d[1]))
    return best
RD = riv_dist()
SEA = H < -2
BRIDGES = [(78,-92),(88,-140),(50,-46)]
BR = np.zeros_like(SEA)
for bx, bz in BRIDGES:
    r, c = cell(bx, bz); BR[max(0,r-3):r+4, max(0,c-8):c+9] = True
ANCH = {'plaza':(0,-66),'house':(10,-16),'quarry':(-128,-150),'mason':(-46,-30),'sawpit':(-112,-58),'mill':(112,-82),
        'bakery':(30,-42),'fields':(110,-37),'swallow':(22,-24),'crown':(0,-185),'echoes':(-92,-95),'lantern':(90,-130),'gate':(0,4),'ledge':(-100,-44)}
YARDS = [ANCH[k] for k in ('mason','quarry','sawpit','fields','mill','bakery')]
OFFN = [(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)]

class World:
    def __init__(s, seed):
        s.rng = np.random.default_rng(seed); s.tread = np.zeros(H.shape); s.occ = np.zeros(H.shape, bool)
        s.routes = []; s.blds = []; s.fixed = np.zeros(H.shape, bool)
        for k, (x, z) in ANCH.items():
            r, c = cell(x, z); rad = 14 if k == 'plaza' else 3
            rr, cc = np.ogrid[:NZ, :NX]; m = (rr - r) ** 2 + (cc - c) ** 2 <= (rad / C) ** 2
            s.occ |= m; s.fixed |= m
    def cost(s, r, c):
        if SEA[r, c] or SL[r, c] >= .45 or s.occ[r, c] and not s.fixed[r, c]: return None
        k = 1 + 40 * max(0, SL[r, c] - .12) ** 2 * 6
        if RD[r, c] < 3 and not BR[r, c]: k += 14
        k *= (1 - .45 * min(1, s.tread[r, c] / 40))
        return k + s.rng.random() * .15
    def route(s, a, b, wear=3):
        (r0, c0), (r1, c1) = cell(*a), cell(*b)
        dist = {(r0, c0): 0}; prev = {}; pq = [(0, r0, c0)]; goal = None
        while pq:
            d, r, c = heapq.heappop(pq)
            if (r, c) == (r1, c1): goal = (r, c); break
            if d > dist.get((r, c), 1e18): continue
            for dr, dc in OFFN:
                rr, cc = r + dr, c + dc
                if not (0 <= rr < NZ and 0 <= cc < NX): continue
                near0 = abs(rr - r0) <= 5 and abs(cc - c0) <= 5
                if (rr, cc) != (r1, c1) and not near0 and s.occ[rr, cc] and not s.fixed[rr, cc]: continue
                w = s.cost(rr, cc) if not near0 else 1.0
                if w is None and (rr, cc) != (r1, c1): continue
                nd = d + (w or 1) * (1.414 if dr and dc else 1)
                if nd < dist.get((rr, cc), 1e18): dist[(rr, cc)] = nd; prev[(rr, cc)] = (r, c); heapq.heappush(pq, (nd, rr, cc))
        if goal is None: return None
        path = [goal]
        while path[-1] in prev: path.append(prev[path[-1]])
        path = path[::-1]
        for r, c in path:
            s.tread[r, c] += wear
            for dr, dc in OFFN[:4]:
                rr, cc = r + dr, c + dc
                if 0 <= rr < NZ and 0 <= cc < NX: s.tread[rr, cc] += wear * .3
        s.routes.append(np.array([world(r, c) for r, c in path])); return path

REJ = {}
def rej(k): REJ[k] = REJ.get(k, 0) + 1
TYPES = {  # name: (w, d, station, tall)
 'hovel': (6, 8, 1, 0), 'house': (8, 10, 2, 0), 'shop': (8, 9, 3, 0), 'workshop': (9, 11, 2, 0), 'villa': (10, 13, 3, 0), 'tower': (9, 9, 4, 1)}
MIX = dict(hovel=.32, house=.30, shop=.12, workshop=.10, villa=.11, tower=.05)

def afford(s, name, x, z):
    h = H[cell(x, z)]
    dp = math.hypot(x - ANCH['plaza'][0], z - ANCH['plaza'][1])
    dy = min(math.hypot(x - a, z - b) for a, b in YARDS)
    dc = math.hypot(x - ANCH['crown'][0], z - ANCH['crown'][1])
    r, c = cell(x, z); loc = H[max(0, r-8):r+9, max(0, c-8):c+9].mean(); conv = h - loc
    if name == 'shop': return math.exp(-dp / 45)
    if name in ('hovel', 'workshop'): return math.exp(-dy / 55) * .8 + .2 * math.exp(-dp / 90)
    if name == 'villa': return .5 * math.exp(-dc / 140) + .5 * (1 / (1 + math.exp(-(h - 3) / 4)))
    if name == 'tower': return 1 / (1 + math.exp(-(conv - .8) * 1.5)) * (h > 6)
    return .5 * math.exp(-dp / 100) + .5 * math.exp(-dy / 100)

def footprint(x, z, w, d, yaw):
    ca, sa = math.cos(yaw), math.sin(yaw); pts = []
    for sx, sz in ((-1,-1),(1,-1),(1,1),(-1,1)):
        pts.append((x + sx * w / 2 * ca - sz * d / 2 * sa, z + sx * w / 2 * sa + sz * d / 2 * ca))
    return pts

def place(s, name, tries=260):
    w0, d0, st, tall = TYPES[name]
    rr, cc = np.where(s.tread >= 6)
    if len(rr) == 0: return None
    best = None
    for _ in range(tries):
        i = s.rng.integers(len(rr)); r, c = rr[i], cc[i]
        x, z = world(r, c)
        # local path tangent from the tread ridge: gradient of blurred tread rotated 90deg
        wnd = s.tread[max(0, r-3):r+4, max(0, c-3):c+4]
        if wnd.size < 49: continue
        gyy, gxx = np.gradient(gaussian_filter(wnd, 1)); tx, tz = -gyy[3, 3], gxx[3, 3]
        if abs(tx) + abs(tz) < 1e-6: tang = s.rng.random() * math.pi
        else: tang = math.atan2(tz, tx)
        side = 1 if s.rng.random() < .5 else -1
        w = w0 * math.exp(s.rng.normal(0, .2)); d = d0 * math.exp(s.rng.normal(0, .2))
        dpl = math.hypot(x, z + 66); dens = math.exp(-dpl / 110)
        setb = 1.5 + 3.5 * (1 - dens) + s.rng.random() * 1.5
        off = setb + d / 2
        nx, nz = -math.sin(tang) * side, math.cos(tang) * side
        px, pz = x + nx * off, z + nz * off
        # door faces the path: building depth axis along the normal; jitter keeps rows from lining up
        yaw = math.atan2(nz, nx) - math.pi / 2 + math.radians(s.rng.normal(0, 7))
        pr, pc = cell(px, pz)
        if not (2 <= pr < NZ - 2 and 2 <= pc < NX - 2): rej('edge'); continue
        fp = footprint(px, pz, w, d, yaw)
        ok = True; hs = []
        for fx, fz in fp + [(px, pz)]:
            fr, fc = cell(fx, fz)
            if not (0 <= fr < NZ and 0 <= fc < NX) or SEA[fr, fc] or SL[fr, fc] >= .45 or RD[fr, fc] < 5: ok = False; rej('terrain'); break
            if s.occ[fr, fc] or s.tread[fr, fc] >= 6: ok = False; rej('occ_or_path'); break
            hs.append(H[fr, fc])
        if not ok: continue
        if max(hs) - min(hs) > 3.2: rej('slope'); continue
        # clearance from other buildings, 1.5 m gap in dense core, 3 m outside
        gap = 1.5 + 2 * (1 - dens)
        for b in s.blds:
            if math.hypot(b['x'] - px, b['z'] - pz) < (b['r'] + math.hypot(w, d) / 2 + gap): ok = False; rej('gap'); break
        if not ok: continue
        # view corridor V1/V2 wedge for towers and villas: keep a 7 degree half-angle wedge up the axis free of tall
        if tall and abs(px) < 7 + .12 * abs(pz + 66) and pz < -40: continue
        nb = sum(1 for b in s.blds if math.hypot(b['x'] - px, b['z'] - pz) < 18)
        score = 2.0 * afford(s, name, px, pz) + 1.0 * min(nb, 5) / 5 + 1.5 * (1 - max(SL[pr, pc] - .05, 0) * 4) + s.rng.random() * .6
        if best is None or score > best[0]: best = (score, px, pz, w, d, yaw, fp, nx, nz)
    if best is None: return None
    _, px, pz, w, d, yaw, fp, nx, nz = best
    b = dict(name=name, x=px, z=pz, w=w, d=d, yaw=yaw, fp=fp, r=math.hypot(w, d) / 2, st=st, door=(px - nx * (d / 2 + 1.2), pz - nz * (d / 2 + 1.2)))
    s.blds.append(b)
    for fx, fz in fp + [(px, pz)]:
        r, c = cell(fx, fz); s.occ[max(0,r-1):r+2, max(0,c-1):c+2] = True
    r, c = cell(px, pz); s.occ[max(0, r-int(d/4)):r+int(d/4)+1, max(0, c-int(w/4)):c+int(w/4)+1] = True
    return b

STAGE_MIX = {  # hamlet, village, town
 0: dict(hovel=.5, house=.3, workshop=.2),
 1: dict(hovel=.34, house=.30, shop=.12, workshop=.11, villa=.09, tower=.0),
 2: dict(hovel=.30, house=.28, shop=.12, workshop=.10, villa=.14, tower=.06)}
UNLOCK = {0: ['gate', 'house', 'swallow', 'mason', 'bakery', 'fields', 'ledge'], 6: ['sawpit'], 14: ['plaza', 'mill'], 26: ['quarry'],
          34: ['echoes'], 48: ['lantern'], 80: ['crown']}
def pioneer(s, name, hub):
    """a new desire line out to open ground next to the edge of town, so frontage keeps appearing"""
    best = None
    for _ in range(80):
        r = int(s.rng.integers(4, NZ - 4)); c = int(s.rng.integers(4, NX - 4)); x, z = world(r, c)
        if SEA[r, c] or SL[r, c] > .22 or s.occ[r, c] or RD[r, c] < 7 or s.tread[r, c] >= 3: continue
        if s.blds:
            dn = min(math.hypot(b['x'] - x, b['z'] - z) for b in s.blds)
            if dn > 45: continue
        else: dn = 20
        sc = afford(s, name, x, z) + .8 * math.exp(-dn / 30) + s.rng.random() * .4
        if best is None or sc > best[0]: best = (sc, x, z)
    if best: s.route(hub, (best[1], best[2]), 6)
def run(seed, n=150, snaps=()):
    s = World(seed); hub = ANCH['house']; YARDS.clear(); frames = {}; live = []
    def unlock(k):
        live.append(k)
        if k in ('mason', 'sawpit', 'quarry', 'fields', 'mill', 'bakery', 'ledge'): YARDS.append(ANCH[k])
        if k == 'gate': s.route(hub, ANCH[k], 8)
        elif k == 'house': pass
        elif k == 'swallow': s.route(hub, ANCH[k], 8)
        elif k == 'plaza': s.route(hub, ANCH[k], 6)
        else: s.route(hub if k not in ('echoes', 'lantern', 'crown') else ANCH['plaza'], ANCH[k], 8 if k in ('mason', 'bakery', 'fields', 'ledge') else 5)
    for i in range(n + 1):
        for k in UNLOCK.get(i, []): unlock(k)
        if i in snaps: frames[i] = (s.tread.copy(), [dict(b) for b in s.blds])
        if i == n: break
        stage = 0 if i < 40 else (1 if i < 100 else 2)
        if i == 40: hub = ANCH['plaza']
        mix = STAGE_MIX[stage]
        if i % 3 == 2: pioneer(s, 'house', hub)
        name = s.rng.choice(list(mix), p=np.array(list(mix.values())) / sum(mix.values()))
        b = place(s, name)
        if b is None: b = place(s, 'house', 600)
        if b is None: continue
        dx, dz = b['door']
        s.route((dx, dz), hub, 6)
        wk = YARDS[s.rng.integers(len(YARDS))] if (b['st'] <= 2 and YARDS) else hub
        if s.rng.random() < .6: s.route((dx, dz), wk, 3)
        if i % 9 == 8 and len(s.blds) > 3:
            a, c2 = s.rng.choice(len(s.blds), 2, replace=False); s.route(s.blds[a]['door'], s.blds[c2]['door'], 2)
    s.frames = frames; return s

def grid_baseline(seed, n=150):
    s = World(seed); rng = s.rng; blds = []; step = 24
    cand = [(x, z) for x in range(-150, 150, step) for z in range(-130, 0, step) if not SEA[cell(x, z)] and SL[cell(x, z)] < .2 and RD[cell(x, z)] > 6 and math.hypot(x, z + 66) > 30]
    cand.sort(key=lambda p: math.hypot(p[0], p[1] + 66))
    for (x, z) in cand[:n]:
        name = rng.choice(list(MIX), p=np.array(list(MIX.values())) / sum(MIX.values())); w, d, st, t = TYPES[name]
        blds.append(dict(name=name, x=x, z=z, w=w, d=d, yaw=0, fp=footprint(x, z, w, d, 0), r=math.hypot(w, d) / 2, st=st))
    s.blds = blds
    # grid streets: straight lines between grid rows
    for x in range(-150, 150, step): s.routes.append(np.array([(x + step / 2, -130), (x + step / 2, 0)], float))
    for z in range(-130, 0, step): s.routes.append(np.array([(-150, z + step / 2), (150, z + step / 2)], float))
    for p in s.routes:
        for t in np.linspace(0, 1, int(np.hypot(*(p[-1]-p[0]))//1)+2):
            q = p[0] + (p[-1]-p[0]) * t; r, c = cell(q[0], q[1])
            if 0 <= r < NZ and 0 <= c < NX: s.tread[r, c] = 10
    return s

# ---------------- metrics ----------------
def resample(p, step=4.0):
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    if d[-1] < 3 * step: return None
    t = np.arange(0, d[-1], step); return np.c_[np.interp(t, d, p[:, 0]), np.interp(t, d, p[:, 1])]
def turn_stats(routes):
    tot_turn = 0; tot_len = 0; longest = 0; sin = []
    for p in routes:
        q = resample(p)
        if q is None or len(q) < 4: continue
        h = np.arctan2(*np.diff(q, axis=0).T[::-1]); dh = np.degrees(np.abs((np.diff(h) + np.pi) % (2 * np.pi) - np.pi))
        L = 4.0 * (len(q) - 1); tot_turn += dh.sum(); tot_len += L
        run_ = 0; acc = 0; best = 0   # longest run whose accumulated heading change stays under 10 degrees
        sgn = np.degrees(((np.diff(h) + np.pi) % (2 * np.pi)) - np.pi)
        i = 0
        for j in range(len(sgn)):
            acc = 0; k = j
            while k < len(sgn) and abs(sgn[j:k + 1].sum()) < 10 and np.abs(sgn[j:k + 1]).max() < 10: k += 1
            best = max(best, (k - j + 1) * 4.0)
        longest = max(longest, best)
        chord = np.hypot(*(p[-1] - p[0]))
        if chord > 30: sin.append(np.hypot(*np.diff(p, axis=0).T).sum() / chord)
    return tot_turn / max(tot_len, 1) * 10, longest, (float(np.mean(sin)) if sin else 1.0)
def heading_entropy(routes):
    hs = []
    for p in routes:
        q = resample(p)
        if q is None: continue
        h = np.degrees(np.arctan2(*np.diff(q, axis=0).T[::-1])) % 180; hs += list(h)
    hist, _ = np.histogram(hs, bins=18, range=(0, 180)); p = hist / max(hist.sum(), 1); p = p[p > 0]
    return float(-(p * np.log(p)).sum() / math.log(18))
def row_len(blds, maxgap=30):
    best = 1; n = len(blds)
    for i in range(n):
        a = blds[i]; ang = a['yaw'] % math.pi
        for j in range(i + 1, n):
            b = blds[j]
            if abs(((b['yaw'] % math.pi) - ang + math.pi / 2) % math.pi - math.pi / 2) > math.radians(8): continue
            dx, dz = b['x'] - a['x'], b['z'] - a['z']
            if math.hypot(dx, dz) > maxgap * 4 or math.hypot(dx, dz) < 1: continue
            ux, uz = math.cos(ang), math.sin(ang)
            for ax_, az_ in ((ux, uz), (-uz, ux)):   # row along facade axis or along door axis
                if abs(dx * az_ - dz * ax_) / 1 > 2.0 or abs(dx * ax_ + dz * az_) < 0.01: continue
                grp = [k for k in range(n) if abs(((blds[k]['x'] - a['x']) * az_ - (blds[k]['z'] - a['z']) * ax_)) < 2.0 and abs(((blds[k]['yaw'] % math.pi) - ang + math.pi / 2) % math.pi - math.pi / 2) < math.radians(8)]
                if len(grp) > 1:
                    pr = sorted(((blds[k]['x'] - a['x']) * ax_ + (blds[k]['z'] - a['z']) * az_) for k in grp)
                    run_ = 1
                    for u, v in zip(pr[:-1], pr[1:]):
                        if v - u <= maxgap: run_ += 1; best = max(best, run_)
                        else: run_ = 1
    return best
def metrics(s):
    B = s.blds; area = np.array([b['w'] * b['d'] for b in B]); yaws = np.array([b['yaw'] for b in B])
    turn, longest, sinu = turn_stats(s.routes)
    R = np.hypot(np.cos(2 * yaws).mean(), np.sin(2 * yaws).mean())
    # nearest-neighbour gap variance
    P = np.array([(b['x'], b['z']) for b in B]); D = np.hypot(*(P[:, None] - P[None]).transpose(2, 0, 1)); np.fill_diagonal(D, 1e9); nn = D.min(1)
    # blocks: free-space regions further than 4 m from any path and not building
    path = s.tread >= 6; occ = s.occ & ~s.fixed
    free = ~path & ~occ & ~SEA & (SL < .45)
    pathdist = distance_transform_edt(~path) * C
    free_core = free & (pathdist > 3)
    # blocks as regions of land enclosed by paths: label cells not on a path, within the built area
    land = ~path & ~SEA & (SL < .45)
    lab = measure.label(land, connectivity=1)
    cx, cz = np.mean(P[:, 0]), np.mean(P[:, 1])
    iq = []; areas = []
    for rp in measure.regionprops(lab):
        a = rp.area * C * C
        if 600 < a < 20000 and rp.perimeter > 0:
            iq.append(4 * math.pi * rp.area / (rp.perimeter ** 2)); areas.append(a)
    iq = np.array(iq) if iq else np.array([0.]); areas = np.array(areas) if areas else np.array([1.])
    dpl = np.hypot(P[:, 0], P[:, 1] + 66); inner = (dpl < 40).sum() / (math.pi * 40 ** 2); outer = ((dpl > 90) & (dpl < 150)).sum() / (math.pi * (150 ** 2 - 90 ** 2))
    onpath = sum(1 for b in B if path[cell(b['x'], b['z'])])
    front = np.mean([distance_transform_edt(~path)[cell(b['x'], b['z'])] * C < 14 for b in B])
    return dict(n=len(B), turn_deg_per10m=round(turn, 1), longest_straight_m=round(longest), sinuosity=round(sinu, 2), heading_entropy=round(heading_entropy(s.routes), 2),
        plot_area_cv=round(float(area.std() / area.mean()), 2), yaw_dispersion=round(float(1 - R), 2), max_row=row_len(B),
        nn_gap_cv=round(float(nn.std() / nn.mean()), 2), block_iq_mean=round(float(iq.mean()), 2), block_iq_cv=round(float(iq.std() / max(iq.mean(), 1e-6)), 2),
        block_area_cv=round(float(areas.std() / areas.mean()), 2), n_blocks=len(iq), density_ratio=round(inner / max(outer, 1e-6), 1),
        on_path=onpath, frontage_ok=round(float(front), 2))

def draw(ax, s, title, tread=None, blds=None):
    ls = LightSource(315, 38); rgb = ls.shade(np.clip(H, -14, 70), cmap=plt.cm.Greys, blend_mode='soft', vert_exag=2.4, dx=2, dy=2, vmin=-14, vmax=75)
    ax.imshow(rgb[..., :3] * np.array([.92, .95, .86]), extent=[X0, X0 + NX * C, Z0, Z0 + NZ * C], origin='lower', alpha=.55)
    t = s.tread if tread is None else tread; m = np.ma.masked_less(t, 6)
    ax.imshow(m, extent=[X0, X0 + NX * C, Z0, Z0 + NZ * C], origin='lower', cmap='YlOrBr', vmin=0, vmax=60, alpha=.9, interpolation='nearest')
    col = dict(hovel='#b98a62', house='#d9b56a', shop='#e2873a', workshop='#8d99a8', villa='#8fb0a0', tower='#7c6bb0')
    for b in (s.blds if blds is None else blds): ax.add_patch(Polygon(b['fp'], fc=col[b['name']], ec='k', lw=.4))
    for k, (x, z) in ANCH.items(): ax.plot(x, z, 'o', color='#1b2250', ms=4); ax.text(x + 2, z + 2, k, fontsize=5.5)
    ax.set_xlim(-170, 170); ax.set_ylim(-215, 14); ax.set_aspect('equal'); ax.set_title(title, fontsize=9); ax.tick_params(labelsize=5)

if __name__ == '__main__':
    res = {'organic': [], 'grid': []}
    s1 = None
    for seed in (1, 2, 3, 4, 5):
        s = run(seed, 150, snaps=(8, 40, 150) if seed == 1 else ())
        res['organic'].append(metrics(s)); res['grid'].append(metrics(grid_baseline(seed)))
        if seed == 1: s1 = s; g1 = grid_baseline(seed)
    keys = [k for k in res['organic'][0]]
    summ = {m: {k: round(float(np.mean([r[k] for r in res[m]])), 2) for k in keys} for m in res}
    summ['range_organic'] = {k: [min(r[k] for r in res['organic']), max(r[k] for r in res['organic'])] for k in keys}
    print(json.dumps(summ, indent=1)); json.dump(summ, open(OUT + 'growth-metrics.json', 'w'), indent=1)
    fig, axs = plt.subplots(1, 3, figsize=(16, 6.4))
    for ax, n in zip(axs, (8, 40, 150)):
        t, bl = s1.frames[n]; draw(ax, s1, {8:'Hamlet: 8 buildings',40:'Village: 40 buildings',150:'Town: 150 buildings'}[n], t, bl)
    plt.tight_layout(); plt.savefig(OUT + '08-growth-stages.png', dpi=120); plt.close()
    fig, axs = plt.subplots(1, 2, figsize=(15, 6.6)); draw(axs[0], s1, 'Organic growth, 150 buildings (prototype)'); draw(axs[1], g1, 'Grid baseline, same count (what we do not want)')
    plt.tight_layout(); plt.savefig(OUT + '09-organic-vs-grid.png', dpi=120); plt.close()
