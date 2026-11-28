// save held festivals so a resumed game does not repeat one (weather.ADOPT.md)
if(typeof FS!=='undefined'&&FS.S)OORT.save.register('festivals',{version:1,order:59,save:()=>({held:[...FS.S.held],count:FS.U.count}),load:d=>{if(d){FS.S.held=new Map(d.held||[]);FS.U.count=d.count||0}}});
