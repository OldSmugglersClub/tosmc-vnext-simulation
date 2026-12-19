import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const src=fs.readFileSync(path.join(root,'wettbewerb.js'),'utf8');
const clubs=[
['stuttgart','VfB Stuttgart'],['dynamo-dresden','SG Dynamo Dresden'],['holstein-kiel','Holstein Kiel'],['koeln','1. FC Köln'],
['bayern-muenchen','FC Bayern München'],['hertha-bsc','Hertha BSC'],['moenchengladbach','Borussia Mönchengladbach'],['darmstadt-98','SV Darmstadt 98'],
['leverkusen','Bayer 04 Leverkusen'],['rb-leipzig','RB Leipzig'],['kaiserslautern','1. FC Kaiserslautern'],['freiburg','Sport-Club Freiburg'],
['frankfurt','Eintracht Frankfurt'],['dortmund','Borussia Dortmund'],['bochum','VfL Bochum 1848'],['augsburg','FC Augsburg']
];
const target='  load();\n})();';
assert(src.includes(target));
const injected=src.replace(target,`  currentTeamData={teams:${JSON.stringify(clubs.map(([id,name])=>({id,name})))}};
  globalThis.__fixture={dfbVerifiedRound16Kickoff,dfbPokalInfoCards,dfbSchedule};\n})();`);
const ctx={location:{pathname:'/dfb-pokal.html'},window:{},document:{},Date,Map,Set,Number,String,Object,Array,console};
vm.runInNewContext(injected,ctx);
const fixtures=[
[0,1,'2026-12-01','18:00'],[2,3,'2026-12-01','18:00'],[4,5,'2026-12-01','20:45'],[6,7,'2026-12-01','20:45'],
[8,9,'2026-12-02','18:00'],[10,11,'2026-12-02','18:00'],[12,13,'2026-12-02','20:45'],[14,15,'2026-12-02','20:45']
];
const match=(home,away,round='Achtelfinale')=>({team1:{teamId:home,teamName:clubs[home][1]},team2:{teamId:away,teamName:clubs[away][1]},group:{groupName:round}});
for(const [h,a,date,time] of fixtures){
  const got=ctx.__fixture.dfbVerifiedRound16Kickoff(match(h,a));
  assert.equal(got?.date,date);
  assert.equal(got?.time,time);
  assert.equal(ctx.__fixture.dfbVerifiedRound16Kickoff(match(a,h)),null,'No reversed pairing');
  assert.equal(ctx.__fixture.dfbVerifiedRound16Kickoff(match(h,a,'Viertelfinale')),null,'Only round of 16');
}
assert.equal(ctx.__fixture.dfbVerifiedRound16Kickoff(match(0,3)),null,'No invented fixture');
assert(src.includes('hasRealApiTime ? apiTime : official?.time || ""'),'New valid OpenLigaDB time wins');
// R71 ersetzt die alte rein datumsbasierte Öffnungslogik durch eine
// Vollständigkeitsprüfung. Keine toten String-Assertions auf entfernten Code.
const af=fixtures.map(([h,a,date,time],i)=>({
  id:'fixture-af-'+i,wettbewerb:'dfb-pokal',runde:'Achtelfinale',
  heimTeamId:clubs[h][0],auswaertsTeamId:clubs[a][0],datum:date,anstoss:time,
  terminBestaetigt:true,status:'beendet',ergebnisNach90MinutenBestaetigt:true,heimtore:2,auswaertstore:1,
  tippverteilung:{schemaVersion:1,abgegeben:4}
}));
const db=spiele=>({aktiveSaison:'2026-27',saisons:[{id:'2026-27',aktiv:true,spiele}]});
const model=(games,feed=[])=>ctx.__fixture.dfbSchedule(db(games),feed);
const quarter=fixtures.slice(0,4).map(([h,a],i)=>({
  ...match(h,a,'Viertelfinale'),matchID:100+i,leagueSeason:2026,
  matchDateTime:'2027-02-02T00:00:00',matchIsFinished:false,matchResults:[]
}));
let schedule=model(af,quarter);
assert.equal(schedule.active.label,'Viertelfinale');
assert.equal(schedule.active.expected,4);
assert.equal(schedule.active.games.length,4);
assert(schedule.active.games.every(g=>!g.terminBestaetigt&&!g.anstoss&&!g.datum));
assert.equal(schedule.completed.length,1);
assert.equal(schedule.completed[0].label,'Achtelfinale');
assert.equal(schedule.completed[0].games.length,8);
assert(schedule.completed[0].games.every(g=>g.tippverteilung.abgegeben===4));
schedule=model(af.map((g,i)=>i===7?{...g,status:'terminiert',ergebnisNach90MinutenBestaetigt:false}:g),quarter);
assert.equal(schedule.active.label,'Achtelfinale','An open match prevents a round switch');
assert.equal(schedule.active.finished,7);
assert.equal(model(af).active.label,'Viertelfinale','Missing draw remains next round');
assert.equal(model(af).active.games.length,0);
assert(!src.includes('if (openIndex < 0) openIndex = Math.max(visibleRounds.length - 1, 0);'),'No automatic past round');
assert(src.includes('const leader = entries.find(entry => entry.tore > 0) || null;'),'DFB 0-goal scorer not incorrectly crowned');
const cards=ctx.__fixture.dfbPokalInfoCards([{titel:'Original'}],[{goalGetterName:'A',goalCount:0}]);
assert.equal(cards[0].leader,undefined,'No 0-goal leader');
const scored=ctx.__fixture.dfbPokalInfoCards([{titel:'Original'}],[{goalGetterName:'B',goalCount:2}]);
assert.equal(scored[0].leader.name,'B');
console.log('PASS DFB round-of-16 all 8 verified times, unknown pairing rejected, round focus, archive, placeholder, tips, and 0-goal safeguards');
