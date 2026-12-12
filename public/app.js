const $=s=>document.querySelector(s),L=localStorage;
const LOGO='<svg class="logo" viewBox="0 0 310 90" role="img" aria-label="ChatWave"><g class="lb" transform="translate(4 6)"><path d="M12 0h56a12 12 0 0 1 12 12v34a12 12 0 0 1-12 12H44L24 76V58H12A12 12 0 0 1 0 46V12A12 12 0 0 1 12 0z" fill="url(#lg1)"/><path d="M13 29c7-14 14-14 20 0s13 14 20 0 10-10 14-4" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></g><text class="lt" x="96" y="58">ChatWave</text></svg>';
document.querySelectorAll('.lg').forEach(e=>e.innerHTML=LOGO);
const BG={
 sunset:'linear-gradient(160deg,#3a0f5c,#ff4f8b 60%,#ffb347)',
 ocean:'linear-gradient(160deg,#032b4f,#0f7ea8 60%,#5be0d0)',
 candy:'linear-gradient(160deg,#ff8fcf,#b794ff 55%,#7fdcff)',
 forest:'linear-gradient(160deg,#052e22,#1f8a5b 60%,#c5e86c)',
 night:'radial-gradient(circle at 20% 15%,#2b2a6b,#0a0a1f 70%)',
 lava:'linear-gradient(160deg,#2a0a0a,#e63946 60%,#ffb703)',
 lavender:'linear-gradient(160deg,#4b2a85,#9b7ef0 60%,#f2b8ff)',
 mint:'linear-gradient(160deg,#0e6b6b,#5ee6b8 60%,#fff3a8)'
};
let PROF={},servers=[],openS={},gmode='g',ws,me,friends=[],groups=[],cur=null,unread={},tries=0;
let LOCK={},MSG={},EPH={},RCPT={},TYP={},CH=null,lastOther=0,typLast=0,aiWait=0,ephOn=false;const readSent={},QUICK=['❤️','😂','👍','😮','😢','🔥','👏','🎉'];
const tx=o=>ws&&ws.readyState===1&&ws.send(JSON.stringify(o));
const toast=t=>{const e=$('#err');e.textContent=t;clearTimeout(toast.i);toast.i=setTimeout(()=>e.textContent='',4000)};
const h=(t,a={},...c)=>{const e=document.createElement(t);Object.assign(e,a);e.append(...c);return e};
const isG=c=>!!c&&(c[0]==='#'||c[0]==='@');
const hue=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))%360,7);
const SK=['#ffdcb5','#f1c27d','#d9a066','#b57b4f','#8d5524','#5c3a1e'],HC=['#2b1b12','#6b4423','#c8902b','#e8d28b','#c0392b','#7b4fe0','#2d9cdb','#f2f2f2'],TC=['#ff4f8b','#2d9cdb','#27ae60','#f2c94c','#9b51e0','#e63946','#222','#fff'];
function avSvg(a){a=a||{};const sk=SK[a.sk|0]||SK[0],hc=HC[a.hc|0]||HC[0],tc=TC[a.top|0]||TC[0],hr=a.hair|0,e=a.eyes|0,m=a.mouth|0,x=a.acc|0;
 const short='<path d="M27 40Q25 16 50 15Q75 16 73 40Q62 28 50 30Q38 28 27 40Z" fill="'+hc+'"/>';
 let t='<svg viewBox="0 0 100 100">';
 if(hr===2)t+='<path d="M24 50Q22 20 50 18Q78 20 76 50L80 88L20 88Z" fill="'+hc+'"/>';
 t+='<path d="M14 100Q16 72 50 70Q84 72 86 100Z" fill="'+tc+'"/><rect x="43" y="58" width="14" height="16" rx="5" fill="'+sk+'"/><ellipse cx="50" cy="42" rx="23" ry="26" fill="'+sk+'"/>';
 if(hr===1||hr===2||hr===5)t+=short;
 if(hr===3)t+='<g fill="'+hc+'"><circle cx="30" cy="30" r="11"/><circle cx="43" cy="21" r="11"/><circle cx="57" cy="21" r="11"/><circle cx="70" cy="30" r="11"/></g>';
 if(hr===4)t+='<path d="M44 20Q50 0 56 20L54 32L46 32Z" fill="'+hc+'"/>';
 if(hr===5)t+='<circle cx="50" cy="11" r="9" fill="'+hc+'"/>';
 const E='#222';
 t+=e===0?'<circle cx="41" cy="44" r="3" fill="'+E+'"/><circle cx="59" cy="44" r="3" fill="'+E+'"/>':
 e===1?'<path d="M37 46Q41 40 45 46M55 46Q59 40 63 46" stroke="'+E+'" stroke-width="2.5" fill="none" stroke-linecap="round"/>':
 e===2?'<ellipse cx="41" cy="44" rx="5" ry="6" fill="#fff"/><ellipse cx="59" cy="44" rx="5" ry="6" fill="#fff"/><circle cx="41" cy="45" r="2.5" fill="'+E+'"/><circle cx="59" cy="45" r="2.5" fill="'+E+'"/>':
 '<circle cx="41" cy="44" r="3" fill="'+E+'"/><path d="M55 45Q59 40 63 45" stroke="'+E+'" stroke-width="2.5" fill="none" stroke-linecap="round"/>';
 t+=m===0?'<path d="M40 54Q50 63 60 54" stroke="#7a2230" stroke-width="2.5" fill="none" stroke-linecap="round"/>':
 m===1?'<path d="M38 53Q50 69 62 53Z" fill="#7a2230"/>':
 m===2?'<path d="M42 56H58" stroke="#7a2230" stroke-width="2.5" stroke-linecap="round"/>':
 '<ellipse cx="50" cy="57" rx="6" ry="5" fill="#7a2230"/>';
 if(x===1)t+='<g fill="none" stroke="#222" stroke-width="2"><circle cx="41" cy="44" r="7"/><circle cx="59" cy="44" r="7"/><path d="M48 44h4"/></g>';
 if(x===2)t+='<path d="M26 32Q50 6 74 32Z" fill="#e63946"/><rect x="24" y="30" width="52" height="5" rx="2.5" fill="#b02a37"/>';
 if(x===3)t+='<path d="M50 2Q62 16 55 25Q59 23 61 19Q72 32 59 35Q50 39 41 35Q30 27 45 14Q45 20 50 22Q55 13 50 2Z" fill="#ff3b30"/>';
 return t+'</svg>'}
function av(n,g){const a=document.createElement('span');a.className='av';const p=!g&&PROF[n];
 if(!g&&n==='Flamme Rouge'){a.textContent='🔥';a.style.background='linear-gradient(135deg,#ff3b30,#ff9500)'}
 else if(p&&p.a){a.innerHTML=avSvg(p.a);a.style.background=BG[p.a.bg]||BG.sunset;a.classList.add('pic')}
 else{a.textContent=[...n][0].toUpperCase();a.style.background='linear-gradient(135deg,hsl('+hue(n)+' 90% 58%),hsl('+(hue(n)+45)%360+' 90% 52%))'}
 return a}
