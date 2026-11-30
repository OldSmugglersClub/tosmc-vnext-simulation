import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const read=x=>JSON.parse(fs.readFileSync(path.join(root,x),'utf8'));
const code=fs.readFileSync(path.join(root,'schedule-timeline.js'),'utf8');
const window={};vm.runInNewContext(code.split('/* vNext-Simulationswebsite')[0],{window,Date,Map,Set,Number,String,Array,Boolean});
const games=read('spieldaten.json').saisons[0].spiele;const matchdays=read('tippspieltage.json').saisons[0].tippspieltage;
const teams=new Map(read('teams.json').teams.map(t=>[t.id,t.name]));
const resolveGames=md=>games.filter(g=>md.spielAuswahl?.wettbewerb===g.wettbewerb&&md.spielAuswahl?.runde===g.runde);
// Also test the complete selection logic for Bundesliga and special events independently.
const resolveAll=md=>Array.isArray(md.spielIds)&&md.spielIds.some(id=>games.some(g=>g.id===id))?md.spielIds.map(id=>games.find(g=>g.id===id)).filter(Boolean):games.filter(g=>{
 const s=md.spielAuswahl;if(!s)return false;if(s.wettbewerb&&g.wettbewerb!==s.wettbewerb)return false;
 if(s.spieltagNummer!=null&&Number(g.spieltagNummer)!==Number(s.spieltagNummer))return false;
 if(s.runde&&g.runde!==s.runde)return false;
 if(s.teamId&&g.heimTeamId!==s.teamId&&g.auswaertsTeamId!==s.teamId)return false;
 return true;
});
const timeline=window.OSCScheduleTimeline.build({matchdays,resolveGames:resolveAll,resolveTeamName:id=>teams.get(id)});
const now=new Date('2026-11-30T03:30:00+01:00');const upcoming=window.OSCScheduleTimeline.windowEvents(timeline.exact,now,7).filter(e=>e._start>now);
const dfb=upcoming.filter(e=>e.wettbewerb==='dfb-pokal');assert.equal(dfb.length,8);
assert.deepEqual([...new Set(dfb.map(e=>e.datum))],['2026-12-01','2026-12-02']);
assert(dfb.every(e=>e.matchdayName==='Achtelfinale'&&e.heim&&e.auswaerts&&e._exact));
assert.equal(timeline.exact.filter(e=>e.wettbewerb==='dfb-pokal').length,8);
assert.equal(games.filter(g=>g.wettbewerb==='dfb-pokal'&&g.heimtore!==null).length,0);
console.log(JSON.stringify({result:'PASS',round:'Achtelfinale',upcomingEvents:upcoming.length,dfb:dfb.length,dates:[...new Set(dfb.map(e=>e.datum))],allGames:games.length}));
