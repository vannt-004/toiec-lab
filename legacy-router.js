/* TOEIC Lab – ứng dụng ôn luyện TOEIC (không cần server); bộ đề mặc định: ETS Reading 2026 */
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
 (t.part6||[]).forEach(p=>(p.qs||[]).forEach(q=>QS.push({id:`${t.test}-${q.n}`,test:t.test,n:q.n,part:6,passage:p.text,sibs:p.qs,ptitle:p.title,translation:p.translation||'',q:null,opts:q.opts.map(cleanOpt),ans:q.ans,topic:q.type||'grammar',exp:q.exp})));
});
const QBY=Object.fromEntries(QS.map(q=>[q.id,q]));
window.ETS_EXAM_DATA={QS,TOPIC,tests:T.map(t=>t.test)};

/* ---------- tiện ích ---------- */
const speak=t=>{try{if(window.ETS_SAY)return window.ETS_SAY(t);speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=.9;speechSynthesis.speak(u)}catch(e){}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-say]');if(b){e.preventDefault();e.stopPropagation();speak(b.dataset.say)}});
const view=$('#view');
const set=h=>{const host=window.ETS_LEGACY_HOST;if(host&&host.isConnected){host.innerHTML=h;window.scrollTo(0,0);return}window.ETS_REACT?.dispose();view.innerHTML=h;window.scrollTo(0,0)};
const testSel=(id='test',all=true)=>`<select id="${id}">${all?`<option value="all">Tất cả ${T.length} Test</option>`:''}${T.map(t=>`<option value="${t.test}">Test ${t.test}</option>`).join('')}</select>`;
const spk=t=>`<button class="spk" data-say="${esc(t)}" aria-label="Nghe phát âm" title="Nghe"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg></button>`;
const emptyData=()=>`<p class="card">Chưa có dữ liệu. Chạy <code>node build.js</code> trong thư mục site rồi tải lại trang.</p>`;
const fillBlank=(q,ans)=>esc(q).replace(/_{3,}/g,ans?`<span class="blank fill">${esc(ans)}</span>`:'<span class="blank">&nbsp;</span>');

/* ---------- SRS (hộp Leitner) ---------- */
const GAP=[0,1,2,4,8,16,32];
const srs=id=>S.srs[id]||{b:0,d:0};
const trashed=id=>!!(S.trash&&S.trash[id]);
const vocabDue=l=>l.filter(v=>!trashed(v.id)&&srs(v.id).b>0&&srs(v.id).d<=day());
const vocabNew=l=>l.filter(v=>!S.srs[v.id]);
const activeVoc=()=>VOC.filter(v=>!trashed(v.id));
const learned=()=>activeVoc().filter(v=>srs(v.id).b>=3).length;

