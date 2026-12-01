const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function harness(){let writes=0;const elements=new Map();function element(){return {value:'student',style:{},append(){},before(){},setAttribute(){},addEventListener(){},querySelector(){return element()},querySelectorAll(){return []},get innerHTML(){return ''},set innerHTML(value){writes++;}};}const document={querySelector(selector){if(!elements.has(selector))elements.set(selector,element());return elements.get(selector)},querySelectorAll(){return []},createElement:element,body:element()};const context={document,window:{setTimeout,clearTimeout,scrollTo(){}},localStorage:{getItem(){throw Error('Shared demo cache must never be read')},setItem(){throw Error('Server adapter must own writes')}},setTimeout,clearTimeout,console,Blob,URL};vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../learning-v6-core.js'),'utf8'),context);return {context,document,writes:()=>writes};}
test('V6 does not render or read shared demo cache before authenticated bootstrap',()=>{const h=harness();assert.equal(h.writes(),0);});
test('all 18 source menus remain defined and 17 non-PDF views render for each role',()=>{const h=harness(),pages=vm.runInContext('pages.map(p=>p[0])',h.context);assert.equal(pages.length,18);for(const role of ['student','teacher']){h.document.querySelector('#role').value=role;for(const page of pages){if(page==='report')continue;const html=vm.runInContext('page='+JSON.stringify(page)+';views[page]()',h.context);assert.equal(typeof html,'string',role+':'+page);assert.ok(html.length>40,role+':'+page);assert.ok(!html.includes('NaN'),role+':'+page);}}});
test('all 17 original instrument item IDs, options and numeric ranges survive V6 integration',()=>{const h=harness();const schema=JSON.parse(vm.runInContext('JSON.stringify(Object.fromEntries(Object.entries(INSTRUMEN).map(([key,d])=>[key,d.items.map(i=>({id:i.id,values:i.opt?.map(o=>o.v),min:i.min,max:i.max,type:i.type}))])))',h.context));const expected=require('../completion.js').INSTRUMENT_SPEC;assert.equal(Object.keys(schema).length,17);for(const [key,definition]of Object.entries(expected))assert.deepEqual(schema[key],definition.items,key);});


test('WHOQOL-OLD presents transformed total and correct scores for all six domains',()=>{
 const {context}=harness();
 const result=vm.runInContext(`State.instrumen[1].whoqol=Object.fromEntries(INSTRUMEN.whoqol.items.map(i=>[i.id,3]));
 State.instrumen[1].whoqol.wo20=1;
 const result=assessmentV5('whoqol',1);
 JSON.stringify({scale:result.scale,domains:result.domains,focus:result.focus,html:summaryTableV5(1)})`,context);
 const r=JSON.parse(result);
 assert.equal(r.scale,'47,92');
 assert.deepEqual(r.domains.map(d=>d.score),[10,12,12,12,12,12]);
 assert.match(r.focus,/Skor domain terendah: Fungsi sensorik/);
 assert.match(r.html,/47,92\/100/);
});
test('UCLA ULS-8 flags scored responses and suppresses interpretation for incomplete answers',()=>{
 const {context}=harness();
 const result=vm.runInContext(`State.instrumen[1].loneliness=Object.fromEntries(INSTRUMEN.loneliness.items.map(i=>[i.id,1]));
 State.instrumen[1].loneliness.u3=4;
 const complete=assessmentV5('loneliness',1);
 delete State.instrumen[1].loneliness.u8;
 const incomplete=assessmentV5('loneliness',1);
 JSON.stringify({total:complete.total,flags:complete.flagged.map(i=>i.id),incomplete:incomplete.complete,focus:incomplete.focus})`,context);
 assert.deepEqual(JSON.parse(result),{total:11,flags:['u3'],incomplete:false});
});


test('descriptive bands include each integer boundary for WHOQOL-OLD and ULS-8',()=>{
 const {context}=harness();
 const result=vm.runInContext(`JSON.stringify(Object.fromEntries([
  ['whoqol',[24,55,56,87,88,120],1,5],
  ['loneliness',[8,15,16,23,24,32],1,4]
 ].map(([key,totals,min,max])=>[key,totals.map(total=>{
  let left=total-min*INSTRUMEN[key].items.length;
  State.instrumen[1][key]=Object.fromEntries(INSTRUMEN[key].items.map(i=>{
   const extra=Math.min(left,max-min);left-=extra;return [i.id,min+extra];
  }));
  const r=assessmentV5(key,1);
  return [r.total,r.category,r.range];
 })])))`,context);
 const categories=(scores,labels,ranges)=>scores.map((score,index)=>[score,labels[Math.floor(index/2)]+' (kategori deskriptif)',ranges[Math.floor(index/2)]]);
 assert.deepEqual(JSON.parse(result),{
  whoqol:categories([24,55,56,87,88,120],['Kualitas hidup buruk','Kualitas hidup sedang','Kualitas hidup baik'],['24–55','56–87','88–120']),
  loneliness:categories([8,15,16,23,24,32],['Kesepian rendah','Kesepian sedang','Kesepian tinggi'],['8–15','16–23','24–32'])
 });
});


test('Askep groups all 149 diagnosis codes once and filters physiologic subcategories',()=>{
 const {context}=harness();
 const result=JSON.parse(vm.runInContext(`JSON.stringify({all:careDiagnosisOptions(''),physiology:careDiagnosisOptions('fisiologis'),plan:views.careplan()})`,context));
 const codes=html=>[...html.matchAll(/value="(D\.[0-9]+)"/g)].map(match=>match[1]);
 assert.equal(codes(result.all).length,149);
 assert.equal(new Set(codes(result.all)).size,149);
 assert.equal((result.all.match(/<optgroup /g)||[]).length,14);
 assert.match(result.all,/Fisiologis — Respirasi/);
 assert.match(result.physiology,/<optgroup label="Respirasi">\s*<option value="D\.0001">/);
 assert.equal(codes(result.physiology).length,73);
 assert.doesNotMatch(result.physiology,/D\.0077/);
 assert.match(result.plan,/id="careDxCategory"/);
});