const avFor=c=>c==='!ai'?av('Flamme Rouge'):isG(c)?av(title(c),true):av(c);
const has=L.n&&L.t;
$('#auth').style.display=has?'none':'grid';
$('#boot').style.display=has?'grid':'none';
if(has)setTimeout(()=>{$('#bt').textContent='Le serveur se réveille… ça peut prendre environ une minute.'},4000);
function connect(){
 ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host);
 ws.onopen=()=>{tries=0;if(L.n&&L.t)tx({t:'resume',name:L.n,token:L.t})};
 ws.onclose=()=>setTimeout(connect,Math.min(5000,1000*++tries));
 ws.onmessage=e=>on(JSON.parse(e.data));
}
function on(m){
 if(m.t==='err'){aiClear();return toast(m.msg)}
 if(m.t==='rec'){showRec(m);return}
 if(m.t==='typing'){typIn(m.conv,m.from);return}
 if(m.t==='rcpt'){if(m.conv===cur){RCPT[m.from]=m.ts;ticks()}return}
 if(m.t==='rx'){if(m.conv===cur)rxRender(m.id,m.rx);return}
 if(m.t==='del'){if(m.conv===cur)ephGone(m.id);return}
 if(m.t==='eph'){if(m.conv===cur)ephStart(m.id,m.left);return}
 if(m.t==='pres'){const f=friends.find(x=>x.name===m.name);if(f){const was=f.on;if(m.on===null){delete f.on;delete f.seen}else{f.on=m.on;f.seen=m.seen}if(was!==f.on)list();updatePst()}return}
 if(m.t==='chal'){CH={g:m.g,id:m.id,kind:m.kind,q:m.q,by:m.by,end:Date.now()+m.left};tx({t:'cjoin',g:m.g.slice(1),id:m.id});$('#cdf').textContent='';$('#cda').value='';if(m.g!==cur)toast('🎮 '+m.by+' lance un défi dans '+title(m.g)+' !');list();chUpdate();return}
 if(m.t==='cend'){if(CH&&CH.id===m.id){CH=null;list();chUpdate()}if(m.winner===me.name)toast(m.counted?'🏆 Bravo, tu gagnes +1 ⭐ !':'🏆 Bien joué ! (non comptabilisé)');return}
 if(m.t==='cfb'){if(CH&&CH.id===m.id)$('#cdf').textContent=m.msg;return}
 if(m.t==='unlock'){setTimeout(()=>toast('🎉 Débloqué : '+m.items.map(([k,i])=>itemName(k,i)).join(', ')),700);return}
 if(m.t==='vroom'){if(m.room!==room)return;m.users.forEach(async u=>{const o=vpeer(u);const f=await o.p.createOffer();await o.p.setLocalDescription(f);vsig(u,'offer',f)});vui();return}
 if(m.t==='vsig')return vsigIn(m);
 if(m.t==='vleft'){if(m.room===room)vdrop(m.from);return}
 if(m.t==='vocc'){if(m.users.length)occ[m.room]=m.users;else delete occ[m.room];if(gp&&gp.room===m.room&&!m.users.length){gp=null;stopRing();$('#inc').style.display='none'}list();vui();return}
 if(m.t==='vring'){if(room||pc||pend||gp)return;gp={room:m.room};$('#ia').replaceChildren(av(m.from));$('#it').textContent=m.from+' lance un appel dans '+m.label;$('#inc').style.display='grid';ring();return}
 if(m.t==='ok')return toast(m.msg||'✓');
 if(m.t==='users'){const l=$('#ql');l.replaceChildren();if(!m.list.length)l.textContent='Personne d’autre à ajouter pour le moment.';m.list.forEach(x=>{const r=h('div',{style:'display:flex;align-items:center;gap:10px;margin:6px 0'},av(x.name),h('span',{textContent:(x.on?'🟢 ':'⚪ ')+x.name,style:'flex:1;text-align:left'}),h('button',{textContent:'Ajouter',onclick:()=>{tx({t:'add',q:x.name});r.remove()}}));l.append(r)});return}
 if(m.t==='sig')return sigIn(m);
 if(m.t==='logout'){L.removeItem('n');L.removeItem('t');location.reload();return}
 if(m.t==='state'){if(m.ice)ice=m.ice;L.n=m.me.name;if(m.token)L.t=m.token;me=m.me;LOCK=m.lock||LOCK;friends=m.friends;groups=m.groups||[];PROF=m.profs||{};servers=m.servers||[];occ=m.occ||{};$('#auth').style.display='none';$('#boot').style.display='none';$('#me').replaceChildren(av(me.name),' '+me.name);$('#ser').textContent=me.serial;list();updatePst();if(!me.hasRec&&!window.nagged){window.nagged=1;setTimeout(()=>toast('🔑 Crée ton code de secours pour ne jamais perdre ton compte (⚙️ Compte)'),1500)}if(cur&&((cur[0]==='#'&&!groups.some(g=>'#'+g.id===cur))||(cur[0]==='@'&&!chanOf(cur))))$('#back').click();else if(cur){$('#who').textContent=title(cur);$('#av').replaceChildren(avFor(cur));hist()}if($('#si').style.display==='grid')sInfo();return}
 if(m.t==='snew'){openS[m.id]=1;return openChat('@'+m.id+'/'+m.c)}
 if(m.t==='aimsg'){aiClear();if(cur==='!ai')bubble({from:'Flamme Rouge',text:m.text});else{unread['!ai']=(unread['!ai']||0)+1;list()}if(vmOn)speak(m.text);return}
 if(m.t==='bg')return applyBg(m.conv,m.bg);
 if(m.t==='gnew')return openChat('#'+m.id);
 if(m.t==='history'&&m.with===cur){applyBg(m.with,m.bg);resetMsgs();RCPT=m.rcpt||{};m.msgs.forEach(bubble);ticks();markRead();return}
 if(m.t==='msg'){const o='#@'.includes(m.to[0])?m.to:(m.from===me.name?m.to:m.from);if(o===cur){typOut(o,m.from);bubble(m);ticks();markRead()}else{if(m.from!==me.name)unread[o]=(unread[o]||0)+1;list()}}
}
function bubble(m){
 const mine=m.from===me.name&&!m.sys,d=document.createElement('div');
 d.className='b'+(mine?' mine':'')+(m.sys?' sys':'')+(m.eph?' eph':'');
 if(m.id){d.dataset.id=m.id;d.dataset.ts=m.ts||0;MSG[m.id]={m,d}}
 if(isG(cur)&&!mine&&!m.sys){const n=document.createElement('small');n.textContent=m.from;n.style.cssText='display:block;font-weight:700;margin-bottom:2px;color:hsl('+hue(m.from)+' 90% 78%)';d.append(n)}
 const body=document.createElement('span');
 String(m.text).split(/(https?:\/\/\S+)/).forEach(x=>{if(/^https?:\/\//.test(x)){const a=document.createElement('a');a.href=x;a.target='_blank';a.rel='noopener';a.textContent=x;a.style.color='#ffe08a';body.append(a)}else body.append(document.createTextNode(x))});
 d.append(body);
 if(m.eph){const e=document.createElement('small');e.className='ep';e.textContent='👻 Disparaît après lecture';d.append(e)}
 const rx=document.createElement('div');rx.className='rx';d.append(rx);
 if(m.id&&!m.sys&&cur!=='!ai'){d.onclick=ev=>{if(ev.target.closest('a,.chip')||String(getSelection()))return;msgMenu(m.id)};d.oncontextmenu=ev=>{ev.preventDefault();msgMenu(m.id)}}
 const c=$('#msgs');c.append(d);c.scrollTop=c.scrollHeight;
 if(!mine&&!m.sys&&m.ts>lastOther)lastOther=m.ts;
 if(m.rx)rxRender(m.id,m.rx);
 if(m.eph&&m.left!=null)ephStart(m.id,m.left)}
function chanOf(c){const[s,k]=c.slice(1).split('/'),sv=servers.find(x=>x.id===s),ch=sv&&sv.channels.find(y=>y.id===k);return ch?{sv,ch}:null}
function title(c){if(c==='!ai')return'Flamme Rouge';if(c&&c[0]==='@'){const o=chanOf(c);return o?'# '+o.ch.name+' · '+o.sv.name:'Salon'}if(c&&c[0]==='#'){const g=groups.find(x=>'#'+x.id===c);return g?g.name:'Groupe'}return c}
const hist=()=>{if(cur[0]==='#')tx({t:'ghistory',g:cur.slice(1)});else if(cur[0]==='@'){const[s,c]=cur.slice(1).split('/');tx({t:'shistory',s,c})}else tx({t:'history',with:cur})};
function list(){
 const f=$('#fl');f.innerHTML='';
 const row=(k,name,o={})=>{const b=h('button',{className:'fr'+(k===cur?' on':'')+(o.sub?' sub':'')});if(!o.sub)b.append(av(name,o.g));const s=h('span',{className:'n'});s.textContent=name+(o.mood?' '+o.mood:'')+(o.hot?' 🎮':'');if(o.online===true)s.append(h('i',{className:'on'}));b.append(s);if(unread[k]){const u=document.createElement('b');u.className='u';u.textContent=unread[k];b.append(u)}b.onclick=o.on||(()=>openChat(k));f.append(b)};
 const lab=t=>f.append(h('p',{className:'dim',textContent:t}));
 row('!ai','Flamme Rouge');
 friends.forEach(x=>row(x.name,x.name,{mood:(PROF[x.name]||{}).mood,online:x.on}));
 if(groups.length){lab('Groupes');groups.forEach(g=>row('#'+g.id,g.name,{g:1,hot:!!CH&&CH.g==='#'+g.id}))}
 if(servers.length){lab('Serveurs');servers.forEach(sv=>{row('S'+sv.id,sv.name,{g:1,on:()=>{openS[sv.id]=!openS[sv.id];list()}});if(openS[sv.id])sv.channels.forEach(c=>{if(c.type==='voice'){const r='v:'+sv.id+'/'+c.id,n=occ[r]||[];row(r,'🔊 '+c.name+(n.length?' ('+n.length+')':''),{sub:1,on:()=>joinRoom(r)});n.forEach(x=>f.append(h('p',{className:'dim',textContent:'• '+x,style:'margin:0 0 0 44px;font-size:13px'})))}else row('@'+sv.id+'/'+c.id,'# '+c.name,{sub:1})})})}
 $('#none').hidden=friends.length>0||groups.length>0||servers.length>0;
}
const idb=()=>new Promise((r,j)=>{const q=indexedDB.open('cw',2);q.onupgradeneeded=()=>{const d=q.result;['bg','snd'].forEach(s=>d.objectStoreNames.contains(s)||d.createObjectStore(s))};q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const dbg=async(m,k,v)=>{const d=await idb();return new Promise((r,j)=>{const s=d.transaction('bg',m==='get'?'readonly':'readwrite').objectStore('bg'),q=m==='get'?s.get(k):m==='put'?s.put(v,k):s.delete(k);q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)})};
let bgUrl;
async function theme(){
 const n=cur,k=L['bg_'+n]||'sunset',c=$('#chat'),v=$('#bgv');
 [...$('#pal').children].forEach(b=>b.classList.toggle('sel',b.dataset.k===k));
 let blob=null;if(k==='custom'){try{blob=await dbg('get',n)}catch{}}
 if(n!==cur)return;
 if(bgUrl){URL.revokeObjectURL(bgUrl);bgUrl=null}
 v.pause();v.removeAttribute('src');v.hidden=true;
 if(blob){bgUrl=URL.createObjectURL(blob);
  if(blob.type.startsWith('video')){v.src=bgUrl;v.hidden=false;v.play().catch(()=>{});c.style.background='#000'}
  else c.style.background='center/cover url('+bgUrl+')';
 }else c.style.background=BG[BG[k]?k:'sunset'];
}
const sendBg=(n,o)=>n[0]==='@'||n==='!ai'?0:tx(n[0]==='#'?{t:'bgset',g:n.slice(1),...o}:{t:'bgset',to:n,...o});
async function applyBg(conv,bg){
 if(!bg||(+L['bgts_'+conv]||0)>=bg.ts)return;L['bgts_'+conv]=bg.ts;
 if(bg.k==='img'&&bg.img){try{await dbg('put',conv,await(await fetch(bg.img)).blob());L['bg_'+conv]='custom'}catch{return}}
 else{L['bg_'+conv]=bg.k;dbg('del',conv).catch(()=>{})}
 if(conv===cur)theme();
}
async function pickBg(f){
 if(!f||!cur)return;const n=cur;let b=f,sync=null;
 if(f.type.startsWith('video')){if(f.size>25e6)return toast('Vidéo trop lourde (25 Mo max) : choisis un clip court.');L['bgts_'+n]=Date.now();toast('Les vidéos de fond ne sont visibles que chez toi.')}
 else if(f.type.startsWith('image')){try{const im=await createImageBitmap(f),c=document.createElement('canvas');let sc=Math.min(1,1000/Math.max(im.width,im.height)),url;for(let i=0;i<4;i++){c.width=im.width*sc;c.height=im.height*sc;c.getContext('2d').drawImage(im,0,0,c.width,c.height);url=c.toDataURL('image/jpeg',.7);if(url.length<440000)break;sc*=.7}b=await(await fetch(url)).blob();sync=url}catch{return toast('Image illisible')}}
 else return toast('Choisis une photo ou une vidéo');
 try{await dbg('put',n,b)}catch{return toast('Stockage impossible')}
 L['bg_'+n]='custom';if(sync)sendBg(n,{k:'img',img:sync});if(cur===n)theme();
}
Object.keys(BG).forEach(k=>{const b=document.createElement('button');b.className='sw';b.dataset.k=k;b.title=k;b.style.background=BG[k];b.onclick=()=>{L['bg_'+cur]=k;dbg('del',cur).catch(()=>{});sendBg(cur,{k});theme()};$('#pal').append(b)});
{const b=document.createElement('button'),f=document.createElement('input');f.type='file';f.accept='image/*,video/*';f.hidden=true;f.onchange=()=>{pickBg(f.files[0]);f.value=''};
 b.className='sw alt';b.dataset.k='custom';b.title='Ma photo / vidéo';b.textContent='📷';b.onclick=()=>f.click();$('#pal').append(b,f)}
$('#pb').onclick=()=>{$('#pal').hidden=!$('#pal').hidden};
function openChat(n){cur=n;unread[n]=0;const g=isG(n),ai=n==='!ai';document.body.classList.add('chat');$('#who').textContent=title(n);$('#av').replaceChildren(avFor(n));$('#ca').style.display=n[0]==='@'?'none':'';$('#cv').style.display=(g||ai)?'none':'';$('#gd').style.display=ai?'none':'';$('#gb').style.display=g?'':'none';resetMsgs();ephOn=false;ephUi();$('#pal').hidden=true;$('#chat').hidden=false;$('#empty').hidden=true;theme();list();hist();typShow();updatePst();chUpdate()}
$('#back').onclick=()=>{cur=null;document.body.classList.remove('chat');$('#chat').hidden=true;$('#empty').hidden=false;list()};
$('#af').onsubmit=e=>{e.preventDefault();tx({t:'login',name:$('#n').value,pw:$('#p').value})};
$('#reg').onclick=()=>tx({t:'register',name:$('#n').value,pw:$('#p').value});
$('#addf').onsubmit=e=>{e.preventDefault();if($('#q').value.trim())tx({t:'add',q:$('#q').value});$('#q').value=''};
$('#sf').onsubmit=e=>{e.preventDefault();const text=$('#t').value.trim();if(!text||!cur)return;sendMsg(text);$('#t').value=''};

function sendMsg(text){
 if(cur==='!ai'){bubble({from:me.name,text});tx({t:'ai',text});aiWaitOn();return}
 const e=ephOn&&cur[0]!=='@'?{eph:1}:{};typLast=0;
 if(cur[0]==='#')tx({t:'gsend',g:cur.slice(1),text,...e});
 else if(cur[0]==='@'){const[s,c]=cur.slice(1).split('/');tx({t:'ssend',s,c,text})}
 else tx({t:'send',to:cur,text,...e})}

/* ---------- Profil ---------- */
const OPT=[['sk','Peau',6],['hair','Coiffure',6],['hc','Couleur des cheveux',8],['eyes','Yeux',4],['mouth','Bouche',4],['top','Haut',8],['acc','Accessoire',4]];
let ed=null;
let P3=null;
function pfDraw(){$('#pfa').style.background=BG[ed.bg]||BG.sunset;if(P3)P3.setCfg(ed);else $('#pfa').innerHTML=avSvg(ed)}
function pf3(){
 if(P3){P3.dispose();P3=null}
 const a=$('#pfa'),on=!!(window.Avatar3D&&Avatar3D.ok());a.classList.toggle('p3',on);a.innerHTML='';
 $('#pfem').style.display=$('#pfh').style.display=on?'block':'none';
 if(on){try{P3=Avatar3D.create({el:a,cfg:ed});P3.start();setTimeout(()=>P3&&P3.emote('wave'),500)}catch{P3=null;a.classList.remove('p3');$('#pfem').style.display=$('#pfh').style.display='none'}}}
[['👋','wave'],['💃','dance'],['😂','laugh'],['🌀','spin']].forEach(([i,n])=>$('#pfem').append(h('button',{className:'alt',textContent:i,onclick:()=>P3&&P3.emote(n)})));
function pfRow(k,l,n,keys){
 const lab=h('span',{style:'flex:1;text-align:center'});
 const upd=()=>{const v=ed[k],nm=k==='bg'?NM.bg[v]:(NM[k]||[])[v],need=lk(k,v);lab.textContent=l+(nm?' : '+nm:'')+(need>(me.wins|0)?' 🔒 '+need+' ⭐':'')};
 const step=d=>()=>{if(keys){const i=keys.indexOf(ed[k]);ed[k]=keys[(i+d+keys.length)%keys.length]}else ed[k]=(ed[k]+d+n)%n;pfDraw();upd()};
 upd();
 return h('div',{style:'display:flex;align-items:center;gap:8px;margin:4px 0'},h('button',{className:'alt',textContent:'‹',onclick:step(-1)}),lab,h('button',{className:'alt',textContent:'›',onclick:step(1)}))}
function pfShow(name){
 const mine=name===me.name,p=PROF[name]||{};
 ed=Object.assign({sk:0,hair:1,hc:0,eyes:0,mouth:0,top:0,acc:0,bg:'sunset'},p.a||{});
 {const w=mine?(me.wins|0):(p.w|0);$('#pfn').textContent=name+(p.mood?' '+p.mood:'')+(w?' ⭐'+w:'');$('#pfw').textContent=winsTxt()}$('#pfb').textContent=p.bio||'';$('#pfe').style.display=mine?'block':'none';$('#pf').style.display='grid';pf3();pfDraw();
 if(mine){const r=$('#pfo');r.innerHTML='';OPT.forEach(([k,l,n])=>r.append(pfRow(k,l,n)));r.append(pfRow('bg','Fond du personnage',0,Object.keys(BG)));$('#pfbio').value=p.bio||'';$('#pfmood').value=p.mood||''}
 $('#pf').style.display='grid'}
$('#pfb2').onclick=()=>pfShow(me.name);
$('#pfx').onclick=()=>{$('#pf').style.display='none';if(P3){P3.dispose();P3=null}};
$('#pfs').onclick=()=>{if(OPT.some(([k])=>lk(k,ed[k])>(me.wins|0))||lk('bg',ed.bg)>(me.wins|0))return toast('🔒 Un objet est encore verrouillé : gagne des défis de groupe pour le débloquer !');tx({t:'profile',p:{a:ed,bio:$('#pfbio').value,mood:$('#pfmood').value}});$('#pfx').onclick()};
$('#av').onclick=()=>{if(cur&&!isG(cur)&&cur!=='!ai')pfShow(cur)};

/* ---------- Serveurs ---------- */
const PERMS_L=[['write','Écrire'],['invite','Inviter'],['channels','Gérer les salons'],['roles','Gérer les rôles'],['kick','Exclure']];
function sInfo(){
 const o=chanOf(cur);if(!o)return;const sv=o.sv,P=n=>sv.perms.includes(n),b=$('#sib');b.innerHTML='';
 const T=t=>b.append(h('b',{textContent:t,style:'display:block;margin:12px 0 4px'}));
 b.append(h('b',{textContent:sv.name,style:'font-size:18px'}));T('Membres');
 sv.members.forEach(mb=>{const r=sv.roles.find(x=>x.id===mb.role)||{},own=mb.name===sv.owner,d=h('div',{style:'display:flex;gap:6px;align-items:center;margin:4px 0'});
  d.append(h('span',{textContent:mb.name,style:'flex:1;color:'+(r.color||'inherit')}));
  if(P('roles')&&!own){const sel=h('select',{style:'width:auto'});sv.roles.filter(x=>x.id!=='owner').forEach(x=>sel.add(new Option(x.name,x.id,false,x.id===mb.role)));sel.onchange=()=>tx({t:'sassign',s:sv.id,name:mb.name,r:sel.value});d.append(sel)}
  else d.append(h('span',{className:'dim',textContent:r.name||''}));
  if(P('kick')&&!own&&mb.name!==me.name)d.append(h('button',{className:'alt',textContent:'✕',onclick:()=>tx({t:'skick',s:sv.id,name:mb.name})}));
  b.append(d)});
 if(P('invite')){const cand=friends.filter(f=>!sv.members.some(x=>x.name===f.name));if(cand.length){T('Inviter un ami');const sel=h('select');cand.forEach(f=>sel.add(new Option(f.name,f.name)));b.append(sel,h('button',{textContent:'Inviter',onclick:()=>tx({t:'sadd',s:sv.id,name:sel.value})}))}}
 T('Salons');sv.channels.forEach(c=>{const d=h('div',{style:'display:flex;margin:3px 0'},h('span',{textContent:(c.type==='voice'?'🔊 ':'# ')+c.name,style:'flex:1'}));if(P('channels')&&sv.channels.length>1)d.append(h('button',{className:'alt',textContent:'✕',onclick:()=>tx({t:'schan',s:sv.id,op:'del',c:c.id})}));b.append(d)});
 if(P('channels')){const i=h('input',{placeholder:'Nouveau salon',maxLength:24});b.append(i,h('button',{textContent:'Ajouter le salon',onclick:()=>{if(i.value.trim())tx({t:'schan',s:sv.id,op:'add',name:i.value})}}),h('button',{className:'alt',textContent:'Ajouter un salon vocal',onclick:()=>{if(i.value.trim())tx({t:'schan',s:sv.id,op:'add',kind:'voice',name:i.value})}}))}
 if(P('roles')){T('Rôles');sv.roles.forEach(r=>{const d=h('div',{style:'display:flex;margin:3px 0'},h('span',{textContent:r.name+' : '+(r.perms.join(', ')||'aucun droit'),style:'flex:1;color:'+r.color}));if(!['owner','member'].includes(r.id))d.append(h('button',{className:'alt',textContent:'✕',onclick:()=>tx({t:'srole',s:sv.id,op:'del',r:r.id})}));b.append(d)});
  const n=h('input',{placeholder:'Nom du rôle',maxLength:20}),c=h('input',{type:'color',value:'#ff4f8b',style:'height:40px'}),pw=h('div');
  PERMS_L.forEach(([k,l])=>pw.append(h('label',{style:'display:flex;gap:8px;align-items:center;padding:3px 0'},h('input',{type:'checkbox',value:k,style:'width:auto'}),l)));
  b.append(n,c,pw,h('button',{textContent:'Créer le rôle',onclick:()=>{if(n.value.trim())tx({t:'srole',s:sv.id,op:'add',name:n.value,color:c.value,perms:[...pw.querySelectorAll('input:checked')].map(i=>i.value)})}}))}
 b.append(h('button',{className:'alt',textContent:'Quitter le serveur',onclick:()=>{if(confirm('Quitter ce serveur ?')){tx({t:'sleave',s:sv.id});$('#si').style.display='none'}}}),h('button',{className:'alt',textContent:'Fermer',onclick:()=>$('#si').style.display='none'}));
 $('#si').style.display='grid'}

/* ---------- Flamme Rouge : mode vocal ---------- */
let vmOn=false,vmBusy=false,rec;
const vmSay=t=>$('#vs').textContent=t;
function voiceAI(){
 if(!(window.SpeechRecognition||window.webkitSpeechRecognition)||!window.speechSynthesis)return toast('Mode vocal non supporté ici (essaie Chrome ou Safari).');
 vmOn=true;vmBusy=false;$('#vm').style.display='grid';listen()}
function listen(){
 if(!vmOn)return;const SR=window.SpeechRecognition||window.webkitSpeechRecognition;rec=new SR();rec.lang='fr-FR';rec.interimResults=false;vmSay('Je t’écoute…');
 rec.onresult=e=>{const t=e.results[0][0].transcript;if(!t)return;vmBusy=true;vmSay('Je réfléchis…');bubble({from:me.name,text:t});tx({t:'ai',text:t,voice:true})};
 rec.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){toast('Micro refusé');vmStop()}};
 rec.onend=()=>{if(vmOn&&!vmBusy)setTimeout(listen,300)};
 try{rec.start()}catch{}}
function speak(t){
 const u=new SpeechSynthesisUtterance(t);u.lang='fr-FR';const v=speechSynthesis.getVoices().find(x=>x.lang.startsWith('fr'));if(v)u.voice=v;
 vmSay('Je parle…');u.onend=u.onerror=()=>{vmBusy=false;listen()};speechSynthesis.cancel();speechSynthesis.speak(u)}
function vmStop(){vmOn=false;vmBusy=false;try{rec&&rec.abort()}catch{}speechSynthesis.cancel();$('#vm').style.display='none'}
$('#vh').onclick=vmStop;

/* ---------- Groupes ---------- */
$('#ng').onclick=()=>{gmode='g';$('#gmt').textContent='Nouveau groupe';$('#gn').value='';const b=$('#gf');b.innerHTML='';friends.forEach(x=>{const l=document.createElement('label');l.style.cssText='display:flex;align-items:center;gap:8px;padding:6px 0';const c=document.createElement('input');c.type='checkbox';c.value=x.name;c.style.width='auto';l.append(c,x.name);b.append(l)});if(!friends.length)b.textContent='Ajoute d\u2019abord des amis.';$('#gm').style.display='grid'};
$('#nsv').onclick=()=>{$('#ng').onclick();gmode='s';$('#gmt').textContent='Nouveau serveur'};
$('#gx').onclick=()=>$('#gm').style.display='none';
$('#gok').onclick=()=>{tx({t:gmode==='s'?'screate':'gcreate',name:$('#gn').value,members:[...$('#gf').querySelectorAll('input:checked')].map(i=>i.value)});$('#gm').style.display='none'};
$('#gb').onclick=()=>{if(cur[0]==='@')return sInfo();const g=groups.find(x=>'#'+x.id===cur);if(!g)return;$('#gh').textContent=g.name;$('#gmem').textContent='Membres : '+g.members.join(', ');const s=$('#gsel');s.innerHTML='';friends.filter(x=>!g.members.includes(x.name)).forEach(x=>s.add(new Option(x.name,x.name)));$('#gadd').style.display=s.style.display=s.options.length?'':'none';$('#gi').style.display='grid'};
$('#gclose').onclick=()=>$('#gi').style.display='none';
$('#gadd').onclick=()=>{tx({t:'gadd',g:cur.slice(1),name:$('#gsel').value});$('#gi').style.display='none'};
$('#gout').onclick=()=>{if(confirm('Quitter ce groupe ?')){tx({t:'gleave',g:cur.slice(1)});$('#gi').style.display='none'}};

/* ---------- Appels (WebRTC) ---------- */
let FX=null,scr=null,pc,stream,callWith=null,pend=null,ice=[{urls:'stun:stun.l.google.com:19302'}],q=[],ct,rg,isVid=false;
const sig=(to,kind,data,video)=>tx({t:'sig',to,kind,data,video});
const media=v=>navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:v?{facingMode:'user'}:false});
const flush=()=>{q.forEach(c=>pc.addIceCandidate(c).catch(()=>{}));q=[]};
function ring(){stopRing();try{const a=new(window.AudioContext||window.webkitAudioContext)(),beep=()=>{const o=a.createOscillator(),g=a.createGain();o.frequency.value=700;g.gain.value=.15;o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.4);navigator.vibrate&&navigator.vibrate([300,150,300])};beep();rg={a,i:setInterval(beep,2000)}}catch{}}
function stopRing(){if(rg){clearInterval(rg.i);rg.a.close().catch(()=>{});rg=null}}
function showCall(who,v,st){isVid=v;$('#call').style.display='block';$('#cn').textContent=who;$('#cs').textContent=st;$('#cav').replaceChildren(av(who));$('#cav').style.display=v?'none':'block';$('#lv').style.display=v?'block':'none';$('#cm').style.display=v?'inline-block':'none';$('#sh').style.display=navigator.mediaDevices&&navigator.mediaDevices.getDisplayMedia?'':'none';$('#mu').classList.remove('off');$('#cm').classList.remove('off')}
function mk(who,v){const p=pc=new RTCPeerConnection({iceServers:ice});callWith=who;
 p.onicecandidate=e=>e.candidate&&sig(who,'ice',e.candidate);
 const rs=new MediaStream();p.ontrack=e=>{rs.addTrack(e.track);$('#rv').srcObject=rs;if(e.track.kind==='audio'){const a=$('#ra');a.srcObject=new MediaStream([e.track]);a.play().catch(()=>toast('Touche l’écran pour activer le son'))}};
 p.onconnectionstatechange=()=>{if(pc!==p)return;if(p.connectionState==='connected'){clearTimeout(ct);$('#cs').textContent='En communication';if(isVid)$('#ci').style.display='none'}if(['failed','closed'].includes(p.connectionState))end(false)};
 stream.getTracks().forEach(t=>p.addTrack(t,stream));$('#lv').srcObject=stream;$('#ci').style.display='block'}
