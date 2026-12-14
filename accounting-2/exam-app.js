'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const icon=name=>'<svg class="ic" aria-hidden="true"><use href="#'+name+'"/></svg>';
Object.assign(papers,historicalPapers);Object.assign(solutions,historicalTips);
const banks={photo:questions,...papers}, months=Object.keys(papers).sort();
const key='personal-sam-v1', modal=$('modal');
let db={current:'09',last:'09',sessions:{}};
try{const last=JSON.parse(localStorage.getItem(key));if(last&&banks[last.current]&&last.sessions)db=last}catch{}
const remember=()=>{try{localStorage.setItem(key,JSON.stringify(db))}catch{$('saved').textContent='저장 공간을 사용할 수 없어 이번 화면에서만 기록됩니다.'}};
// 용도 연도별 회차 선택과 개인 브라우저에만 남는 통합 오답노트
// 입력 기존 db.sessions 및 기출 세트. 출력 공개 학습장 화면과 personal-sam-v1 기록
// 실행 python3 scripts/build_history_review_20261214.py 에서 app.js에 결합
const dates=[1,3,5,6,7,9,11,12];
const when=k=>k==='photo'?[2025,3]:k.startsWith('y')?[+k.slice(1,5),+k.slice(6)]:[2026,+k];
const stamp=k=>k==='photo'?'선별 복습':when(k)[0]+'년 '+when(k)[1]+'월';
const round=k=>dates.indexOf(when(k)[1])+1;
const titleFor=k=>k==='photo'?'선별 복습':when(k)[0]+'년 '+round(k)+'회 ('+when(k)[1]+'월)';
const ref=(k,i)=>k+'@'+i;
const part=id=>{const [k,n]=id.split('@');return [k,Number(n)]};
const fetchItem=id=>{const [k,n]=part(id);return banks[k][n]};
const sources=['photo',...months];
const graded=(k,n,value,whenGraded=Date.now())=>{
 const id=ref(k,n),old=db.errors[id],bad=banks[k][n].correct!==value;
 if(bad)db.errors[id]={last:value,times:(old?.times||0)+1,solved:false,time:whenGraded};
 else if(old){old.solved=true;old.time=whenGraded}
};
if(!db.errors){
 db.errors={};
 for(const [k,run] of Object.entries(db.sessions)){
  if(!banks[k])continue;
  for(const [i,v] of Object.entries(run.answers||{}))if(banks[k][i]&&v)graded(k,+i,+v,0)
 }
}
if(db.drill&&(!db.drill.queue?.length||db.drill.queue.some(id=>!fetchItem(id))))db.drill=null;
if(!db.drill&&db.current==='photo'&&new URLSearchParams(location.search).get('mode')==='exam')db.current=banks[db.last]?db.last:'09';
let reviewFilter='all',solvedFilter=false,visibleIds=[];
const inDrill=()=>!!db.drill;
const recordIds=()=>Object.keys(db.errors).sort((a,b)=>db.errors[b].time-db.errors[a].time);
function notebook(reset=false){
 if(reset){reviewFilter='all';solvedFilter=false}
 const ids=recordIds();
 const group=ids.filter(id=>reviewFilter==='all'||part(id)[0]===reviewFilter);
 const toDo=group.filter(id=>!db.errors[id].solved).length;
 visibleIds=group.filter(id=>db.errors[id].solved===solvedFilter);
 const filter='<select id="notebookFilter" aria-label="오답 회차 선택">'+['all',...sources.filter(k=>ids.some(id=>part(id)[0]===k))].map(k=>'<option value="'+k+'" '+(reviewFilter===k?'selected':'')+'>'+(k==='all'?'전체 회차':titleFor(k))+'</option>').join('')+'</select>';
 const tabs='<div class="tabs bookTabs"><button data-do="todo" aria-pressed="'+!solvedFilter+'">다시 풀 문제 '+toDo+'</button><button data-do="mastered" aria-pressed="'+solvedFilter+'">다시 맞힌 문제 '+(group.length-toDo)+'</button></div>';
 const intro='<p class="muted">틀린 문제는 여기에 자동으로 모입니다. 다시 맞히면 오른쪽 목록으로 옮겨집니다.</p>';
 let body='<div class="notebook">'+filter+tabs;
 if(visibleIds.length){
 body+='<button class="primary full" data-do="drillAll">선택한 목록 '+visibleIds.length+'문항 풀기</button><p class="muted">오답노트에서 다시 풀어도 회차별 점수는 유지됩니다.</p>';
 body+=visibleIds.map((id,p)=>{
  const [k,i]=part(id),r=db.errors[id],x=banks[k][i];
  return '<div class="noteItem"><div><b>'+titleFor(k)+' · '+x.no+'번</b><p class="muted">'+(k==='photo'?x.topic+' · ':'')+'틀린 횟수 '+r.times+'회</p></div><div class="noteBtns"><button class="quiet" data-do="inspect" data-i="'+p+'">해설</button><button class="secondary" data-do="drillOne" data-i="'+p+'">다시 풀기</button></div></div>';
 }).join('');
 }else body+='<p class="blankNote">'+(solvedFilter?'아직 다시 맞힌 문제가 없습니다.':group.length?'다시 풀 문제를 모두 맞혔습니다.':'아직 틀린 문제가 없습니다.')+'</p>';
 body+=intro+(inDrill()?'<button class="secondary full" data-do="finishDrill">원래 문제로 돌아가기</button>':'')+'</div>';
 show('오답노트',body)
}
function inspectNote(n){
 const id=visibleIds[n],[k,i]=part(id),x=banks[k][i],record=db.errors[id];
 const prev=m,oldPhoto=photo;
 let body='';
 try{
 m=k;photo=k==='photo';
 body=readPreview(k,x)+
 '<p class="muted">마지막으로 틀렸을 때 선택한 답은 '+record.last+'번입니다.</p>'+explanation(x,record.last,true)
 }finally{m=prev;photo=oldPhoto}
 show(titleFor(k)+' · '+x.no+'번',body+'<div class="actions"><button data-do="backBook" class="secondary">오답 목록</button><button class="primary" data-do="drillOne" data-i="'+n+'">다시 풀기</button></div>')
}
function begin(ids){
 if(!ids.length)return;
 if(modal.open)modal.close();
 db.drill={queue:[...ids],answers:{},flags:{},at:0};
 pick=0;paint();window.scrollTo(0,0);
}
function exitDrill(){
 if(modal.open)modal.close();
 db.drill=null;pick=0;paint();window.scrollTo(0,0);
}
function sourceIndex(){
 return inDrill()?part(s.queue[s.at]):[m,s.at]
}
function drillPanel(){
 const cells=order.map((i)=>{
 const r=s.answers[i],k=part(s.queue[i])[0],name=titleFor(k)+' '+items[i].no+'번';
 return '<button title="'+name+'" aria-label="'+name+'" data-do="jump" data-i="'+i+'" class="cell '+(!r?'empty':r===items[i].correct?'good':'bad')+'" aria-current="'+(i===s.at)+'">'+(i+1)+'</button>'
 }).join('');
 return '<div class="row"><h2>오답 복습</h2>'+score()+'</div>'+progress()+
 '<div class="legend"><span class="yes">정답 '+(done-wrong.length)+'</span><span class="no">오답 '+wrong.length+'</span><span class="muted">남은 문제 '+(order.length-done)+'</span></div>'+
 (done===order.length?'<div class="status">'+(wrong.length?'이번 복습에서 '+wrong.length+'문제를 틀렸습니다.':'모두 맞혔어요!')+'</div>':'')+
 '<div class="map drillMap">'+cells+'</div>'+(wrong.length?'<button class="secondary full" data-do="wrong">다시 틀린 '+wrong.length+'문항 풀기</button>':'')+'<button class="quiet full" data-do="notes">오답노트 보기</button><button class="secondary full" data-do="finishDrill">원래 문제로 돌아가기</button>';
}
function switcher(){
 const count=recordIds().filter(id=>!db.errors[id].solved).length;
 const label=inDrill()?'오답 다시 풀기':photo?'선별 문제 풀기':'기출문제 풀기';
 const nav='<div class="row"><h1>'+label+'</h1><div class="tabs mainTabs"><button data-do="photo" aria-pressed="'+(photo&&!inDrill())+'">선별 복습</button><button data-do="past" aria-pressed="'+(!photo&&!inDrill())+'">기출 20회</button><button data-do="notes" aria-pressed="'+inDrill()+'">오답노트 <span>'+count+'</span></button></div></div>';
 const files=photo?'':'<div class="inline">'+(fullPaper()&&!s.finished?['paper']:['paper','answers']).map((f,i)=>'<a href="exams/'+m+'/'+f+'.pdf" target="_blank" rel="noopener">'+icon('file')+(i?'확정답안':'문제지')+' PDF</a>').join('')+'</div>';
 const yr=when(m)[0];
 const selectors='<div class="inline pickers"><select id="year" aria-label="시험 연도">'+[2026,2025,2024].map(y=>'<option value="'+y+'" '+(yr===y?'selected':'')+'>'+y+'년</option>').join('')+'</select><select id="month" aria-label="기출 회차">'+months.filter(k=>when(k)[0]===yr).map(k=>'<option value="'+k+'" '+(k===m?'selected':'')+'>'+round(k)+'회 ('+when(k)[1]+'월)</option>').join('')+'</select></div>';
 const bar=inDrill()?'<div class="status row"><span>오답 복습 '+(idx+1)+' / '+order.length+'</span><button data-do="finishDrill">복습 종료</button></div>':(photo?'':'<div class="row files">'+selectors+files+'</div>')+(s.subset?'<div class="status row"><span>'+s.mode+' · '+order.length+'문항</span><button data-do="all">전체로 돌아가기</button></div>':'');
 $('switch').innerHTML=nav+bar
}
document.addEventListener('change',e=>{
 if(e.target.id==='year')change(months.find(k=>when(k)[0]===Number(e.target.value)));
 if(e.target.id==='notebookFilter'){reviewFilter=e.target.value;notebook()}
});

