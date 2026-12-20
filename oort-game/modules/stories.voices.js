// Speech voices for stories.js. A voice = archetype x quirk x address term (44 x 10 x 12 = 5,280 voices).
// Lines are transformed after slot fill. No dashes in any text. Plain strings only.
(function(root){
// [name, mode, openers, closers, swaps[[word,replacement]]]
const ARCH=[
['Bluff dockhand','bold',['Right then.','Aye.','Hah.'],['That is the long and short.','And that is that.'],[['Hello','Ahoy'],['friend','mate']]],
['Dry clerk','formal',['Strictly speaking,','For the record,'],['Noted.','So it stands.'],[['very','rather']]],
['River poet','soft',['Listen, the water says,','As the river tells it,'],['So the water goes.','The river will remember.'],[['day','long river day']]],
['Bread philosopher','ramble',['Consider the loaf.','Funny thing about bread:'],['Rise, then rest, as the dough teaches.','Think on that.'],[['work','kneading']]],
['Stone counter','clip',['Count them.','Measured:'],['Twelve and true.','Level, near enough.'],[['many','a good many']]],
['Gull talker','bold',['Squawk. Ahem.','Hear this:'],['The gulls agree.','Loud, but true.'],[['bird','gull']]],
['Lantern gossip','ramble',['Between us,','Do not repeat this, but'],['You did not hear it from me.','Pass it on, quietly.'],[['said','whispered']]],
['Hurried courier','clip',['Quick,','No time, but'],['Must run.','Off I go.'],[['soon','now']]],
['Gentle elder','soft',['Ah, child of the lanes,','Now then, now then,'],['There, there.','Mind how you go.'],[['young','young one']]],
['Cheery barker','bold',['Step up!','Good news!'],['Come again!','What a day!'],[['good','grand']]],
['Formal steward','formal',['If I may,','With respect,'],['At your service.','I trust that is clear.'],[['yes','indeed'],['no','I fear not']]],
['Sleepy night owl','soft',['Mm. Yes.','Hm, where was I,'],['Hm. Sleepy.','Is it morning already?'],[['morning','far too early']]],
['Stern warden','clip',['Mark me.','Hear this.'],['That is all.','Remember it.'],[['maybe','not']]],
['Nervous apprentice','ramble',['Um, well,','Sorry, I think,'],['Sorry, was that all right?','I hope that made sense.'],[['sure','fairly sure']]],
['Proud craftsperson','bold',['Mark my work:','Well,'],['Made to last.','You will not find better.'],[['good','fine']]],
['Omen watcher','soft',['The signs say,','Mind the pillar, but'],['The pillar knows.','Watch the water.'],[['luck','omen']]],
['Weather watcher','ramble',['Sky was odd today, and','Wind is turning, so'],['Smell that? Rain.','Weather waits for no one.'],[['soon','before the next squall']]],
['Old sailor','bold',['Back when I sailed,','Heave to,'],['Fair winds.','Steady as she goes.'],[['hello','ahoy'],['home','harbour']]],
['Cliff climber','clip',['Up high,','Mind your footing:'],['Hold tight.','Do not look down.'],[['stairs','the long climb']]],
['Tide reader','soft',['Between tides,','When the water drops,'],['Tides turn.','Wait for the next ebb.'],[['later','at slack water']]],
['Market crier','bold',['Hear ye!','Fresh news:'],['Spread the word!','Fair and square!'],[['town','market town']]],
['Shy mumbler','soft',['Um... ','Oh, hm,'],['...sorry.','...if that is all right.'],[['hello','h... hello']]],
['Sing-song','soft',['La, la,','Hey-ho,'],['Hum hum.','There it is.'],[['happy','merry']]],
['Blunt speaker','clip',['Look.','Honestly,'],['Take it or leave it.','No offence.'],[['nice','all right']]],
['Teasing wit','bold',['Oh, you.','Do not look so grave,'],['Admit it, you liked that.','I jest. Mostly.'],[['funny','a riot']]],
['Wistful soul','soft',['Once,','I think often that'],['Ah, well.','Things pass.'],[['old','faraway']]],
['Cautious one','soft',['Carefully now,','I would say, if I may,'],['But do not take my word.','Best be sure.'],[['sure','nearly certain']]],
['Excitable talker','bold',['Oh! Oh!','Can you believe it,'],['Isn\'t it wonderful?','I could burst!'],[['good','amazing']]],
['Deadpan voice','clip',['Right.','As expected,'],['Thrilling.','Truly.'],[['great','adequate']]],
['Storyteller','ramble',['Now, listen,','Gather round,'],['And that is the tale.','That is how it was.'],[['once','long ago']]],
['Haggler\'s patter','ramble',['Between us, for a fair price,','Let me be honest:'],['I will not say twice.','Name your price.'],[['cheap','a steal']]],
['Scholar hedging','formal',['It is said that','By some accounts,'],['though sources differ.','or so the archive suggests.'],[['know','believe']]],
['Temple devotee','soft',['By the Rising Water,','Blessed be the flow,'],['May the water keep you.','So it rises.'],[['thanks','blessings']]],
['Mason measured','clip',['Measure twice:','Plumb and square,'],['Cut once.','True to the line.'],[['fine','straight']]],
['Baker\'s warmth','soft',['Fresh and warm,','Dear, taste first,'],['There is always a crust for you.','Warm hands, warm heart.'],[['hungry','peckish']]],
['Fisher\'s patience','ramble',['Wait. Wait,','Slowly,'],['Fish come to the patient.','Nothing rushes the tide.'],[['soon','eventually']]],
['Gardener of seasons','soft',['In its season,','Give it time,'],['Everything blooms in turn.','Water it, then wait.'],[['year','turning of seasons']]],
['Courtly manner','formal',['Pray,','With your leave,'],['I remain your servant.','Be well.'],[['hello','good day']]],
['Plain farmer','clip',['Well,','Reckon'],['Rain will tell.','That is farming.'],[['very','mighty']]],
['Quiet minimalist','clip',['Mm.','Yes.'],['That is all.','Enough said.'],[['really','truly']]],
['Over-explainer','ramble',['To explain properly,','What I mean is,'],['Does that make sense? Let me try again.','In other words, yes.'],[['because','on account of the fact that']]],
['Rhetorical questioner','ramble',['Is it not strange that','Who would believe it,'],['Who can say?','Is that not so?'],[['I think','do you not think']]],
['Name dropper','bold',['As the Gauge-keeper once told me,','Hesper Lowe would agree:'],['Ask anyone at the Diviners\' Gate.','So the elders say.'],[['said','insisted']]],
['Born optimist','bold',['Bright side:','Good news,'],['It will all be fine!','Things are looking up!'],[['bad','not so bad']]],
['Cheerful grumbler','clip',['Hmph.','Typical,'],['Could be worse. Probably.','Mutter, mutter.'],[['good','not terrible']]],
['Drip philosopher','soft',['Drip by drip,','A drip is a day,'],['Count your drips.','All rivers start small.'],[['money','drip']]],
['Frugal counter','clip',['Mind the cost,','Pennies count,'],['Save a shell.','Waste not.'],[['buy','spend wisely on']]],
['Weary traveller','soft',['Sigh.','Long road, but'],['Time for a sit.','My feet agree.'],[['walk','trudge']]]
];
const QUIRK=['none','trail','echoQ','yousee','count','sorry','river','throat','hum','repeat'];
const ADDR=['friend','traveller','neighbour','stranger','dear one','good soul','river friend','newcomer','citizen','pilgrim','mate','you there'];
const QUIRKTXT={trail:'...',echoQ:'Eh?',yousee:'you see',count:'one, two, three',sorry:'sorry',river:'by the river',throat:'ahem',hum:'hm hm',repeat:''};
root.STORIES_VOICES={ARCH,QUIRK,ADDR,QUIRKTXT,count:ARCH.length*QUIRK.length*ADDR.length};
if(typeof module!=='undefined')module.exports=root.STORIES_VOICES;
})(typeof window!=='undefined'?window:this);