async function start(v){
 if(!cur||pc||pend)return;const who=cur;
 try{stream=await media(v)}catch{return toast('Micro ou caméra refusé (ou page non sécurisée)')}
 mk(who,v);if(!v)pc.addTransceiver('video',{direction:'sendrecv'});showCall(who,v,'Appel en cours…');
 const o=await pc.createOffer();await pc.setLocalDescription(o);sig(who,'offer',o,v);
 ct=setTimeout(()=>{toast('Pas de réponse');end(true)},45000)}
async function accept(){
 const p=pend;if(!p)return;stopRing();$('#inc').style.display='none';
 try{stream=await media(p.video)}catch{sig(p.from,'end');pend=null;return toast('Micro ou caméra refusé')}
 pend=null;mk(p.from,p.video);showCall(p.from,p.video,'Connexion…');
 await pc.setRemoteDescription(p.offer);pc.getTransceivers().forEach(t=>{if(t.receiver.track.kind==='video'&&t.direction==='recvonly')t.direction='sendrecv'});flush();
 const a=await pc.createAnswer();await pc.setLocalDescription(a);sig(p.from,'answer',a)}
function end(send){
 if(send&&callWith)sig(callWith,'end');
 
 stopRing();clearTimeout(ct);stopCam();const p=pc;pc=null;p&&p.close();
 stream&&stream.getTracks().forEach(t=>t.stop());stream=null;
 $('#rv').srcObject=$('#lv').srcObject=$('#ra').srcObject=null;callWith=pend=null;q=[];
 $('#call').style.display=$('#inc').style.display=$('#fx').style.display=$('#ft').style.display='none';markF('none');if(scr){scr.getTracks().forEach(t=>t.stop());scr=null}FX&&FX.c.close().catch(()=>{});FX=null;$('#rv').style.objectFit='';$('#sh').textContent='🖥️'}