/* ---------- trang chủ ---------- */
function home(){
 if(!T.length)return set(`<h1>${esc(window.ETS_ACTIVE_SOURCE?.label||'ETS Reading 2026')}</h1>${emptyData()}`);
 const ans=Object.values(S.ans),ok=ans.filter(a=>a.ok).length;
 const due=vocabDue(VOC).length;
 const byTopic={};Object.entries(S.ans).forEach(([id,a])=>{const q=QBY[id];if(!q)return;const k=q.topic;(byTopic[k]=byTopic[k]||{n:0,ok:0});byTopic[k].n++;if(a.ok)byTopic[k].ok++});
 const weak=Object.entries(byTopic).filter(([,v])=>v.n>=3).sort((a,b)=>a[1].ok/a[1].n-b[1].ok/b[1].n).slice(0,3);
 const streak=(()=>{let s=0,d=day();if(!S.days[d])d--;while(S.days[d]){s++;d--}return s})();
 const I=p=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
 const IC={ear:'<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',layers:'<path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',cap:'<path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',check:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 3 3 5-6"/>',link:'<path d="M9 17H7A5 5 0 0 1 7 7h2M15 7h2a5 5 0 0 1 0 10h-2M8 12h8"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>',book:'<path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2Z"/><path d="M19 17v4H6"/>',lang:'<path d="m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6"/>',cal:'<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>',flame:'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3.2.3 1 1 1.9 2.5 2.7Z"/>',trophy:'<path d="M6 9H4a2 2 0 0 1 0-4h2M18 9h2a2 2 0 0 0 0-4h-2M4 22h16M10 14.7V17c0 .6-.5 1-1 1.2C7.9 18.8 7 20.2 7 22M14 14.7V17c0 .6.5 1 1 1.2 1.1.6 2 2 2 3.8M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',puzzle:'<path d="M15.4 3.6a2 2 0 0 1 3 3L17 8h2a2 2 0 0 1 2 2v2.5a2.5 2.5 0 1 0 0 5V20a2 2 0 0 1-2 2h-3.5a2.5 2.5 0 1 0-5 0H6a2 2 0 0 1-2-2v-3.5a2.5 2.5 0 1 0 0-5V8a2 2 0 0 1 2-2h3.5"/>',target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>'};
 let best=null;try{(JSON.parse(localStorage.getItem(KEY+':exams'))||[]).forEach(h=>{if(h.score!=null&&(!best||h.score>best))best=h.score})}catch(e){}
 const pct=activeVoc().length?learned()/activeVoc().length*100:0;
 const app=(href,el,icon,name,badge)=>`<a class="ios-app" href="${href}" data-el="${el}"><span class="ios-ico">${I(IC[icon])}${badge?`<em>${badge>99?'99+':badge}</em>`:''}</span><b>${name}</b></a>`;
 set(`<h1 class="home-title">${esc(window.ETS_ACTIVE_SOURCE?.label||'ETS Reading 2026')}</h1>
 <div class="ios-widgets">
  <a class="ios-widget" data-el="moc" href="#/vocab" title="Từ đã thuộc"><span class="ios-wico">${I(IC.book)}</span><b>${learned()}<small>/${activeVoc().length}</small></b><div class="bar"><i style="width:${pct}%"></i></div></a>
  <a class="ios-widget" data-el="hoa" href="#/practice" title="Độ chính xác luyện đề · điểm Reading cao nhất (ước tính)"><span class="ios-wico">${I(best!=null?IC.trophy:IC.target)}</span><b>${best!=null?best+'<small>/495</small>':ans.length?Math.round(ok/ans.length*100)+'<small>%</small>':'–'}</b><span class="ios-wsub">${ans.length?Math.round(ok/ans.length*100)+'% · '+ans.length+' câu':''}</span></a>
  <div class="ios-widget" data-el="kim" title="Ngày học liên tiếp"><span class="ios-wico">${I(IC.flame)}</span><b>${streak}<small> ngày</small></b></div>
 </div>
 <div class="ios-apps">
  ${app('#/flash','moc','layers','Thẻ nhớ',due)}
  ${app('#/vquiz','moc','check','Kiểm tra')}
  ${app('#/flash?match=1','moc','puzzle','Ghép đôi')}
  ${app('#/reading','moc','book','Bài đọc')}
  ${app('#/schedule','moc','cal','Lịch học')}
  ${app('#/practice','hoa','timer','Luyện đề')}
  ${app('#/grammar','tho','cap','Ngữ pháp')}
  ${app('#/phrases','tho','link','Cụm từ')}
  ${app('#/patterns','tho','mail','Mẫu câu')}
  ${app('#/listening','thuy','ear','Luyện nghe')}
  ${app('#/translate','thuy','lang','Dịch')}
 </div>
 ${weak.length?`<h2 class="ios-h">${I(IC.target)} Cần luyện thêm</h2><div class="card ios-list">${weak.map(([k,v])=>`<a class="ios-row" href="#/practice?topic=${k}"><span>${esc(TOPIC[k]||k)}</span><div class="bar sp"><i style="width:${v.ok/v.n*100}%"></i></div><span class="muted">${v.ok}/${v.n}</span><span class="chev">›</span></a>`).join('')}</div>`:''}
 <p class="home-reset"><button class="btn sm ghost" id="reset" title="Xoá toàn bộ tiến độ trong trình duyệt này">Xoá tiến độ</button></p>`);
 $('#reset').onclick=()=>{if(confirm('Xoá toàn bộ tiến độ học?')){S={srs:{},ans:{},days:{}};save();home()}};
}

