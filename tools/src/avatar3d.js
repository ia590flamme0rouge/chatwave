import {WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,SphereGeometry,CapsuleGeometry,TorusGeometry,CylinderGeometry,ConeGeometry,CircleGeometry,BoxGeometry,MeshToonMaterial,MeshBasicMaterial,DataTexture,RedFormat,NearestFilter,DirectionalLight,AmbientLight,BackSide,CanvasTexture,SRGBColorSpace} from 'three';

const SK=['#ffdcb5','#f1c27d','#d9a066','#b57b4f','#8d5524','#5c3a1e'],HC=['#2b1b12','#6b4423','#c8902b','#e8d28b','#c0392b','#7b4fe0','#2d9cdb','#f2f2f2'],TC=['#ff4f8b','#2d9cdb','#27ae60','#f2c94c','#9b51e0','#e63946','#222222','#ffffff'];
const ok=(()=>{try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch{return false}})();
let GM=null;
const tm=c=>new MeshToonMaterial({color:c,gradientMap:GM}),bm=c=>new MeshBasicMaterial({color:c});
const mesh=(g,m,p=[0,0,0],s=[1,1,1])=>{const o=new Mesh(g,m);o.position.set(...p);o.scale.set(...s);return o};
const outline=(o,k=1.05)=>{const l=new Mesh(o.geometry,new MeshBasicMaterial({color:0x1a0f24,side:BackSide}));l.scale.setScalar(k);o.add(l)};