async function sigIn(m){
 const f=m.from;
 if(m.kind==='offer'){if(pc||pend)return sig(f,'end');pend={from:f,offer:m.data,video:!!m.video};
  $('#ia').replaceChildren(av(f));$('#it').textContent=f+(pend.video?' vous appelle en vidéo':' vous appelle');$('#inc').style.display='grid';ring()}
 else if(m.kind==='answer'&&pc&&f===callWith){clearTimeout(ct);$('#cs').textContent='Connexion…';await pc.setRemoteDescription(m.data);flush()}
 else if(m.kind==='ice'){if(pc&&pc.remoteDescription&&f===callWith)pc.addIceCandidate(m.data).catch(()=>{});else q.push(m.data)}
 else if(m.kind==='share'&&f===callWith){$('#rv').style.objectFit=m.data?'contain':'cover';if(!isVid)$('#ci').style.display=m.data?'none':'block'}
 else if(m.kind==='end'&&(f===callWith||(pend&&pend.from===f))){if(pend&&pend.from===f)toast('Appel manqué de '+f);end(false)}}
$('#ca').onclick=()=>cur==='!ai'?voiceAI():cur[0]==='#'?joinRoom('g:'+cur.slice(1)):start(false);$('#cv').onclick=()=>start(true);
$('#ok').onclick=()=>{if(gp){const r=gp.room;gp=null;stopRing();$('#inc').style.display='none';joinRoom(r)}else accept()};
$('#no').onclick=()=>{if(gp){gp=null;stopRing();$('#inc').style.display='none';return}if(pend)sig(pend.from,'end');end(false)};
$('#hu').onclick=()=>end(true);
const tog=(id,kind)=>$(id).onclick=()=>{if(!stream)return;const ts=kind==='a'?stream.getAudioTracks():stream.getVideoTracks();ts.forEach(t=>t.enabled=!t.enabled);$(id).classList.toggle('off',ts[0]&&!ts[0].enabled)};
tog('#mu','a');tog('#cm','v');
async function share(){
 if(!pc)return;if(scr)return stopShare();
 const tr=pc.getTransceivers().find(t=>t.receiver.track.kind==='video');if(!tr)return;
 try{scr=await navigator.mediaDevices.getDisplayMedia({video:true})}catch{return}
 const t=scr.getVideoTracks()[0];t.onended=stopShare;await tr.sender.replaceTrack(t);sig(callWith,'share',true);$('#sh').textContent='⏹️'}
