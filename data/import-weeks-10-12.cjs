const fs=require('node:fs');
const {calculateTeamPerformance}=require('../team-performance.js');
const prior=require('../team-performance-data.js'),awards=require('../season-awards-data.js');
const identity={1:['tylor-c','Silence of the Lamb'],2:['nick-n','Beast Infection'],3:['chris-m','Chris’s Team'],4:['dan-e','Daniel’s Primo Team'],5:['dillon-m','Dillon’s Team'],6:['brett-d','DonkeyWoodDean'],7:['jason-h','Gotham Knights'],8:['mark-ma','Mark’s Team'],9:['mark-me','Mels-16'],10:['mickey-b','Overdue Bills'],11:['jason-b','Slim Pickens'],12:['dusty-d','West Coast']};
const members=require('./league-members.json').members;
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fixed=n=>Number(n).toFixed(2),cents=n=>Math.round(n*100);
const source=(week,m)=>`https://football.fantasysports.yahoo.com/f1/317429/matchup?week=${week}&amp;mid1=${m.ids[0]}&amp;mid2=${m.ids[1]}`;
if(![9,12].includes(prior.week))throw Error('Catch-up import expects Week 9 or its completed Week 12 result.');
if(prior.week===9&&!fs.existsSync('data/team-performance-week-9.js'))fs.copyFileSync('team-performance-data.js','data/team-performance-week-9.js');
const sets=[10,11,12].map(week=>require(`./week-${week}-results.json`));
const performances=new Map();
for(const raw of sets){
 const award={week:raw.week,phase:'Regular season',complete:true,label:`Week ${raw.week} • final results`,source:`https://football.fantasysports.yahoo.com/f1/317429?matchup_week=${raw.week}`,scores:raw.matchups.flatMap(m=>m.ids.map((id,i)=>({id:identity[id][0],name:members.find(p=>p.id===identity[id][0]).name,points:m.scores[i]})))};
 awards.weeks=awards.weeks.filter(w=>w.week!==raw.week).concat(award).sort((a,b)=>a.week-b.week);
 const data={season:2026,week:raw.week,slots:prior.slots,teams:raw.matchups.flatMap(m=>m.ids.map((id,i)=>({id:identity[id][0],team:identity[id][1],matchup:`${m.ids[0]}&mid2=${m.ids[1]}`,players:m.rosters[i]})))};
 const rows=calculateTeamPerformance(data,awards);performances.set(raw.week,{data,rows});
}
// Validate the full import before replacing the active data files.
fs.writeFileSync('season-awards-data.js','// Yahoo results through Week 12 verified December 1, 2026; Week 12 corrections may apply through December 3.\nconst CHQ_SEASON_AWARDS = '+JSON.stringify(awards,null,2)+";\nif(typeof module !== 'undefined') module.exports=CHQ_SEASON_AWARDS;\n");
for(const {data} of performances.values()){
 const file=data.week===12?'team-performance-data.js':`data/team-performance-week-${data.week}.js`;
 fs.writeFileSync(file,`// Yahoo Week ${data.week} starters and benches verified December 1, 2026. IR excluded; bye scores are zero.\nconst CHQ_TEAM_PERFORMANCE = `+JSON.stringify(data,null,2)+";\nif(typeof module !== 'undefined') module.exports=CHQ_TEAM_PERFORMANCE;\n");
}
const latestRecaps={
 1:'Mick wins the week’s closest game by 1.60 and ends the Commish’s seven-game winning streak. Hubbard’s 47.00, Corum’s 31.50, and Coker’s 31.20 did the heavy lifting despite Allen’s 5.54. Javonte Williams (36.30) and JSN (29.80) kept Silence close. Starting the 49ers’ 14.00 instead of Tampa Bay’s zero would have lifted the Commish to 171.94 and turned the loss into a 12.40-point win.',
 2:'Beast bounces back from two rough weeks with 45.00 from Stevenson, 27.54 from Stroud, and 20.40 from Egbuka. Nick used his best possible lineup from the available roster and won by 68.32. Deebo’s 16.90 led West Coast, but Barkley scored only 0.70. Even Dusty’s best possible 103.32 would have finished 36.82 short.',
 3:'Brett sets a new season high with 212.62, beating his own Week 5 mark by 5.88. Gibbs supplied 51.20, Irving added 32.70, and Flowers, St. Brown, and Olave combined for 72.50. DonkeyWoodDean used its best possible lineup. Chris got 29.20 from Swift and 28.30 from Caleb Williams, but even his best possible 162.00 would not have caught Brett. The final margin was 73.92, the week’s biggest blowout.',
 4:'Mels makes it four straight and stays first in the standings after beating Dan by 5.98. Bijan led the way with 29.30, while Burrow added 19.14. McBride (18.70), Hockenson (18.30), and the Commanders defense (20.00) kept Daniel close despite Nix’s 3.46. Dan’s best possible 125.36 would still have fallen 3.38 short. Mels left Odunze’s 26.70 on the bench and survived anyway.',
 5:'Gotham gets a much-needed win by 8.26 behind Young’s 23.16 and Fairbairn’s 19.10. Cook’s 22.50 and Kittle’s 13.50 kept Dillon in range, but Diggs scored 13.60 on the bench while Moore managed 3.50. That one swap would have lifted Dillon to 91.20 and flipped the result into a 1.84-point win. Gotham also left 28.00 from the Steelers defense on the bench.',
 8:'Mark wins by 7.32 as DeVonta Smith’s 46.00 makes up for a quieter day from Mahomes. Collins added 19.20 and McCaffrey supplied 19.10. Taylor’s 35.90 and Prescott’s 26.54 kept Slim close, but Loveland scored minus 0.50 while Otton put up 11.00 on the bench. That swap would have produced 142.24 and a 4.18-point Slim win. Mark has now won three straight.'
};
function renderWeek(raw){
 const week=raw.week,{data,rows}=performances.get(week);
 const byId=new Map(rows.map(r=>[r.id,r]));
 const matches=raw.matchups.map(m=>({...m,winner:m.scores[0]>m.scores[1]?0:1,margin:Math.abs(cents(m.scores[0])-cents(m.scores[1]))/100}));
 const closest=matches.slice().sort((a,b)=>a.margin-b.margin)[0];
 const underdogs=matches.filter(m=>m.originalProjections[m.winner]<m.originalProjections[1-m.winner]).sort((a,b)=>(b.originalProjections[1-b.winner]-b.originalProjections[b.winner])-(a.originalProjections[1-a.winner]-a.originalProjections[a.winner]));
 const upset=underdogs[0];
 const swaps=[];
 for(const t of data.teams)for(const bench of t.players.slice(9))for(let i=0;i<data.slots.length;i++)if(data.slots[i]==='W/R/T'?['WR','RB','TE'].includes(bench[1]):data.slots[i]===bench[1])swaps.push({team:t.id,bench,starter:t.players[i],gain:(cents(bench[2])-cents(t.players[i][2]))/100});
 const missed=swaps.sort((a,b)=>b.gain-a.gain)[0];
 const benchMatch=matches.find(m=>m.ids.some(id=>identity[id][0]===missed.team));
 const high=rows.slice().sort((a,b)=>b.actual-a.actual)[0];
 const names=m=>m.ids.map(id=>identity[id][1]);
 const card=(id,title,headline,stats,note,m)=>`<section class="weekly-card" aria-labelledby="${id}-heading"><div class="category"><h3 id="${id}-heading">${title}</h3></div><p class="result-title">${headline}</p><dl>${stats.map(([label,value])=>`<div class="weekly-stat"><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl><p class="result-note">${note}</p><a class="source-link" href="${source(week,m)}">View matchup on Yahoo →</a></section>`;
 const upsetGap=upset.originalProjections[1-upset.winner]-upset.originalProjections[upset.winner];
 const closestNote=week===12?'Hubbard, Corum, and Coker combined for 109.70 to carry Mick past the Commish despite a quiet game from Allen. Silence scored 157.94 and still lost. The 49ers’ 14.00 on the bench instead of Tampa Bay’s zero would have changed the winner.':`The winner was ${escape(names(closest)[closest.winner])}. The final scores were ${closest.scores.map(fixed).join(' – ')}; compare available lineup decisions in Team Performance below.`;
 const benchNote=week===12?'Gotham won anyway, but the Steelers’ 28.00 instead of the Texans’ 2.00 would have raised 89.36 to 115.36. This was the largest single eligible bench upgrade across all 12 rosters. The Commish’s smaller defense miss changed the outcome: 49ers for Buccaneers would have flipped the 1.60-point loss.':`Starting ${escape(missed.bench[0])} instead of ${escape(missed.starter[0])} would have added ${fixed(missed.gain)} points. The full best possible lineup for ${escape(byId.get(missed.team).team)} totaled ${fixed(byId.get(missed.team).possible)}; each player is used once and IR is excluded.`;
 const date=week===10?'November 10–16, 2026':week===11?'November 17–23, 2026':'November 24–30, 2026';
 const recap=m=>{
  if(week===12)return latestRecaps[m.ids[0]];
  const winner=byId.get(identity[m.ids[m.winner]][0]),loser=byId.get(identity[m.ids[1-m.winner]][0]);
  const stars=m.rosters[m.winner].slice(0,9).sort((a,b)=>b[2]-a[2]).slice(0,2);
  return `${winner.team} won by ${fixed(m.margin)}, led by ${stars.map(p=>`${p[0]} (${fixed(p[2])})`).join(' and ')}. ${loser.team} scored ${fixed(loser.actual)} and could have reached ${fixed(loser.possible)} with its best possible lineup from that week’s active roster. ${loser.possible>winner.actual?'The losing roster had enough available points to change the result with different lineup choices.':'Even that best possible lineup would not have caught the winner.'}`;
 };
 return `<div class="weekly-heading"><div><div class="eyebrow">${date}</div><h2 id="weekly-highlights">Week ${week} Highlights</h2></div><p class="status">Week ${week} • Final results</p></div>
<p class="recap-note">Week ${week} is complete. Final scores, original projections, starters, and benches verified on Yahoo December 1. ${week===12?'Stat corrections may apply through December 3. ':''}Upsets use Yahoo’s final displayed original projections. Bye-week players score zero; IR players are excluded from lineup efficiency.</p>
${week===12?'<p class="recap-note"><strong>Playoff watch:</strong> Yahoo marks Mels-16, DonkeyWoodDean, Silence of the Lamb, Chris’s Team, and Mark’s Team as having clinched playoff spots. Overdue Bills holds sixth at 6–6 after three straight wins. Slim, Daniel, and Beast are each 5–7.</p>':''}
<div class="weekly-grid">
${card('closest','Closest Matchup',`${escape(names(closest)[closest.winner])} wins by ${fixed(closest.margin)}`,[['Matchup',names(closest).map(escape).join(' vs. ')],['Final score',closest.scores.map(fixed).join(' – ')],['Winning margin',fixed(closest.margin)+' points']],closestNote,closest)}
${card('upset','Biggest Upset',`${escape(names(upset)[upset.winner])} overturns a ${fixed(upsetGap)}-point projected deficit`,[['Yahoo’s final original projections',names(upset).map((n,i)=>`${escape(n)} ${fixed(upset.originalProjections[i])}`).join(' • ')],['Final score',upset.scores.map(fixed).join(' – ')],['Winning margin',fixed(upset.margin)+' points']],`${escape(names(upset)[upset.winner])} won as the week’s largest winning underdog by projected deficit. ${underdogs.length} ${underdogs.length===1?'underdog won':'underdogs won'} across the six matchups. ${week===12?'Hubbard’s 47.00 led Mick’s comeback from a 33.89-point projected disadvantage. Gotham also won as a 22.71-point underdog.':''}`,upset)}
${card('bench','Worst Bench Decision',`${escape(missed.bench[0])} (${fixed(missed.bench[2])}) sits behind ${escape(missed.starter[0])} (${fixed(missed.starter[2])})`,[['Owner &amp; benched player',`${escape(byId.get(missed.team).name)} • ${escape(missed.bench[0])}`],['Bench vs. starter',`${fixed(missed.bench[2])} • ${fixed(missed.starter[2])}`],['Missed points from one eligible swap',fixed(missed.gain)+' points']],benchNote,benchMatch)}
</div>
<section class="season-awards" aria-labelledby="week-${week}-results-heading"><div class="eyebrow">Around the league</div><h2 id="week-${week}-results-heading">Week ${week} Results</h2><p class="recap-note">${escape(high.team)} led the week with ${fixed(high.actual)}. ${week===12?'Brett’s 212.62 is the new season high, beating his Week 5 mark of 206.74 by 5.88.':'Scores from this week are included in the season awards and cumulative tables below.'}</p><div class="week-results">${matches.map(m=>`<article><h3>${names(m).map(escape).join(' vs. ')}</h3><p><strong>${m.scores.map(fixed).join(' – ')}</strong> • Winner: ${escape(names(m)[m.winner])}</p><p class="result-note">${escape(recap(m))}</p><a class="source-link" href="${source(week,m)}">View on Yahoo →</a></article>`).join('\n')}</div></section>
<p class="recap-note">No Week ${week} Swami picks are recorded. No prediction grade is added for this week; the season record remains 21–15 (58.3%). <a href="matchup.html#swami-heading">View the latest recorded picks and results →</a></p>\n`;
}
let html=fs.readFileSync('weekly-updates.html','utf8');
const currentWeek=Number(html.match(/id="weekly-highlights">Week (\d+) Highlights/)[1]);
if(![9,12].includes(currentWeek))throw Error('Unexpected current recap; review before replacing.');
for(const raw of currentWeek===12?[sets[2]]:sets){
 const start=html.indexOf('<div class="weekly-heading">',html.indexOf('<!-- WEEKLY JUMPS END -->')),end=html.indexOf('<!-- ALL-PLAY RECORDS START -->',start);
 if(start<0||end<0)throw Error('Missing latest recap boundaries.');
 const old=html.slice(start,end),oldWeek=Number(old.match(/Week (\d+) Highlights/)[1]);
 html=html.slice(0,start)+renderWeek(raw)+html.slice(end);
 if(oldWeek!==raw.week){
  const archived=old.replace('id="weekly-highlights"',`id="week-${oldWeek}-highlights"`).replace(/\b(closest|upset|bench)-heading\b/g,`week-${oldWeek}-$1-heading`);
  const marker=html.indexOf('<details class="season-awards" id="weekly-archives">');
  if(marker<0)throw Error('Missing archive insertion point.');
  const rest=html.slice(marker).replace(' id="weekly-archives"','');
  html=html.slice(0,marker)+`<details class="season-awards" id="weekly-archives"><summary>Week ${oldWeek} recap archive</summary>${archived}</details>\n`+rest;
 }
}
fs.writeFileSync('weekly-updates.html',html);
console.log('Weeks 10–12 imported with full rosters, recaps, and preserved prior archives.');
