// Ghép site/data/test*.json -> site/ets-2026-data.js (để mở index.html trực tiếp không cần server)
const fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'data');
const tests=[];
for(let i=1;i<=10;i++){
  const f=path.join(dir,`test${i}.json`);
  if(!fs.existsSync(f)){console.warn('thiếu',f);continue}
  try{
    const t=JSON.parse(fs.readFileSync(f,'utf8'));
    const f7=path.join(dir,`test${i}_p7.json`);
    if(fs.existsSync(f7)){try{t.part7=JSON.parse(fs.readFileSync(f7,'utf8')).part7}catch(e){console.error('JSON lỗi',f7,e.message)}}
    const fx=path.join(dir,`test${i}_extra.json`);
    if(fs.existsSync(fx)){try{
      const x=JSON.parse(fs.readFileSync(fx,'utf8'));
      t.vocab=(t.vocab||[]).concat(x.vocab||[]);t.phrases=(t.phrases||[]).concat(x.phrases||[]);
      t.patterns=(t.patterns||[]).concat(x.patterns||[]);t.structures=x.structures||[];
    }catch(e){console.error('JSON lỗi',fx,e.message)}}
    const fv=path.join(dir,`test${i}_p7vocab.json`);
    if(fs.existsSync(fv)){try{
      const x=JSON.parse(fs.readFileSync(fv,'utf8'));
      (x.vocab||[]).forEach(v=>{v.src=v.src||'P7'});
      t.vocab=(t.vocab||[]).concat(x.vocab||[]);t.phrases=(t.phrases||[]).concat(x.phrases||[]);t.patterns=(t.patterns||[]).concat(x.patterns||[]);
    }catch(e){console.error('JSON lỗi',fv,e.message)}}
    tests.push(t);
  }catch(e){console.error('JSON lỗi',f,e.message)}
}
fs.writeFileSync(path.join(__dirname,'ets-2026-data.js'),'window.DATA='+JSON.stringify({tests})+';');
const c=(k)=>tests.reduce((s,t)=>s+(t[k]||[]).length,0);
console.log('tests',tests.length,'p5',c('part5'),'p6',tests.reduce((s,t)=>s+(t.part6||[]).reduce((a,p)=>a+p.qs.length,0),0),'vocab',c('vocab'),'phrases',c('phrases'),'patterns',c('patterns'),'p7vocab',c('p7vocab'),'p7q',tests.reduce((s,t)=>s+(t.part7||[]).reduce((a,p)=>a+p.qs.length,0),0));