function stopShare(){if(!scr)return;scr.getTracks().forEach(t=>t.stop());scr=null;const tr=pc&&pc.getTransceivers().find(t=>t.receiver.track.kind==='video');tr&&tr.sender.replaceTrack(curVid());callWith&&sig(callWith,'share',false);$('#sh').textContent='🖥️'}
$('#sh').onclick=share;

/* ---------- Filtres caméra & avatar animé ---------- */
let CAM=null;
const vtr=()=>pc&&pc.getTransceivers().find(t=>t.receiver.track.kind==='video');
const camRaw=()=>stream&&stream.getVideoTracks()[0]||null;
const curVid=()=>CAM?CAM.track:camRaw();
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const PAL=(()=>{const st=[[0,0,20],[80,0,120],[220,30,60],[255,200,0],[255,255,230]],a=new Uint8Array(768);for(let i=0;i<256;i++){const f=i/255*4,j=Math.min(3,f|0),u=f-j;for(let c=0;c<3;c++)a[i*3+c]=st[j][c]+(st[j+1][c]-st[j][c])*u}return a})();
const hsl3=hh=>{const f=n=>{const k=(n+hh/30)%12;return 255*(.5-.5*Math.max(-1,Math.min(k-3,9-k,1)))};return[f(0),f(8),f(4)]};
const FILT={manga:2,anime:2,pixel:7,neon:2,thermal:3};
function filt(k,img,w,h,t){
 const px=img.data,n=w*h,l=new Float32Array(n);
 for(let i=0;i<n;i++)l[i]=.299*px[i*4]+.587*px[i*4+1]+.114*px[i*4+2];
 const edge=(x,y)=>{if(x<1||y<1||x>=w-1||y>=h-1)return 0;const i=y*w+x,gx=-l[i-w-1]-2*l[i-1]-l[i+w-1]+l[i-w+1]+2*l[i+1]+l[i+w+1],gy=-l[i-w-1]-2*l[i-w]-l[i-w+1]+l[i+w-1]+2*l[i+w]+l[i+w+1];return Math.abs(gx)+Math.abs(gy)};
 const cl=c=>c<0?0:c>255?255:c;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,o=i*4;let r=px[o],g=px[o+1],b=px[o+2];
  if(k==='manga'){const v=cl((l[i]-100)*1.6+128),th=(BAY[(y&3)*4+(x&3)]+.5)*16;let c=v>th?255:0;if(edge(x,y)>150)c=0;r=g=b=c}
  else if(k==='anime'){const m=(r+g+b)/3,q=c=>cl(Math.round(cl(c)*1.08/51)*51);r=q(m+(r-m)*1.5);g=q(m+(g-m)*1.5);b=q(m+(b-m)*1.5);if(edge(x,y)>140){r*=.1;g*=.1;b*=.1}}
  else if(k==='pixel'){const q=c=>cl(Math.round(c/64)*64);r=q(r);g=q(g);b=q(b)}
  else if(k==='neon'){const e=Math.min(255,edge(x,y)*1.4),c=hsl3((x*3+t*80)%360);r=c[0]*e/255+r*.06;g=c[1]*e/255+g*.06;b=c[2]*e/255+b*.06}
  else{const j=cl(l[i]|0)*3;r=PAL[j];g=PAL[j+1];b=PAL[j+2]}
  px[o]=r;px[o+1]=g;px[o+2]=b}}
function camLoop(k){
 const v=document.createElement('video');v.muted=true;v.playsInline=true;v.srcObject=new MediaStream([camRaw()]);v.play().catch(()=>{});
 const out=document.createElement('canvas');out.width=480;out.height=360;const o=out.getContext('2d'),wk=document.createElement('canvas'),wc=wk.getContext('2d',{willReadFrequently:true}),s=FILT[k],t0=performance.now();
 const id=setInterval(()=>{if(v.readyState<2||!v.videoWidth)return;
  const vw=v.videoWidth,vh=v.videoHeight,sc=Math.min(1,640/Math.max(vw,vh)),W=Math.round(vw*sc),H=Math.round(vh*sc);
  if(out.width!==W||out.height!==H){out.width=W;out.height=H}
  const w=Math.max(16,Math.round(W/s)),h=Math.max(16,Math.round(H/s));if(wk.width!==w||wk.height!==h){wk.width=w;wk.height=h}
  wc.drawImage(v,0,0,w,h);const d=wc.getImageData(0,0,w,h);filt(k,d,w,h,(performance.now()-t0)/1000);wc.putImageData(d,0,0);
  o.imageSmoothingEnabled=k!=='pixel';o.drawImage(wk,0,0,W,H)},42);
 return{id,v,track:out.captureStream(24).getVideoTracks()[0]}}
