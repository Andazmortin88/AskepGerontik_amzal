(function(root,factory){const api=typeof module==='object'&&module.exports?factory(require('./analysis-schema.js'),require('./progress.js')):factory(root.GerontikAnalysisSchema,root.GerontikProgress);if(typeof module==='object'&&module.exports)module.exports=api;else root.GerontikAnalysisExport=api;})(globalThis,(schema,progress)=>{
 'use strict';
 const missing=v=>v===undefined||v===null||v==='';
 const raw=v=>missing(v)?'':typeof v==='object'?JSON.stringify(v):String(v);
 function hasData(state,week){const c=state?.clinicalState||{};return schema.demography.some(([k])=>!missing(c.demografi?.[week]?.[k]))||['instrumen','instrumenRaw'].some(k=>Object.values(c[k]?.[week]||{}).some(v=>v&&Object.values(v).some(x=>!missing(x))));}
 function columns(){const cols=[['exported_at','Waktu server menyiapkan batch ekspor (ISO)','text'],['record_id','ID baris: peserta dan minggu','text'],['period','Periode praktik','text'],['roster_id','ID peserta, bukan identitas unik pasien','text'],['student_name','Nama mahasiswa','text'],['student_nim','NIM mahasiswa','text'],['group','Kelompok mahasiswa','text'],['week','Minggu praktik (1 atau 2)','number'],['source','saved_latest atau submission_latest','text'],['source_status','Status dokumen/kiriman sumber','text'],['document_revision','Revisi sumber data','number'],['saved_at','Waktu sumber disimpan (ISO)','text'],['submission_id','ID kiriman bila sumber berupa kiriman','text'],['submission_attempt','Percobaan kiriman','number'],['submission_status','Status review kiriman','text'],['is_late','1 terlambat, 0 tepat waktu, kosong belum ada tenggat','number'],['instruments_complete','Jumlah instrumen lengkap dan valid dari 17','number'],['answered_valid','Jumlah jawaban butir valid dari 131','number'],['invalid_answers','Jumlah jawaban terisi di luar domain skor','number'],['option_score_mismatches','Jumlah opsi asli yang tidak cocok dengan skor tersimpan','number']];
  for(const [key,label]of schema.demography)cols.push(['demo_'+key,label,key==='usia'?'number':'text']);cols.push(['demo_usia_raw','Usia persis seperti isian sumber, untuk pemeriksaan data','text']);
  for(const [id,d]of Object.entries(schema.instruments)){
   cols.push([id+'_answered','Jumlah butir valid — '+d.title,'number'],[id+'_complete','1 semua butir valid, 0 belum lengkap — '+d.title,'number'],[id+'_item_sum','Jumlah skor butir; hanya diisi jika lengkap. Bukan otomatis indeks transformasi — '+d.title,'number']);
   for(const item of d.items){const label=d.title+' / '+item.id+' / '+item.q;cols.push([id+'_'+item.id+'_score','Skor tersimpan (sudah mengikuti pengkodean aplikasi) — '+label,'number'],[id+'_'+item.id+'_raw','Isian skor sumber sebelum pemeriksaan domain — '+label,'text'],[id+'_'+item.id+'_input_value_raw','Nilai masukan mentah bila tersimpan; dapat berbeda dari skor berbobot — '+label,'text'],[id+'_'+item.id+'_option_index','Indeks opsi berbasis 0; kosong bila opsi asli tidak tercatat/cocok — '+label,'number'],[id+'_'+item.id+'_response','Teks opsi asli yang dipilih, atau angka dan satuan untuk butir numerik — '+label,'text'],[id+'_'+item.id+'_option_score_match','1 opsi sesuai skor, 0 tidak cocok; kosong jika opsi tidak tercatat — '+label,'number']);}
  }
  return cols.map(([key,label,type])=>({key,label,type}));
 }
 function row(record){if(![1,2].includes(Number(record.week)))throw Error('Minggu tidak valid');const s=record.state||{},w=Number(record.week),c=s.clinicalState||{},result={exported_at:record.exportedAt||'',record_id:record.rosterId+':'+w,period:record.period,roster_id:record.rosterId,student_name:record.studentName,student_nim:record.nim,group:record.group,week:w,source:record.source,source_status:record.status,document_revision:record.revision,saved_at:record.savedAt,submission_id:record.submission?.id||'',submission_attempt:record.submission?.attempt??'',submission_status:record.submission?.status||'',is_late:typeof record.submission?.is_late==='boolean'?+record.submission.is_late:'',instruments_complete:0,answered_valid:0,invalid_answers:0,option_score_mismatches:0};
  for(const [key]of schema.demography){const v=c.demografi?.[w]?.[key];result['demo_'+key]=key==='usia'?(progress.answer(v,{min:1,max:130})?Number(v):''):raw(v);}result.demo_usia_raw=raw(c.demografi?.[w]?.usia);
  for(const [id,d]of Object.entries(schema.instruments)){let answered=0,sum=0;
   for(const item of d.items){const v=c.instrumen?.[w]?.[id]?.[item.id],valid=progress.answer(v,item),r=c.instrumenRaw?.[w]?.[id]?.[item.id],option=Number.isInteger(r?.optionIndex)?item.opt?.[r.optionIndex]:null,prefix=id+'_'+item.id;
    result[prefix+'_score']=valid?Number(v):'';result[prefix+'_raw']=raw(v);result[prefix+'_input_value_raw']=raw(r?.rawValue??r?.value);result[prefix+'_option_index']=Number.isInteger(r?.optionIndex)?r.optionIndex:'';result[prefix+'_response']=typeof r?.text==='string'?r.text:option?option.t:item.type==='number'&&valid?String(v)+(item.unit?' '+item.unit:''):'';result[prefix+'_option_score_match']=Number.isInteger(r?.optionIndex)?+(!!option&&valid&&option.v===Number(v)):'';if(result[prefix+'_option_score_match']===0)result.option_score_mismatches++;
    if(valid){answered++;sum+=Number(v);}else if(!missing(v))result.invalid_answers++;
   }
   const complete=answered===d.items.length;result[id+'_answered']=answered;result[id+'_complete']=+complete;result[id+'_item_sum']=complete?sum:'';result.answered_valid+=answered;result.instruments_complete+=+complete;
  }
  return result;
 }
 function cell(value,{delimiter=';',decimal=','}={}){let s=typeof value==='number'&&Number.isFinite(value)?String(value).replace('.',decimal):raw(value);if(typeof value!=='number'&&(/^[\s\u0000-\u001f]*[=+\-@]/.test(s)||/^[\u0000-\u001f]/.test(s)))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
 function csv(rows,options={}){const delimiter=options.delimiter===','?',':';',decimal=delimiter===','?'.':',';const cols=columns();return '\ufeff'+[cols.map(c=>cell(c.key,{delimiter,decimal})).join(delimiter),...rows.map(r=>cols.map(c=>cell(r[c.key],{delimiter,decimal})).join(delimiter))].join('\r\n')+'\r\n';}
 function dictionaryRows(){return [['variable','label','type','allowed_scores_or_options'],...columns().map(c=>{const instrument=Object.entries(schema.instruments).find(([id])=>c.key.startsWith(id+'_'));let domain='';if(instrument){const item=instrument[1].items.find(i=>c.key.startsWith(instrument[0]+'_'+i.id+'_'));if(item)domain=item.opt?JSON.stringify(item.opt.map((o,index)=>({index,answer:o.t,score:o.v}))):item.min+'..'+item.max+' '+(item.unit||'');}return [c.key,c.label,c.type,domain];})];}
 function dictionaryCsv(options={}){const delimiter=options.delimiter===','?',':';';return '\ufeff'+dictionaryRows().map(r=>r.map(v=>cell(v)).join(delimiter)).join('\r\n')+'\r\n';}
 function xlsx(rows){
  const keys=columns().map(c=>c.key), firstDemo=keys.findIndex(k=>k.startsWith('demo_'));
  const firstInstrument=keys.findIndex((k,i)=>i>firstDemo&&!k.startsWith('demo_'));
  const common=keys.slice(0,firstDemo);
  const table=keys=>[keys,...rows.map(r=>keys.map(k=>r[k]))];
  return workbook([
   ['Demografi Lansia',table(keys.slice(0,firstInstrument))],
   ['Isian 17 Instrumen',table([...common,...keys.slice(firstInstrument)])],
   ['Kamus Data',dictionaryRows()]
  ]);
 }
 function workbook(sheets){
  const xml=v=>String(v).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g,'').replace(/_x[0-9a-f]{4}_/gi,m=>'_x005F_'+m.slice(1)).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/\r/g,'&#13;');
  const ns='http://schemas.openxmlformats.org/', main=ns+'spreadsheetml/2006/main';
  const rel=ns+'officeDocument/2006/relationships', pkg=ns+'package/2006/relationships';
  const type='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const sheet=i=>'worksheets/sheet'+(i+1)+'.xml';
  const relations=items=>'<Relationships xmlns="'+pkg+'">'+items.map(([kind,target],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+kind+'" Target="'+target+'"/>').join('')+'</Relationships>';
  const files=[
   ['[Content_Types].xml','<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+type+'sheet.main+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/'+sheet(i)+'" ContentType="'+type+'worksheet+xml"/>').join('')+'</Types>'],
   ['_rels/.rels',relations([['officeDocument','xl/workbook.xml']])],
   ['xl/workbook.xml','<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets>'+sheets.map(([name],i)=>'<sheet name="'+xml(name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'],
   ['xl/_rels/workbook.xml.rels',relations(sheets.map((_,i)=>['worksheet',sheet(i)]))]
  ];
  function ref(index){
   let label='';
   for(let n=index+1;n>0;n=Math.floor((n-1)/26))label=String.fromCharCode(65+(n-1)%26)+label;
   return label;
  }
  for(const [i,[,table]] of sheets.entries()){
   const refs=table[0].map((_,j)=>ref(j));
   const data=table.map((row,k)=>'<row r="'+(k+1)+'">'+row.map((v,j)=>{
    if(missing(v))return '';
    const start='<c r="'+refs[j]+(k+1)+'"';
    if(typeof v==='number'&&Number.isFinite(v))return start+'><v>'+v+'</v></c>';
    return start+' t="inlineStr"><is><t xml:space="preserve">'+xml(raw(v))+'</t></is></c>';
   }).join('')+'</row>').join('');
   files.push(['xl/'+sheet(i),'<worksheet xmlns="'+main+'"><sheetData>'+data+'</sheetData></worksheet>']);
  }
  return zipStore(files.map(([name,data])=>[name,'<?xml version="1.0" encoding="UTF-8"?>'+data]));
 }
 function zipStore(files){
  const utf8=new TextEncoder(), entries=[], directory=[];
  const table=Uint32Array.from({length:256},(_,i)=>{
   let c=i;
   for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;
   return c;
  });
  function header(size){
   const bytes=new Uint8Array(size),view=new DataView(bytes.buffer);
   return {bytes,u16:(i,v)=>view.setUint16(i,v,true),u32:(i,v)=>view.setUint32(i,v,true)};
  }
  let offset=0;
  for(const [name,content] of files){
   const path=utf8.encode(name),data=utf8.encode(content);
   let crc=0xffffffff;
   for(const byte of data)crc=table[(crc^byte)&255]^(crc>>>8);
   crc=(crc^0xffffffff)>>>0;
   const local=header(30);
   local.u32(0,0x04034b50);local.u16(4,20);local.u16(12,33);local.u32(14,crc);
   local.u32(18,data.length);local.u32(22,data.length);local.u16(26,path.length);
   const central=header(46);
   central.u32(0,0x02014b50);central.u16(4,20);central.u16(6,20);central.u16(14,33);central.u32(16,crc);
   central.u32(20,data.length);central.u32(24,data.length);central.u16(28,path.length);central.u32(42,offset);
   entries.push(local.bytes,path,data);
   directory.push(central.bytes,path);
   offset+=local.bytes.length+path.length+data.length;
  }
  const size=directory.reduce((n,part)=>n+part.length,0),end=header(22);
  end.u32(0,0x06054b50);end.u16(8,files.length);end.u16(10,files.length);end.u32(12,size);end.u32(16,offset);
  const result=new Uint8Array(offset+size+end.bytes.length);
  let cursor=0;
  for(const bytes of [...entries,...directory,end.bytes]){result.set(bytes,cursor);cursor+=bytes.length;}
  return result;
 }
 return {columns,row,csv,dictionaryCsv,xlsx,hasData};
});