let m,s,items,q,pick=0,photo,order,idx,got,wrong,done,marks;
function read(){
 if(inDrill()){
  s=db.drill;items=s.queue.map(fetchItem);m=part(s.queue[s.at])[0];
  s.flags=Object.fromEntries(s.queue.map((id,i)=>{const [k,n]=part(id);return [i,!!db.sessions[k]?.flags[n]]}));
 }else{
  m=db.current;items=banks[m];
  s=db.sessions[m]??={at:0,answers:{},flags:{},subset:null};
 }
 photo=m==='photo';
 order=s.subset||items.map((_,i)=>i);
 if(!order.includes(s.at))s.at=order.find(i=>!s.answers[i])??order[0];
 idx=order.indexOf(s.at);q=items[s.at];got=s.answers[s.at];
 wrong=order.filter(i=>s.answers[i]&&s.answers[i]!==items[i].correct);
 done=order.filter(i=>s.answers[i]).length;marks=items.map((_,i)=>i).filter(i=>s.flags[i]);
}

function progress(){return '<div class="progress" aria-hidden="true"><div style="width:'+done/order.length*100+'%"></div></div>'}
function score(){return '<span class="score muted"><strong>'+done+'</strong> / '+order.length+'문항 완료</span>'}
function panel(){
 if(inDrill())return drillPanel();
 const legend='<div class="legend"><span class="inline yes">'+icon('tick')+'정답 '+(done-wrong.length)+'</span><span class="inline no">'+icon('x')+'오답 '+wrong.length+'</span><span class="muted">남은 문제 '+(order.length-done)+'</span></div>';
 const grid=order.map(i=>{
 const state=!s.answers[i]?'empty':s.answers[i]===items[i].correct?'good':'bad';
 return '<button data-do="jump" data-i="'+i+'" class="cell '+state+(s.flags[i]?' flagged':'')+'" aria-current="'+(i===s.at)+'" aria-label="'+items[i].no+'번 '+({good:'정답',bad:'오답',empty:'미풀이'})[state]+(s.flags[i]?' 북마크':'')+'">'+items[i].no+'</button>';
 }).join('');
 return '<div class="row"><h2>풀이 현황</h2>'+score()+'</div>'+progress()+legend+
 (done===order.length?'<div class="status" role="status">'+(!s.subset&&!photo?((done-wrong.length)*2.5)+'점 · ':'')+(wrong.length?'틀린 '+wrong.length+'문항을 복습해 보세요.':'모두 맞혔어요!')+'</div>':'')+
 '<div class="map '+(photo?'photo':'')+'">'+grid+'</div><button class="secondary full" data-do="wrong" '+(!wrong.length?'disabled':'')+'>'+icon('retry')+'오답만 다시 풀기'+(wrong.length?' ('+wrong.length+')':'')+'</button>'+
 '<div class="more">'+(marks.length?'<button class="quiet" data-do="marked">'+icon('flag')+'북마크 모아 풀기 ('+marks.length+')</button>':'')+'<button class="quiet" data-do="reset">이 세트 처음부터 풀기</button></div>';
}
function stats(){
 $('side').innerHTML=panel();
 $('mobile').innerHTML='<div class="row">'+score()+'<button class="link" data-do="map">'+icon('grid')+'문제 목록</button></div>'+progress();
}
function info(x){
 return (x.quote?'<blockquote>'+esc(x.quote)+'</blockquote>':'')+(x.facts?'<div class="facts">'+x.facts.map(row=>'<div><span>'+esc(row[0])+'</span><strong>'+esc(row[1])+'</strong></div>').join('')+'</div>':'');
}
function explanation(x,a,library=false){
 let body='';
 if(!library)body='<div class="verdict '+(a===x.correct?'good':'bad')+'">'+(a===x.correct?icon('tick')+'정답이에요 · '+x.correct+'번':icon('x')+'내 답 '+a+'번 · 정답 '+x.correct+'번')+'</div>';
 else body='<h3>정답 '+x.correct+'번'+(photo?' · '+esc(x.choices[x.correct-1]):'')+'</h3>';
 if(photo){
 body+='<h3>핵심 해설</h3><p>'+esc(x.key)+'</p>';
 if(a&&a!==x.correct)body+='<div class="reason"><b class="no">내가 고른 '+a+'번이 틀린 이유</b><p>'+esc(x.why[a-1])+'</p></div>';
 body+='<ol>'+x.steps.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol><div class="formula">'+esc(x.formula)+'</div><details><summary>보기별 해설</summary>'+x.why.map((t,i)=>'<div class="reason"><b class="'+(x.correct===i+1?'yes':'')+'">'+(i+1)+'번 · '+esc(x.choices[i])+'</b><p>'+esc(t)+'</p></div>').join('')+'</details>';
 } else {
 const tip=typeof solutions!=='undefined'&&solutions[m]?.[x.no-1];
 if(tip)body+='<h3>핵심 해설</h3><p>'+esc(tip)+'</p>';
 body+='<p class="muted" style="margin-top:12px">정답은 삼일회계법인 '+stamp(m)+' 확정답안 기준입니다. 해설은 학습용으로 작성했습니다.</p>';
 }
 return '<section class="answer" aria-live="polite">'+body+'</section>';
}
// 용도 기출 지문·자료·보기·오답 해설을 사용자 글자 크기로 표시
// 입력 readingBank와 기존 연습장. 출력 읽기 화면. 실행 build_readable_review_20261214.py가 결합
const readSizes=[17,18,20,22,24,26,28],sizePreference='sam-reader-size-v1';
let readingSize=20;
try{const size=Number(localStorage.getItem(sizePreference));if(readSizes.includes(size))readingSize=size}catch{}
function adjustReading(step=0){
 readingSize=readSizes[Math.max(0,Math.min(readSizes.length-1,readSizes.indexOf(readingSize)+step))];
 const root=document.documentElement;
 root.style.setProperty('--reading',readingSize+'px');
 document.querySelectorAll('[data-size]').forEach(el=>{el.textContent=readingSize;el.setAttribute('aria-label','글자 크기 '+readingSize+'픽셀')});
 document.querySelectorAll('[data-do="shrink"]').forEach(el=>el.disabled=readingSize===readSizes[0]);
 document.querySelectorAll('[data-do="grow"]').forEach(el=>el.disabled=readingSize===readSizes[readSizes.length-1]);
 if(step){try{localStorage.setItem(sizePreference,String(readingSize))}catch{}}
}
function sizeButtons(){
 return '<div class="typeSizer" role="group" aria-label="글자 크기"><span>글자</span><button data-do="shrink" aria-label="글자 작게" '+(readingSize===17?'disabled':'')+'>−</button><output data-size aria-live="polite">'+readingSize+'</output><button data-do="grow" aria-label="글자 크게" '+(readingSize===28?'disabled':'')+'>+</button></div>';
}
function readTools(){
 return '<div class="readTools">'+sizeButtons()+(photo?'':'<button class="seePaper" data-do="zoom" data-i="'+(q.no-1)+'">'+icon('zoom')+'원문 보기</button>')+'</div>'
}
function textOf(t){
 return esc(t).replace(/(\d[\d,]*(?:\.\d+)?(?:\s*[%]|원|만원|억원|개월|주|개|일|년|월|회)?)/g,'<span class="amount">$1</span>')
}
function readParagraph(t){
 return textOf(t).replace(/(옳지\s*않은|해당하지\s*않는|적절하지\s*않은|잘못된|틀린\s*것|옳지\s*못한|아닌\s*것|없는\s*것)/g,'<strong class="negative">$1</strong>')
}
function pairRows(rows,asChoice=false){
 const cl=asChoice?'choiceData':'readData';
 return '<span class="'+cl+'">'+rows.map(([a,b])=>{
  if(b===undefined)return '<span class="groupName">'+esc(a)+'</span>';
  const journal=['차변','대변'].includes(a);
  return '<span class="dataLine'+(journal?' entry':'')+'"><span class="field">'+esc(a)+'</span><span class="value">'+textOf(b)+'</span></span>'
 }).join('')+'</span>'
}
function diagram(k,x,unit){
 const [x0,y0,w,h,ow,oh]=unit.cut;
 const img='exams/'+k+'/'+x.no+'.webp';
 const tag='<img alt="'+esc(unit.lines.join(' '))+'" loading="lazy" src="'+img+'" width="'+ow+'" height="'+oh+'" style="width:'+ow/w*100+'%;left:'+(-x0/w*100)+'%;top:'+(-y0/h*100)+'%">';
 return '<figure class="examGraphic"><div class="paneCaption"><span>좌우로 밀어 보기</span><button type="button" data-do="fitTable" aria-pressed="false">전체 보기</button></div><div class="panArea" tabindex="0" role="region" aria-label="문제 자료, 옆으로 스크롤"><div class="panContent" style="width:calc(var(--reading) * '+(w/29).toFixed(3)+');aspect-ratio:'+w+'/'+h+'">'+tag+'</div></div></figure>'
}
function readQuestion(k,x){
 if(k==='photo')return '<h2 class="stem">'+readParagraph(x.stem)+'</h2>'+info(x);
 const item=readingBank[k][x.no-1];
 return '<h2 class="stem">'+readParagraph(item.title)+'</h2>'+item.blocks.map(block=>{
 if(block.cut)return diagram(k,x,block);
 if(block.pairs)return pairRows(block.pairs);
 return '<div class="readPassage">'+block.lines.map(line=>'<p>'+readParagraph(line)+'</p>').join('')+'</div>';
 }).join('');
}
function optionsOf(k,x){
 return k==='photo'?x.choices.map(text=>({text})):readingBank[k][x.no-1].choices
}
function optionText(option){
 return '<span class="optionText">'+(option.text?'<span class="optionProse">'+textOf(option.text)+'</span>':'')+(option.rows?pairRows(option.rows,true):'')+'</span>'
}
function readPreview(k,x){
 return '<div class="readPreview">'+readQuestion(k,x)+'<div class="readList">'+optionsOf(k,x).map((option,i)=>'<div class="readOption'+(i+1===x.correct?' rightOption':'')+'"><span class="n">'+(i+1)+'</span>'+optionText(option)+'</div>').join('')+'</div>'+(k==='photo'?'':'<a class="pdfPage" href="exams/'+k+'/paper.pdf#page='+x.page+'" target="_blank" rel="noopener">원본 문제지 '+x.page+'쪽 열기</a>')+'</div>'
}
function choices(qItem=q,answer=got,selection=pick,sheetIndex=null){
 return '<div class="choices">'+optionsOf(m,qItem).map((option,i)=>{
 const n=i+1;
 const state=answer?(n===qItem.correct?'good':n===answer?'bad':''):'';
 const target=sheetIndex===null?'data-do="choose"':'data-do="sheetPick" data-i="'+sheetIndex+'"';
 return '<button '+target+' data-n="'+n+'" class="choice '+state+'" '+(answer?'disabled':'aria-pressed="'+(selection===n)+'"')+'><span class="n">'+n+'</span>'+optionText(option)+(state?'<span class="optionStatus">'+(state==='good'?'정답':'내 답')+'</span>':'')+'</button>';
 }).join('')+'</div>'
}
let paperScale=1;
function changeScale(by=0){
 const sc=$('rawPaper');
 if(!sc)return;
 const old=sc.scrollWidth,ratio=old?(sc.scrollLeft+sc.clientWidth/2)/old:0,position=(sc.scrollTop+sc.clientHeight/2)/(sc.scrollHeight||1);
 const fit=Math.min(790,Math.max(1,sc.clientWidth-16));
 const biggest=Math.max(3,Math.ceil(1200/fit));
 paperScale=Math.min(biggest,Math.max(1,paperScale+by));
 sc.querySelector('img').style.width=Math.round(fit*paperScale)+'px';
 $('paperPercent').textContent=Math.round(paperScale*100)+'%';
 $('paperMinus').disabled=paperScale<=1;$('paperPlus').disabled=paperScale>=biggest;
 if(by){sc.scrollLeft=Math.max(0,sc.scrollWidth*ratio-sc.clientWidth/2);sc.scrollTop=Math.max(0,position*sc.scrollHeight-sc.clientHeight/2)}
}
function showOriginal(qItem=q){
 const q=qItem;
 show(stamp(m)+' · '+q.no+'번 원문','<div class="zoomBar"><div class="typeSizer"><button id="paperMinus" data-do="zoomOut" aria-label="원문 축소">−</button><output id="paperPercent"></output><button id="paperPlus" data-do="zoomIn" aria-label="원문 확대">+</button></div><a href="exams/'+m+'/paper.pdf#page='+q.page+'" target="_blank" rel="noopener">문제지 '+q.page+'쪽</a></div><div id="rawPaper"><img src="'+'exams/'+m+'/'+q.no+'.webp'+'" width="'+q.w+'" height="'+q.h+'" alt="'+stamp(m)+' '+q.no+'번 원문"></div>',true);
 paperScale=modal.clientWidth<540?2.5:1;changeScale();
}
function readingActions(op,b){
 if(op==='fitTable'){
 const figure=b.closest('figure');
 const fit=figure.classList.toggle('fit');
 b.setAttribute('aria-pressed',String(fit));
 b.textContent=fit?'크게 보기':'전체 보기';
 figure.querySelector('.paneCaption span').textContent=fit?'문제 자료':'좌우로 밀어 보기';
 figure.querySelector('.panArea').scrollLeft=0;
 return true
 }
 if(op==='grow'||op==='shrink'){adjustReading(op==='grow'?1:-1);return true}
 if(op==='zoom'){showOriginal();return true}
 if(op==='zoomOut'||op==='zoomIn'){changeScale(op==='zoomIn' ? 0.5 : -0.5);return true}
 return false
}
adjustReading();