function avatarLoop(){
 const a=(PROF[me.name]||{}).a||{sk:0,hair:1,hc:0,eyes:0,mouth:0,top:0,acc:0,bg:'sunset'};
 const A=Avatar3D.create({cfg:a,bg:BG[a.bg]||BG.sunset,w:480,h:480,drag:false});
 const out=document.createElement('canvas');out.width=out.height=480;const o=out.getContext('2d');
 let ac,an,buf;try{ac=new(window.AudioContext||window.webkitAudioContext)();ac.resume();const src=ac.createMediaStreamSource(new MediaStream(stream.getAudioTracks()));an=ac.createAnalyser();an.fftSize=512;src.connect(an);buf=new Uint8Array(512)}catch{}
 const t0=performance.now();
 const id=setInterval(()=>{let lv=0;if(an){an.getByteTimeDomainData(buf);let s=0;for(let i=0;i<512;i++){const d=buf[i]-128;s+=d*d}lv=Math.sqrt(s/512)/128}
  A.setMouth(Math.max(0,Math.min(1,(lv-.02)*9)));A.frame((performance.now()-t0)/1000);o.drawImage(A.canvas,0,0,480,480)},42);
 return{id,A,ac,track:out.captureStream(24).getVideoTracks()[0]}}
function stopCam(){if(!CAM)return;clearInterval(CAM.id);CAM.track.stop();if(CAM.v)CAM.v.srcObject=null;CAM.A&&CAM.A.dispose();CAM.ac&&CAM.ac.close().catch(()=>{});CAM=null}
function markF(k){[...$('#fl2').children].forEach(b=>b.classList.toggle('on',b.dataset.k===k));$('#fe').style.display=k==='avatar'?'block':'none'}
async function setFilter(k){
 const tr=vtr();if(!tr)return toast('Pas de vidéo dans cet appel');
 if(k!=='none'&&k!=='avatar'&&!isVid)return toast('Les filtres demandent un appel vidéo.');
 if(k==='avatar'&&!(window.Avatar3D&&Avatar3D.ok()))return toast('Avatar 3D non supporté sur cet appareil.');
 stopCam();
 try{if(k==='avatar')CAM=avatarLoop();else if(k!=='none'){if(!camRaw())return toast('Caméra indisponible');CAM=camLoop(k)}}catch(e){CAM=null;toast('Filtre impossible ici');k='none'}
 if(!scr)await tr.sender.replaceTrack(curVid());
 const pv=curVid();$('#lv').srcObject=pv?new MediaStream([pv]):null;$('#lv').style.display=(isVid||k==='avatar')?'block':'none';
 if(!isVid)sig(callWith,'share',k==='avatar');
 markF(k)}
[['none','🚫 Aucun'],['manga','🖤 Manga'],['anime','🌸 Anime'],['pixel','👾 Pixel'],['neon','💜 Néon'],['thermal','🔥 Thermique'],['avatar','🧑‍🎤 Mon avatar 3D']].forEach(([k,l])=>{const b=h('button',{className:'alt',textContent:l,onclick:()=>setFilter(k)});b.dataset.k=k;$('#fl2').append(b)});
[['👋','wave'],['💃','dance'],['😂','laugh'],['🌀','spin']].forEach(([i,n])=>$('#fe2').append(h('button',{className:'alt',textContent:i,onclick:()=>CAM&&CAM.A&&CAM.A.emote(n)})));
$('#ff').onclick=()=>{$('#fx').style.display='none';const f=$('#ft');f.style.display=f.style.display==='block'?'none':'block'};
$('#fb').addEventListener('click',()=>{$('#ft').style.display='none'});
markF('none');

/* ---------- Salons vocaux & appels de groupe (maillage WebRTC, 8 max) ---------- */
let room=null,rstream=null,peers={},occ={},gp=null;
const rname=r=>{if(r[0]==='g')return(groups.find(g=>'g:'+g.id===r)||{}).name||'Groupe';const[s,k]=r.slice(2).split('/'),sv=servers.find(x=>x.id===s),ch=sv&&sv.channels.find(y=>y.id===k);return ch?'🔊 '+ch.name+' · '+sv.name:'Vocal'};
function vui(){const v=$('#vr');v.style.display=room?'flex':'none';document.body.classList.toggle('invr',!!room);if(!room)return;$('#vt').textContent=rname(room);$('#vp').replaceChildren(...[me.name,...Object.keys(peers)].map(n=>h('span',{className:'p',textContent:n})))}
const vsig=(to,kind,data)=>tx({t:'vsig',room,to,kind,data});
function vpeer(who){
 if(peers[who])return peers[who];
 const p=new RTCPeerConnection({iceServers:ice}),o=peers[who]={p,q:[],a:null};
 rstream.getTracks().forEach(t=>p.addTrack(t,rstream));
 p.onicecandidate=e=>e.candidate&&vsig(who,'ice',e.candidate);
 p.ontrack=e=>{if(!o.a){o.a=document.createElement('audio');o.a.autoplay=true;o.a.playsInline=true;document.body.append(o.a)}o.a.srcObject=e.streams[0]||new MediaStream([e.track]);o.a.play().catch(()=>toast('Touche l’écran pour activer le son'))};
 p.onconnectionstatechange=()=>{if(['failed','closed'].includes(p.connectionState))vdrop(who)};
 vui();return o}
function vdrop(who){const o=peers[who];if(!o)return;delete peers[who];try{o.p.close()}catch{}o.a&&o.a.remove();vui()}
async function joinRoom(r){
 if(room===r)return;if(pc||pend)return toast('Termine ton appel en cours d’abord');
 if(room)leaveRoom();
 try{rstream=await media(false)}catch{return toast('Micro refusé (ou page non sécurisée)')}
 room=r;$('#vmu').classList.remove('off');tx({t:'vjoin',room:r});vui()}
function leaveRoom(){if(!room)return;tx({t:'vleave'});Object.keys(peers).forEach(vdrop);rstream&&rstream.getTracks().forEach(t=>t.stop());rstream=null;room=null;vui()}
async function vsigIn(m){
 if(m.room!==room||!rstream)return;const f=m.from;
 const fl=o=>{o.q.forEach(x=>o.p.addIceCandidate(x).catch(()=>{}));o.q=[]};
 if(m.kind==='offer'){const o=vpeer(f);await o.p.setRemoteDescription(m.data);fl(o);const a=await o.p.createAnswer();await o.p.setLocalDescription(a);vsig(f,'answer',a)}
 else if(m.kind==='answer'){const o=peers[f];if(o){await o.p.setRemoteDescription(m.data);fl(o)}}
 else if(m.kind==='ice'){const o=peers[f];if(!o)return;o.p.remoteDescription?o.p.addIceCandidate(m.data).catch(()=>{}):o.q.push(m.data)}}
$('#vmu').onclick=()=>{if(!rstream)return;const ts=rstream.getAudioTracks();ts.forEach(t=>t.enabled=!t.enabled);$('#vmu').classList.toggle('off',!ts[0].enabled)};
$('#vx').onclick=leaveRoom;
document.addEventListener('click',()=>{const a=$('#ra');a.srcObject&&a.paused&&a.play().catch(()=>{});Object.values(peers).forEach(o=>o.a&&o.a.paused&&o.a.play().catch(()=>{}))},true);

/* ---------- Voix & sons ---------- */
const PRE={'Normal':0,'Grosse voix':-.6,'Voix très grave':-1,'Voix d’enfant':1,'Voix aiguë':.6,'Robot':'r','Écho':'e','Radio':'b'};
function pitchShifter(c){
 const BT=.1,FT=.05,sr=c.sampleRate,mk=f=>{const l1=BT*sr,L=l1+(BT-2*FT)*sr,b=c.createBuffer(1,L,sr);f(b.getChannelData(0),l1,L);return b},
 fade=mk((p,l1,L)=>{const fl=FT*sr;for(let i=0;i<L;i++)p[i]=i>=l1?0:i<fl?Math.sqrt(i/fl):i>=l1-fl?Math.sqrt(1-(i-(l1-fl))/fl):1}),
 dn=mk((p,l1,L)=>{for(let i=0;i<L;i++)p[i]=i<l1?i/l1:0}),
 upb=mk((p,l1,L)=>{for(let i=0;i<L;i++)p[i]=i<l1?(l1-i)/L:0}),
 bs=b=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;return s},G=()=>c.createGain(),
 m1=bs(dn),m2=bs(dn),m3=bs(upb),m4=bs(upb),f1=bs(fade),f2=bs(fade),
 g1=G(),g2=G(),g3=G(),g4=G(),mg1=G(),mg2=G(),x1=G(),x2=G(),d1=c.createDelay(),d2=c.createDelay(),i=G(),o=G();
 [g3,g4,x1,x2,mg1,mg2].forEach(n=>n.gain.value=0);o.gain.value=1.8;
 m1.connect(g1);m2.connect(g2);m3.connect(g3);m4.connect(g4);g1.connect(mg1);g3.connect(mg1);g2.connect(mg2);g4.connect(mg2);
 mg1.connect(d1.delayTime);mg2.connect(d2.delayTime);f1.connect(x1.gain);f2.connect(x2.gain);
 i.connect(d1);i.connect(d2);d1.connect(x1);d2.connect(x2);x1.connect(o);x2.connect(o);
 const t=c.currentTime+.05,t2=t+BT-FT;m1.start(t);m2.start(t2);m3.start(t);m4.start(t2);f1.start(t);f2.start(t2);
 return{i,o,set(v){const u=v>0;g1.gain.value=g2.gain.value=u?0:1;g3.gain.value=g4.gain.value=u?1:0;mg1.gain.setTargetAtTime(.5*BT*Math.abs(v),0,.01);mg2.gain.setTargetAtTime(.5*BT*Math.abs(v),0,.01)}}}
