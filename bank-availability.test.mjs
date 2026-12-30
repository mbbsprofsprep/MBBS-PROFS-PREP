import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {canonicalBankKey,isBankLive,availableVersions} from './bank-availability.mjs';
test('Raebareli only has the three published subjects',()=>{
 for (const sub of ['pathology','microbiology','pharmacology']) assert.equal(isBankLive('raebareli',sub),true);
 for (const sub of ['anatomy','physiology','biochemistry','fmt','surgery']) assert.equal(isBankLive('raebareli',sub),false);
});
test('legacy aliases and versioned banks remain reachable',()=>{
 assert.equal(isBankLive('bibinagar','ophthalmology'),true);
 assert.equal(isBankLive('kalyani','paediatrics'),true);
 assert.equal(isBankLive('deoghar','radiology'),true);
 assert.equal(canonicalBankKey('ED8_MICRO'),'MICROBIOLOGY_ED8');
 assert.deepEqual(availableVersions('deoghar','pathology',['','ed8']),['','ed8']);
});
test('publishing a bank activates it, zero questions disables it',()=>{
 assert.equal(isBankLive('raebareli','anatomy','',{raebareli:{ANATOMY:true}}),true);
 assert.equal(isBankLive('raebareli','anatomy','',{raebareli:{ANATOMY:true}},{raebareli:{ANATOMY:{totalQuestions:0}}}),false);
 assert.equal(isBankLive('raebareli','anatomy','',{}, {raebareli:{ANATOMY:{totalQuestions:15}}}),true);
 assert.equal(isBankLive('constructor','anatomy'),false);
});
const shell=readFileSync(new URL('./app-shell.js',import.meta.url),'utf8');
test('pasted question data accepts legacy literal syntax without executing code',()=>{
 const context={window:{}};const start=shell.indexOf('window.MPP_parseQuestionData =');const end=shell.indexOf('\n};',start)+3;
 vm.runInNewContext(shell.slice(start,end),context);
 const parse=context.window.MPP_parseQuestionData;
 const data=parse("// sample\n{q:'RBT1',stem:\"Question?\",chapter:'General',options:['A','B',],},");
 assert.equal(data[0].q,'RBT1');assert.equal(data[0].options[1],'B');
 assert.throws(()=>parse("{q:window.someFunction()}"));
 assert.throws(()=>parse("{__proto__:{x:1}}"));
 assert.throws(()=>parse("{q:'RB1', get stem(){return 'x'}}"));
});
test('empty bank page never renders lookup diagnostics; admin upload has a verified-account guard',()=>{
 assert.doesNotMatch(shell,/Checked Firebase keys|Question Bank Not Found \(\$\{/);
 assert.match(shell,/Administrator access required/);
 assert.match(shell,/MPP_showBankNotice/);
 const portal=readFileSync(new URL('./index.html',import.meta.url),'utf8');
 assert.match(portal,/card\.disabled = !live && !admin/);
 assert.match(portal,/Coming soon · Not live yet/);
});
