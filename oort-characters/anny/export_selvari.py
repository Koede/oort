"""Export one Anny adult body for Selvari as a skinned glTF (GLB) with morph targets.
Uses only the default CC0 MakeHuman/MPFB2 data (topology 'anny', rig 'game_engine')."""
import anny, torch, warnings, numpy as np, json, struct, sys
import fast_simplification as fs
warnings.filterwarnings("ignore")
OUT = sys.argv[1] if len(sys.argv) > 1 else "out"
TARGET_TRIS = int(sys.argv[2]) if len(sys.argv) > 2 else 10000

m = anny.Anny(rig="game_engine", topology="anny-noeyes-notongue", local_changes="default", skinning_method="lbs")
L = list(m.bone_labels); parents = list(m.bone_parents)
# Selvari: slim, tall, long-legged young elven woman
PHEN = dict(gender=0.0, age=0.42, muscle=0.35, weight=0.18, height=0.55, proportions=1.0)
LOC = {'measure-neck-height-incr': 0.45, 'measure-waist-circ-incr': -0.6, 'upperlegs-height-incr': 0.5,
       'measure-lowerleg-height-incr': 0.4, 'l-hand-scale-incr': -0.35, 'r-hand-scale-incr': -0.35,
       'l-hand-fingers-length-incr': 0.25, 'r-hand-fingers-length-incr': 0.25,
       'measure-shoulder-dist-incr': -0.3, 'torso-scale-depth-incr': -0.2, 'measure-neck-circ-incr': -0.5,
       'breast-volume-vert-up': 0.2}
LOC = {k: v for k, v in LOC.items() if k in m.local_change_labels}
def rest(ph=PHEN, lc=LOC):
    with torch.no_grad():
        o = m.forward(phenotype_kwargs=ph, local_changes_kwargs=lc)
    return o['rest_vertices'][0].double().numpy(), o['rest_bone_poses'][0].double().numpy()
V, P = rest()
# morph targets made from Anny itself
lc_b = dict(LOC); lc_b['torso-scale-depth-incr'] = LOC.get('torso-scale-depth-incr', 0) + 0.35
lc_b['measure-frontchest-dist-incr'] = 0.25
Vb, _ = rest(lc=lc_b)                      # Breath (chest expands)
ph_f = dict(PHEN); ph_f['weight'] = 0.55
Vf, _ = rest(ph=ph_f)                      # Fuller (weight axis)
MORPHS = {'Breath': Vb - V, 'Fuller': Vf - V}

F = m.faces.numpy().astype(np.int64)
BI = m.vertex_bone_indices.numpy(); BW = m.vertex_bone_weights.double().numpy()
# per-vertex dense weight row helper
def wdense(idx):
    W = np.zeros((len(idx), len(L)))
    for k in range(BI.shape[1]):
        np.add.at(W, (np.arange(len(idx)), BI[idx, k]), BW[idx, k])
    return W
Wd = wdense(np.arange(len(V)))
# drop the realistic head: our own anime head replaces it
hi = L.index('head')
drop_v = Wd[:, hi] > 0.5
keepF = ~drop_v[F].any(1)
F = F[keepF]
used = np.unique(F); remap = -np.ones(len(V), int); remap[used] = np.arange(len(used))
V, Wd, F = V[used], Wd[used], remap[F]
MORPHS = {k: d[used] for k, d in MORPHS.items()}
tris_full = len(F); print("full height with head", V[:,2].max()-V[:,2].min())
# decimate (quadric), carry weights and morphs by averaging collapsed originals
red = 1 - TARGET_TRIS / len(F)
p0, f0, coll = fs.simplify(V.astype(np.float32), F.astype(np.int32), target_reduction=red, return_collapses=True)
V2, F2, imap = fs.replay_simplification(V.astype(np.float32), F.astype(np.int32), coll)
n2 = len(V2); cnt = np.bincount(imap, minlength=n2).astype(float)[:, None]
def avg(A):
    out = np.zeros((n2, A.shape[1])); np.add.at(out, imap, A); return out / np.maximum(cnt, 1)
# weights: take the kept vertex's own weights where possible (avoid smearing), else average
W2 = avg(Wd); MORPH2 = {k: avg(d) for k, d in MORPHS.items()}
# top-4 joints
J4 = np.argsort(-W2, 1)[:, :4]; Wt = np.take_along_axis(W2, J4, 1); Wt /= Wt.sum(1, keepdims=True)
# axis change: Anny Z-up facing -Y  ->  three.js Y-up facing +Z, feet on y=0
A = np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1]], float)
zmin = V[:, 2].min(); A[1, 3] = -zmin
def tv(X): return (A[:3, :3] @ X.T).T + A[:3, 3]
def td(X): return (A[:3, :3] @ X.T).T
V2 = tv(np.asarray(V2, float)); MORPH2 = {k: td(d) for k, d in MORPH2.items()}
Pw = np.einsum('ij,njk->nik', A, P)
local = []
for j in range(len(L)):
    p = parents[j]
    local.append(Pw[j] if p < 0 else np.linalg.inv(Pw[p]) @ Pw[j])
