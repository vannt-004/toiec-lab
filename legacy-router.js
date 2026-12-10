/* ETS Reading 2026 – ứng dụng ôn luyện (không cần server) */
(()=>{
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const day=()=>Math.floor(Date.now()/864e5);
const KEY=window.ETS_PROGRESS_KEY||'ets-reading-2026-v1';
let S;try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
S=S||{srs:{},ans:{},days:{}};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const mark=()=>{S.days[day()]=(S.days[day()]||0)+1;save()};

const T=(window.DATA&&DATA.tests)||[];
const TOPIC={ 'relative':'Mệnh đề quan hệ','comparison':'So sánh', 'word-form':'Dạng từ','verb-form':'Động từ (thì/bị động)','preposition':'Giới từ','conjunction':'Liên từ','pronoun':'Đại từ','vocab':'Từ vựng','adverb':'Trạng từ','participle':'Phân từ / V-ing / to V','quantifier':'Từ chỉ số lượng','other':'Khác','grammar':'Ngữ pháp (Part 6)','sentence-insert':'Chọn câu (Part 6)','detail':'Chi tiết (Part 7)','inference':'Suy luận (Part 7)','purpose':'Mục đích (Part 7)','NOT':'Câu NOT (Part 7)','intent':'Ý định câu (Part 7)','insert':'Chèn câu (Part 7)','reference':'Tham chiếu (Part 7)','main-idea':'Ý chính (Part 7)'};
const cleanOpt=o=>String(o).replace(/^\(?[A-D][\).:]\s+/,'').replace(/^\([A-D]\)\s*/,'');

/* ---------- dữ liệu ---------- */
const partOf=src=>{const s=String(src||'');if(/P7/i.test(s))return 7;if(/P6/i.test(s))return 6;if(/P5/i.test(s))return 5;const m=s.match(/(\d{3})/);if(!m)return 0;const n=+m[1];return n>=147&&n<=200?7:n>=131?6:n>=101?5:0};
const VOC=[];{const seen=new Map();
T.forEach(t=>(t.vocab||[]).forEach(v=>{if(!v||!v.w)return;const k=v.w.toLowerCase().trim();const pt=partOf(v.src),parts=v.sourceParts||[pt].filter(Boolean);
  if(seen.has(k)){const o=seen.get(k);if(!o.tests.includes(t.test))o.tests.push(t.test);parts.forEach(p=>o.parts.add(p));if(!o.fam&&v.fam)o.fam=v.fam;return}
  const o={...v,id:k,tests:[t.test],parts:new Set(parts)};seen.set(k,o);VOC.push(o)}))}
const PH=[],PT=[],P7=[],ST=[];
T.forEach(t=>(t.structures||[]).forEach(s=>ST.push({en:s.en,vi:s.vi,ex:s.ex,use:s.q?('Câu '+String(s.q).replace(/^Q/i,'')):'',test:t.test})));
T.forEach(t=>{(t.phrases||[]).forEach(p=>PH.push({...p,test:t.test}));(t.patterns||[]).forEach(p=>PT.push({...p,test:t.test}));(t.p7vocab||[]).forEach(p=>P7.push({...p,test:t.test}))});
const QS=[];
T.forEach(t=>{
 (t.part7||[]).forEach(s=>(s.qs||[]).forEach(q=>QS.push({id:`${t.test}-${q.n}`,test:t.test,n:q.n,part:7,setId:`${t.test}-${s.range}`,range:s.range,kind:s.kind,docs:s.docs||[],translation:s.translation||'',q:q.q,opts:q.opts.map(cleanOpt),ans:q.ans,topic:q.type||'detail',exp:q.exp})));
 (t.part5||[]).forEach(q=>QS.push({id:`${t.test}-${q.n}`,test:t.test,n:q.n,part:5,q:q.q,opts:q.opts.map(cleanOpt),ans:q.ans,topic:q.topic||'other',exp:q.exp}));
 (t.part6||[]).forEach(p=>(p.qs||[]).forEach(q=>QS.push({id:`${t.test}-${q.n}`,test:t.test,n:q.n,part:6,passage:p.text,ptitle:p.title,translation:p.translation||'',q:null,opts:q.opts.map(cleanOpt),ans:q.ans,topic:q.type||'grammar',exp:q.exp})));
});
const QBY=Object.fromEntries(QS.map(q=>[q.id,q]));

/* ---------- tiện ích ---------- */
const speak=t=>{try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=.9;speechSynthesis.speak(u)}catch(e){}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-say]');if(b){e.preventDefault();e.stopPropagation();speak(b.dataset.say)}});
const view=$('#view');
const set=h=>{window.ETS_REACT?.dispose();view.innerHTML=h;window.scrollTo(0,0)};
const testSel=(id='test',all=true)=>`<select id="${id}">${all?`<option value="all">Tất cả ${T.length} Test</option>`:''}${T.map(t=>`<option value="${t.test}">Test ${t.test}</option>`).join('')}</select>`;
const spk=t=>`<button class="spk" data-say="${esc(t)}" aria-label="Nghe phát âm" title="Nghe">🔊</button>`;
const emptyData=()=>`<p class="card">Chưa có dữ liệu. Chạy <code>node build.js</code> trong thư mục site rồi tải lại trang.</p>`;
const fillBlank=(q,ans)=>esc(q).replace(/_{3,}/g,ans?`<span class="blank fill">${esc(ans)}</span>`:'<span class="blank">&nbsp;</span>');

/* ---------- SRS (hộp Leitner) ---------- */
const GAP=[0,1,2,4,8,16,32];
const srs=id=>S.srs[id]||{b:0,d:0};
const vocabDue=l=>l.filter(v=>srs(v.id).b>0&&srs(v.id).d<=day());
const vocabNew=l=>l.filter(v=>!S.srs[v.id]);
const learned=()=>VOC.filter(v=>srs(v.id).b>=3).length;

/* ---------- trang chủ ---------- */
function home(){
 if(!T.length)return set(`<h1>${esc(window.ETS_ACTIVE_SOURCE?.label||'ETS Reading 2026')}</h1>${emptyData()}`);
 const ans=Object.values(S.ans),ok=ans.filter(a=>a.ok).length;
 const due=vocabDue(VOC).length;
 const byTopic={};Object.entries(S.ans).forEach(([id,a])=>{const q=QBY[id];if(!q)return;const k=q.topic;(byTopic[k]=byTopic[k]||{n:0,ok:0});byTopic[k].n++;if(a.ok)byTopic[k].ok++});
 const weak=Object.entries(byTopic).filter(([,v])=>v.n>=3).sort((a,b)=>a[1].ok/a[1].n-b[1].ok/b[1].n).slice(0,3);
 const streak=(()=>{let s=0,d=day();if(!S.days[d])d--;while(S.days[d]){s++;d--}return s})();
 set(`<h1>${esc(window.ETS_ACTIVE_SOURCE?.label||'ETS Reading 2026')}</h1>
 <p class="lead">Ôn TOEIC Reading từ ${T.length} Test của ${esc(window.ETS_ACTIVE_SOURCE?.label||'ETS Reading 2026')}: ${VOC.length} từ vựng, ${PH.length} cụm từ, ${PT.length} mẫu câu và ${QS.length} câu luyện Part 5, 6, 7 có đáp án và giải thích.</p>
 <div class="grid g3">
  <div class="card stat"><b>${learned()}<small class="muted"> / ${VOC.length}</small></b><span>từ đã thuộc</span><div class="bar" style="margin-top:8px"><i style="width:${VOC.length?learned()/VOC.length*100:0}%"></i></div></div>
  <div class="card stat"><b>${ans.length?Math.round(ok/ans.length*100)+'%':'–'}</b><span>đúng trong ${ans.length} câu đã làm</span></div>
  <div class="card stat"><b>${streak}</b><span>ngày học liên tiếp</span></div>
 </div>
 <h2>Bắt đầu học</h2>
 <div class="grid g2">
  <a class="card tile" href="#/flash"><h3>Thẻ ghi nhớ${due?` · ${due} từ cần ôn`:''}</h3><p>Học từ mới và ôn lại theo lịch lặp ngắt quãng.</p></a>
  <a class="card tile" href="#/practice"><h3>Luyện đề Part 5, 6 &amp; 7</h3><p>Chọn đề, phần thi hoặc dạng câu hỏi; làm xong xem giải thích bằng tiếng Việt.</p></a>
  <a class="card tile" href="#/grammar"><h3>Ngữ pháp</h3><p>12 bài tóm tắt các dạng câu thường gặp, kèm nút luyện đúng chủ đề.</p></a>
  <a class="card tile" href="#/vquiz"><h3>Kiểm tra từ vựng</h3><p>Chọn nghĩa đúng hoặc điền từ vào câu ví dụ.</p></a>
  <a class="card tile" href="#/phrases"><h3>Cụm từ &amp; cấu trúc</h3><p>Collocation và cấu trúc hay ra thi.</p></a>
  <a class="card tile" href="#/patterns"><h3>Mẫu câu email / thông báo</h3><p>Câu mẫu theo tình huống để đọc nhanh Part 6–7.</p></a>
 </div>
 ${weak.length?`<h2>Chủ đề cần luyện thêm</h2><div class="card">${weak.map(([k,v])=>`<div class="row" style="margin:6px 0"><span style="width:200px">${esc(TOPIC[k]||k)}</span><div class="bar sp"><i style="width:${v.ok/v.n*100}%"></i></div><span class="muted">${v.ok}/${v.n}</span><a class="btn sm ghost" href="#/practice?topic=${k}">Luyện</a></div>`).join('')}</div>`:''}
 <p class="muted" style="margin-top:30px">Tiến độ được lưu ngay trong trình duyệt này.
 <button class="btn sm ghost" id="reset">Xoá tiến độ</button></p>`);
 $('#reset').onclick=()=>{if(confirm('Xoá toàn bộ tiến độ học?')){S={srs:{},ans:{},days:{}};save();home()}};
}

/* ---------- từ vựng (danh sách) ---------- */
function vocab(params){
 set(`<h1>Từ vựng</h1><p class="lead">${VOC.length} từ quan trọng trích từ 10 đề. Bấm 🔊 để nghe, bấm nghĩa để hiện khi đang tự kiểm tra.</p>
 <div class="row" style="margin-bottom:14px">
  <input type="search" id="q" placeholder="Tìm từ hoặc nghĩa…" aria-label="Tìm từ"> ${testSel()}
  <select id="pos"><option value="">Mọi từ loại</option>${[...new Set(VOC.map(v=>v.pos).filter(Boolean))].map(p=>`<option>${esc(p)}</option>`).join('')}</select>
  <select id="part"><option value="">Mọi Part</option><option value="5">Part 5</option><option value="6">Part 6</option><option value="7">Part 7</option></select>
  <label class="row"><input type="checkbox" id="hide"> Ẩn nghĩa</label><span class="sp"></span><span class="muted" id="cnt"></span></div>
 <div id="list"></div>`);
 if(params&&params.part)$('#part').value=params.part;
 const draw=()=>{const q=$('#q').value.toLowerCase().trim(),t=$('#test').value,p=$('#pos').value,pr=$('#part').value;
  const l=VOC.filter(v=>(t==='all'||v.tests.includes(+t))&&(!p||v.pos===p)&&(!pr||v.parts.has(+pr))&&(!q||v.w.toLowerCase().includes(q)||(v.vi||'').toLowerCase().includes(q)));
  $('#cnt').textContent=l.length+' từ';
  $('#list').className=$('#hide').checked?'hide-vi':'';
  $('#list').innerHTML=`<table class="t"><tr><th>Từ</th><th>Loại</th><th>Nghĩa</th><th>Ví dụ</th></tr>${l.map(v=>`<tr><td><b>${esc(v.w)}</b> ${spk(v.w)}<div class="muted" style="font-size:12.5px">Test ${v.tests.join(', ')}${v.parts.size?' · Part '+[...v.parts].sort().join(', '):''}</div></td><td>${esc(v.pos||'')}</td><td class="vi-t">${esc(v.vi)}</td><td class="muted">${esc(v.ex||'')}${v.fam?`<div style="margin-top:4px;color:var(--blue);font-size:13.5px">Họ từ: ${esc(v.fam)}</div>`:''}</td></tr>`).join('')}</table>`};
 ['q','test','pos','part','hide'].forEach(i=>$('#'+i).addEventListener('input',draw));draw();
}

/* ---------- flashcards ---------- */
let fc=null;
function flashSetup(){
 const due=vocabDue(VOC).length;
 set(`<h1>Thẻ ghi nhớ</h1><p class="lead">Từ nhớ càng chắc thì càng lâu mới hiện lại: 1 → 2 → 4 → 8 → 16 ngày. Từ quên sẽ quay về đầu.</p>
 <div class="card"><div class="row">
  <label class="f">Phạm vi ${testSel()}</label>
  <label class="f">Từ mới mỗi lượt<input type="number" id="nn" value="10" min="0" max="50" style="width:90px"></label>
  <span class="sp"></span><button class="btn blue" id="go">Bắt đầu</button></div>
  <p class="muted" style="margin:12px 0 0">Đang có <b>${due}</b> từ đến hạn ôn, <b>${vocabNew(VOC).length}</b> từ chưa học.</p></div>`);
 $('#go').onclick=()=>{const t=$('#test').value,l=VOC.filter(v=>t==='all'||v.tests.includes(+t));
  const q=[...shuffle(vocabDue(l)),...shuffle(vocabNew(l)).slice(0,+$('#nn').value||0)];
  if(!q.length){alert('Không có từ nào cần học trong phạm vi này.');return}
  fc={q,i:0,flip:false,done:0};flashCard()};
}
function flashCard(){
 if(fc.i>=fc.q.length){set(`<h1>Xong lượt học</h1><p class="lead">Bạn đã ôn ${fc.q.length} từ.</p><div class="row"><a class="btn" href="#/flash">Học tiếp</a><a class="btn ghost" href="#/">Trang chủ</a></div>`);return}
 const v=fc.q[fc.i];
 set(`<div class="row"><h1 style="margin:0">Thẻ ghi nhớ</h1><span class="sp"></span><span class="muted">${fc.i+1} / ${fc.q.length}</span></div>
 <div class="bar" style="margin:10px 0"><i style="width:${fc.i/fc.q.length*100}%"></i></div>
 <div class="flash"><div class="fc" id="card" tabindex="0" role="button" aria-label="Lật thẻ">
  <div class="face"><div class="w">${esc(v.w)}</div><div class="muted">${esc(v.pos||'')}</div><div style="margin-top:10px">${spk(v.w)}</div></div>
  <div class="face back"><div class="vi">${esc(v.vi)}</div><div class="ex">${esc(v.ex||'')}</div>${v.ex?`<div>${spk(v.ex)}</div>`:''}</div></div></div>
 <p class="muted" style="text-align:center;margin:0 0 12px">Bấm vào thẻ hoặc nhấn phím cách để lật</p>
 <div class="rate" id="rate" hidden>
  <button class="btn ghost" data-r="0">Chưa nhớ</button><button class="btn ghost" data-r="1">Hơi nhớ</button><button class="btn blue" data-r="2">Đã nhớ</button></div>`);
 const card=$('#card'),flip=()=>{card.classList.toggle('flip');$('#rate').hidden=!card.classList.contains('flip')};
 card.onclick=e=>{if(!e.target.closest('[data-say]'))flip()};
 card.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();flip()}};card.focus();
 $('#rate').onclick=e=>{const b=e.target.closest('[data-r]');if(!b)return;const r=+b.dataset.r,s=srs(v.id);
  const nb=r===0?1:r===1?Math.max(s.b,1):Math.min(s.b+1,GAP.length-1);
  S.srs[v.id]={b:nb,d:day()+(r===0?0:GAP[nb])};mark();
  if(r===0)fc.q.push(v);
  fc.i++;flashCard()};
}

