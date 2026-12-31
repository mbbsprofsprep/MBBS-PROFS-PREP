import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const shell=readFileSync(new URL('./app-shell.js',import.meta.url),'utf8');
const slice=(a,b)=>shell.slice(shell.indexOf(a),shell.indexOf(b,shell.indexOf(a)));
class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.events={};this.style={removeProperty:key=>delete this.style[key]};this.textContent='';this.checked=false;this.className='';this.attrs={};}
 setAttribute(k,v){this.attrs[k]=v;}
 addEventListener(k,fn){this.events[k]=fn;}
 append(...nodes){for(const n of nodes){if(n.tagName==='#fragment'){this.append(...n.children);continue;}n.parent=this;this.children.push(n);}}
 replaceChildren(...nodes){this.children=[];this.append(...nodes);}
 before(node){this.parent.append(node);}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}
 get childElementCount(){return this.children.length;}
 all(){return this.children.flatMap(x=>[x,...x.all()]);}
 querySelectorAll(selector){if(selector==='.multiselect-option input')return this.all().filter(x=>x.tagName==='input'&&x.parent?.className==='multiselect-option');return [];}
}
function fixture(){
 const root=new Element('html'),head=new Element('head'),body=new Element('body'),table=new Element('table'),search=new Element('input'),searchCard=new Element('div'),menu=new Element('div');
 const classes=new Set();root.classList={toggle:(c,on)=>on?classes.add(c):classes.delete(c),contains:c=>classes.has(c)};
 root.append(head,body);body.append(table,searchCard,menu);searchCard.append(search);
 table.id='qnaTable';search.id='searchInput';menu.id='chapterSelectMenu';search.closest=()=>searchCard;
 const document={head,documentElement:root,createElement:t=>new Element(t),createDocumentFragment:()=>new Element('#fragment'),getElementById:id=>root.all().find(x=>x.id===id)||null,querySelectorAll:()=>[],querySelector:()=>null};
 return {root,document,table,searchCard,menu};
}
test('Profs chapter menu directly shows flat chapters and preserves real units and selections',()=>{
 const f=fixture(),window={curriculumData:[{unit:'Chapters',chapters:['Inflammation','Neoplasia']},{unit:'Systemic pathology',chapters:['Heart','Lung']}],filterState:{chapters:new Set(['Inflammation'])},populateFilters(){},updateButtonText(){},filterTable(){this.rendered=(this.rendered||0)+1;}};
 new Function('window','document',slice('function mppNativeChapterList','// ==========================================')+'\nmppInstallCurriculumPickers();')(window,f.document);
 window.populateFilters();
 assert.deepEqual(f.menu.children.map(x=>x.className),['multiselect-option','multiselect-option','multiselect-group-header','multiselect-option','multiselect-option']);
 assert.equal(f.menu.children[0].children[0].checked,true);
 const parent=f.menu.children[2].children[0];parent.checked=true;parent.events.change();
 assert.deepEqual([...window.filterState.chapters],['Inflammation','Heart','Lung']);
 const heart=f.menu.children[3].children[0];heart.checked=false;heart.events.change();
 assert.equal(parent.indeterminate,true);assert.equal(window.rendered,2);
});
test('Native notice uses small blue loading spinner, preserves admin access, and hides late study overlays',()=>{
 const f=fixture(),window={isUserAdmin:()=>false};
 new Function('window','document',slice('function mppInstallBankStateStyles','const mppAvailabilityReady'))(window,f.document);
 window.MPP_showBankNotice('loading');
 let notice=f.document.getElementById('mpp-bank-notice');
 assert.equal(notice.children[0].className.includes('border-t-brand-500'),true);
 assert.equal(notice.children[1].textContent,'Loading Questions…');
 assert.equal(f.root.classList.contains('mpp-bank-inactive'),true);
 assert.match(f.document.getElementById('mpp-bank-state-style').textContent,/#floating-eye-btn/);
 window.MPP_showBankNotice('soon');
 assert.equal(notice.children[0].textContent,'Coming Soon');
 assert.equal(notice.children[2].children.length,1);
 assert.equal(notice.children[2].children[0].href,'index.html');
 window.isUserAdmin=()=>true;window.MPP_showBankNotice('soon');
 assert.equal(notice.children[2].children[0].textContent,'Open Admin Controls');
 window.MPP_showBankNotice('ready');
 assert.equal(f.document.getElementById('mpp-bank-notice'),null);
 assert.equal(f.root.classList.contains('mpp-bank-inactive'),false);
 assert.equal(f.searchCard.style.display,undefined);assert.equal(f.table.style.display,undefined);
});