function build(a){
  const sk=SK[a.sk|0]||SK[0],hc=HC[a.hc|0]||HC[0],tc=TC[a.top|0]||TC[0],hr=a.hair|0,e=a.eyes|0,m=a.mouth|0,x=a.acc|0;
  const root=new Group(),head=new Group(),R={root,head,flame:[],eyes:[]};
  head.position.y=1.0;
  const body=mesh(new CapsuleGeometry(.62,.45,6,20),tm(tc),[0,-.55,0],[1,1,.78]);outline(body);root.add(body);
  const arm=s=>{const g=new Group();g.position.set(s*.7,-.05,0);g.rotation.z=s*.18;
    const up=mesh(new CapsuleGeometry(.17,.42,4,12),tm(tc),[0,-.32,0]);outline(up,1.12);
    const hd=mesh(new SphereGeometry(.19,16,12),tm(sk),[0,-.72,0]);outline(hd,1.12);g.add(up,hd);root.add(g);return g};
  R.armR=arm(1);R.armL=arm(-1);
  const hd=mesh(new SphereGeometry(1,40,28),tm(sk),[0,0,0],[1,.94,.94]);outline(hd,1.035);head.add(hd);
  [-1,1].forEach(s=>head.add(mesh(new SphereGeometry(.2,16,12),tm(sk),[s*.96,-.02,0],[.6,1,.8])));
  // yeux
  const dot=()=>mesh(new SphereGeometry(.1,16,12),bm(0x222222),[0,0,0],[1,1.35,.45]);
  const happy=()=>{const t=mesh(new TorusGeometry(.13,.034,8,20,Math.PI),bm(0x222222));t.position.y=-.04;return t};
  const wide=()=>{const g=new Group();g.add(mesh(new SphereGeometry(.17,16,12),bm(0xffffff),[0,0,0],[1,1.15,.4]),mesh(new SphereGeometry(.09,16,12),bm(0x222222),[0,0,.05],[1,1,.5]));return g};
  [-1,1].forEach(s=>{const g=new Group();g.position.set(s*.38,.08,.9);g.rotation.y=s*.25;
    g.add(e===0?dot():e===1?happy():e===2?wide():(s<0?dot():happy()));head.add(g);R.eyes.push(g)});
  // bouche
  const red=0x7a2230;let ms;
  if(m===0){ms=mesh(new TorusGeometry(.2,.03,8,20,Math.PI),bm(red),[0,-.2,.9]);ms.rotation.z=Math.PI}
  else if(m===1)ms=mesh(new CircleGeometry(.24,24,Math.PI,Math.PI),bm(red),[0,-.28,.9]);
  else if(m===2)ms=mesh(new BoxGeometry(.3,.035,.02),bm(red),[0,-.34,.9]);
  else ms=mesh(new CircleGeometry(.1,20),bm(red),[0,-.34,.9],[1,1.2,1]);
  head.add(ms);R.mouth=ms;
  R.talk=mesh(new CircleGeometry(.2,24),bm(red),[0,-.36,.91],[1,.1,1]);R.talk.visible=false;head.add(R.talk);
  [-1,1].forEach(s=>{const c=mesh(new CircleGeometry(.12,16),new MeshBasicMaterial({color:0xff8aa0,transparent:true,opacity:.35}),[s*.62,-.18,.72]);c.rotation.y=s*.75;head.add(c)});
  // cheveux
  const cap=(r,ph)=>mesh(new SphereGeometry(r,40,20,0,Math.PI*2,0,Math.PI*ph),tm(hc),[0,0,0],[1,.97,.97]);
  if(hr>=1&&hr!==4){const c=cap(1.05,.36);outline(c,1.03);head.add(c)}
  if(hr===2){head.add(mesh(new SphereGeometry(1,28,20),tm(hc),[0,-.3,-.35],[1.03,1.15,.7]));
    [-1,1].forEach(s=>head.add(mesh(new CapsuleGeometry(.17,.55,4,12),tm(hc),[s*.93,-.42,.02])))}
  if(hr===3)[[-.8,.55,.1],[-.5,.85,.2],[0,.98,.1],[.5,.85,.2],[.8,.55,.1],[-.6,.6,-.6],[.6,.6,-.6],[0,.75,-.7]].forEach(p=>head.add(mesh(new SphereGeometry(.38,16,12),tm(hc),p)));
  if(hr===4)for(let i=0;i<5;i++){const z=.5-i*.25;head.add(mesh(new ConeGeometry(.17,.6,12),tm(hc),[0,.9-z*z*.3+.2,z]))}
  if(hr===5)head.add(mesh(new SphereGeometry(.34,16,12),tm(hc),[0,1.05,-.25]));
  // accessoires
  if(x===1){[-1,1].forEach(s=>head.add(mesh(new TorusGeometry(.2,.026,8,24),bm(0x222222),[s*.38,.08,.93])));head.add(mesh(new BoxGeometry(.2,.03,.03),bm(0x222222),[0,.1,.94]))}
  if(x===2){const c=mesh(new SphereGeometry(1.1,40,20,0,Math.PI*2,0,Math.PI*.34),tm(0xe63946),[0,0,0],[1,.97,.97]);outline(c,1.03);head.add(c);
    head.add(mesh(new CylinderGeometry(.62,.62,.06,24,1,false,-Math.PI/2,Math.PI),tm(0xb02a37),[0,.5,.7]))}
  if(x===3)[[0,1.35,.9,.32],[-.25,1.15,.6,.2],[.25,1.15,.6,.2]].forEach(([px,py,h,r])=>{const f=mesh(new ConeGeometry(r,h,12),bm(py>1.3?0xff3b30:0xff9500),[px,py,0]);head.add(f);R.flame.push(f)});
  root.add(head);return R;
}
const ease=u=>u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
function gradTex(bg){
  const cs=(bg.match(/#[0-9a-f]{6}/gi)||['#3a0f5c','#ffb347']),c=document.createElement('canvas');c.width=2;c.height=256;
  const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);cs.forEach((col,i)=>gr.addColorStop(i/(cs.length-1||1),col));g.fillStyle=gr;g.fillRect(0,0,2,256);
  const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;return t;
}
function create(o){
  if(!GM){GM=new DataTexture(new Uint8Array([120,190,255]),3,1,RedFormat);GM.minFilter=GM.magFilter=NearestFilter;GM.needsUpdate=true}
  const el=o.el||null,W=o.w||(el&&el.clientWidth)||300,H=o.h||(el&&el.clientHeight)||280;
  const r=new WebGLRenderer({antialias:true,alpha:!o.bg,powerPreference:'low-power'});
  r.setPixelRatio(Math.min(window.devicePixelRatio||1,2));r.setSize(W,H,false);
  const cv=r.domElement;if(el){cv.style.cssText='width:100%;height:100%;display:block;touch-action:pan-y';el.appendChild(cv)}
  const sc=new Scene(),cam=new PerspectiveCamera(30,W/H,.1,50);cam.position.set(0,.55,8.8);cam.lookAt(0,.55,0);
  if(o.bg)sc.background=gradTex(o.bg);
  const dl=new DirectionalLight(0xffffff,2.4);dl.position.set(2,4,5);sc.add(dl,new AmbientLight(0xffffff,1.5));
  let R=null,cfg=o.cfg||{},mo=0,em=null,yaw=0,drag=false,lx=0,nextBlink=2,blinkT=-9,raf=0,dead=false;
  const rebuild=()=>{if(R)sc.remove(R.root);R=build(cfg);sc.add(R.root)};rebuild();
  const down=e=>{drag=true;lx=e.clientX;try{cv.setPointerCapture(e.pointerId)}catch{}},up=()=>{drag=false},mv=e=>{if(drag){yaw+=(e.clientX-lx)*.012;lx=e.clientX}};
  if(o.drag!==false){cv.addEventListener('pointerdown',down);cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointermove',mv)}
  let ro=null;if(el&&window.ResizeObserver){ro=new ResizeObserver(()=>{const w=el.clientWidth,h=el.clientHeight;if(w&&h){r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}});ro.observe(el)}
  const api={canvas:cv,
    setCfg(c){cfg=c;rebuild()},
    setMouth(v){mo=v},
    emote(n){em={n,t0:api.t||0}},
    frame(t){
      api.t=t;if(!drag)yaw*=.97;
      if(t>nextBlink){blinkT=t;nextBlink=t+2.5+Math.random()*2.5}
      const bt=t-blinkT,bl=bt<.16?1-Math.abs(bt-.08)/.08:0;
      let ry=Math.sin(t*.9)*.14+yaw,by=Math.sin(t*2.2)*.03,hz=Math.sin(t*1.3)*.03,aR=.18,aL=-.18,m=mo;
      if(em){const et=t-em.t0;
        if(em.n==='wave'){if(et>2.2)em=null;else aR=2.5+Math.sin(et*11)*.3}
        else if(em.n==='dance'){if(et>3.5)em=null;else{ry+=Math.sin(et*6)*.5;by+=Math.abs(Math.sin(et*7))*.18;aR=1.6+Math.sin(et*7)*.9;aL=-(1.6+Math.cos(et*7)*.9);hz=Math.sin(et*7)*.12}}
        else if(em.n==='laugh'){if(et>1.8)em=null;else{hz=Math.sin(et*32)*.05;by+=Math.abs(Math.sin(et*16))*.05;m=Math.max(m,.7+.3*Math.sin(et*20))}}
        else if(em.n==='spin'){if(et>1.1)em=null;else ry+=ease(et/1.1)*Math.PI*2}}
      R.root.rotation.y=ry;R.root.position.y=by;R.head.rotation.z=hz;
      R.armR.rotation.z+=(aR-R.armR.rotation.z)*.3;R.armL.rotation.z+=(aL-R.armL.rotation.z)*.3;
      R.eyes.forEach(g=>g.scale.y=1-.9*bl);
      R.flame.forEach((f,i)=>f.scale.y=1+Math.sin(t*9+i*2)*.14);
      const talk=m>.06;R.talk.visible=talk;R.mouth.visible=!talk;if(talk)R.talk.scale.set(1+m*.15,.15+m*1.1,1);
      r.render(sc,cam)},
    start(){const loop=t=>{if(dead)return;api.frame(t/1000);raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop)},
    stop(){cancelAnimationFrame(raf)},
    dispose(){dead=true;cancelAnimationFrame(raf);ro&&ro.disconnect();r.dispose();try{r.forceContextLoss()}catch{}cv.remove()}};
  return api;
}
window.Avatar3D={ok:()=>ok,create};
