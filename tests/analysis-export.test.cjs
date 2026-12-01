const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const api=require('../analysis-export.js'),schema=require('../analysis-schema.js'),{full}=require('./weekly-fixture.cjs');
const record=(state=full(),week=1)=>({state,week,rosterId:'participant-01',studentName:'Mahasiswa Simulasi',nim:'SIM001',period:'SIMULASI',group:'A',source:'saved_latest',revision:7,status:'DRAFT',savedAt:'2026-11-13T10:00:00Z'});
function parseCsv(text,delimiter){text=text.replace(/^\ufeff/,'');const rows=[];let row=[],cell='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(!quoted&&c===delimiter){row.push(cell);cell='';}else if(!quoted&&c==='\r'&&text[i+1]==='\n'){row.push(cell);rows.push(row);row=[];cell='';i++;}else cell+=c;}assert(!quoted);return rows;}
test('export schema preserves 10 demographics and all 131 original instrument item identifiers',()=>{assert.equal(schema.demography.length,10);assert.equal(Object.keys(schema.instruments).length,17);assert.equal(Object.values(schema.instruments).flatMap(x=>x.items).length,131);const keys=api.columns().map(c=>c.key);assert.equal(new Set(keys).size,keys.length);for(const [id,d]of Object.entries(schema.instruments))for(const item of d.items)assert(keys.includes(id+'_'+item.id+'_score'));});
test('legitimate zero scores survive export and incomplete totals stay blank',()=>{const s=full(),r=api.row(record(s));assert.equal(r.barthel_b1_score,0);assert.equal(r.answered_valid,131);assert.equal(r.instruments_complete,17);delete s.clinicalState.instrumen[1].barthel.b1;const missing=api.row(record(s));assert.equal(missing.barthel_b1_score,'');assert.equal(missing.barthel_item_sum,'');assert.equal(missing.barthel_complete,0);assert.equal(missing.answered_valid,130);});
test('out-of-domain entries are retained as raw data rather than coerced into valid clinical scores',()=>{const s=full();s.clinicalState.instrumen[1].tug.t1=181;const r=api.row(record(s));assert.equal(r.tug_t1_score,'');assert.equal(r.tug_t1_raw,'181');assert.equal(r.invalid_answers,1);assert.equal(r.tug_item_sum,'');});
test('original option indices distinguish answers with the same score and mismatches remain auditable',()=>{const s=full(),option=schema.instruments.lawton.items[0].opt[1];s.clinicalState.instrumenRaw={1:{lawton:{l1:{optionIndex:1,text:option.t,rawValue:2}}}};let r=api.row(record(s));assert.equal(r.lawton_l1_option_index,1);assert.equal(r.lawton_l1_input_value_raw,'2');assert.equal(r.lawton_l1_response,option.t);assert.equal(r.lawton_l1_option_score_match,1);s.clinicalState.instrumen[1].lawton.l1=0;r=api.row(record(s));assert.equal(r.lawton_l1_response,option.t);assert.equal(r.lawton_l1_score,0);assert.equal(r.lawton_l1_option_score_match,0);assert.equal(r.option_score_mismatches,1);});
test('both weeks and source revisions remain distinguishable without mutating portfolio state',()=>{const s=full(),before=JSON.stringify(s),a=api.row(record(s,1)),b=api.row(record(s,2));assert.notEqual(a.record_id,b.record_id);assert.equal(a.document_revision,7);assert.equal(JSON.stringify(s),before);assert(!api.hasData({},1));assert.throws(()=>api.row(record(s,3)));});
test('CSV is UTF-8 BOM with quoted delimiters multiline text and exact column counts',()=>{const s=full();s.clinicalState.demografi[1].riwayatPenyakit='Riwayat, "simulasi";\nbaris kedua';const r=api.row(record(s));for(const delimiter of [',',';']){const text=api.csv([r],{delimiter}),parsed=parseCsv(text,delimiter);assert(text.startsWith('\ufeff'));assert.equal(parsed.length,2);assert.equal(parsed[0].length,api.columns().length);assert.equal(parsed[1].length,parsed[0].length);assert.equal(parsed[1][parsed[0].indexOf('demo_riwayatPenyakit')],s.clinicalState.demografi[1].riwayatPenyakit);}});
test('numeric decimal formatting follows the chosen CSV locale without changing raw scores',()=>{const s=full();s.clinicalState.instrumen[1].tug.t1=13.4;const r=api.row(record(s));for(const [delimiter,value]of [[',','13.4'],[';','13,4']]){const p=parseCsv(api.csv([r],{delimiter}),delimiter);assert.equal(p[1][p[0].indexOf('tug_t1_score')],value);assert.equal(p[1][p[0].indexOf('tug_t1_raw')],'13.4');}});
test('spreadsheet formula injection is neutralized in names and free-text demographics',()=>{const r=api.row(record());r.student_name='=HYPERLINK("https://example.test")';r.demo_riwayatPenyakit='\t+SUM(1;2)';const p=parseCsv(api.csv([r]),';');assert(p[1][p[0].indexOf('student_name')].startsWith("'="));assert(p[1][p[0].indexOf('demo_riwayatPenyakit')].startsWith("'\t+"));});
test('100 synthetic students export as 200 separate weekly rows with no cross-owner overwrite',()=>{const rows=[];for(let i=0;i<100;i++)for(const week of [1,2])rows.push(api.row({...record(full(),week),rosterId:'SIM-'+i,studentName:'Mahasiswa '+i}));const csv=api.csv(rows),parsed=parseCsv(csv,';');assert.equal(parsed.length,201);assert.equal(new Set(rows.map(r=>r.record_id)).size,200);assert(parsed.every(r=>r.length===api.columns().length));});
test('dictionary covers every column and includes the original question and scoring options',()=>{const parsed=parseCsv(api.dictionaryCsv(),';');assert.equal(parsed.length,api.columns().length+1);assert(parsed.some(r=>r[0]==='barthel_b1_score'&&r[1].includes('Makan')&&r[3].includes('Tidak mampu')));});
test('analysis export is visible only in the lecturer navigation',()=>{const ui=require('../role-workspace.js');assert(ui.lecturerMenu.some(([id])=>id==='export-analysis'));assert(!ui.studentMenu.some(([id])=>id==='export-analysis'));});
test('an export response arriving after account disposal cannot create a patient-data download',async()=>{
 const oldDocument=global.document,oldUrl=global.URL,events={},nodes=new Map();let resolveExport,downloads=0,workspace;
 function node(){return {value:'',checked:false,innerHTML:'',disabled:false,isConnected:true,append(){},remove(){},insertAdjacentHTML(){},querySelectorAll(){return []}};}
 const document={querySelector(s){if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)},querySelectorAll(){return []},createElement(){return {...node(),click(){downloads++;}}},body:{append(){}},addEventListener(type,f){events[type]=f;},removeEventListener(){}};
 global.document=document;global.URL={createObjectURL(){downloads++;return 'blob:synthetic'},revokeObjectURL(){}};global.GerontikProgress=require('../progress.js');global.GerontikPractice=require('../practice-schedule.js');global.GerontikAnalysisExport=api;
 try{workspace=require('../role-workspace.js').connect({profile:()=>({roles:['lecturer']}),roster:()=>({id:'r'}),page:()=> 'export-analysis',render:()=>workspace.afterRender(),week:()=>1,module:()=> '01',state:()=>full(),notice(){},api:async action=>action==='monitoring'?{students:[{id:'r',name:'SIM',nim:'SIM',group:'A',weeks:[1,2].map(w=>global.GerontikProgress.weekProgress({},w))}]}:new Promise(resolve=>resolveExport=resolve)});workspace.afterRender();await new Promise(setImmediate);for(const [selector,value]of [['#analysisGroup','all'],['#analysisSource','current'],['#analysisWeek','all'],['#analysisDelimiter',';']])document.querySelector(selector).value=value;const button={...node(),dataset:{work:'export-data'}},pending=events.click({target:{closest:()=>button},preventDefault(){}});await new Promise(setImmediate);workspace.dispose();resolveExport({records:[record()],generatedAt:'2026-11-13'});await pending;assert.equal(downloads,0);}finally{global.document=oldDocument;global.URL=oldUrl;}
});

