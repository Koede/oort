# Game Bible credits: Anny body model

**Anny** ("a human model for every body"), by NAVER LABS Europe.
- Repository: https://github.com/naver/anny
- Package: https://pypi.org/project/anny/ (version used: 0.6.2)
- Paper: "Human Mesh Modeling for Anny Body", arXiv 2511.03589, https://arxiv.org/abs/2511.03589
- Blog: https://europe.naverlabs.com/blog/anny-a-free-to-use-3d-human-parametric-model-for-all-ages/

Licence terms (from the repository README and LICENSE):
- Anny code: Copyright (c) 2025 NAVER Corp., Apache License 2.0. We do not ship the code; only meshes baked from it. If the Python code is ever redistributed, keep its LICENSE and NOTICE.
- Body mesh, shape targets, rigs and skin weights (`data/mpfb2`): MakeHuman assets adapted from MPFB2, CC0 1.0 Universal. Commercial use, changes and redistribution allowed, no attribution required (we credit anyway).
- Facial actions (`data/faceunits01`): Face Units asset pack by Mika Suominen, CC0 1.0. Not used in Selvari's spike.
- Not to be used: the `smplx` and `smpl` topologies and `pip install anny[smpl]` (non-commercial only), and anything from `noncommercial.zip`.

What we used for Selvari (26 Nov 2026): topology `anny` (eyes and tongue removed), rig `game_engine` (53 bones), default CC0 data only. Checked after export: no `noncommercial` folder was downloaded; the local cache holds only Anny's own computed model data. Her head, ears, face texture, hair, goggles and clothes are our own procedural work and contain no Anny or third-party assets.

Suggested credit line: "Character bodies built with Anny by NAVER LABS Europe (Apache 2.0 code, CC0 MakeHuman/MPFB2 assets)."
