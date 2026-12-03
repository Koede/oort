#!/usr/bin/env python3
"""Generates the original Kingdom of Oort UI icons: 64x64 grid, bold single-colour silhouettes,
fill/stroke = currentColor so CSS recolours them. Run: python3 gen_icons.py  (writes svg/, icons.json, sheet.svg)"""
import json, os
OUT = os.path.dirname(os.path.abspath(__file__))
def circ(cx, cy, r):
    return f"M{cx-r} {cy}a{r} {r} 0 1 0 {2*r} 0a{r} {r} 0 1 0 {-2*r} 0z"
def P(d, ev=True): return f'<path fill-rule="{"evenodd" if ev else "nonzero"}" d="{d}"/>'
def S(d, w=5): return f'<path d="{d}" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def SC(cx, cy, r, w=5): return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="currentColor" stroke-width="{w}"/>'
def badge(sym): return P("M8 8H56V32C56 46 44 54 32 60C20 54 8 46 8 32z " + sym)

I = {}  # group -> {name: svg-inner}
I["needs"] = {
 "water": P("M32 5C32 5 13 28 13 40a19 19 0 0 0 38 0C51 28 32 5 32 5z M22 40q0 9 8 11q-4-5-4-11z"),
 "bread": P("M8 42C6 28 17 19 32 19C47 19 58 28 56 42C56 48 52 50 48 50H16C12 50 8 48 8 42z M20 28L25 26L29 40L24 42z M30 25H35L36 39H31z M40 26L45 28L40 42L36 40z"),
 "bricks": ''.join(f'<rect x="{x}" y="{y}" width="{w}" height="11" rx="2"/>' for x,y,w in [(5,10,25),(34,10,25),(5,26,34),(43,26,16),(5,42,16),(25,42,34)]),
 "workers": f'<circle cx="23" cy="20" r="8"/><circle cx="43" cy="23" r="7"/>' + P("M6 54a17 17 0 0 1 34 0z M34 54q2-17 14-17q12 0 14 17z", False),
 "housing": P("M10 34C10 18 22 8 32 8C42 8 54 18 54 34z M12 38H52V57H12z M28 57V47a4 4 0 0 1 8 0V57z"),
 "mood": P(circ(32,32,26) + circ(23,25,4) + circ(41,25,4) + "M19 38q13 15 26 0q-2-2-4 0q-9 8-18 0q-2-2-4 0z"),
}
I["tools"] = {
 "trowel": P("M6 57L22 28L38 38z", False) + S("M31 32L53 10", 8),
 "hammer": '<g transform="rotate(45 32 32)"><rect x="28" y="20" width="8" height="42" rx="3"/><rect x="12" y="6" width="40" height="16" rx="3"/></g>',
 "chisel": '<g transform="rotate(45 32 32)"><rect x="25" y="2" width="14" height="30" rx="3"/><path d="M27 34H37L35 60H29z"/></g>',
 "saw": P("M4 22H52V34L47 42L42 34L37 42L32 34L27 42L22 34L17 42L12 34L4 34z", False) + '<rect x="50" y="14" width="10" height="28" rx="4"/>',
 "pickaxe": S("M8 28Q32 2 56 28", 9) + S("M32 16V58", 7),
 "hod": P("M5 18L40 6L59 30L24 44z", False) + S("M24 44L17 58", 7),
}
I["goods"] = {
 "plank": P("M5 20H59V44H5z M11 28H31V32H11z M36 34H53V38H36z"),
 "log": P(circ(32,32,27) + circ(32,32,19) + circ(32,32,11) + circ(32,32,4)),
 "brick": P("M5 18H59V46H5z M13 27H27V37H13z M37 27H51V37H37z"),
 "stone-block": P("M32 5L58 18L32 31L6 18z M6 23L30 35V59L6 47z M58 23L34 35V59L58 47z", False),
 "wheat": S("M32 60V22", 4) + ''.join(f'<ellipse cx="{x}" cy="{y}" rx="5" ry="9" transform="rotate({a} {x} {y})"/>' for x,y,a in [(23,34,-32),(41,34,32),(24,22,-32),(40,22,32)]) + '<ellipse cx="32" cy="10" rx="5" ry="10"/>',
 "barrel": P("M16 6H48C58 22 58 42 48 58H16C6 42 6 22 16 6z M10 19H54V24H10z M10 40H54V45H10z"),
 "cart": P("M4 14H44L52 36H10z M46 22H60V28H48z", False) + SC(22,48,9,5) + S("M44 36L58 52", 5),
}
I["places"] = {
 "forge": P("M5 20H52C52 27 45 30 40 30V36H47V48H17V36H24V30C14 30 10 26 5 20z M52 20H60L52 25z"),
 "bakery": P("M8 56V36C8 22 18 12 28 12H36C46 12 56 22 56 36V56z M23 56V44a9 9 0 0 1 18 0V56z") + '<rect x="42" y="2" width="9" height="14" rx="2"/>',
 "weigh-house": S("M32 10V54") + S("M8 16H56") + S("M18 56H46") + P("M8 16L1 36H15z M56 16L49 36H63z", False),
 "seers-hall": P("M3 32C14 12 50 12 61 32C50 52 14 52 3 32z " + circ(32,32,11) + circ(32,32,5)),
 "market-stall": P("M5 22L11 7H53L59 22a6.5 6.5 0 0 1-13 0a6.5 6.5 0 0 1-13 0a6.5 6.5 0 0 1-13 0a6.5 6.5 0 0 1-13 0z", False) + '<rect x="8" y="32" width="48" height="9" rx="2"/>' + S("M12 41V58M52 41V58", 5),
 "well": P("M6 24L32 6L58 24z", False) + S("M16 24V40M48 24V40", 5) + P("M10 40H54V58H10z M24 46H40V52H24z"),
 "quarry": P("M2 57L21 19L32 36L42 24L62 57z M21 28L16 38H26z", True),
 "great-tower": P("M20 28C20 16 26 9 32 3C38 9 44 16 44 28z M22 30H42V52H22z M16 52H48V60H16z M28 38V46a4 4 0 0 0 8 0V38z"),
 "cave": P("M5 59V34C5 14 19 5 32 5C45 5 59 14 59 34V59z M19 59V41C19 31 25 24 32 24C39 24 45 31 45 41V59z"),
 "home": P("M32 5L59 30H50V58H14V30H5z M27 58V44a5 5 0 0 1 10 0V58z"),
 "stair": P("M5 59V46H19V33H33V20H47V7H59V59z", False),
}
I["stations"] = {
 "station-hands": badge("M18 17h4v11h-4z M24 15h4v13h-4z M30 14h4v14h-4z M36 16h4v12h-4z M18 29H40V38C40 43 36 46 31 46H27C22 46 18 43 18 38z"),
 "station-trades": badge("M18 20H44C44 25 39 27 37 27V31H42V37H20V31H25V27C21 27 18 25 18 20z"),
 "station-keepers": badge(circ(32,22,6) + "M29 29H35L38 42H26z"),
 "station-tower": badge("M23 40V27C23 21 28 17 32 14C36 17 41 21 41 27V40z"),
 "station-court": badge("M17 41L18 21L26 30L32 19L38 30L46 21L47 41z"),
}
I["markers"] = {
 "quest-available": SC(32,32,25,5) + S("M32 15V35",6) + '<circle cx="32" cy="45" r="3.8"/>',
 "quest-active": SC(32,32,25,5) + S("M23 25a9 9 0 1 1 13 8q-4 3-4 8",5) + '<circle cx="32" cy="48" r="3.4"/>',
 "quest-done": SC(32,32,25,5) + S("M20 33L29 42L45 22",6),
 "pin": P("M32 61C32 61 11 40 11 25a21 21 0 0 1 42 0C53 40 32 61 32 61z " + circ(32,25,8)),
 "queue": ''.join(f'<circle cx="11" cy="{y}" r="5"/><rect x="22" y="{y-4}" width="38" height="8" rx="3"/>' for y in (14,32,50)),
}
I["records"] = {
 "journal": P("M10 6H50a6 6 0 0 1 6 6V58H16a6 6 0 0 1-6-6z M20 18H46V24H20z M20 31H40V37H20z"),
 "ledger": P("M6 8H58V56H6z M12 15H52V21H12z M12 28H27V34H12z M33 28H52V34H33z M12 41H27V47H12z M33 41H52V47H33z"),
 "blueprint": P("M6 8H58V56H6z M32 15L50 31H45V47H19V31H14z", True),
}
I["coins"] = {
 "drip": P("M32 5C40 15 50 26 50 38a18 18 0 0 1-36 0C14 26 24 15 32 5z"),
 "shell": P("M32 7C14 7 5 28 5 44C5 52 12 57 32 57C52 57 59 52 59 44C59 28 50 7 32 7z M31 20H33V54H31z M19 25H21V54H19z M43 25H45V54H43z M9 35H11V54H9z M53 35H55V54H53z"),
 "ring": P(circ(32,38,21) + circ(32,38,12)) + '<circle cx="32" cy="12" r="7"/>',
}

os.makedirs(os.path.join(OUT, "svg"), exist_ok=True)
flat = []
for g, d in I.items():
    for n, inner in d.items():
        svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" fill="currentColor">{inner}</svg>'
        open(os.path.join(OUT, "svg", n + ".svg"), "w").write(svg)
        flat.append({"group": g, "name": n, "inner": inner})
json.dump(flat, open(os.path.join(OUT, "icons.json"), "w"), indent=0)
cols = 10; cell = 90
rows = (len(flat) + cols - 1) // cols
cells = ''.join(f'<g transform="translate({(i%cols)*cell+13} {(i//cols)*cell+8})" color="#ece6d4">{f["inner"]}</g><text x="{(i%cols)*cell+45}" y="{(i//cols)*cell+84}" font-size="8" text-anchor="middle" fill="#9eacc2" font-family="sans-serif">{f["name"]}</text>' for i, f in enumerate(flat))
open(os.path.join(OUT, "sheet.svg"), "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {cols*cell} {rows*cell}" fill="currentColor"><rect width="100%" height="100%" fill="#0d1522"/>{cells}</svg>')
print(len(flat), "icons")
