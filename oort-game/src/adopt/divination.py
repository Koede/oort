# adopt group "divination" (issues #19, #43). Run by build.py just before the final write (see src/adopt/README.md).
# #43: the home divining pool (HOUSE_13) shows today's Murmur omen verse first, from FIN1.pool.extra(day) in finish1.js.
# Until now nothing called it, so the pool showed only the town line. One rep on base.html's home poolExtra hook.
# Verse is stable for the day and never repeats back to back (divine.js rollPattern enforces the no-repeat rule; tested 5000 days).
rep("poolExtra(){const L=lots.filter(l=>l.active&&!l.done).sort((a,b)=>(b.placed/b.ps.length)-(a.placed/a.ps.length))[0];return `",
    "poolExtra(){const L=lots.filter(l=>l.active&&!l.done).sort((a,b)=>(b.placed/b.ps.length)-(a.placed/a.ps.length))[0];let V='';try{if(typeof FIN1!=='undefined'&&FIN1.pool)V=FIN1.pool.extra(day)}catch(e){}return (V?V+' ':'')+`")