/* ---------- từ vựng (danh sách) ---------- */
function vocab(params){
 set(`<h1>Từ vựng</h1>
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
 set(`<h1>Thẻ ghi nhớ</h1>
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
 set(`<h1>Kiểm tra từ vựng</h1>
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
 const draw=()=>{if(i>=qs.length){mark();dispatchEvent(new CustomEvent('ets-complete',{detail:qs.length?sc/qs.length:1}));set(`<h1>Kết quả: ${sc} / ${qs.length}</h1><div class="card"><div class="bar"><i style="width:${sc/qs.length*100}%"></i></div></div>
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
/* ---------- cụm từ · mẫu câu · cấu trúc (src/list-pages.css) ---------- */
// Nhãn tình huống của mẫu câu rất vụn (~400 nhãn khác nhau) nên gom về vài nhóm để lọc; nhãn gốc vẫn hiện trên thẻ.
// Thứ tự quan trọng: nhãn khớp nhóm đầu tiên ("xin lỗi / thông báo gián đoạn" → Xin lỗi).
const PT_GROUPS=[
 ['xin-loi','Xin lỗi & khiếu nại',/xin lỗi|khiếu nại|sự cố|chậm trễ|gián đoạn|vướng lịch|cảnh báo/],
 ['cam-on','Cảm ơn & chúc mừng',/cảm ơn|tri ân|chúc mừng|khen|ghi nhận|vinh danh|trao giải|nhận giải|thành tích|tin vui|chia tay|nghỉ hưu/],
 ['moi','Mời tham dự',/mời|sự kiện|thiệp|triển lãm|kêu gọi tham gia|tuyển người tham gia/],
 ['tuyen-dung','Tuyển dụng & nhân sự',/tuyển|ứng tuyển|nhân sự|\bhr\b|phỏng vấn|bổ nhiệm|onboarding|nhận việc|mô tả công việc|nhân viên mới|hồ sơ/],
 ['quang-cao','Quảng cáo & khuyến mãi',/quảng cáo|quảng bá|khuyến mãi|marketing|coupon|ưu đãi|chào hàng|chào mời|bán hàng|brochure|giảm giá|giới thiệu|khách hàng thân thiết|bảng giá|ra mắt|khai trương|mở cửa/],
 ['xac-nhan','Xác nhận & lịch hẹn',/xác nhận|lịch|hẹn|đặt chỗ|đặt phòng/],
 ['yeu-cau','Yêu cầu & hỏi',/yêu cầu|hỏi|nhờ|xin|làm rõ|góp ý|ý kiến|khảo sát|follow|theo dõi/],
 ['de-nghi','Đề nghị & đề xuất',/đề nghị|đề xuất|thuyết phục|lời khuyên|gợi ý|hợp tác|quyên góp|đóng góp/],
 ['bai-viet','Bài báo & đánh giá',/bài báo|bài viết|blog|đánh giá|review|trang web|báo chí/],
 ['quy-dinh','Quy định & hướng dẫn',/quy định|chính sách|điều khoản|điều kiện|hợp đồng|hướng dẫn|nội quy|bảo mật|cam kết|quy trình|lưu ý|biểu mẫu|phí/],
 ['don-hang','Đơn hàng & dịch vụ',/đơn hàng|đặt hàng|giao hàng|gửi hàng|hàng|dịch vụ|khách hàng|hỗ trợ|báo giá|sửa chữa|bảo hành|hoàn chi/],
 ['thong-bao','Thông báo nội bộ',/thông báo|memo|thông cáo|bản tin|nội bộ|tin kinh doanh|tin tức|báo cáo|tiến độ|cập nhật|biên bản|bảo trì|giao việc|điều hành|kế hoạch|nhắc/],
 ['ket-thu','Trả lời & kết thư',/kết|xã giao|đồng ý|nhận lời|từ chối|đồng tình|trả lời|phản hồi|gửi tài liệu|đính kèm|tin nhắn|chat|cho phép|vắng mặt/],
];
const ptGroup=u=>{const s=String(u||'').toLowerCase();const g=PT_GROUPS.find(g=>g[2].test(s));return g?g[0]:'khac'};
const LX_SIZE=24;
const fold=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const EYE='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
// "..." là phần tự điền trong mẫu câu; "+ N", "+ V-ing"… là chỗ ghép ngữ pháp của cụm từ.
const fmtEn=s=>esc(s).replace(/\s*(?:\.{3}|…)\s*/g,' <span class="lx-gap">…</span> ').replace(/\[([^\]]+)\]/g,'<span class="lx-gap">$1</span>').replace(/\+\s*([^+<]+?)(?=\s*\+|\s*<|$)/g,'<span class="lx-slot">+&nbsp;$1</span>').trim();
// Tô phần cố định của cụm từ trong câu ví dụ, khi tìm thấy nguyên văn.
const markEx=(ex,en)=>{const core=String(en).split(/\+|\.{3}|…|\b(?:sb|sth|someone|something|one's)\b/)[0].trim(),i=core.length>2?ex.toLowerCase().indexOf(core.toLowerCase()):-1;
 return i<0?esc(ex):esc(ex.slice(0,i))+'<mark>'+esc(ex.slice(i,i+core.length))+'</mark>'+esc(ex.slice(i+core.length))};
const pageNums=(p,n)=>{const a=[...new Set([0,p-1,p,p+1,n-1])].filter(i=>i>=0&&i<n).sort((x,y)=>x-y),out=[];a.forEach((v,i)=>{if(i&&v-a[i-1]>1)out.push(-1);out.push(v)});return out};
const lxPager=(p,n,full)=>n<2?'':`<nav class="lx-pager${full?'':' sm'}" aria-label="Phân trang"><button type="button" class="lx-pg" data-go="${p-1}" ${p?'':'disabled'} aria-label="Trang trước">‹${full?' Trước':''}</button>${full?pageNums(p,n).map(i=>i<0?'<span class="lx-dots">…</span>':`<button type="button" class="lx-pg num" data-go="${i}" ${i===p?'aria-current="page"':''}>${i+1}</button>`).join(''):`<span class="lx-pnum">${p+1} / ${n}</span>`}<button type="button" class="lx-pg" data-go="${p+1}" ${p+1<n?'':'disabled'} aria-label="Trang sau">${full?'Sau ':''}›</button></nav>`;
let lxHide=false;try{lxHide=localStorage.getItem('ets-list-hide')==='1'}catch(e){}

function listPage(title,lead,arr,kind){
 // Cùng một cụm/mẫu câu thường lặp ở nhiều Test (vd "so that + clause" ở 4 Test): gộp thành một thẻ, ghi đủ các Test.
 // Cấu trúc gắn với từng câu hỏi nên giữ nguyên.
 const merged=new Map();
 arr.forEach((x,i)=>{const key=kind==='st'?i:fold(x.en).replace(/\.{3}|…|\[[^\]]*\]/g,' ').replace(/[^a-z0-9]+/g,' ').trim(),o=merged.get(key);
  if(o){if(!o.tests.includes(x.test))o.tests.push(x.test);if(!o.ex&&x.ex)o.ex=x.ex;return}merged.set(key,{...x,tests:[x.test]})});
 const all=[...merged.values()].map((x,k)=>({...x,k,g:kind==='pt'?ptGroup(x.use):'',h:fold([x.en,x.vi,x.ex,x.use].join(' '))}));
 const groups=kind==='pt'?[...PT_GROUPS.map(g=>({id:g[0],label:g[1]})),{id:'khac',label:'Khác'}]:[];
 const what={ph:'cụm từ',pt:'mẫu câu',st:'cấu trúc theo câu'}[kind];
 let page=0,cat='';const opened=new Set();
 set(`<div class="lx" data-kind="${kind}"><header class="lx-head"><h1>${title}</h1><p class="lead">${esc(lead)}</p></header>
 ${all.length?`<div class="lx-bar"><input type="search" id="q" placeholder="Tìm tiếng Anh hoặc tiếng Việt…" aria-label="Tìm">${testSel()}
  <button type="button" class="lx-toggle" id="hide" aria-pressed="${lxHide}"><span class="lx-switch" aria-hidden="true"></span>Ẩn nghĩa</button>
  <span class="lx-sr" id="cnt" aria-live="polite"></span></div>
 ${groups.length?'<div class="lx-cats" id="cats" role="group" aria-label="Lọc theo tình huống"></div>':''}
 <p class="lx-hint" id="hint" hidden>Đoán nghĩa trước, rồi bấm vào ô <b>Xem nghĩa</b> để tự kiểm tra. <button type="button" class="lx-link" data-showall>Hiện hết trang này</button></p>
 <div id="list"></div>`:`<div class="card lx-empty"><b>Bộ nội dung này chưa có ${what}.</b><p class="muted">Chọn bộ <b>ETS Reading 2026</b> ở bộ chọn nội dung trên thanh bên để xem mục này.</p></div>`}</div>`);
 if(!all.length)return;
 const root=$('.lx'),list=$('#list');
 const item=x=>{const st=kind==='st',ex=x.ex?(kind==='ph'?markEx(x.ex,x.en):esc(x.ex)):'';
  return `<article class="lx-item"><div class="lx-en"${st?'':' lang="en"'}><span>${st?esc(x.en):fmtEn(x.en)}</span>${st?'':spk(x.en)}</div>
  <div class="lx-vi${opened.has(x.k)?' open':''}" tabindex="-1"><span class="lx-vi-t">${esc(x.vi)}</span><button type="button" class="lx-peek" data-peek="${x.k}">${EYE}Xem nghĩa</button></div>
  ${ex?`<p class="lx-ex" lang="en"><span>${ex}</span>${st?spk(x.ex):''}</p>`:''}
  <div class="lx-meta">${x.use?`<span class="lx-tag">${esc(x.use)}</span>`:''}<span>Test ${x.tests.join(', ')}</span></div></article>`};
 let shown=[];
 const draw=()=>{const q=fold($('#q').value.trim()),t=$('#test').value;
  const base=all.filter(x=>(t==='all'||x.tests.includes(+t))&&(!q||x.h.includes(q)));
  if(groups.length){const c={};base.forEach(x=>c[x.g]=(c[x.g]||0)+1);
   $('#cats').innerHTML=[`<button type="button" class="lx-cat" data-cat="" aria-pressed="${!cat}">Tất cả<small>${base.length}</small></button>`,
    ...groups.filter(g=>c[g.id]||g.id===cat).map(g=>`<button type="button" class="lx-cat" data-cat="${g.id}" aria-pressed="${cat===g.id}">${esc(g.label)}<small>${c[g.id]||0}</small></button>`)].join('')}
  const l=cat?base.filter(x=>x.g===cat):base,pages=Math.max(1,Math.ceil(l.length/LX_SIZE));page=Math.min(page,pages-1);
  shown=l.slice(page*LX_SIZE,(page+1)*LX_SIZE);
  $('#cnt').textContent=`${l.length} mục`;
  $('#hide').setAttribute('aria-pressed',lxHide);$('#hint').hidden=!lxHide;list.className=lxHide?'lx-list is-hidden':'lx-list';
  list.innerHTML=l.length?`<div class="lx-top"><span>${page*LX_SIZE+1}–${page*LX_SIZE+shown.length} / ${l.length} mục</span>${lxPager(page,pages,false)}</div>
   <div class="lx-grid">${shown.map(item).join('')}</div>${lxPager(page,pages,true)}`
   :`<div class="lx-none"><b>Không có mục phù hợp.</b><span>Thử từ khoá khác, hoặc chọn “Tất cả ${T.length} Test”.</span></div>`};
 const reset=()=>{page=0;draw()};
 $('#q').addEventListener('input',reset);$('#test').addEventListener('input',reset);
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.id==='hide'){lxHide=!lxHide;opened.clear();try{localStorage.setItem('ets-list-hide',lxHide?'1':'0')}catch(err){}draw();return}
  if('cat' in b.dataset){cat=b.dataset.cat;reset();return}
  if('go' in b.dataset){page=+b.dataset.go;draw();const y=root.querySelector('.lx-bar').getBoundingClientRect().top+scrollY-84;if(scrollY>y)scrollTo({top:y});return}
  if('peek' in b.dataset){opened.add(+b.dataset.peek);const v=b.closest('.lx-vi');v.classList.add('open');v.focus({preventScroll:true});return}
  if('showall' in b.dataset){shown.forEach(x=>opened.add(x.k));list.querySelectorAll('.lx-vi').forEach(v=>v.classList.add('open'))}});
 draw();
}

