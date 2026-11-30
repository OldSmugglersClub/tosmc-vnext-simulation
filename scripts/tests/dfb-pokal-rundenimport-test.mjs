import assert from 'node:assert/strict';
import {planRound,ROUNDS} from '../dfb-pokal-rundenimport.mjs';
const t=['a','b','c','d','e','f','g','h','i','j','k','l','m','n','o','p'].map(id=>({id,name:id}));
const md={saisons:[{id:'2026-27',anzeige:'2026/2027',tippspieltage:Object.keys(ROUNDS).map(r=>({aktiv:true,typ:'dfb-pokal',spielAuswahl:{wettbewerb:'dfb-pokal',runde:r}}))}]};
const initial={aktiveSaison:'2026-27',datenVersion:109,saisons:[{id:'2026-27',spiele:[{id:'historic',wettbewerb:'bundesliga',status:'beendet',heimtore:3}]}]};
for(const [runde,n] of Object.entries(ROUNDS)){
 const source={saison:'2026-27',runde,quelleStand:'2026-11-04',quelleUrl:'https://www.dfb.de/news/',spiele:Array.from({length:n},(_,i)=>({heimTeamId:t[2*i].id,auswaertsTeamId:t[2*i+1].id,datum:'2026-12-01',anstoss:'18:00'}))};
 const {next,created}=planRound(initial,{teams:t},md,source);
 assert.equal(created.length,n);assert.deepEqual(initial.saisons[0].spiele,[{id:'historic',wettbewerb:'bundesliga',status:'beendet',heimtore:3}]);
 assert.equal(next.saisons[0].spiele[0].heimtore,3);assert.equal(next.saisons[0].spiele.length,n+1);
 assert.throws(()=>planRound(next,{teams:t},md,source),/RUNDE_BEREITS_VORHANDEN/);
 assert.throws(()=>planRound(initial,{teams:t},md,{...source,spiele:source.spiele.slice(1)}),/RUNDE_UNVOLLSTAENDIG/);
 if(n>1)assert.throws(()=>planRound(initial,{teams:t},md,{...source,spiele:source.spiele.map((v,i)=>i===1?{...v,heimTeamId:t[0].id}:v)}),/TEAM_DOPPELT/);
 assert.throws(()=>planRound(initial,{teams:t},md,{...source,spiele:source.spiele.map(v=>({...v,anstoss:'00:xx'}))}),/ANSETZUNG_UNGUELTIG/);
}
console.log('DFB-KO-Rundenimport: 4 Runden / 16 Validierungen PASS');