/* ---------- quiz từ vựng ---------- */
function vquizSetup(){
 set(`<h1>Kiểm tra từ vựng</h1><p class="lead">Chọn nghĩa đúng, hoặc điền từ thích hợp vào câu ví dụ.</p>
 <div class="card"><div class="row">
  <label class="f">Dạng bài<select id="mode"><option value="mean">Từ → nghĩa tiếng Việt</option><option value="rev">Nghĩa → từ tiếng Anh</option><option value="cloze">Điền từ vào câu ví dụ</option></select></label>
  <label class="f">Phạm vi ${testSel()}</label>
  <label class="f">Số câu<input type="number" id="n" value="15" min="5" max="50" style="width:90px"></label>
  <span class="sp"></span><button class="btn blue" id="go">Bắt đầu</button></div></div>`);
 $('#go').onclick=()=>{const t=$('#test').value,m=$('#mode').value,pool=VOC.filter(v=>t==='all'||v.tests.includes(+t));
  let src=pool.filter(v=>v.vi);
  if(m==='cloze')src=src.filter(v=>v.ex&&new RegExp('\\b'+v.w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i').test(v.ex));
  src=shuffle(src).slice(0,+$('#n').value||15);
  if(src.length<4){alert('Không đủ dữ liệu để tạo bài.');return}
  const qs=src.map(v=>{
   const others=shuffle(VOC.filter(o=>o.id!==v.id&&o.vi&&(o.pos===v.pos||Math.random()<.2))).slice(0,3);
   const opts=shuffle([v,...others]);
   if(m==='cloze'){const re=new RegExp('\\b'+v.w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i');
    return {stem:esc(v.ex).replace(re,'<span class="blank">&nbsp;</span>'),hint:v.vi,opts:opts.map(o=>o.w),ans:opts.indexOf(v),v}}
   if(m==='rev')return {stem:`<b>${esc(v.vi)}</b>`,opts:opts.map(o=>o.w),ans:opts.indexOf(v),v};
   return {stem:`<b style="font-size:24px">${esc(v.w)}</b> ${spk(v.w)} <span class="muted">${esc(v.pos||'')}</span>`,opts:opts.map(o=>o.vi),ans:opts.indexOf(v),v}});
  runVQ(qs)};
}
function runVQ(qs){let i=0,sc=0;const wrong=[];
 const draw=()=>{if(i>=qs.length){mark();set(`<h1>Kết quả: ${sc} / ${qs.length}</h1><div class="card"><div class="bar"><i style="width:${sc/qs.length*100}%"></i></div></div>
  ${wrong.length?`<h2>Từ cần xem lại</h2><table class="t">${wrong.map(v=>`<tr><td><b>${esc(v.w)}</b> ${spk(v.w)}</td><td>${esc(v.vi)}</td></tr>`).join('')}</table>`:'<p>Không sai câu nào.</p>'}
  <div class="row" style="margin-top:16px"><a class="btn" href="#/vquiz">Làm lại</a><a class="btn ghost" href="#/flash">Học thẻ</a></div>`);return}
  const q=qs[i];
  set(`<div class="row"><h1 style="margin:0">Kiểm tra từ vựng</h1><span class="sp"></span><span class="muted">${i+1} / ${qs.length}</span></div>
  <div class="card" style="margin-top:14px"><div class="q">${q.stem}</div>${q.hint?`<p class="muted" style="margin-top:-8px">Nghĩa gợi ý: ${esc(q.hint)}</p>`:''}
  <div class="opts">${q.opts.map((o,k)=>`<button class="opt" data-k="${k}"><span class="bub">${'ABCD'[k]}</span><span>${esc(o)}</span></button>`).join('')}</div><div id="fb"></div></div>`);
  $('.opts').onclick=e=>{const b=e.target.closest('.opt');if(!b||b.disabled)return;const k=+b.dataset.k;
   document.querySelectorAll('.opt').forEach(x=>{x.disabled=true;const j=+x.dataset.k;if(j===q.ans)x.classList.add('ok');else if(j===k)x.classList.add('no')});
   if(k===q.ans){sc++;const s=srs(q.v.id);if(s.b>0)S.srs[q.v.id]={b:Math.min(s.b+1,GAP.length-1),d:day()+GAP[Math.min(s.b+1,GAP.length-1)]}}else{wrong.push(q.v);S.srs[q.v.id]={b:1,d:day()}}
   $('#fb').innerHTML=`<div class="row" style="margin-top:14px"><span class="sp"></span><button class="btn" id="nx">${i+1<qs.length?'Câu tiếp':'Xem kết quả'}</button></div>`;$('#nx').focus();$('#nx').onclick=()=>{i++;draw()}};};
 draw()}

/* Pagination preserves the full filtered collection, with reachable page controls. */
function pagedList(host,items,render,size=6){
 let page=0;
 const draw=()=>{const pages=Math.max(1,Math.ceil(items.length/size));page=Math.min(page,pages-1);host.innerHTML=`<div class="legacy-page-info"><span>${items.length? page*size+1:0}–${Math.min((page+1)*size,items.length)} / ${items.length} mục</span><div><button class="btn ghost sm" data-page="-1" ${page?'':'disabled'}>← Trước</button><span>Trang ${page+1} / ${pages}</span><button class="btn ghost sm" data-page="1" ${page+1<pages?'':'disabled'}>Sau →</button></div></div>${render(items.slice(page*size,(page+1)*size))}`;host.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{page+=+b.dataset.page;draw();host.scrollIntoView({block:'nearest'})})};draw();
}
/* ---------- cụm từ & mẫu câu ---------- */
function listPage(title,lead,arr,kind){
 const uses=kind==='pt'?[...new Set(arr.map(x=>x.use).filter(Boolean))]:[];
 set(`<h1>${title}</h1><p class="lead">${lead}</p>
 <div class="row" style="margin-bottom:12px"><input type="search" id="q" placeholder="Tìm…" aria-label="Tìm">${testSel()}
 ${uses.length?`<select id="use"><option value="">Mọi tình huống</option>${uses.map(u=>`<option>${esc(u)}</option>`).join('')}</select>`:''}
 <label class="row"><input type="checkbox" id="hide"> Ẩn nghĩa</label><span class="sp"></span><span class="muted" id="cnt"></span></div><div id="list"></div>`);
 const draw=()=>{const q=$('#q').value.toLowerCase().trim(),t=$('#test').value,u=$('#use')?$('#use').value:'';
  const l=arr.filter(x=>(t==='all'||x.test===+t)&&(!u||x.use===u)&&(!q||(x.en+' '+x.vi).toLowerCase().includes(q)));
  $('#cnt').textContent=l.length+' mục';$('#list').className=$('#hide').checked?'hide-vi':'';
  pagedList($('#list'),l,chunk=>`<div class="legacy-items-grid">${chunk.map(x=>`<div class="card item"><div class="en">${esc(x.en)} ${spk(x.en)} ${x.use?`<span class="chip g">${esc(x.use)}</span>`:''}</div><div class="vi-t">${esc(x.vi)}</div>${x.ex?`<div class="ex">${esc(x.ex)}</div>`:''}</div>`).join('')||'<p class="muted">Không có mục phù hợp.</p>'}</div>`)};

 ['q','test','use','hide'].forEach(i=>$('#'+i)&&$('#'+i).addEventListener('input',draw));draw();
}

/* ---------- Part 7: từ đồng nghĩa ---------- */
function p7(){
 set(`<h1>Đồng nghĩa trong ngữ cảnh</h1><p class="lead">Các câu hỏi "closest in meaning to…" của Part 7: từ trong bài và nghĩa đúng theo ngữ cảnh. Toàn bộ từ vựng của bài đọc Part 7 nằm ở <a href="#/vocab?part=7">Danh sách từ, lọc Part 7</a>.</p><div class="row legacy-filter"><input id="p7q" type="search" aria-label="Tìm từ đồng nghĩa" placeholder="Tìm từ hoặc nghĩa…">${testSel('p7test')}</div><div id="p7-list"></div>`);
 const draw=()=>{const q=$('#p7q').value.toLowerCase(),t=$('#p7test').value;const list=P7.filter(x=>(t==='all'||x.test===+t)&&(!q||(x.w+' '+x.syn+' '+x.note).toLowerCase().includes(q)));pagedList($('#p7-list'),list,chunk=>`<table class="t"><thead><tr><th>Đề / câu</th><th>Từ</th><th>Nghĩa trong ngữ cảnh</th><th>Ghi chú</th></tr></thead><tbody>${chunk.map(x=>`<tr><td>Test ${x.test} · ${x.n}</td><td><b>${esc(x.w)}</b> ${spk(x.w)}</td><td>${esc(x.syn)}</td><td class="muted">${esc(x.note||'')}</td></tr>`).join('')}</tbody></table>${!list.length?'<p>Không có mục phù hợp.</p>':''}`,6)};
 $('#p7q').oninput=draw;$('#p7test').onchange=draw;draw();
}

/* ---------- ngữ pháp ---------- */
function grammarList(){
 set(`<h1>Ngữ pháp</h1><p class="lead">Mỗi bài gồm quy tắc, ví dụ và mẹo làm bài. Cuối bài có nút luyện đúng chủ đề.</p>
 <div class="grid g2">${GRAMMAR.map(g=>{const c=QS.filter(q=>q.topic===g.topic).length;return `<a class="card tile" href="#/grammar/${g.id}"><h3>${esc(g.title)}</h3><p>${esc(g.sum)}</p>${c?`<p style="margin-top:8px"><span class="chip">${c} câu luyện</span></p>`:''}</a>`}).join('')}</div>`);
}
function grammarLesson(id){
 const g=GRAMMAR.find(x=>x.id===id);if(!g)return grammarList();
 const c=QS.filter(q=>q.topic===g.topic);
 const sample=c.slice(0,3);
 set(`<p><a href="#/grammar">← Tất cả bài ngữ pháp</a></p><div class="lesson"><h1>${esc(g.title)}</h1><p class="lead">${esc(g.sum)}</p>
 <h3>Quy tắc</h3><ul>${g.rules.map(r=>`<li>${r}</li>`).join('')}</ul>
 <h3>Ví dụ</h3>${g.ex.map(e=>`<div class="ex2">${e[0]} ${spk(e[0].replace(/<[^>]+>/g,''))}<br><em>${esc(e[1])}</em></div>`).join('')}
 <div class="tip"><b>Mẹo:</b> ${g.tip}</div></div>
 ${c.length?`<h2>Ví dụ trong đề</h2>${sample.map(q=>`<div class="ex2"><em>Test ${q.test} · câu ${q.n}</em><br>${q.q?fillBlank(q.q,q.opts['ABCD'.indexOf(q.ans)]):`<span class="muted">(Part 6)</span> ${esc(q.opts['ABCD'.indexOf(q.ans)])}`}<br><em>${esc(q.exp)}</em></div>`).join('')}
 <a class="btn blue" href="#/practice?topic=${g.topic}">Luyện ${c.length} câu chủ đề này</a>`:''}`);
}

/* ---------- luyện đề ---------- */
let run=null;
function practiceSetup(params){
 const topics=[...new Set(QS.map(q=>q.topic))];
 set(`${window.ETS_ACTIVE_SOURCE?.partial?`<div class="source-notice partial-source"><b>${esc(window.ETS_ACTIVE_SOURCE.label)}</b> · ${esc(window.ETS_ACTIVE_SOURCE.description)}. Chưa có Part 7 và từ vựng biên soạn.</div>`:''}<div class="practice-setup-heading"><h1>Luyện đề theo cách của bạn.</h1><p class="lead">Chọn đúng Test, đúng Part và luyện đủ số câu. Tra từ ngay trong bài bằng cách bôi đen từ hoặc nhấn Ctrl / ⌘ + K.</p></div>
 <section class="practice-config card"><div class="practice-config-title"><span>01</span><div><h2>Chọn phạm vi luyện tập</h2><p>Mặc định lấy toàn bộ câu trong phạm vi, không giới hạn ở 20 câu.</p></div></div><div class="practice-config-fields">
 <label class="f">Đề thi ${testSel()}</label><label class="f">Phần thi<select id="part"><option value="all">Tất cả Part ${[...new Set(QS.map(q=>q.part))].sort().join(' + ')}</option><option value="5">Part 5 · Hoàn thành câu</option><option value="6">Part 6 · Hoàn thành đoạn văn</option><option value="7" ${QS.some(q=>q.part===7)?'':'disabled'}>Part 7 · Đọc hiểu${QS.some(q=>q.part===7)?'':' (chưa có trong nguồn)'}</option><option value="56">Part 5 + Part 6</option></select></label>
 <label class="f">Chủ đề<select id="topic"><option value="all">Tất cả chủ đề</option>${topics.map(t=>`<option value="${t}">${esc(TOPIC[t]||t)}</option>`).join('')}</select></label>
 <label class="f">Số lượng câu<select id="count-mode"><option value="all">Toàn bộ phạm vi đã chọn</option><option value="custom">Tùy chỉnh số câu</option></select></label><label class="f">Số câu tùy chỉnh<input id="n" type="number" value="20" min="1" max="1000" disabled></label>
 <label class="f">Thứ tự<select id="ord"><option value="seq">Theo thứ tự đề gốc</option><option value="rand">Xáo trộn theo bộ câu</option></select></label></div>
 <div class="practice-scope-preview" id="scope-preview" role="status"></div><div class="practice-config-actions"><button class="btn blue" id="go">Bắt đầu luyện</button><button class="btn ghost" id="full">Làm trọn đề đã chọn</button><button class="btn ghost" id="mist">Ôn câu sai trong phạm vi</button></div></section>
 <section class="practice-presets"><div class="practice-presets-heading"><h2>Luyện trọn một Part</h2><span id="quick-source"></span></div><div class="practice-part-grid" id="quick-parts"></div></section><p class="practice-help">Câu cùng đoạn văn được giữ liền nhau khi xáo trộn. “Làm trọn đề” dùng toàn bộ các phần đã có của một Test, bỏ qua bộ lọc chủ đề.</p>`);
 $('#test').value=params.test&&T.some(t=>String(t.test)===String(params.test))?params.test:String(T[0]?.test||1);$('#part').value=params.part||'all';if(params.topic)$('#topic').value=params.topic;
 const sorted=list=>[...list].sort((a,b)=>a.test-b.test||a.n-b.n);
 const scope=()=>{const t=$('#test').value,p=$('#part').value,tp=$('#topic').value;return sorted(QS.filter(q=>(t==='all'||q.test===+t)&&(p==='all'||(p==='56'?q.part<7:q.part===+p))&&(tp==='all'||q.topic===tp)))};
 const start=(list,mode)=>{if(!list.length)return;run={qs:list,i:0,res:{},mode,t0:Date.now()};question()};
 const draw=()=>{const l=scope(),custom=$('#count-mode').value==='custom',n=custom?Math.min(l.length,Math.max(1,+$('#n').value||1)):l.length,t=$('#test').value;$('#n').disabled=!custom;const selected=l.slice(0,n);const parts=[5,6,7].map(p=>{const count=selected.filter(q=>q.part===p).length;return count?`Part ${p}: <b>${count}</b>`:''}).filter(Boolean).join(' · ');$('#scope-preview').innerHTML=`<div><span>BỘ CÂU SẮP LUYỆN</span><strong>${n} câu</strong><small>${t==='all'?`Tất cả ${T.length} Test`:'Test '+t} · ${parts||'Chưa có câu phù hợp'}</small></div><span>${custom?`Đã giới hạn ${n} / ${l.length} câu`:'Luyện toàn bộ phạm vi ✓'}</span>`;$('#go').disabled=!n;$('#go').textContent=`Bắt đầu luyện ${n} câu →`;$('#full').disabled=t==='all';$('#full').textContent=t==='all'?'Chọn một Test để làm trọn đề':`Làm trọn Test ${t} · ${QS.filter(q=>q.test===+t).length} câu`;const wrong=l.filter(q=>S.ans[q.id]&&!S.ans[q.id].ok);$('#mist').textContent=`Ôn ${wrong.length} câu sai trong phạm vi`;$('#mist').disabled=!wrong.length;$('#quick-source').textContent=t==='all'?`Áp dụng cho cả ${T.length} Test`:`Test ${t} · Đầy đủ câu của từng Part`;$('#quick-parts').innerHTML=[5,6,7].map((p,i)=>{const count=QS.filter(q=>(t==='all'||q.test===+t)&&q.part===p).length;return `<button class="practice-part-option" data-part="${p}" ${count?'':'disabled'}><span class="practice-part-index">0${i+1}</span><span><b>Toàn bộ Part ${p}</b><small>${['Hoàn thành câu','Hoàn thành đoạn văn','Đọc hiểu'][i]}</small></span><strong>${count}<small>câu</small></strong><em>Vào luyện →</em></button>`}).join('');$('#quick-parts').querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>{const p=+b.dataset.part;start(sorted(QS.filter(q=>(t==='all'||q.test===+t)&&q.part===p)),'part')})};
 ['test','part','topic','count-mode','n','ord'].forEach(id=>$('#'+id).addEventListener('input',draw));draw();
 $('#go').onclick=()=>{let l=scope();if($('#ord').value==='rand'){const groups=new Map();l.forEach(q=>{const key=q.part===7?q.setId:q.part===6?`${q.test}-6-${q.passage}`:q.id;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(q)});l=shuffle([...groups.values()]).flat()}if($('#count-mode').value==='custom')l=l.slice(0,Math.max(1,+$('#n').value||1));start(l,'practice')};
 $('#full').onclick=()=>start(sorted(QS.filter(q=>q.test===+$('#test').value)),'full');$('#mist').onclick=()=>start(scope().filter(q=>S.ans[q.id]&&!S.ans[q.id].ok),'review');
}

function question(){
 const q=run.qs[run.i],r=run.res[q.id];
 const dots=run.qs.map((x,k)=>`<i class="${k===run.i?'cur ':''}${run.res[x.id]?(run.res[x.id].ok?'ok':'no'):''}"></i>`).join('');
 let passage='';
 const translation=q.translation?`<details class="passage-translation"><summary>Xem bản dịch tiếng Việt của bài đọc</summary><div>${esc(q.translation)}</div></details>`:'';
 if(q.part===6){passage=`<div class="passage"><b>${esc(q.ptitle||'')}</b>\n${esc(q.passage).replace(/\[(\d+)\]/g,(m,n)=>`</span><span class="gap${+n===q.n?' cur':''}">${n}</span><span>`).replace(/^/,'<span>')+'</span>'}</div>`}
 if(q.part===7){passage=q.docs.map(d=>{let t=esc(d.text);if(q.topic==='insert')t=t.replace(/\[([1-4])\]/g,'<span class="gap">$1</span>');return `<div class="passage tall"><b>${esc(d.title||'')}</b>\n${t}</div>`}).join('')}
 set(`<div class="row"><span class="chip">Test ${q.test} · Part ${q.part} · câu ${q.n}${q.part===7?` · bộ ${esc(q.range)}`:''}</span><span class="chip g">${esc(TOPIC[q.topic]||q.topic)}</span><span class="sp"></span><span class="muted">${run.i+1} / ${run.qs.length}</span></div>
 <div class="practice-inline-tools"><span>Giữ nhịp làm bài, tra từ ngay tại chỗ.</span><button class="btn ghost sm" id="lookup-word">🔎 Tra từ · Ctrl / ⌘ + K</button></div>
 <div class="prog" style="margin-top:12px">${dots}</div>
 <div class="practice-workspace ${passage?'has-passage':''}">${passage?`<div class="practice-documents">${passage}${translation}</div>`:''}
 <div class="card practice-answer">${q.q?`<div class="q" id="stem">${q.n}. ${fillBlank(q.q,r?q.opts['ABCD'.indexOf(q.ans)]:'')}</div>`:`<div class="q">Chọn đáp án cho chỗ trống <b>${q.n}</b></div>`}
 <div class="opts" id="opts">${q.opts.map((o,k)=>`<button class="opt${r&&r.sel===k?' sel':''}" data-k="${k}"${r?' disabled':''}><span class="bub">${'ABCD'[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>
 <div id="fb"></div></div></div>
 <div class="row practice-navigation" style="margin-top:14px"><button class="btn ghost" id="prev" ${run.i?'':'disabled'}>Câu trước</button><span class="sp"></span><button class="btn ghost sm" id="setup">Chọn lại phạm vi</button><button class="btn ghost sm" id="quit">Kết thúc</button><button class="btn" id="next" ${r?'':'hidden'}>${run.i+1<run.qs.length?'Câu tiếp':'Xem kết quả'}</button></div>`);
 $('#lookup-word').onclick=()=>window.dispatchEvent(new CustomEvent('ets-lookup'));
 const reveal=()=>{const r=run.res[q.id];
  document.querySelectorAll('.opt').forEach(x=>{x.disabled=true;const k=+x.dataset.k;if('ABCD'[k]===q.ans)x.classList.add('ok');else if(k===r.sel)x.classList.add('no')});
  $('#fb').innerHTML=`<div class="exp"><b>${r.ok?'Chính xác.':'Chưa đúng. Đáp án: '+q.ans+'.'}</b><br>${esc(q.exp||'')}</div>`;
  if(q.q)$('#stem').innerHTML=q.n+'. '+fillBlank(q.q,q.opts['ABCD'.indexOf(q.ans)]);
  $('#next').hidden=false;$('#next').focus()};
 if(r)reveal();
 $('#opts').onclick=e=>{const b=e.target.closest('.opt');if(!b||run.res[q.id])return;const k=+b.dataset.k,ok='ABCD'[k]===q.ans;
  run.res[q.id]={sel:k,ok};{const p=S.ans[q.id]||{};S.ans[q.id]={ok,t:Date.now(),n:(p.n||(p.t?1:0))+1,c:(p.c||(p.ok?1:0))+(ok?1:0)}}mark();
  b.classList.add('sel');reveal();
  const d=$('.prog').children[run.i];d.classList.add(ok?'ok':'no')};
 $('#prev').onclick=()=>{run.i--;question()};
 $('#next').onclick=()=>{if(run.i+1<run.qs.length){run.i++;question()}else result()};
 $('#quit').onclick=result;
 $('#setup').onclick=()=>practiceSetup({test:q.test,part:q.part});
}
function result(){
 const done=run.qs.filter(q=>run.res[q.id]),ok=done.filter(q=>run.res[q.id].ok).length,bad=done.filter(q=>!run.res[q.id].ok);
 const mins=Math.max(1,Math.round((Date.now()-run.t0)/6e4));
 set(`<h1>Kết quả: ${ok} / ${done.length}</h1><p class="lead">${done.length?Math.round(ok/done.length*100):0}% đúng · ${mins} phút${run.mode==='full'&&done.length?` · ước tính ${Math.round(ok/done.length*100)}% phần Reading`:''}</p>
 <div class="card"><div class="bar"><i style="width:${done.length?ok/done.length*100:0}%"></i></div></div>
 ${bad.length?`<h2>Các câu cần xem lại</h2>${bad.map(q=>`<div class="card" style="margin-bottom:10px"><span class="chip">Test ${q.test} · câu ${q.n}</span> <span class="chip g">${esc(TOPIC[q.topic]||q.topic)}</span>
  <div class="q" style="font-size:16.5px;margin-top:8px">${q.q?fillBlank(q.q,q.opts['ABCD'.indexOf(q.ans)]):'Part 6 – chỗ trống '+q.n+': <b>'+esc(q.opts['ABCD'.indexOf(q.ans)])+'</b>'}</div>
  <div class="muted">Bạn chọn <b>${'ABCD'[run.res[q.id].sel]}</b>, đáp án <b>${q.ans}</b>. ${esc(q.exp||'')}</div></div>`).join('')}`:'<p>Không sai câu nào.</p>'}
 <div class="row" style="margin-top:16px"><a class="btn" href="#/practice">Luyện tiếp</a><a class="btn ghost" href="#/">Trang chủ</a></div>`);
}

/* ---------- định tuyến ---------- */
function route(){
 try{const latest=JSON.parse(localStorage.getItem(KEY));if(latest)S=latest}catch(e){}
 const h=location.hash.slice(1)||'/';const [path,qs]=h.split('?');const params=Object.fromEntries(new URLSearchParams(qs||''));
 const seg=path.split('/').filter(Boolean);
 view.dataset.page=seg[0]||'home';view.dataset.detail=String(!!seg[1]);
 if(['vocab','flash','vquiz','schedule','mastery'].includes(seg[0])){document.querySelectorAll('.nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#/'+seg[0]));if(!document.getElementById('vocabulary-root')){set('<div id="vocabulary-root"></div>');window.ETS_REACT?.render()}return}

 document.querySelectorAll('.nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#/'+(seg[0]||'')));
 if(!T.length&&seg[0])return set(`<h1>Chưa có dữ liệu</h1>${emptyData()}`);
 ({'':home,vocab:()=>vocab(params),flash:flashSetup,vquiz:vquizSetup,
  phrases:()=>listPage('Cụm từ &amp; cấu trúc','Collocation và cấu trúc ngữ pháp xuất hiện trong đề. Tự kiểm tra bằng cách ẩn nghĩa.',PH,'ph'),
  patterns:()=>listPage('Mẫu câu email &amp; thông báo','Câu mẫu theo tình huống, gặp nhiều ở Part 6 và Part 7.',PT,'pt'),
  structures:()=>listPage('Cấu trúc theo từng câu','Mỗi câu Part 5/6 kiểm tra một cấu trúc hoặc quy tắc ngữ pháp. Tra theo số câu để ôn lại.',ST,'st'),
  p7,grammar:()=>seg[1]?grammarLesson(seg[1]):grammarList(),
  practice:()=>practiceSetup(params)}[seg[0]||'']||home)();
}
document.addEventListener('click',e=>{const a=e.target.closest('.nav a[href="#/practice"]');if(a&&location.hash.split('?')[0]==='#/practice'){e.preventDefault();practiceSetup({})}});
window.addEventListener('hashchange',route);route();
})();