function actions(){
 const last=idx===order.length-1;
 return '<div class="actions"><button class="secondary" data-do="prev" '+(!idx?'disabled':'')+'>이전</button>'+
 (got?'<button class="quiet" data-do="retry">다시 풀기</button><button class="primary" data-do="next">'+(last?(done<order.length?'남은 문제':'결과 보기'):'다음 문제')+'</button>':
 '<button class="quiet" data-do="next">'+(order.length>1?'건너뛰기':'목록 보기')+'</button><button class="primary" data-do="grade" '+(!pick?'disabled':'')+'>채점하기</button>')+'</div>';
}
// 용도 회계관리 2급 기출 한 회 전부 풀고 제출 시 일괄 채점
// 입력 reader-app.js의 세션, 지문과 확정답안. 출력 시험지, 답안지, 채점표, 개인 오답노트
// 실행 python3 scripts/build_exam_20261214.py
const fullPaper=()=>!photo&&!inDrill();
const isAnswer=v=>Number.isInteger(v)&&v>=1&&v<=4;
const examAnswers=()=>s.finished?s.answers:s.draft;
const pending=()=>items.flatMap((x,i)=>isAnswer(examAnswers()[i])?[]:[i]);
const misses=()=>s.finished?items.flatMap((x,i)=>s.answers[i]===x.correct?[]:[i]):[];
const points=()=>100*(items.length-misses().length)/items.length;
let onlyMissed=false;
function initExam(){
 // 기존 개별 채점 기록은 그대로 이관하고, 미완료 회차는 마지막 답을 수정 가능한 임시 답으로 복사한다.
 if(s.finished===undefined){
  s.finished=items.every((x,i)=>isAnswer(s.answers[i]));
  if(!s.finished){
   s.draft={...s.answers};
   s.carried=true;
  }
 }
 s.subset=null;
 if(!s.finished&&!s.draft)s.draft={};
}
function examGrid(){
 const values=examAnswers();
 const cells=items.map((x,i)=>{
  const v=values[i],has=isAnswer(v);
  const tag=!s.finished?(has?'filled':'empty'):(v===x.correct?'good':'bad');
  const label=x.no+'번 '+(has?'선택 '+v+'번':'미응답')+(s.finished?(tag==='good'?' 정답':' 오답'):'')+(s.flags[i]?' 북마크':'');
  return '<button class="cell '+tag+(s.flags[i]?' flagged':'')+'" data-do="sheetJump" data-i="'+i+'" aria-label="'+label+'"><b>'+x.no+'</b><span>'+(has?'①②③④'[v-1]:'–')+'</span></button>';
 }).join('');
 return '<div class="answerGrid">'+cells+'</div>'
}
function examTotals(){
 const rest=pending().length;
 if(s.finished)return '<div class="scoreBlock"><b>'+points()+'<small>점</small></b><div><span class="yes">정답 '+(items.length-misses().length)+'</span><span class="no">오답 '+misses().length+'</span></div></div>';
 return '<div class="row"><strong class="paperCount">'+(items.length-rest)+' / '+items.length+'<small> 선택</small></strong><span class="muted">미응답 '+rest+'</span></div><div class="progress"><div style="width:'+100*(items.length-rest)/items.length+'%"></div></div>';
}
function submitButton(){
 return pending().length?'<button class="primary full" data-do="nextBlank">미응답 문제로 이동</button>':'<button class="primary full" data-do="confirmExam">제출 및 채점</button>'
}
function filterText(){
 return onlyMissed?'전체 문제 보기':'오답만 보기 ('+misses().length+')'
}
function resultButtons(){
 return (misses().length?'<button class="primary full" data-do="filterExam">'+filterText()+'</button>':'')+
 '<button class="secondary full" data-do="allExam">전체 해설 보기</button>'+
 (misses().length?'<button class="secondary full" data-do="examDrill">오답만 다시 풀기</button>':'')
}
function boardPanel(){
 return '<section class="examPanel"><div class="panelCaption">'+stamp(m)+' · '+round(m)+'회</div>'+examTotals()+
 '<div class="panelButtons">'+(s.finished?resultButtons():submitButton())+'</div>'+examGrid()+
 '<div class="row boardFoot"><span>번호를 누르면 해당 문제로 이동합니다.</span></div>'+
 '<button class="quiet full" data-do="restartExam">'+icon('retry')+'이 회차 처음부터 풀기</button></section>'
}
function openBoard(){
 show(s.finished?'채점 결과':'답안지',boardPanel())
}
function mobileButtons(){
 const total=items.length,blank=pending().length;
 const left=s.finished?'채점 결과 · '+points()+'점':'답안지&nbsp; '+(total-blank)+' / '+total;
 const right=s.finished?(misses().length?'<button class="primary" data-do="filterExam">'+filterText()+'</button>':'<button class="primary" data-do="allExam">해설 보기</button>'):
 (blank?'<button class="primary" data-do="nextBlank">미응답 '+blank+'문항</button>':'<button class="primary" data-do="confirmExam">제출 및 채점</button>');
 return '<div class="dockProgress"><div style="width:'+100*(total-blank)/total+'%"></div></div><div class="dockInner"><button class="dockMap" data-do="examBoard">'+icon('grid')+'<span>'+left+'</span></button>'+right+'</div>'
}
function examFoot(){
 const n=pending().length;
 if(s.finished)return '<h2>'+stamp(m)+' · '+points()+'점</h2><div class="panelButtons"><button class="primary full" data-do="examBoard">채점 결과 보기</button>'+(misses().length?'<button class="secondary full" data-do="examDrill">오답만 다시 풀기</button>':'')+'<button class="quiet full" data-do="restartExam">이 회차 처음부터 풀기</button></div>';
 return '<h2>'+(n?'아직 '+n+'문항이 남았습니다':'40문항을 모두 선택했습니다')+'</h2><p>제출 전까지 선택한 답을 바꿀 수 있습니다.</p><div class="panelButtons">'+submitButton()+'<button class="secondary full" data-do="examBoard">답안지 확인</button></div>'
}
function refreshExam(){
 $('side').innerHTML=boardPanel();
 $('mobile').innerHTML=mobileButtons();
 $('examEnd').innerHTML=examFoot();
 const count=$('paperHint');
 if(s.finished){
  count.textContent=onlyMissed?'틀린 '+misses().length+'문항만 보는 중':'정답 '+(items.length-misses().length)+'개 · 오답 '+misses().length+'개';
 }else{
  const remain=pending().length;
  count.textContent=remain?'40문항을 모두 풀고 한 번에 채점하세요.':'답안을 확인하고 제출하세요.';
 }
}
function examQuestion(x,i){
 const v=examAnswers()[i],done=s.finished;
 const state=done?(v===x.correct?'yes':'no'):'';
 return '<section class="examQuestion card" id="question-'+i+'" aria-label="'+x.no+'번 문제">'+
 '<div class="examLine"><div><b class="numTag">'+x.no+'번</b><span class="paperPick '+state+'">'+
 (done?(v===x.correct?'정답':'오답'):(v?'선택 '+v+'번':''))+'</span></div>'+
 '<div><button class="seePaper" data-do="sheetZoom" data-i="'+i+'" aria-label="'+x.no+'번 원문 보기">'+icon('zoom')+'원문 보기</button>'+
 '<button class="bookmark" data-do="sheetFlag" data-i="'+i+'" aria-label="'+x.no+'번 북마크" aria-pressed="'+!!s.flags[i]+'">'+icon('flag')+'</button></div></div>'+
 readQuestion(m,x)+choices(x,done?v:0,v,i)+(done?explanation(x,v):'')+'</section>'
}
function renderExam(){
 initExam();remember();switcher();
 onlyMissed=false;
 document.querySelector('header .link').lastChild.textContent=s.finished?'해설 모아보기':'답안지 보기';
 $('quiz').innerHTML='<div class="paperTop"><div class="paperHeading"><h2>'+(s.finished?'채점 결과 · '+points()+'점':'한 회 풀기')+'</h2>'+sizeButtons()+'</div><div id="paperHint"></div></div>'+
 items.map(examQuestion).join('')+'<section class="card" id="examEnd"></section>';
 refreshExam()
}
function closeBoard(){if(modal.open)modal.close()}
function scrollExam(i){
 closeBoard();
 const node=$('question-'+i);
 if(node.hidden)setMissed(false);
 s.at=i;remember();
 node.scrollIntoView({block:'start'});
}
function setMissed(value){
 closeBoard();
 onlyMissed=value;
 const ids=misses();
 items.forEach((x,i)=>$('question-'+i).hidden=value&&!ids.includes(i));
 refreshExam()
}
function pickAnswer(i,v,b){
 if(s.finished||!items[i]||!isAnswer(v))return;
 s.at=i;s.draft[i]=v;
 const section=b.closest('.examQuestion');
 section.querySelectorAll('.choice').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.n)===v));
 section.querySelector('.paperPick').textContent='선택 '+v+'번';
 remember();refreshExam()
}
function submitExam(){
 if(s.finished||pending().length)return;
 closeBoard();
 const values={...s.draft};
 items.forEach((x,i)=>{
  if(!s.carried||values[i]!==s.answers[i])graded(m,i,values[i])
 });
 s.answers=values;s.finished=true;s.at=0;
 delete s.draft;delete s.carried;
 paint();window.scrollTo(0,0);openBoard()
}
function examAction(op,i,b){
 if(op==='sheetPick'){pickAnswer(i,Number(b.dataset.n),b);return true}
 if(op==='sheetZoom'){showOriginal(items[i]);return true}
 if(op==='sheetFlag'){
  s.flags[i]=!s.flags[i];b.setAttribute('aria-pressed',!!s.flags[i]);remember();refreshExam();return true
 }
 if(op==='examBoard'||(op==='library'&&!s.finished)){openBoard();return true}
 if(op==='sheetJump'||op==='open'){scrollExam(i);return true}
 if(op==='nextBlank'){
  const missing=pending();
  if(missing.length)scrollExam(missing.find(n=>n>=s.at)??missing[0]);
  return true
 }
 if(op==='confirmExam'&&!s.finished){
  if(pending().length){openBoard();return true}
  show('40문항을 채점할까요?','<div class="examConfirm"><b>'+titleFor(m)+'</b><p>제출하면 답이 확정되고 점수와 해설이 열립니다. 틀린 문제는 오답노트에 저장됩니다.</p><div class="panelButtons"><button class="primary full" data-do="submitExam">40문항 채점하기</button><button class="secondary full" data-do="examBoard">답안 다시 확인</button></div></div>');
  return true
 }
 if(op==='submitExam'){submitExam();return true}
 if(op==='filterExam'&&s.finished){setMissed(!onlyMissed);scrollExam(onlyMissed?misses()[0]:0);return true}
 if(op==='allExam'&&s.finished){setMissed(false);scrollExam(0);return true}
 if(op==='examDrill'&&s.finished){begin(misses().map(n=>ref(m,n)));return true}
 if(op==='restartExam'){
  show('이 회차를 다시 풀까요?','<div class="examConfirm"><b>'+titleFor(m)+'</b><p>이 회차의 선택한 답과 점수를 초기화합니다. 북마크, 오답노트와 다른 회차 기록은 유지됩니다.</p><div class="panelButtons"><button class="primary full" data-do="clearExam">처음부터 풀기</button><button class="secondary full" data-do="close">취소</button></div></div>');return true
 }
 if(op==='clearExam'){
  closeBoard();s.answers={};s.draft={};s.finished=false;s.at=0;delete s.carried;
  paint();window.scrollTo(0,0);return true
 }
 return false
}

