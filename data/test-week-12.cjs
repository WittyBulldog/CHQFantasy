const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const allAwards=require('../season-awards-data.js'),latest=require('../team-performance-data.js'),{calculateTeamPerformance,combineTeamPerformance}=require('../team-performance.js');
const awards={...allAwards,weeks:allAwards.weeks.filter(w=>w.week<=12)};
const history=Array.from({length:12},(_,i)=>i+1).map(w=>w===latest.week?latest:require(`./team-performance-week-${w}.js`));
const current=history.at(-1);
assert.deepEqual(awards.weeks.filter(w=>w.complete).map(w=>w.week),Array.from({length:12},(_,i)=>i+1));
for(const week of history)assert.equal(calculateTeamPerformance(week,awards).length,12);
assert.equal(current.week,12);
const rows=calculateTeamPerformance(current,awards);
assert.equal(rows.find(t=>t.id==='brett-d').actual,212.62);
assert.equal(rows.find(t=>t.id==='brett-d').missed,0);
assert.equal(rows.find(t=>t.id==='nick-n').missed,0);
assert.equal(rows.find(t=>t.id==='tylor-c').possible,171.94);
assert.equal(rows.find(t=>t.id==='dillon-m').possible,101.82);
assert.equal(rows.find(t=>t.id==='jason-b').possible,160.24);
const raw=require('./week-12-results.json');
assert.equal(Math.min(...raw.matchups.map(m=>Math.abs(Math.round(m.scores[0]*100)-Math.round(m.scores[1]*100)))),160);
const underdogs=raw.matchups.map(m=>({m,i:m.scores[0]>m.scores[1]?0:1})).filter(({m,i})=>m.originalProjections[i]<m.originalProjections[1-i]).sort((a,b)=>(b.m.originalProjections[1-b.i]-b.m.originalProjections[b.i])-(a.m.originalProjections[1-a.i]-a.m.originalProjections[a.i]));
assert.equal(underdogs.length,2);assert.deepEqual(underdogs[0].m.ids,[1,10]);
const swaps=[];
for(const t of current.teams)for(const b of t.players.slice(9))for(let i=0;i<9;i++)if(current.slots[i]==='W/R/T'?['WR','RB','TE'].includes(b[1]):b[1]===current.slots[i])swaps.push({team:t.id,bench:b[0],starter:t.players[i][0],gain:Math.round((b[2]-t.players[i][2])*100)});
assert.deepEqual(swaps.sort((a,b)=>b.gain-a.gain)[0],{team:'jason-h',bench:'Steelers',starter:'Texans',gain:2600});
const expected={
 'mark-me':[9,3,1566.42,1453.58],'brett-d':[8,4,1748.54,1509.82],'tylor-c':[8,4,1613.68,1527.24],'chris-m':[8,4,1562.88,1522.4],
 'mark-ma':[8,4,1451.24,1338.42],'mickey-b':[6,6,1364.04,1359.1],'jason-b':[5,7,1549.54,1540.12],'dan-e':[5,7,1422.46,1510.92],
 'nick-n':[5,7,1252.04,1392.4],'dillon-m':[4,8,1399.78,1407.96],'dusty-d':[3,9,1343.88,1500.22],'jason-h':[3,9,1269.72,1482.04]
};
for(const [id,[wins,losses,pf,pa]] of Object.entries(expected)){
 let w=0,l=0,scored=0,allowed=0;
 for(const data of history){
  const team=data.teams.find(t=>t.id===id),opponent=data.teams.find(t=>t.id!==id&&t.matchup===team.matchup);
  assert.ok(opponent,'Missing opponent');
  const scores=awards.weeks.find(w=>w.week===data.week).scores;
  const a=Math.round(scores.find(s=>s.id===id).points*100),b=Math.round(scores.find(s=>s.id===opponent.id).points*100);
  scored+=a;allowed+=b;if(a>b)w++;else if(a<b)l++;
 }
 assert.deepEqual([w,l,scored,allowed],[wins,losses,Math.round(pf*100),Math.round(pa*100)],id+' Yahoo standings');
}
const combined=combineTeamPerformance(history,awards);assert.ok(combined.every(t=>t.weeks.length===12));
const allPlay=require('./all-play-records.cjs').calculateAllPlay(awards,current.teams);
assert.equal(allPlay.weeks.length,12);assert.ok(allPlay.rows.every(t=>t.wins+t.losses+t.ties===132));
const scope={};vm.runInNewContext(fs.readFileSync('team-performance-history.js','utf8')+';globalThis.count=CHQ_TEAM_PERFORMANCE_WEEKS.length;',scope);assert.equal(scope.count,allAwards.weeks.filter(w=>w.complete).length);
const html=fs.readFileSync('weekly-updates.html','utf8');
assert.ok(html.includes('Week 12 Highlights'));assert.ok(html.includes(`scope="colgroup" colspan="${scope.count}"`));
assert.ok(html.includes('id="week-12-results-heading"'));assert.ok(html.includes('212.62'));
for(let n=1;n<=11;n++)assert.ok(html.includes(`Week ${n} recap archive`));
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
assert.equal(fs.readFileSync('dist/weekly-updates.html','utf8'),html);
const swami=require('./swami-picks.json');assert.equal(Math.max(...swami.weeks.map(w=>w.week)),8);
assert.equal(swami.weeks.flatMap(w=>w.picks).filter(p=>p.winner===p.pick).length,21);
console.log('Weeks 10–12 verified: 36 valid rosters, every Yahoo W–L/PF/PA total, 12-week performance and all-play records, highlights, all archives, and unchanged Swami picks.');