function initFx(){try{return initFx0()}catch(e){toast('Effet de voix impossible ici : '+e.message);return null}}
function initFx0(){
 if(FX||!stream||!pc)return FX;
 const c=new(window.AudioContext||window.webkitAudioContext)(),src=c.createMediaStreamSource(new MediaStream(stream.getAudioTracks())),dest=c.createMediaStreamDestination(),
 rg=c.createGain(),osc=c.createOscillator(),dl=c.createDelay(1),fb=c.createGain(),bp=c.createBiquadFilter();
 rg.gain.value=0;osc.frequency.value=45;osc.connect(rg.gain);osc.start();dl.delayTime.value=.25;fb.gain.value=.4;bp.type='bandpass';bp.frequency.value=1500;bp.Q.value=.8;
 FX={c,src,dest,ps:pitchShifter(c),rg,dl,fb,bp,mg:c.createGain()};c.resume();FX.mg.gain.value=0;c.createMediaStreamSource(dest.stream).connect(FX.mg);FX.mg.connect(c.destination);
 const sn=pc.getSenders().find(x=>x.track&&x.track.kind==='audio');sn&&sn.replaceTrack(dest.stream.getAudioTracks()[0]);
 setFx('Normal');return FX}
function setFx(k){
 const F=FX,v=PRE[k];[F.src,F.ps.o,F.rg,F.dl,F.fb,F.bp].forEach(n=>n.disconnect());
 if(typeof v==='number'&&v){F.src.connect(F.ps.i);F.ps.o.connect(F.dest);F.ps.set(v)}
 else if(v==='r'){F.src.connect(F.rg);F.rg.connect(F.dest)}
 else if(v==='e'){F.src.connect(F.dest);F.src.connect(F.dl);F.dl.connect(F.fb);F.fb.connect(F.dl);F.dl.connect(F.dest)}
 else if(v==='b'){F.src.connect(F.bp);F.bp.connect(F.dest)}
 else F.src.connect(F.dest);
 [...$('#fv').children].forEach(b=>b.classList.toggle('on',b.dataset.k===k))}
function tn(f,t,d,ty,v,f2){const F=FX,o=F.c.createOscillator(),g=F.c.createGain();o.type=ty||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v||.25,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(F.dest);g.connect(F.c.destination);o.start(t);o.stop(t+d)}
const SND={
 '📯 Klaxon':c=>[0,.3,.6].forEach(i=>[440,554,659].forEach(f=>tn(f,c+i,.25,'sawtooth'))),
 '😢 Trombone':c=>{let t=c;[[392,.4],[370,.4],[349,.4],[330,.9]].forEach(([f,d],i)=>{tn(f,t,d,'sawtooth',.25,i===3?f*.85:0);t+=d})},
 '🔔 Ding':c=>tn(1318,c,.8,'sine',.35),
 '🔫 Laser':c=>tn(1800,c,.25,'square',.2,200),
 '🦘 Boing':c=>{tn(200,c,.15,'sine',.4,800);tn(800,c+.15,.3,'sine',.4,250)},
 '👏 Applaudissements':c=>{const F=FX,n=F.c.sampleRate*1.6|0,b=F.c.createBuffer(1,n,F.c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(Math.random()>.7?1:.3)*Math.min(1,(n-i)/n*3);const s=F.c.createBufferSource(),f=F.c.createBiquadFilter(),g=F.c.createGain();f.type='highpass';f.frequency.value=1200;g.gain.value=.5;s.buffer=b;s.connect(f);f.connect(g);g.connect(F.dest);g.connect(F.c.destination);s.start(c)}};
Object.keys(PRE).forEach(k=>{const b=document.createElement('button');b.className='alt';b.dataset.k=k;b.textContent=k;b.onclick=()=>{initFx()&&setFx(k)};$('#fv').append(b)});
const sdb=(m,k,v)=>idb().then(d=>new Promise((r,j)=>{const s=d.transaction('snd',m==='get'||m==='keys'?'readonly':'readwrite').objectStore('snd'),q=m==='keys'?s.getAllKeys():m==='get'?s.get(k):m==='put'?s.put(v,k):s.delete(k);q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)}));
const sbuf={};
async function playSnd(k){
 if(!initFx())return;const F=FX;F.c.resume();
 try{if(!sbuf[k])sbuf[k]=await F.c.decodeAudioData((await sdb('get',k)).slice(0));
  const s=F.c.createBufferSource(),g=F.c.createGain();s.buffer=sbuf[k];g.gain.value=.9;s.connect(g);g.connect(F.dest);g.connect(F.c.destination);s.start()}catch{toast('Son illisible (essaie un MP3 ou WAV)')}}
async function snList(){
 const f=$('#fs');f.replaceChildren();
 (await sdb('keys').catch(()=>[])).forEach(k=>f.append(h('span',{style:'display:inline-flex;margin:3px'},h('button',{className:'alt',textContent:'▶ '+k,style:'margin:0',onclick:()=>playSnd(k)}),h('button',{className:'alt',textContent:'✕',style:'margin:0;padding:8px',onclick:async()=>{await sdb('del',k);delete sbuf[k];snList()}}))));
 const i=h('input',{type:'file',accept:'audio/*',multiple:true,style:'display:none',onchange:async()=>{for(const x of i.files)await sdb('put',x.name.replace(/\.[^.]+$/,'').slice(0,24),await x.arrayBuffer());snList()}});
 f.append(i,h('button',{textContent:'＋ Ajouter un son (MP3 / WAV)',onclick:()=>i.click()}))}
snList();
$('#mon').onclick=()=>{if(!initFx())return;const on=FX.mg.gain.value===0;FX.mg.gain.value=on?1:0;$('#mon').classList.toggle('on',on)};
const GAME_URL='https://gta5-mk6z.onrender.com/';
const gameLink=()=>sendMsg('🎮 Défi LOS LYROS ! Viens jouer contre moi : '+GAME_URL);
$('#gd').onclick=()=>cur&&cur[0]==='#'?chMenu():gameLink();
$('#chg').onclick=()=>{$('#chm').style.display='none';gameLink()};$('#chx').onclick=()=>$('#chm').style.display='none';
$('#qb').onclick=()=>{$('#ql').textContent='Chargement…';$('#qa').style.display='grid';tx({t:'users'})};
$('#qx').onclick=()=>$('#qa').style.display='none';
$('#acb').onclick=()=>{$('#acrh').textContent=me.hasRec?'🔑 Code de secours actif. En générer un nouveau rend l’ancien invalide (saisis ton mot de passe actuel ci-dessus).':'🔑 Aucun code de secours : génères-en un (saisis ton mot de passe actuel ci-dessus).';$('#acd').checked=!me.hidden;$('#acrr').checked=me.rr!==false;$('#acpo').checked=me.po!==false;$('#acn').value=me.name;$('#acp').value=$('#aco').value=$('#acnw').value='';$('#ac').style.display='grid'};
$('#acx').onclick=()=>$('#ac').style.display='none';
$('#acr').onclick=()=>tx({t:'rename',name:$('#acn').value,pw:$('#acp').value});
$('#acpw').onclick=()=>tx({t:'chpw',old:$('#aco').value,pw:$('#acnw').value});
$('#acrr').onchange=()=>tx({t:'prefs',rr:$('#acrr').checked});
$('#acpo').onchange=()=>tx({t:'prefs',po:$('#acpo').checked});
$('#acd').onchange=()=>tx({t:'disc',on:!$('#acd').checked});
$('#aclo').onclick=()=>tx({t:'logout'});
$('#aclall').onclick=()=>tx({t:'logoutall'});
$('#fb').onclick=()=>{const f=$('#fx');const o=f.style.display==='block';f.style.display=o?'none':'block';if(!o)initFx()};
/* ---------- Messagerie : écrit…, lu, réactions, éphémères, défis, habits ---------- */
const addr=c=>c[0]==='#'?{g:c.slice(1)}:c[0]==='@'?(([s,k])=>({s,c:k}))(c.slice(1).split('/')):{to:c};
function resetMsgs(){$('#msgs').innerHTML='';Object.values(EPH).forEach(clearInterval);EPH={};MSG={};RCPT={};lastOther=0}
// Accusés de lecture
function ticks(){
 document.querySelectorAll('#msgs .tk').forEach(e=>e.remove());
 if(!cur||cur==='!ai')return;
 const mine=[...document.querySelectorAll('#msgs .b.mine[data-id]')];if(!mine.length)return;
 const mk=(d,t,rd)=>{const s=document.createElement('small');s.className='tk'+(rd?' rd':'');s.textContent=t;d.append(s)};
 if(!isG(cur)){const r=me.rr?(RCPT[cur]||0):0;mine.forEach(d=>mk(d,+d.dataset.ts<=r?'✓✓':'✓',+d.dataset.ts<=r))}
 else{const d=mine[mine.length-1],ts=+d.dataset.ts,ns=me.rr?Object.keys(RCPT).filter(n=>RCPT[n]>=ts):[];
  mk(d,ns.length?'👁 Vu par '+(ns.length>3?ns.slice(0,3).join(', ')+' +'+(ns.length-3):ns.join(', ')):'✓',ns.length>0)}}