test('Excel contains three sheets, numeric zero and no executable formulas',()=>{
 const recordRow=api.row(record());
 recordRow.student_name='=SUM(1,1)';
 const files=new Map(), data=Buffer.from(api.xlsx([recordRow]));
 for(let offset=0;data.readUInt32LE(offset)===0x04034b50;){
  const length=data.readUInt32LE(offset+18),nameLength=data.readUInt16LE(offset+26);
  const start=offset+30+nameLength;
  files.set(data.toString('utf8',offset+30,start),data.toString('utf8',start,start+length));
  offset=start+length;
 }
 assert.match(files.get('xl/workbook.xml'),/Demografi Lansia.*Isian 17 Instrumen.*Kamus Data/);
 assert.match(files.get('xl/worksheets/sheet1.xml'),/<t xml:space="preserve">=SUM\(1,1\)<\/t>/);
 assert.match(files.get('xl/worksheets/sheet2.xml'),/<v>0<\/v>/);
 assert.match(files.get('xl/worksheets/sheet3.xml'),/barthel_b1_score/);
 assert(![...files.values()].some(xml=>xml.includes('<f>')));
});

test('incomplete view can find a student with 17 instruments and unfinished care in the selected week',()=>{
 const ui=require('../role-workspace.js');
 const progress=(week,complete)=>({week,complete,instruments:17,percent:complete?100:60,askepPercent:complete?100:20,missing:complete?[]:[{label:'Lengkapi asuhan'}]});
 const rows=[
  {id:'a',linked:true,name:'Belum lengkap minggu pertama',weeks:[progress(1,false),progress(2,true)]},
  {id:'b',linked:true,name:'Belum lengkap minggu kedua',weeks:[progress(1,true),progress(2,false)]}
 ];
 const view=ui.cohortHTML(rows,'incomplete',{incompleteWeek:2});
 assert.match(view,/Belum lengkap minggu kedua/);
 assert.match(view,/Instrumen 17\/17/);
 assert.doesNotMatch(view,/Belum lengkap minggu pertama/);
});
