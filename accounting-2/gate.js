// GitHub Pages의 정적 파일을 이 브라우저에서만 해독한다. 입력값은 요청에 포함하지 않는다.
(()=>{
'use strict';
const el=id=>document.getElementById(id),enc=new TextEncoder(),dec=new TextDecoder();
const pin=el('code'),remember=el('remember'),submit=el('go'),note=el('note');
const loaded={},pending={},saltBytes=16,ivBytes=12,dbName='personal-quiz-1214';
let busy=false,master;
const readKey=async(operation,cryptoKey)=>{
 return new Promise((resolve,reject)=>{
   let req=indexedDB.open(dbName,1);
   req.onupgradeneeded=()=>req.result.createObjectStore('access');
   req.onerror=()=>reject(req.error);
   req.onsuccess=()=>{
     let db=req.result;
     try{
      let txn=db.transaction('access',operation==='read'?'readonly':'readwrite');
      const s=txn.objectStore('access'),a=operation==='read'?s.get('key'):operation==='erase'?s.delete('key'):s.put(cryptoKey,'key');
      txn.oncomplete=()=>{db.close();resolve(a.result)};
      txn.onabort=txn.onerror=()=>{db.close();reject(txn.error)};
     }catch(err){db.close();reject(err)}
   };
 });
};
async function getBytes(name){
 let r=await fetch('./'+name+'.bin');
 if(!r.ok)throw new Error('network');
 const bytes=new Uint8Array(await r.arrayBuffer());
 if(bytes.length<60)throw new Error('network');
 return bytes;
}
async function derive(code,salt){
 const material=await crypto.subtle.importKey('raw',enc.encode(code),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['decrypt']);
}
async function unpack(name,bytes,key){
 const iv=bytes.slice(saltBytes,saltBytes+ivBytes);
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:enc.encode(name)},key,bytes.slice(saltBytes+ivBytes));
 const view=new Uint8Array(plain);
 const offset=new DataView(plain).getUint32(0);
 const table=JSON.parse(dec.decode(view.subarray(4,4+offset)));
 let start=4+offset,result={};
 for(const [file,len] of table){
   const b=view.subarray(start,start+len);start+=len;
   if(file.endsWith('.html')){result[file]=dec.decode(b);continue}
   const type=({'webp':'image/webp',pdf:'application/pdf',json:'application/json',js:'text/javascript',css:'text/css'})[file.split('.').pop()];
   result[file]=URL.createObjectURL(new Blob([b],{type}));
 }
 return result;
}
async function prepare(m){
 if(m==='photo'||loaded[m])return;
 if(!/^(01|03|05|06|07|09)$/.test(m))throw new Error('month');
 if(!pending[m]){
  pending[m]=(async()=>{
   try{const name='set'+m;loaded[m]=await unpack(name,await getBytes(name),master)}
   finally{delete pending[m]}
  })()
 }
 return pending[m];
}
function busyUI(state){busy=state;submit.disabled=state;pin.disabled=state;submit.textContent=state?'여는 중…':'연습장 열기'}
function attach(tag,attributes){
 return new Promise((resolve,reject)=>{
 const node=document.createElement(tag);Object.assign(node,attributes);
 node.onload=resolve;node.onerror=reject;document.head.append(node);
 });
}
async function launch(code,cache){
 if(busy)return;busyUI(true);note.textContent='';
 if(!window.crypto?.subtle){note.textContent='Safari 또는 Chrome에서 HTTPS 주소로 열어 주세요.';busyUI(false);return}
 try{
 const buf=await getBytes('study');
 master=cache||await derive(code,buf.slice(0,saltBytes));
 const start=await unpack('study',buf,master);
 let resume;
 try{resume=JSON.parse(localStorage.getItem('personal-sam-v1'))?.current}catch{}
 if(resume&&/^(01|03|05|06|07|09)$/.test(resume))await prepare(resume);
 let warn=false;
 if(!cache&&remember.checked){try{await readKey('save',master)}catch{warn=true}}
 await attach('link',{rel:'stylesheet',href:start['style.css']});
 pin.value='';
 document.body.className='';
 document.body.innerHTML=start['index.html'];
 window.quizResource=(m,path)=>loaded[m][path];
 window.isReady=m=>m==='photo'||!!loaded[m];
 window.loadQuizMonth=async m=>{
  const d=el('paperLoad');d.innerHTML='<div>시험지를 여는 중입니다.</div>';d.showModal();
  try{await prepare(m);d.close();return true}
  catch{d.innerHTML='<div>기출 자료를 불러오지 못했습니다. 연결을 확인하고 다시 시도해 주세요.</div><button type="button" class="secondary">닫기</button>';d.querySelector('button').onclick=()=>d.close();return false}
 };
 el('paperLoad').addEventListener('cancel',e=>e.preventDefault());
 el('studyLock').addEventListener('click',async()=>{
  try{await readKey('erase')}catch{if(!confirm('저장된 잠금 해제 정보를 지우지 못했습니다. 다시 잠그려면 사이트 데이터를 삭제해야 할 수 있습니다. 화면을 닫을까요?'))return}
  location.reload();
 });
 await attach('script',{src:start['app.js']});
 if(warn)el('saved').textContent='이 기기에서 잠금 해제 상태를 유지할 수 없습니다. 다음에 코드를 다시 입력해 주세요.';
 }catch(error){
 if(!el('gate')){document.body.innerHTML='<p>화면을 열지 못했습니다. 새로고침해 주세요.</p>';return}
 if(cache&&error.name==='OperationError')await readKey('erase').catch(()=>{});
 note.textContent=(error.name==='OperationError'&&!cache)?'코드가 일치하지 않습니다. 다시 확인해 주세요.':'자료를 열 수 없습니다. 연결을 확인하고 다시 시도해 주세요.';
 busyUI(false);if(!cache){pin.focus();pin.select()}
 }
}
el('show').onclick=()=>{
 const active=pin.type==='password';pin.type=active?'text':'password';
 el('show').textContent=active?'숨기기':'보기';el('show').setAttribute('aria-pressed',String(active))
};
el('enter').onsubmit=e=>{
 e.preventDefault();const code=pin.value.toUpperCase().replace(/[\s\-–—]/g,'');
 if(!/^[A-Z2-9]{20}$/.test(code)){note.textContent='영문과 숫자 20자리를 모두 입력해 주세요.';pin.focus();return}
 launch(code);
};
readKey('read').then(key=>{if(key&&!busy)launch(null,key)}).catch(()=>{});
})();