function markRead(){if(!cur||cur==='!ai'||document.visibilityState!=='visible'||!lastOther||lastOther<=(readSent[cur]||0))return;readSent[cur]=lastOther;tx({t:'read',...addr(cur),ts:lastOther})}
document.addEventListener('visibilitychange',markRead);
// « est en train d’écrire… »
function typShow(){const e=$('#typ'),t=TYP[cur]||{};let ns=Object.keys(t);if(cur==='!ai'&&aiWait)ns=['Flamme Rouge'];
 e.hidden=!ns.length;if(!ns.length)return;
 e.replaceChildren(ns.length===1?ns[0]+' est en train d’écrire':ns.length===2?ns.join(' et ')+' sont en train d’écrire':'Plusieurs personnes sont en train d’écrire',h('span',{className:'dots'},h('i'),h('i'),h('i')))}
function typIn(conv,from){const t=TYP[conv]=TYP[conv]||{};clearTimeout(t[from]);t[from]=setTimeout(()=>{delete t[from];if(conv===cur)typShow()},4500);if(conv===cur)typShow()}
function typOut(conv,from){const t=TYP[conv];if(t&&t[from]){clearTimeout(t[from]);delete t[from];if(conv===cur)typShow()}}
function aiClear(){if(aiWait){clearTimeout(aiWait);aiWait=0;typShow()}}
function aiWaitOn(){aiClear();aiWait=setTimeout(()=>{aiWait=0;typShow()},35000);typShow()}
$('#t').addEventListener('input',()=>{if(!cur||cur==='!ai'||!$('#t').value.trim())return;const n=Date.now();if(n-typLast<2500)return;typLast=n;tx({t:'typing',...addr(cur)})});
// Présence
const ago=ts=>{const s=(Date.now()-ts)/1000;return s<60?'à l’instant':s<3600?'il y a '+Math.floor(s/60)+' min':s<86400?'il y a '+Math.floor(s/3600)+' h':'il y a '+Math.floor(s/86400)+' j'};
function updatePst(){const e=$('#pst'),f=cur&&!isG(cur)&&cur!=='!ai'?friends.find(x=>x.name===cur):null;e.textContent=!f||f.on===undefined?'':f.on?'🟢 En ligne':(f.seen?'Vu '+ago(f.seen):'')}
setInterval(updatePst,30000);
// Réactions + suppression
function msgMenu(id){const o=MSG[id];if(!o)return;const mine=o.m.from===me.name,s=$('#mm'),b=$('#mmb'),close=()=>s.style.display='none',row=h('div',{className:'qr'});b.replaceChildren();
 QUICK.forEach(e=>row.append(h('button',{className:'alt'+(((o.m.rx||{})[e]||[]).includes(me.name)?' on':''),textContent:e,onclick:()=>{tx({t:'react',...addr(cur),id,e});close()}})));
 b.append(row);if(mine)b.append(h('button',{className:'alt',textContent:'🗑 Supprimer pour tous',onclick:()=>{tx({t:'del',...addr(cur),id});close()}}));
 b.append(h('button',{className:'alt',textContent:'Fermer',onclick:close}));s.style.display='grid'}
$('#mm').onclick=e=>{if(e.target.id==='mm')$('#mm').style.display='none'};
function rxRender(id,rx){const o=MSG[id];if(!o)return;o.m.rx=rx;const c=o.d.querySelector('.rx');c.replaceChildren();
 Object.entries(rx).forEach(([e,ns])=>{if(ns.length)c.append(h('button',{className:'chip'+(ns.includes(me.name)?' mine':''),title:ns.join(', '),textContent:e+' '+ns.length,onclick:ev=>{ev.stopPropagation();tx({t:'react',...addr(cur),id,e})}}))})}
// Messages éphémères
function ephUi(){const b=$('#eph'),ok=!!cur&&cur!=='!ai'&&cur[0]!=='@';b.style.display=ok?'':'none';b.classList.toggle('on',ephOn&&ok);$('#t').placeholder=ephOn&&ok?'👻 Message éphémère…':'Écris un message'}
$('#eph').onclick=()=>{ephOn=!ephOn;ephUi();if(ephOn)toast('👻 Éphémère activé')};
function ephStart(id,left){const o=MSG[id];if(!o||EPH[id])return;if(left<=0)return ephGone(id);const end=Date.now()+left,l=o.d.querySelector('.ep');
 const tick=()=>{const s=Math.ceil((end-Date.now())/1000);if(s<=0)return ephGone(id);if(l)l.textContent='👻 Disparaît dans '+s+' s'};EPH[id]=setInterval(tick,250);tick()}
function ephGone(id){const o=MSG[id];if(!o)return;clearInterval(EPH[id]);delete EPH[id];delete MSG[id];o.d.classList.add('gone');setTimeout(()=>{o.d.remove();ticks()},360)}
// Habits & accessoires à débloquer
const NM={hair:['Aucune','Courts','Longs','Chignons','Crête','Queue de cheval'],hc:['Brun foncé','Châtain','Blond foncé','Blond','Roux','Violet','Bleu','Blanc'],top:['Rose','Bleu','Vert','Jaune','Violet','Rouge','Noir','Blanc'],acc:['Aucun','Lunettes','Casquette','Couronne de flammes'],
 bg:{sunset:'Coucher de soleil',ocean:'Océan',candy:'Bonbon',forest:'Forêt',night:'Nuit',lavender:'Lavande',lava:'Lave',mint:'Menthe'}};
const lk=(k,v)=>k==='bg'?((LOCK.bg||{})[v]|0):(((LOCK[k]||[])[v])|0);
const itemName=(k,i)=>k==='bg'?(NM.bg[i]||i):((NM[k]||[])[i]||'');
function nextUnlock(){const w=me.wins|0;let n=1e9;['hair','hc','top','acc'].forEach(k=>(LOCK[k]||[]).forEach(v=>{if(v>w&&v<n)n=v}));Object.values(LOCK.bg||{}).forEach(v=>{if(v>w&&v<n)n=v});return n<1e9?n:0}
const winsTxt=()=>'⭐ '+(me.wins|0)+' victoire'+((me.wins|0)>1?'s':'')+' aux défis de groupe'+(nextUnlock()?' · prochain déblocage à '+nextUnlock()+' ⭐':' · tout est débloqué !');
// Défis de groupe
function chMenu(){const g=groups.find(x=>'#'+x.id===cur);if(!g)return;
 $('#chw').textContent=winsTxt();const b=$('#chb');b.replaceChildren();
 [['calc','⚡ Calcul éclair'],['word','🔀 Mot mélangé'],['type','⌨️ Course de frappe'],['guess','🎯 Nombre mystère']].forEach(([k,l])=>b.append(h('button',{textContent:l,onclick:()=>{tx({t:'cstart',g:g.id,kind:k});$('#chm').style.display='none'}})));
 const l=$('#chl');l.replaceChildren();const w=(g.wins||[]).slice().sort((a,b)=>b.n-a.n);
 if(!w.length)l.textContent='Aucune victoire pour l’instant. À toi de jouer !';
 w.forEach((x,i)=>l.append(h('div',{style:'display:flex;gap:8px;padding:3px 0'},h('span',{textContent:['🥇','🥈','🥉'][i]||'•'}),h('span',{textContent:x.name,style:'flex:1;text-align:left'}),h('b',{textContent:'⭐ '+x.n}))));
 $('#chm').style.display='grid'}
function chUpdate(){const f=$('#cd');if(CH&&Date.now()>=CH.end){CH=null;list()}
 if(!CH||CH.g!==cur){f.hidden=true;return}
 f.hidden=false;$('#cdq').textContent='🎮 '+CH.q;$('#cdt').textContent='⏱️ '+Math.max(0,Math.ceil((CH.end-Date.now())/1000))+' s · lancé par '+CH.by;$('#cda').inputMode=CH.kind==='calc'||CH.kind==='guess'?'numeric':'text'}
setInterval(chUpdate,500);
$('#cd').onsubmit=e=>{e.preventDefault();const a=$('#cda').value.trim();if(!a||!CH)return;tx({t:'cans',g:CH.g.slice(1),id:CH.id,a});$('#cda').value=''};
ephUi();
/* ---------- Mot de passe oublié ---------- */
$('#fg').onclick=()=>{$('#rcn').value=$('#n').value;$('#rck').value=$('#rcp').value='';$('#rc').style.display='grid'};
$('#rcx').onclick=()=>$('#rc').style.display='none';
$('#rcf').onsubmit=e=>{e.preventDefault();tx({t:'recover',name:$('#rcn').value,code:$('#rck').value,pw:$('#rcp').value})};
function showRec(m){$('#rc').style.display='none';$('#rct').textContent=m.reset?'🔑 Mot de passe changé ! Voici ton nouveau code de secours':'🔑 Ton code de secours';$('#rcc').textContent=m.code;$('#rcm').style.display='grid'}
$('#rcy').onclick=()=>{const c=$('#rcc').textContent;(navigator.clipboard?navigator.clipboard.writeText(c):Promise.reject()).then(()=>toast('Copié ✓'),()=>toast('Copie impossible : note-le à la main'))};
$('#rcz').onclick=()=>{$('#rcm').style.display='none';$('#rcc').textContent=''};
$('#acrec').onclick=()=>{if(!$('#acp').value)return toast('Saisis ton mot de passe actuel dans le premier champ');tx({t:'recgen',pw:$('#acp').value});$('#acp').value=''};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
connect();
