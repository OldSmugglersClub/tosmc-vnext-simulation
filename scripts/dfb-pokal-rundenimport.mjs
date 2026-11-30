/**
 * DFB-Pokal – sichere, auslosungsbasierte Rundenerfassung für vNext.
 * Standard: Nur Prüfung/Vorschau. Explizites --apply schreibt ausschließlich spieldaten.json.
 * Kein GitHub-Zugriff, kein Workflowstart, keine Ergebnis- oder Wertungsänderung.
 * Aufruf: node scripts/dfb-pokal-rundenimport.mjs --quelle <freigegebene-runde.json> [--apply]
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import {fileURLToPath} from 'node:url';

export const ROUNDS=Object.freeze({'Achtelfinale':8,'Viertelfinale':4,'Halbfinale':2,'Finale':1});
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const iso=/^\d{4}-\d{2}-\d{2}$/;
const hhmm=/^([01]\d|2[0-3]):[0-5]\d$/;
function assert(ok,code){if(!ok)throw new Error(code);}
function freshDate(s){if(!iso.test(s))return false;let d=new Date(s+'T12:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;}
function equal(a,b){return JSON.stringify(a)===JSON.stringify(b);}
function getGames(doc){const active=doc.saisons.find(s=>s.id===doc.aktiveSaison);assert(active&&Array.isArray(active.spiele),'AKTIVE_SAISON_FEHLT');return active.spiele;}
export function planRound(data,teams,matchdays,roundSource){
 assert(data&&Array.isArray(data.saisons)&&typeof data.aktiveSaison==='string','SPIELDATEN_UNGUELTIG');
 assert(teams&&Array.isArray(teams.teams),'TEAMS_UNGUELTIG');
 assert(matchdays&&Array.isArray(matchdays.saisons),'TIPPSPIELTAGE_UNGUELTIG');
 assert(roundSource&&roundSource.saison===data.aktiveSaison,'SAISON_ABWEICHEND');
 const round=roundSource.runde,expected=ROUNDS[round];assert(expected,'RUNDE_UNGUELTIG');
 const active=matchdays.saisons.find(s=>s.id===data.aktiveSaison);
 assert(active&&active.tippspieltage.some(md=>md.aktiv!==false&&md.typ==='dfb-pokal'&&md.spielAuswahl?.wettbewerb==='dfb-pokal'&&md.spielAuswahl?.runde===round),'KICKTIPP_RUNDE_NICHT_ANGELEGT');
 const games=roundSource.spiele;assert(Array.isArray(games)&&games.length===expected,'RUNDE_UNVOLLSTAENDIG');
 const teamIds=new Set(teams.teams.map(t=>t.id));const usedTeams=new Set();const usedIds=new Set();
 const dateSource=String(roundSource.quelleStand||'');assert(freshDate(dateSource),'QUELLSTAND_FEHLT');
 const sourceUrl=String(roundSource.quelleUrl||'');assert(/^https:\/\//.test(sourceUrl),'OFFIZIELLE_QUELLE_FEHLT');
 const code={'Achtelfinale':'af','Viertelfinale':'vf','Halbfinale':'hf','Finale':'finale'}[round];
 const created=games.map((m,i)=>{
  assert(m&&teamIds.has(m.heimTeamId)&&teamIds.has(m.auswaertsTeamId)&&m.heimTeamId!==m.auswaertsTeamId,'TEAM_UNGUELTIG');
  assert(!usedTeams.has(m.heimTeamId)&&!usedTeams.has(m.auswaertsTeamId),'TEAM_DOPPELT');
  usedTeams.add(m.heimTeamId);usedTeams.add(m.auswaertsTeamId);
  const date=m.datum,time=m.anstoss;
  assert(freshDate(date)&&hhmm.test(time),'ANSETZUNG_UNGUELTIG');
  const id=`dfb-${data.aktiveSaison}-${code}-${String(i+1).padStart(2,'0')}`;
  assert(!usedIds.has(id),'SPIEL_ID_DOPPELT');usedIds.add(id);
  return {id,wettbewerb:'dfb-pokal',wettbewerbAnzeige:'DFB-Pokal',saison:active.anzeige||'2026/2027',runde:round,
    spieltagNummer:Object.keys(ROUNDS).indexOf(round)+1,spielNummer:i+1,
    datum:date,datumVon:date,datumBis:date,datumAnzeige:date.slice(8,10)+'.'+date.slice(5,7)+'.'+date.slice(0,4),
    anstoss:time,terminBestaetigt:true,heimtore:null,auswaertstore:null,status:'terminiert',
    sonderwertungen:[],notiz:`DFB-Pokal ${round}; offizielle Auslosung/Ansetzung: ${sourceUrl}`,quelleStand:dateSource,
    heimTeamId:m.heimTeamId,auswaertsTeamId:m.auswaertsTeamId};
 });
 const current=getGames(data);
 const oldRound=current.filter(m=>m.wettbewerb==='dfb-pokal'&&m.runde===round);
 assert(!oldRound.length,'RUNDE_BEREITS_VORHANDEN__KEIN_UEBERSCHREIBEN');
 const globalIds=new Set(current.map(m=>m.id));for(const m of created)assert(!globalIds.has(m.id),'SPIEL_ID_EXISTIERT');
 const next=structuredClone(data);getGames(next).push(...created);
 next.datenVersion=Number(data.datenVersion||0)+1;
 next.aktualisiert=new Date().toISOString().slice(0,10);
 assert(getGames(next).length===current.length+expected,'SPIELANZAHL_FEHLER');
 assert(current.every((m,i)=>equal(m,getGames(next)[i])),'BESTAND_VERAENDERT');
 return {next,created};
}
const direct=process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url);
if(direct){
 try{
  const args=process.argv.slice(2),pos=args.indexOf('--quelle');assert(pos>=0&&args[pos+1],'QUELLDATEN_FEHLEN');
  assert(args.every((v,i)=>v==='--quelle'||v==='--apply'||i===pos+1),'ARGUMENT_UNGUELTIG');
  const input=path.resolve(args[pos+1]),apply=args.includes('--apply');
  const load=n=>JSON.parse(fs.readFileSync(path.join(root,n),'utf8'));
  const data=load('spieldaten.json');
  const {created,next}=planRound(data,load('teams.json'),load('tippspieltage.json'),JSON.parse(fs.readFileSync(input,'utf8')));
  console.log(JSON.stringify({status:apply?'ANWENDUNG':'DRY_RUN',runde:created[0].runde,spiele:created.map(x=>({id:x.id,datum:x.datum,anstoss:x.anstoss,heim:x.heimTeamId,gast:x.auswaertsTeamId}))},null,2));
  if(apply){const dst=path.join(root,'spieldaten.json');const tmp=dst+'.dfb-import-tmp';fs.writeFileSync(tmp,JSON.stringify(next,null,2)+'\n');fs.renameSync(tmp,dst);}
 }catch(e){console.error(e.message);process.exitCode=1;}
}
