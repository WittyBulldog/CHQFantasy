const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { render } = require('../power-rankings.js');
const editions = JSON.parse(fs.readFileSync('data/power-rankings.json', 'utf8')).editions;
const tierIndex = editions.findIndex(e=>e.season===2026 && e.week===12);
const latest = editions[tierIndex];
const expected = [
  ['Tier 1', ['Mels-16', 'DonkeyWoodDean', 'Silence of the Lamb']],
  ['Tier 2', ['Chris’s Team', 'Mark’s Team', 'Slim Pickens']],
  ['Tier 3', ['Beast Infection', 'Dillon’s Team']],
  ['Tier 4', ['West Coast', 'Daniel’s Primo Team']],
  ['Mick’s Tier', ['Overdue Bills', 'Gotham Knights']]
];
assert.deepEqual(latest.tiers.map(t => [t.name, t.teams.map(id => latest.teams.find(team => team.id === id).name)]), expected);
assert.equal(new Set(latest.tiers.flatMap(t => t.teams)).size, 12);
const html = render(latest);
assert.equal((html.match(/class="ranking-tier"/g) || []).length, 5);
assert.ok(!html.includes('class="movement'));
assert.ok(render({teams:[{id:'test',name:'<script> & team'}],tiers:[{name:'<Tier>',teams:['test']}]}).includes('&lt;script&gt; &amp; team'));
let change;
const elements = {'ranking-edition':{value:'0',addEventListener:(event,handler)=>{change=handler;}},rankings:{},'edition-note':{},'ranking-legend':{}};
vm.runInNewContext(fs.readFileSync('power-rankings.js','utf8'), {window:{POWER_RANKINGS:{editions}},document:{getElementById:id=>elements[id]}});
elements['ranking-edition'].value=String(tierIndex);
change();
assert.equal(elements['ranking-legend'].hidden,true);
assert.ok(elements['edition-note'].textContent.includes('Grouped by tier'));
elements['ranking-edition'].value=String(tierIndex-1);
change();
assert.equal(elements['ranking-legend'].hidden,false);
assert.ok(elements.rankings.innerHTML.includes('class="ranking-number"'));
assert.ok(elements['edition-note'].textContent.includes('Movement since'));
for (const file of ['power-rankings.html','power-rankings.css','power-rankings.js','power-rankings-data.js']) assert.equal(fs.readFileSync(file,'utf8'),fs.readFileSync('dist/'+file,'utf8'));
console.log('Tier checks pass: exact groups and order, 12 unique teams, safe text, archived edition switching, and matching build.');
