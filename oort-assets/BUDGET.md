# Size and format budget

Measured with the generator output on 26 Nov 2026 (86 WebP files).

## Delivery (what the browser downloads)
| Group | Files | Bytes |
| --- | --- | --- |
| Albedo (48: 13 materials x 3 ages, 4 single, 5 cloth tints) | 48 | 2.34 MB |
| Normal | 17 | 1.59 MB |
| Roughness | 17 | 0.25 MB |
| Palette atlases (4 x 1024) | 4 | 0.88 MB |
| **Whole set** | 86 | **5.06 MB** |

Plan: ship the 4 atlases (0.88 MB) with the first load. Stream per-material 512 sets on demand: a typical set (3 ages of albedo, normal, rough) is about 0.25 to 0.5 MB.

Format: **WebP now** (Pillow, quality 88 albedo, 92 normal, 85 roughness). WebP is a download format only, the GPU gets RGBA8 after decode (1.4 MB per 512 map with mips, 5.6 MB per 1024 atlas). **KTX2 (Basis UASTC for albedo and normal, ETC1S for roughness) is the target**: it stays compressed on the GPU. Script: `scripts/ktx2-encode.sh`, untested here.

## GPU memory (with full mip chain, x 1.33)
| Format | 512 map | 1024 atlas |
| --- | --- | --- |
| RGBA8 (WebP decoded) | 1.40 MB | 5.59 MB |
| BC7 / ASTC 4x4 (8 bpp) | 0.35 MB | 1.40 MB |
| BC1 / ETC2 RGB (4 bpp), albedo only | 0.17 MB | 0.70 MB |
| BC5 normal (8 bpp, 2 channels) | 0.35 MB | 1.40 MB |

Budget lines (compressed): atlas set 5.6 MB resident (4 x 1024 at BC7). Cloth 3 maps about 0.5 to 1 MB. Hero materials stream, cap about 8 MB for hero sets in memory, so total texture memory for the environment stays at or under 16 MB. With WebP decoded to RGBA8 the same content would be 5.6 MB x 4 = 22 MB for atlases alone, which is why KTX2 matters for mobile.

## Rules
- 512 px is the maximum for any tile texture. 1024 only for atlases.
- Normals and roughness are shared across the three ages, only albedo changes. Do not add per-age normals.
- A new material must fit the list in `materials.json`, with tile size in metres, and stay under 120 KB per albedo and 200 KB per normal at 512 px (current largest: gravel normal, 189 KB).