/* ---------- Part 7: từ đồng nghĩa ---------- */
function p7(){
 set(`<h1>Đồng nghĩa trong ngữ cảnh</h1><div class="row legacy-filter"><input id="p7q" type="search" aria-label="Tìm từ đồng nghĩa" placeholder="Tìm từ hoặc nghĩa…">${testSel('p7test')}</div><div id="p7-list"></div>`);
 const draw=()=>{const q=$('#p7q').value.toLowerCase(),t=$('#p7test').value;const list=P7.filter(x=>(t==='all'||x.test===+t)&&(!q||(x.w+' '+x.syn+' '+x.note).toLowerCase().includes(q)));pagedList($('#p7-list'),list,chunk=>`<table class="t"><thead><tr><th>Đề / câu</th><th>Từ</th><th>Nghĩa trong ngữ cảnh</th><th>Ghi chú</th></tr></thead><tbody>${chunk.map(x=>`<tr><td>Test ${x.test} · ${x.n}</td><td><b>${esc(x.w)}</b> ${spk(x.w)}</td><td>${esc(x.syn)}</td><td class="muted">${esc(x.note||'')}</td></tr>`).join('')}</tbody></table>${!list.length?'<p>Không có mục phù hợp.</p>':''}`,6)};
 $('#p7q').oninput=draw;$('#p7test').onchange=draw;draw();
}