IBM = np.linalg.inv(Pw)
# normals
import trimesh
tm = trimesh.Trimesh(V2, F2, process=False); N = np.asarray(tm.vertex_normals)

# ---- write GLB ----
bin_ = bytearray(); views = []; accs = []
def add(arr, ctype, typ, target=None, minmax=False, norm=False):
    arr = np.ascontiguousarray(arr)
    while len(bin_) % 4: bin_.append(0)
    off = len(bin_); bin_.extend(arr.tobytes())
    v = {"buffer": 0, "byteOffset": off, "byteLength": arr.nbytes}
    if target: v["target"] = target
    views.append(v)
    a = {"bufferView": len(views) - 1, "componentType": ctype, "count": int(arr.shape[0]), "type": typ}
    if norm: a["normalized"] = True
    if minmax:
        a["min"] = arr.min(0).tolist(); a["max"] = arr.max(0).tolist()
    accs.append(a); return len(accs) - 1
iPos = add(V2.astype(np.float32), 5126, "VEC3", 34962, True)
iNor = add(N.astype(np.float32), 5126, "VEC3", 34962)
iJ = add(J4.astype(np.uint8), 5121, "VEC4", 34962)
iW = add(Wt.astype(np.float32), 5126, "VEC4", 34962)
tgts = [{"POSITION": add(MORPH2[k].astype(np.float32), 5126, "VEC3", 34962, True)} for k in MORPHS]
iIdx = add(F2.astype(np.uint16).reshape(-1), 5123, "SCALAR", 34963)
iIBM = add(np.stack([M.T.reshape(-1) for M in IBM]).astype(np.float32), 5126, "MAT4")
nodes = []
from scipy.spatial.transform import Rotation as R
for j, n in enumerate(L):
    M = local[j]; q = R.from_matrix(M[:3, :3]).as_quat()
    nd = {"name": n, "translation": M[:3, 3].tolist(), "rotation": q.tolist()}
    ch = [k for k in range(len(L)) if parents[k] == j]
    if ch: nd["children"] = ch
    nodes.append(nd)
mesh_node = len(nodes)
nodes.append({"name": "SelvariBody", "mesh": 0, "skin": 0})
root_bones = [j for j in range(len(L)) if parents[j] < 0]
nodes.append({"name": "Selvari", "children": root_bones + [mesh_node]})
landmarks = {n: Pw[j][:3, 3].round(5).tolist() for j, n in enumerate(L)}
gltf = {"asset": {"version": "2.0", "generator": "Oort Anny export (anny %s)" % anny.__version__,
         "copyright": "Body: Anny (NAVER LABS Europe), MakeHuman/MPFB2 assets CC0 1.0"},
        "scene": 0, "scenes": [{"nodes": [len(nodes) - 1]}], "nodes": nodes,
        "meshes": [{"name": "SelvariBody", "primitives": [{"attributes": {"POSITION": iPos, "NORMAL": iNor,
                    "JOINTS_0": iJ, "WEIGHTS_0": iW}, "indices": iIdx, "targets": tgts}],
                    "weights": [0] * len(tgts), "extras": {"targetNames": list(MORPHS)}}],
        "skins": [{"joints": list(range(len(L))), "inverseBindMatrices": iIBM, "skeleton": root_bones[0]}],
        "accessors": accs, "bufferViews": views, "buffers": [{"byteLength": len(bin_)}],
        "extras": {"phenotype": PHEN, "local_changes": LOC, "landmarks": landmarks,
                   "tris_full_body_minus_head": int(tris_full), "tris": int(len(F2)), "verts": int(n2)}}
js = json.dumps(gltf, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
while len(bin_) % 4: bin_.append(0)
glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_))
glb += struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_)
open(f"{OUT}/selvari-body.glb", 'wb').write(glb)
print("full body minus head tris", tris_full, "-> decimated", len(F2), "verts", n2, "glb bytes", len(glb))
print("height m", V2[:, 1].max())
print({k: [round(x, 3) for x in landmarks[k]] for k in ['neck_01', 'head', 'spine_03', 'pelvis', 'hand_l', 'foot_l', 'ball_l', 'upperarm_l', 'lowerarm_l', 'thigh_l', 'calf_l', 'clavicle_l']})