function paint(){
 read();
 document.body.classList.toggle('examView',fullPaper());
 if(fullPaper())return renderExam();
 remember();switcher();stats();
 document.querySelector('header .link').lastChild.textContent=inDrill()?'오답 목록':'해설 모아보기';
 const title=photo?'기출 '+q.no+'번':round(m)+'회 '+q.no+'번';
 const sub=photo?q.topic:stamp(m)+' · 회계원리';
 $('quiz').innerHTML='<div class="row"><div class="tagrow"><span class="badge">'+title+'</span><span class="muted">'+esc(sub)+'</span></div><button data-do="flag" class="bookmark" aria-label="북마크" aria-pressed="'+!!s.flags[s.at]+'">'+icon('flag')+'</button></div>'+
 readTools()+readQuestion(m,q)+choices()+(got?explanation(q,got):'')+actions()+
 (photo?'<p class="muted" style="margin-top:15px">2025년 3월 기출 기반 · 선별 복습 '+(idx+1)+' / '+order.length+'</p>':'');

}
function show(title,body,big=false){
 modal.className=big?'big':'';
 modal.innerHTML='<div class="modalHead row"><h2 id="modalTitle">'+esc(title)+'</h2><button class="close" data-do="close" aria-label="닫기">'+icon('x')+'</button></div>'+(big?body:'<div class="modalBody">'+body+'</div>');
 if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function move(i){if(modal.open)modal.close();s.at=i;pick=0;paint();if(innerWidth<720)$('quiz').scrollIntoView({block:'start'});else window.scrollTo(0,0)}
function change(k){db.drill=null;db.current=k;if(k!=='photo')db.last=k;pick=0;paint();window.scrollTo(0,0)}
function subset(indices,label){
 s.subset=indices;s.mode=label;for(const i of indices)delete s.answers[i];move(indices[0]);
}
function review(){
 if(inDrill())return notebook(true);
 show(photo?'선별 복습 해설':titleFor(m)+' 해설',items.map((x,i)=>'<details><summary>'+x.no+'번 · '+(photo?esc(x.topic):'정답 '+x.correct+'번')+'</summary>'+readPreview(m,x)+explanation(x,s.answers[i],true)+'<button class="secondary" data-do="open" data-i="'+i+'">이 문제로 이동</button></details>').join(''));
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(!b||b.disabled)return;
 const op=b.dataset.do,i=Number(b.dataset.i);
 if(readingActions(op,b))return;
 if(fullPaper()&&examAction(op,i,b))return;
 if(op==='notes')return notebook(true);
 if(op==='backBook')return notebook();
 if(op==='todo'||op==='mastered'){solvedFilter=op==='mastered';return notebook()}
 if(op==='inspect')return inspectNote(i);
 if(op==='drillOne')return begin([visibleIds[i]]);
 if(op==='drillAll')return begin(visibleIds);
 if(op==='finishDrill')return exitDrill();
 if(op==='wrong'&&inDrill())return begin(wrong.map(i=>s.queue[i]));
 if(op==='photo'||op==='past')return change(op==='photo'?'photo':db.last);
 if(op==='choose'&&!got){pick=Number(b.dataset.n);document.querySelectorAll('.choice').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.n)===pick));document.querySelector('[data-do=grade]').disabled=false;return}
 if(op==='grade'&&pick&&!got){
 const [source,item]=sourceIndex();graded(source,item,pick);s.answers[s.at]=pick;pick=0;paint();
 const ans=document.querySelector('#quiz .answer');if(ans.getBoundingClientRect().bottom>innerHeight-24)window.scrollBy(0,Math.max(0,ans.getBoundingClientRect().top-innerHeight*.33));return}
 if(op==='next'){
 if(idx+1<order.length)return move(order[idx+1]);
 const skip=order.find(j=>!s.answers[j]&&j!==s.at);
 if(skip!==undefined)return move(skip);
 return show(done===order.length?'풀이 결과':'문제 목록',panel());
 }
 if(op==='prev'&&idx)return move(order[idx-1]);
 if(op==='retry'){delete s.answers[s.at];return move(s.at)}
 if(op==='flag'){const [source,item]=sourceIndex();s.flags[s.at]=!s.flags[s.at];db.sessions[source].flags[item]=s.flags[s.at];b.setAttribute('aria-pressed',!!s.flags[s.at]);read();remember();stats();return}
 if(op==='open'){s.subset=null;return move(i)}
 if(op==='jump')return move(i);
 if(op==='all'){s.subset=null;return move(s.at)}
 if(op==='wrong'&&wrong.length)return subset(wrong,'오답 복습');
 if(op==='marked'&&marks.length)return subset(marks,'북마크 복습');
 if(op==='map')return show('문제 목록',panel());
 if(op==='reset')return show('처음부터 풀까요?','<p>현재 '+(photo?'선별 복습 12문항':titleFor(m)+' 40문항')+'의 풀이 기록을 지웁니다. 북마크와 다른 세트의 기록은 유지됩니다.</p><div class="actions"><button class="secondary" data-do="close">취소</button><button class="primary" data-do="clear">처음부터 풀기</button></div>');
 if(op==='clear'){s.subset=null;s.answers={};return move(0)}
 if(op==='library')return review();


 if(op==='close')modal.close();
});
document.addEventListener('change',e=>{if(e.target.id==='month')change(e.target.value)});
modal.addEventListener('click',e=>{if(e.target===modal&&e.target.getBoundingClientRect().top>e.clientY)modal.close()});
paint();