/* ---------- ngữ pháp ---------- */
function grammarList(){
 set(`<h1>Ngữ pháp</h1>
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

/* ---------- luyện dịch ---------- */
const TR=window.ETS_TRANSLATE;
const refCache=new Map();
const trRef=q=>{if(!TR)return null;if(!refCache.has(q.id))refCache.set(q.id,TR.buildReference(q,window.ETS_ACTIVE_SOURCE?.id==='ets-2026'?(q.part===6?window.ETS_P6_VI:window.ETS_P5_VI||{})?.[q.id]:null));return refCache.get(q.id)};
const trResult=(r,ref,text)=>`${r?`<div class="tr-score ${r.tone}"><strong>${r.score}%</strong><div><b>${r.label}</b><small>Thứ tự từ ${Math.round(r.lcsF*100)}% · Đủ ý ${Math.round(r.bagF*100)}% · Cụm từ ${Math.round(r.biF*100)}%</small></div></div>
 <div class="tr-cmp"><div><small>Bản dịch của bạn <i>(đỏ = thừa/sai)</i></small><p>${TR.markup(text,r.user,r.userHit,esc,'tr-extra')}</p></div>
 <div><small>Bản dịch chuẩn <i>(vàng = bạn chưa dịch)</i></small><p>${TR.markup(ref.vi,r.ref,r.refHit,esc,'tr-miss')}</p></div></div>`:`<div class="tr-cmp"><div><small>Bản dịch chuẩn</small><p>${esc(ref.vi)}</p></div></div>`}
 <small class="tr-note">So khớp theo từ, thứ tự và cụm từ — câu dịch đúng nghĩa nhưng dùng từ khác vẫn có thể bị điểm thấp. Dùng như gợi ý, không phải đáp án tuyệt đối.</small>`;

/* ---------- trang Luyện dịch (tách biệt với Luyện đề) ---------- */
let trun=null;
const trPool=()=>QS.filter(q=>q.part<7&&trRef(q)).sort((a,b)=>a.test-b.test||a.n-b.n);
function translateSetup(params){
 const pool=trPool();
 const notice=window.ETS_ACTIVE_SOURCE?.partial?`<div class="source-notice partial-source"><b>${esc(window.ETS_ACTIVE_SOURCE.label)}</b> · ${esc(window.ETS_ACTIVE_SOURCE.description)}.</div>`:'';
 if(!pool.length)return set(`${notice}<div class="practice-setup-heading"><h1>Luyện dịch</h1></div><section class="card"><h2>Bộ nội dung này chưa có bản dịch chuẩn</h2><p class="lead">Luyện dịch cần bản dịch tiếng Việt của từng câu để so khớp. Hãy chọn bộ <b>TOEIC LR Collection 1</b> ở bộ chọn BỘ NỘI DUNG đầu sidebar.</p></section>`);
 const tests=[...new Set(pool.map(q=>q.test))];
 set(`${notice}<div class="practice-setup-heading"><h1>Luyện dịch</h1></div>
 <section class="practice-config card"><div class="practice-config-fields">
 <label class="f">Đề thi<select id="t-test"><option value="all">Tất cả Test có bản dịch</option>${tests.map(t=>`<option value="${t}">Test ${t}</option>`).join('')}</select></label>
 <label class="f">Phần thi<select id="t-part"><option value="all">Part 5 + Part 6</option><option value="5">Part 5</option><option value="6">Part 6 (câu chứa chỗ trống)</option></select></label>
 <label class="f">Phạm vi<select id="t-scope"><option value="all">Tất cả câu</option><option value="new">Chưa dịch lần nào</option><option value="weak">Đã dịch, điểm tốt nhất dưới 65%</option></select></label>
 <label class="f">Số câu<input id="t-n" type="number" min="1" max="1000" placeholder="Toàn bộ"></label>
 <label class="f">Thứ tự<select id="t-ord"><option value="seq">Theo thứ tự đề gốc</option><option value="rand">Xáo trộn</option></select></label></div>
 <div class="practice-scope-preview" id="t-prev" role="status"></div><div class="practice-config-actions"><button class="btn blue" id="t-go">Bắt đầu luyện dịch</button></div></section>`);
 if(params.test&&tests.includes(+params.test))$('#t-test').value=params.test;
 const scope=()=>{const t=$('#t-test').value,p=$('#t-part').value,sc=$('#t-scope').value;let l=pool.filter(q=>(t==='all'||q.test===+t)&&(p==='all'||q.part===+p));
  const rec=q=>(S.tr||{})[q.id];if(sc==='new')l=l.filter(q=>!rec(q));if(sc==='weak')l=l.filter(q=>rec(q)&&rec(q).best<65);
  if($('#t-ord').value==='rand')l=shuffle(l);const n=+$('#t-n').value;return n>0?l.slice(0,n):l};
 const draw=()=>{const l=scope();$('#t-prev').innerHTML=`<div><span>BỘ CÂU SẮP DỊCH</span><strong>${l.length} câu</strong><small>Part 5: ${l.filter(q=>q.part===5).length} · Part 6: ${l.filter(q=>q.part===6).length}</small></div><span>Đã dịch: ${l.filter(q=>(S.tr||{})[q.id]).length} / ${l.length}</span>`;$('#t-go').disabled=!l.length};
 ['t-test','t-part','t-scope','t-n','t-ord'].forEach(id=>$('#'+id).addEventListener('input',draw));draw();
 $('#t-go').onclick=()=>{const l=scope();if(!l.length)return;trun={qs:l,i:0,res:{},t0:Date.now()};translateQuestion()};
}
function translateQuestion(){
 const q=trun.qs[trun.i],ref=trRef(q),st=trun.res[q.id],rec=(S.tr||{})[q.id];
 const dots=trun.qs.map((x,k)=>`<i class="${k===trun.i?'cur ':''}${trun.res[x.id]?.r?(trun.res[x.id].r.score>=65?'ok':'no'):''}"></i>`).join('');
 const en=esc(ref.en).replace(esc(ref.answer),m=>`<mark class="tr-ans">${m}</mark>`);
 set(`<div class="row"><span class="chip">Test ${q.test} · Part ${q.part} · câu ${q.n}</span><span class="chip g">${esc(TOPIC[q.topic]||q.topic)}</span>${rec?`<span class="chip g">Tốt nhất ${rec.best}% · ${rec.n} lần</span>`:''}<span class="sp"></span><span class="muted">${trun.i+1} / ${trun.qs.length}</span></div>
 <div class="practice-inline-tools"><span>Dịch nguyên câu, không cần chọn đáp án.</span><button class="btn ghost sm" id="lookup-word">🔎 Tra từ · Ctrl / ⌘ + K</button></div>
 <div class="prog" style="margin-top:12px">${dots}</div>
 <div class="card practice-answer tr-card"><small class="muted">Dịch sang tiếng Việt (đáp án đúng được tô sáng)</small><p class="tr-en" lang="en">${en}</p>
 <textarea id="tr-in" rows="4" placeholder="Nhập bản dịch tiếng Việt… (Ctrl/⌘ + Enter để chấm)" spellcheck="false">${esc(st?st.text:'')}</textarea>
 <div class="row"><button class="btn" id="tr-go">Chấm bản dịch</button><button class="btn ghost" id="tr-show">Xem bản dịch chuẩn</button></div><div id="tr-out"></div></div>
 <div class="row practice-navigation" style="margin-top:14px"><button class="btn ghost" id="prev" ${trun.i?'':'disabled'}>Câu trước</button><span class="sp"></span><button class="btn ghost sm" id="setup">Chọn lại phạm vi</button><button class="btn ghost sm" id="quit">Kết thúc</button><button class="btn" id="next">${trun.i+1<trun.qs.length?(st?.r?'Câu tiếp':'Bỏ qua'):'Xem kết quả'}</button></div>`);
 const out=$('#tr-out'),inp=$('#tr-in');
 const draw=()=>{const s=trun.res[q.id];out.innerHTML=s&&s.shown?trResult(s.r,ref,s.text):''};
 const grade=()=>{const text=inp.value.trim();if(!text){inp.focus();return}
  const r=TR.compare(text,ref.vi);trun.res[q.id]={text,r,shown:true};
  S.tr=S.tr||{};const p=S.tr[q.id]||{};S.tr[q.id]={best:Math.max(p.best||0,r.score),last:r.score,n:(p.n||0)+1,t:Date.now()};mark();
  $('#next').textContent=trun.i+1<trun.qs.length?'Câu tiếp':'Xem kết quả';
  document.querySelectorAll('.prog i')[trun.i].classList.add(r.score>=65?'ok':'no');draw()};
 $('#tr-go').onclick=grade;
 $('#tr-show').onclick=()=>{const prev=trun.res[q.id];trun.res[q.id]={...(prev||{}),text:inp.value.trim(),shown:true};out.innerHTML=trResult(prev&&prev.r&&prev.text===inp.value.trim()?prev.r:null,ref,inp.value.trim())};
 inp.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();grade()}});
 inp.addEventListener('input',()=>{const p=trun.res[q.id];if(p&&!p.r)p.text=inp.value});
 $('#lookup-word').onclick=()=>window.dispatchEvent(new CustomEvent('ets-lookup'));
 $('#prev').onclick=()=>{trun.i--;translateQuestion()};
 $('#next').onclick=()=>{if(trun.i+1<trun.qs.length){trun.i++;translateQuestion()}else translateResult()};
 $('#quit').onclick=translateResult;
 $('#setup').onclick=()=>translateSetup({test:q.test});
 draw();inp.focus();
}
function translateResult(){
 const done=trun.qs.filter(q=>trun.res[q.id]?.r),avg=done.length?Math.round(done.reduce((a,q)=>a+trun.res[q.id].r.score,0)/done.length):0;
 const weak=done.filter(q=>trun.res[q.id].r.score<65).sort((a,b)=>trun.res[a.id].r.score-trun.res[b.id].r.score);
 const mins=Math.max(1,Math.round((Date.now()-trun.t0)/6e4));
 set(`<h1>Luyện dịch: ${done.length} / ${trun.qs.length} câu</h1><p class="lead">Điểm khớp trung bình <b>${avg}%</b> · ${mins} phút</p>
 <div class="card"><div class="bar"><i style="width:${avg}%"></i></div></div>
 ${weak.length?`<h2>Các câu cần dịch lại</h2>${weak.map(q=>{const ref=trRef(q),r=trun.res[q.id];return `<div class="card" style="margin-bottom:10px"><span class="chip">Test ${q.test} · câu ${q.n}</span> <span class="chip g">${r.r.score}%</span><p class="tr-en" lang="en">${esc(ref.en)}</p>${trResult(r.r,ref,r.text)}</div>`}).join('')}`:(done.length?'<p>Tất cả các câu đã dịch đều đạt từ 65% trở lên.</p>':'<p>Bạn chưa chấm câu nào.</p>')}
 <div class="row" style="margin-top:16px"><a class="btn" href="#/translate">Luyện dịch tiếp</a><a class="btn ghost" href="#/practice">Luyện đề</a></div>`);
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
 if(done.length)dispatchEvent(new CustomEvent('ets-complete',{detail:ok/done.length}));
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
 if(!['practice','translate','writing'].includes(seg[0]))window.ETS_LEGACY_HOST=null;
 if(['vocab','flash','vquiz','schedule','mastery','topics','reading','writing','practice','translate','listening','settings','sound'].includes(seg[0])){document.querySelectorAll('.nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#/'+seg[0]));if(!document.getElementById('vocabulary-root')){set('<div id="vocabulary-root"></div>');window.ETS_REACT?.render()}return}

 document.querySelectorAll('.nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#/'+(seg[0]||'')));
 if(!T.length&&seg[0])return set(`<h1>Chưa có dữ liệu</h1>${emptyData()}`);
 ({'':home,vocab:()=>vocab(params),flash:flashSetup,vquiz:vquizSetup,
  phrases:()=>listPage('Cụm từ &amp; cấu trúc','Collocation và cấu trúc ngữ pháp xuất hiện trong đề. Tự kiểm tra bằng cách ẩn nghĩa.',PH,'ph'),
  patterns:()=>listPage('Mẫu câu email &amp; thông báo','Câu mẫu theo tình huống, gặp nhiều ở Part 6 và Part 7.',PT,'pt'),
  structures:()=>listPage('Cấu trúc theo từng câu','Mỗi câu Part 5/6 kiểm tra một cấu trúc hoặc quy tắc ngữ pháp. Tra theo số câu để ôn lại.',ST,'st'),
  p7,grammar:()=>seg[1]?grammarLesson(seg[1]):grammarList(),
  practice:()=>practiceSetup(params),translate:()=>translateSetup(params)}[seg[0]||'']||home)();
}
document.addEventListener('click',e=>{const t=e.target.closest('.nav a[href="#/translate"]');if(t&&location.hash.split('?')[0]==='#/translate'){e.preventDefault();translateSetup({})}});
window.ETS_LEGACY={practice:p=>practiceSetup(p||{}),translate:p=>translateSetup(p||{})};
window.addEventListener('hashchange',route);route();
})();
