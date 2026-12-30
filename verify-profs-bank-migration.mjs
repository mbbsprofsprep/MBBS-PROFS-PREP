// Read-only local preflight. Supply an authorized export of /question_banks ONLY.
import {readdir,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const exportPath=process.argv[2];
if(!exportPath||process.argv.length!==3)throw Error('Usage: node verify-profs-bank-migration.mjs /secure/path/question_banks.json');
const input=JSON.parse(await readFile(resolve(exportPath),'utf8')),cloud=input.question_banks||input;
const aliases={pediatrics:['pediatrics','paediatrics','pediatric','paediatric'],paediatrics:['pediatrics','paediatrics'],obg:['obg','obgyn','obstetrics'],ophthal:['ophthal','ophthalmology'],cfm:['cfm','communitymedicine','community_medicine'],fmt:['fmt','forensic']};
const list=x=>Array.isArray(x)?x:(x&&typeof x==='object'?Object.values(x):[]);
const records=x=>Array.isArray(x)?x:list(x?.qnaData);
const key=x=>String(x?.q??x?.id??'').trim().toUpperCase();
const fingerprint=x=>createHash('sha256').update(JSON.stringify([String(x?.stem??''),list(x?.options).map(String),String(x?.ans_key??''),String(x?.explanation??''),x?.img??null])).digest('hex');
const names=(await readdir('.')).filter(n=>/^.+_aiims_[a-z0-9]+_data\.json$/i.test(n)).sort();
if(!names.length)throw Error('No native static bank files found; run from repository root.');
let failed=false;
for(const n of names){
 const [,subject,college]=n.match(/^(.+)_aiims_([a-z0-9]+)_data\.json$/i);
 const local=records(JSON.parse(await readFile(n,'utf8')));
 const candidates=Object.entries(cloud[college]||{}).filter(([k])=>(aliases[subject]||[subject]).includes(k.toLowerCase()));
 let report={file:n,local:local.length,cloud:0,missing:local.length,differences:0,duplicates:0,status:'ambiguous_or_missing'};
 if(candidates.length===1){
  const remote=records(candidates[0][1]);const byId=new Map();for(const q of remote){const id=key(q);if(!id||byId.has(id))report.duplicates++;byId.set(id,q);}
  report.cloud=remote.length;report.missing=0;const seen=new Set();
  for(const q of local){const id=key(q);if(!id||seen.has(id))report.duplicates++;seen.add(id);if(!byId.has(id))report.missing++;else if(fingerprint(q)!==fingerprint(byId.get(id)))report.differences++;}
  report.status=local.length&&report.missing===0&&report.duplicates===0&&report.differences===0?'exact_match':'review_required';
 }
 if(report.status!=='exact_match')failed=true;
 console.log(JSON.stringify(report));
}
console.log(failed?'STOP: resolve missing/changed/duplicate data before switching hosting.':'Static JSON bank records match. Still verify inline banks, live edits, metadata, images, signed-in access and Git history.');
process.exitCode=failed?1:0;
