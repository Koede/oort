# adopt group: goals. A sixth page, "Goals", in the Steward's Ledger (modules/ledger.js) listing the 25 milestones (modules/milestones.js) as Done or Not yet.
# Quiet by design (Forest): no hints, no next-up list, no percentage bar, no nags. Reads MILE.view() only; hides itself if MILE is not in the build.
# Edits only the inlined ledger text through rep(); no new top-level names. Needs MILE.install(OORT) called elsewhere so MILE state is saved and checked at dawn.
_GL_PAIRS=[
 ("['cove','Cove & Court'],['steer','Steering']];","['cove','Cove & Court'],['steer','Steering'],['goals','Goals']];"),
 (" return R}\n// ---- actions (each calls the owning module",
  " if(tab==='goals'){const M=safe(()=>gv('MILE'),null),v=M&&safe(()=>M.view(),null);\n"
  "  if(!v)add('Goals','not in this build');else{add('Goals',`${v.done} of ${v.total} marked`,'Reached by what the town is, never by the calendar.');\n"
  "   for(const g of v.list)add(g.title,g.done?'Done':'Not yet',g.done?g.text:'')}}\n"
  " return R}\n// ---- actions (each calls the owning module"),
 ("let n=-1;if(/^Digit[1-5]$/.test(c))","let n=-1;if(/^Digit[1-6]$/.test(c))"),
 ("Keys: 1 to 5 or Left/Right turn pages","Keys: 1 to 6 or Left/Right turn pages"),
]
for _a,_b in _GL_PAIRS:rep(_a,_b)
