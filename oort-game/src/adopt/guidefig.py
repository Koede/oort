# adopt group: guidefig (guide shows one figure; pack Selvari kept out of the close-up toggle). Runs inside build.py via exec (rep, s available).
# Writes only this file. Every rep anchor must match exactly once in the built page; build.py asserts that.
#
# Bug: near the guide, chars.js hiPose toggles every child of her group (not keep-flagged) so the blue close-up figure shows and the
# other children hide. pkOn() adds the pink pack model to the same group with no keep flag, so when it attaches near her, both the
# pink model and the blue close-up can be visible, and the pack's hidden body parts come back whenever the toggle runs.
# Fix: the pack model is keep-flagged (the toggle never touches it), and while a pack model is on, the close-up root and the
# pack-hidden body parts stay hidden every frame, so only one figure of the guide shows at any distance.
rep("function pkOn(a,f){a.pk=f;a.pkHid=a.g.children.filter(c=>c.visible&&c!==a.carry);for(const c of a.pkHid)c.visible=false;a.g.add(f.w);PKL.on.add(a)}",
    "function pkOn(a,f){a.pk=f;a.pkHid=a.g.children.filter(c=>c.visible&&c!==a.carry);for(const c of a.pkHid)c.visible=false;a.g.add(f.w);f.w.keep=1;PKL.on.add(a)}")
rep("if(!near)return;if(!hero)hiC++;",
    "if(a.pk){C.root.visible=false;for(const c of a.pkHid||[])c.visible=false}if(!near)return;if(!hero)hiC++;")
