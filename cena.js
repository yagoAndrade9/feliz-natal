/* Cena 3D. Os modelos (modelos.json) foram esculpidos por funções de distância; aqui eles ganham material, pelo, ossos e luz. */
(async()=>{
const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
try{
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),lin=c=>new T.Color(c).convertSRGBToLinear();
let sem=11;const rnd=(a=0,b=1)=>{sem=(sem*16807)%2147483647;return a+(sem/2147483647)*(b-a)};
const R=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
R.physicallyCorrectLights=true;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.86;R.outputEncoding=T.sRGBEncoding;
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
R.domElement.setAttribute('role','img');R.domElement.setAttribute('aria-label','Ivanildo de Papai Noel acenando em um trenó puxado por renas, na frente da lua cheia');
document.body.prepend(R.domElement);

/* ---------- carregar ---------- */
const carga=document.getElementById('carga');
const resp=await fetch('modelos.json');let bruto='';
if(resp.body?.getReader){const l=resp.body.getReader(),d=new TextDecoder();let n=0;for(;;){const{done,value}=await l.read();if(done)break;n+=value.length;bruto+=d.decode(value,{stream:true});carga.style.setProperty('--p',Math.min(1,n/1.6e6))}}else bruto=await resp.text();
const tex=(u,srgb)=>new Promise((ok,er)=>new T.TextureLoader().load(u,t=>{if(srgb)t.encoding=T.sRGBEncoding;t.anisotropy=8;ok(t)},undefined,er));
const[tLua,tRamo,tTreno,tTrenoRM,tRosto]=await Promise.all([tex('lua.webp',1),tex('ramo.png',1),tex('treno.jpg',1),tex('treno-rm.png'),tex('ivanildo.png',1)]);
const bin=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,mod={};
for(const o of JSON.parse(bruto)){
 const g=new T.BufferGeometry(),p=new Int16Array(bin(o.p)),n=new Int8Array(bin(o.n)),P=new Float32Array(p.length),N=new Float32Array(p.length);
 for(let i=0;i<p.length;i++){P[i]=p[i]/32767*o.s;N[i]=n[i]/127}
 g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));
 g.setIndex(new T.BufferAttribute(o.big?new Uint32Array(bin(o.i)):new Uint16Array(bin(o.i)),1));
 if(o.c)g.setAttribute('color',new T.BufferAttribute(Float32Array.from(new Uint8Array(bin(o.c)),v=>(v/255)**2.2),3));
 if(o.l)g.setAttribute('aL',new T.BufferAttribute(new Uint8Array(bin(o.l)),1,true));
 if(o.uv)g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(bin(o.uv)),2,true));
 if(o.si){g.setAttribute('skinIndex',new T.BufferAttribute(Uint16Array.from(new Uint8Array(bin(o.si))),4));g.setAttribute('skinWeight',new T.BufferAttribute(Float32Array.from(new Uint8Array(bin(o.sw)),v=>v/255),4))}
 mod[o.name]={g,...o};
}

/* ---------- materiais ---------- */
const RUIDO=`float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 vn3(vec3 p){return vec3(vn(p),vn(p+17.3),vn(p+41.7))-.5;}\n`;
// textura em relevo direto no material: trama do tecido, couro, neve, madeira
function relevo(m,{f=60,a=.3,rim=0,brilho=0,corte=-99,mancha=0,fxyz=[1,1,1]}){
 m.onBeforeCompile=s=>{
  s.uniforms.uR={value:new T.Vector4(f,a,rim,brilho)};s.uniforms.uC={value:new T.Vector2(corte,mancha)};s.uniforms.uF={value:new T.Vector3(...fxyz)};
  s.vertexShader='varying vec3 vRest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;\n#ifdef USE_INSTANCING\nvRest+=instanceMatrix[3].xyz;\n#endif');
  s.fragmentShader='varying vec3 vRest;uniform vec4 uR;uniform vec2 uC;uniform vec3 uF;\n'+RUIDO+s.fragmentShader
   .replace('#include <clipping_planes_fragment>','if(vRest.y<uC.x)discard;')
   .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=1.+uC.y*(vn(vRest*3.)+.6*vn(vRest*9.)-.8);')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nfloat perto=clamp(26./length(vViewPosition)-.7,0.,1.);normal=normalize(normal+uR.y*perto*(vn3(vRest*uF*uR.x)+.6*vn3(vRest*uF*uR.x*2.3)));')
   .replace('#include <tonemapping_fragment>',`float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);gl_FragColor.rgb+=diffuseColor.rgb*fr*uR.z;
    if(uR.w>0.){float g=h13(floor(vRest*38.));gl_FragColor.rgb+=uR.w*step(.9965,g)*pow(clamp(dot(normal,normalize(vec3(fract(g*713.)-.5,.8,fract(g*97.)))),0.,1.),8.);}
    #include <tonemapping_fragment>`)};
 return m}
const std=(c,o={})=>new T.MeshStandardMaterial({color:lin(c),roughness:.7,...o});
const M={
 veludo:relevo(std('#8c0c14',{roughness:.92,skinning:true,envMapIntensity:.6}),{f:95,a:.5,rim:.75,mancha:.3}),
 gorro:relevo(std('#8c0c14',{roughness:.92,side:T.DoubleSide,envMapIntensity:.6}),{f:95,a:.5,rim:.75,mancha:.3,corte:-.02}),
 couro:relevo(std('#120f0f',{roughness:.42}),{f:42,a:.28}),
 luva:relevo(std('#f1ece2',{roughness:.95}),{f:85,a:.4,rim:.3}),
 arreio:relevo(std('#5d1016',{roughness:.5}),{f:42,a:.25}),
 ouro:relevo(std('#ffc561',{metalness:1,roughness:.2}),{f:9,a:.05}),
 juta:relevo(std('#7a5836',{roughness:1}),{f:55,a:.75,rim:.25,mancha:.35}),
 chifre:relevo(std('#8a6d4f',{roughness:.6}),{f:26,a:.35,mancha:.7,fxyz:[1,.35,1]}),
 olho:new T.MeshPhysicalMaterial({color:lin('#0b0706'),roughness:.05,clearcoat:1}),
 neve:relevo(std('#ccd9ee',{roughness:.88,envMapIntensity:.7}),{f:2.2,a:.16,brilho:1.6}),
 tronco:relevo(std('#4a3220',{roughness:.95}),{f:14,a:.6,mancha:.5,fxyz:[.3,1,1]}),
 pedra:relevo(std('#6b6660',{roughness:1}),{f:5,a:.7,mancha:.5}),
 laca:new T.MeshPhysicalMaterial({map:tTreno,roughness:1,metalness:1,roughnessMap:tTrenoRM,metalnessMap:tTrenoRM,clearcoat:.85,clearcoatRoughness:.07})
};
// pelo em camadas: cada instância é uma casca mais afastada da pele
const pelos=[];
function pelo(g0,{n=16,comp=.06,dens=80,cor='#ffffff',vento=[0,-.35,0],osso=null,tufo=.5}){
 const g=new T.InstancedBufferGeometry();for(const k in g0.attributes)g.setAttribute(k,g0.attributes[k]);g.setIndex(g0.index);
 if(!g.attributes.aL)g.setAttribute('aL',new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1),1));
 g.setAttribute('aS',new T.InstancedBufferAttribute(Float32Array.from({length:n},(_,i)=>i/(n-1)),1));g.instanceCount=n;
 const m=new T.MeshStandardMaterial({color:lin(cor),roughness:.95,vertexColors:!!g0.attributes.color,skinning:!!osso});
 m.onBeforeCompile=s=>{s.uniforms.uP={value:new T.Vector3(comp,dens,tufo)};s.uniforms.uV={value:new T.Vector3(...vento)};
  s.vertexShader='attribute float aS,aL;varying float vS,vL;varying vec3 vRest;uniform vec3 uP,uV;\n'+RUIDO+s.vertexShader.replace('#include <begin_vertex>','vS=aS;vRest=position;vec3 dir=normal+uP.z*2.*vn3(position*9.)*aS+uV*aS;vec3 transformed=position+normalize(dir)*aS*aL*uP.x;vL=aL;');
  s.fragmentShader='varying float vS,vL;varying vec3 vRest;uniform vec3 uP;\n'+RUIDO+s.fragmentShader
   .replace('#include <clipping_planes_fragment>','vec3 q=vRest*uP.y,ce=floor(q);float h=h13(ce),al=.45+.55*h;vec3 ff=fract(q)-.5-.35*(vec3(h,fract(h*57.),fract(h*131.))-.5);if(vS>0.&&(vL<.07||vS>al||length(ff)>.72*(1.-vS/al)+.08))discard;')
   .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(.42,1.1,pow(vS,.8))*(.82+.3*h);')
   .replace('#include <tonemapping_fragment>','float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.5);gl_FragColor.rgb+=diffuseColor.rgb*fr*.5*vS;\n#include <tonemapping_fragment>')};
 const o=osso?new T.SkinnedMesh(g,m):new T.Mesh(g,m);o.receiveShadow=true;o.frustumCulled=false;pelos.push([g,n]);return o}

/* ---------- ajudantes ---------- */
const cena=new T.Scene(),cam=new T.PerspectiveCamera(33,1,.3,260);
const FOG=[.36,.45,.60];cena.fog=new T.Fog(new T.Color(...FOG),26,105);
const grupo=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
const add=(p,g,m,x=0,y=0,z=0,s=1)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.setScalar(s);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const curva=(p,f=false)=>new T.CatmullRomCurve3(p.map(a=>V(...a)),f);
const tubo=(p,pts,r,m,n=60,k=12,f=false)=>add(p,new T.TubeGeometry(curva(pts,f),n,r,k,f),m);
// tubo que afina: chifres e hastes
function afina(p,pts,r0,r1,m,n=22,k=9){const c=curva(pts),g=new T.TubeGeometry(c,n,1,k),a=g.attributes.position;for(let i=0;i<=n;i++){const q=c.getPointAt(i/n),r=r0+(r1-r0)*(i/n)**1.3;for(let j=0;j<=k;j++){const u=i*(k+1)+j;a.setXYZ(u,q.x+(a.getX(u)-q.x)*r,q.y+(a.getY(u)-q.y)*r,q.z+(a.getZ(u)-q.z)*r)}}return add(p,g,m)}
// tira de couro que contorna o corpo
function tira(p,pts,h,e,m){const n=pts.length,v=[],id=[],S=[[-1,0],[-.8,1],[.8,1],[1,0],[.8,-.6],[-.8,-.6]],k=S.length;pts.forEach((q,i)=>{const a=pts[(i+1)%n],b=pts[(i-1+n)%n],tx=a[0]-b[0],tz=a[2]-b[2],l=Math.hypot(tx,tz)||1,nx=-tz/l,nz=tx/l,s=(nx*q[0]+nz*q[2])<0?-1:1;for(const[y,o]of S)v.push(q[0]+nx*s*(e*o+.012),q[1]+y*h/2,q[2]+nz*s*(e*o+.012))});for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=i*k+j,b=i*k+(j+1)%k,c=((i+1)%n)*k+j,d=((i+1)%n)*k+(j+1)%k;id.push(a,c,b,b,c,d)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(id);g.computeVertexNormals();const o=add(p,g,m);m.side=T.DoubleSide;return o}
const brilhoTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),q=x.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'#fff');q.addColorStop(.12,'#ffffffb0');q.addColorStop(.35,'#ffffff30');q.addColorStop(1,'#fff0');x.fillStyle=q;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
const clarao=(p,cor,s,op,x,y,z)=>{const o=new T.Sprite(new T.SpriteMaterial({map:brilhoTex,color:lin(cor),blending:T.AdditiveBlending,transparent:true,opacity:op,depthWrite:false,fog:false,toneMapped:false}));o.scale.setScalar(s);o.position.set(x,y,z);p.add(o);return o};

/* ---------- luz ---------- */
{const e=new T.Scene();const g=new T.Mesh(new T.SphereGeometry(20,32,16),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){vec3 c=mix(vec3(.30,.22,.20),vec3(.045,.10,.24),smoothstep(-.05,.5,p.y));c=mix(vec3(.20,.27,.40),c,smoothstep(-.25,.02,p.y));gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}'}));e.add(g);
const p=(c,i,w,h,x,y,z)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:lin(c).multiplyScalar(i),side:T.DoubleSide}));o.position.set(x,y,z);o.lookAt(0,0,0);e.add(o)};
p('#ffdcae',9,5,9,11,6,9);p('#bcd6ff',5,7,7,-10,7,-9);p('#fff1d8',5,12,1.2,-6,9,10);p('#ffb46a',5,3,3,-12,0,6);
const pm=new T.PMREMGenerator(R);cena.environment=pm.fromScene(e,.03).texture;pm.dispose()}
const sol=new T.DirectionalLight(lin('#ffd2a0'),3.0);sol.position.set(5.5,7.5,9);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);Object.assign(sol.shadow.camera,{left:-5,right:7.5,top:5,bottom:-4,near:1,far:26});sol.shadow.bias=-.0006;sol.shadow.normalBias=.025;sol.shadow.radius=3;cena.add(sol,sol.target);
const luar=new T.DirectionalLight(lin('#a9ccff'),4.2);luar.position.set(-4,6,-10);cena.add(luar);
cena.add(new T.HemisphereLight(lin('#8fb2e8'),lin('#55688f'),.42));

/* ---------- céu ---------- */
const relogio={value:0};
const ceu=new T.Mesh(new T.SphereGeometry(200,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{t:relogio},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:'varying vec3 p;uniform float t;'+RUIDO+`void main(){vec3 d=normalize(p);float y=d.y;
 vec3 c=mix(vec3(.80,.60,.50),vec3(.50,.51,.62),smoothstep(-.02,.09,y));c=mix(c,vec3(.17,.31,.52),smoothstep(.05,.24,y));c=mix(c,vec3(.035,.085,.20),smoothstep(.16,.62,y));
 float nu=vn(d*vec3(5.,22.,5.)+vec3(t*.01,0.,0.))*.6+vn(d*vec3(11.,50.,11.))*.4;c=mix(c,vec3(.72,.58,.58),.30*smoothstep(.52,.8,nu)*smoothstep(.34,.06,y));
 for(int k=0;k<2;k++){vec3 q=d*(k==0?150.:260.),i=floor(q);float h=h13(i);vec3 o=vec3(fract(h*91.),fract(h*317.),fract(h*733.))*.6+.2;float r=length(fract(q)-o);float b=step(k==0?.988:.975,h)*smoothstep(.17,.0,r)*(.45+.55*fract(h*1731.))*(.75+.25*sin(t*2.+h*900.));c+=b*vec3(.95,.95,1.)*smoothstep(.12,.4,y);}
 gl_FragColor=vec4(c,1.);}`}));cena.add(ceu);
const lua=grupo(cena);{const l=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:tLua,transparent:true,fog:false,toneMapped:false,color:new T.Color(1.32,1.24,1.1)}));l.renderOrder=1;lua.add(l);const h=clarao(lua,'#ffdca8',5.6,.36,0,0,-.4);h.renderOrder=0}

/* ---------- vale: tudo se repete a cada L para o voo não ter fim ---------- */
const L=130,mundo=grupo(cena,0,-8.4,0);mundo.rotation.y=-.16;const rolo=grupo(mundo);
const alt=(x,z)=>{const a=x/L*6.28318;return 1.5*Math.sin(a*2+z*.07)+1.1*Math.sin(a*5-z*.11+1)+.55*Math.sin(a*11+z*.19+2)+.22*Math.sin(a*23+z*.37)+Math.max(0,-z-34)*.13+Math.max(0,z+2)*-.2};
for(const c of[0,1]){const g=new T.PlaneGeometry(L,100,190,120);g.rotateX(-Math.PI/2);g.translate(L*c-L/2+L/2-65+0,0,-40);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,alt(p.getX(i),p.getZ(i)));g.computeVertexNormals();const o=new T.Mesh(g,M.neve);rolo.add(o)}
const vila=[[-52,-25],[-45,-30],[-38,-24],[-20,-33],[-12,-28],[8,-25],[15,-31],[22,-26],[37,-34],[44,-27],[58,-30]];
// pinheiros: ramos com agulhas e neve
{const v=[],n=[],u=[],id=[];const NI=23;for(let k=0;k<NI;k++){const f=k/(NI-1),y=.08+f*.9,r=(1-f)**.85*.30+.02,nb=Math.round(10-f*5);for(let b=0;b<nb;b++){const a=b/nb*6.283+k*1.31+rnd(-.2,.2),rr=r*rnd(.85,1.15),ca=Math.cos(a),sa=Math.sin(a),w=rr*.5+.012,q=v.length/3;for(let s=0;s<3;s++){const t=s/2,R0=rr*t,yy=y+.05*(1-f)-rr*(.30*t+.30*t*t)*(1-f*.55);for(const e of[-1,1]){v.push(ca*R0-sa*w*e*(.55+.45*Math.sin(t*2.6)),yy-Math.abs(e)*.0,sa*R0+ca*w*e*(.55+.45*Math.sin(t*2.6)));const N=V(ca*.75,.75,sa*.75).normalize();n.push(N.x,N.y,N.z);u.push(e*.42+.5,t*.97+.02)}if(s)id.push(q+s*2-2,q+s*2-1,q+s*2,q+s*2-1,q+s*2+1,q+s*2)}}}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(id);
const mat=new T.MeshStandardMaterial({map:tRamo,alphaTest:.42,side:T.DoubleSide,roughness:.95,envMapIntensity:.7});
mat.onBeforeCompile=s=>{s.vertexShader='varying float vH;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvH=length(position.xz)/(.33*(1.05-position.y));');s.fragmentShader='varying float vH;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(.16,1.12,smoothstep(.1,1.,vH));').replace('faceDirection = gl_FrontFacing ? 1.0 : - 1.0','faceDirection = 1.0')};
const N=330,im=new T.InstancedMesh(g,mat,N*2),tr=new T.InstancedMesh(new T.CylinderGeometry(.006,.024,.8,6).translate(0,.38,0),M.tronco,N*2),o=new T.Object3D();im.frustumCulled=tr.frustumCulled=false;let k=0;
while(k<N){const x=rnd(-L/2,L/2),z=-3-rnd()**1.25*70,cl=Math.sin(x/L*6.283*3+1)+Math.sin(x/L*6.283*7+z*.13);if(cl<rnd(-1.7,.9)||vila.some(([a,b])=>[0,L,-L].some(e=>Math.abs(x-a+e)<4.2&&z>b-3.5&&z<b+13)))continue;const s=rnd(3.2,7.2)*(z<-40?1.2:1);for(const c of[0,1]){o.position.set(x+c*L,alt(x,z)-.15,z);o.rotation.set(rnd(-.03,.03),rnd(0,6),rnd(-.03,.03));o.scale.set(s*1.02,s,s*1.02);o.updateMatrix();im.setMatrixAt(k+c*N,o.matrix);tr.setMatrixAt(k+c*N,o.matrix)}k++}
rolo.add(im,tr)}
// vilarejo
const jan=new T.MeshBasicMaterial({color:lin('#ffc36b').multiplyScalar(1.6)}),caixa=new T.BoxGeometry(1,1,1),tora=new T.CylinderGeometry(.13,.13,1,10).rotateZ(Math.PI/2);
const luzV=[],corV=[];
function telhado(w,d,h,e){const f=new T.Shape();f.moveTo(-w/2,0);f.quadraticCurveTo(-w*.2,h*.62,0,h);f.quadraticCurveTo(w*.2,h*.62,w/2,0);f.lineTo(w/2-.08,-.03);f.lineTo(0,h-e);f.lineTo(-w/2+.08,-.03);return new T.ExtrudeGeometry(f,{depth:d,bevelEnabled:true,bevelSize:.09,bevelThickness:.12,bevelSegments:4,curveSegments:8}).translate(0,0,-d/2)}
function casa(p,igreja){const w=3.4,d=2.6,h=1.7;for(let i=0;i<7;i++){for(const z of[-d/2,d/2]){const o=add(p,tora,M.tronco,0,.13+i*.25,z);o.scale.x=w+.4}for(const x of[-w/2,w/2]){const o=add(p,tora,M.tronco,x,.25+i*.25,0);o.rotation.y=Math.PI/2;o.scale.x=d+.4}}
 const F=new T.Shape();F.moveTo(-d/2-.1,0);F.lineTo(0,1.45);F.lineTo(d/2+.1,0);const ti=add(p,new T.ExtrudeGeometry(F,{depth:w-.1,bevelEnabled:false}).translate(0,0,-w/2+.05),M.tronco,0,h+.05,0);ti.rotation.y=Math.PI/2;
 const te=add(p,telhado(d+1.3,w+.7,1.85,.32),M.neve,0,h-.12,0);te.rotation.y=Math.PI/2;
 for(const x of[-1,1]){const j=add(p,caixa,jan,x,.95,d/2+.1);j.scale.set(.56,.6,.05);for(const[a,b,sx,sy]of[[0,0,.05,.66],[0,0,.62,.05],[-.3,0,.07,.72],[.3,0,.07,.72],[0,.33,.7,.07],[0,-.33,.76,.1]]){const q=add(p,caixa,M.tronco,x+a,.95+b,d/2+.14);q.scale.set(sx,sy,.06)}}
 const po=add(p,caixa,M.arreio,0,.68,d/2+.12);po.scale.set(.62,1.3,.08);
 if(igreja){const t=add(p,caixa,M.tronco,-1.5,2.4,0);t.scale.set(1.2,4.6,1.2);add(p,new T.ConeGeometry(1.05,2.6,4,1).rotateY(Math.PI/4),M.neve,-1.5,5.9,0);const j=add(p,caixa,jan,-1.5,3.7,.61);j.scale.set(.34,.7,.05)}
 else{const c=add(p,caixa,M.pedra,.9,3.05,-.4);c.scale.set(.5,1.5,.5);const n=add(p,caixa,M.neve,.9,3.85,-.4);n.scale.set(.6,.14,.6)}}
vila.forEach(([x,z],i)=>{const b=grupo(rolo,x,alt(x,z)-.12,z);casa(b,i===6);b.rotation.y=rnd(-.5,.5);b.scale.setScalar(rnd(.8,1));const c=b.clone();c.position.x+=L;rolo.add(c);b.updateMatrixWorld(true);for(const j of[-1,1])for(const e of[0,L]){const q=V(j,.95,1.6).applyAxisAngle(V(0,1,0),b.rotation.y).multiplyScalar(b.scale.x).add(b.position);luzV.push(q.x+e,q.y,q.z);corV.push(1,.62,.25,3.6)}
 // varal de luzes até o vizinho
 const w=vila[i+1];if(w&&Math.abs(w[0]-x)<9)for(let k=0;k<=16;k++){const f=k/16,X=x+(w[0]-x)*f,Z=z+(w[1]-z)*f+3,Y=Math.max(alt(X,Z)+.6,alt(x,z)*(1-f)+alt(...w)*f+2.4-Math.sin(f*Math.PI)*.7);for(const e of[0,L]){luzV.push(X+e,Y,Z);corV.push(1,.72,.38,.62)}}});
{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(luzV,3));g.setAttribute('cor',new T.Float32BufferAttribute(corV,4));rolo.add(Object.assign(new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{m:{value:brilhoTex},t:relogio,px:{value:1}},vertexShader:'attribute vec4 cor;varying vec3 c;uniform float px,t;void main(){c=cor.rgb*(.82+.18*sin(t*3.+position.x*5.));vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=cor.a*px/-p.z;}',fragmentShader:'uniform sampler2D m;varying vec3 c;void main(){gl_FragColor=vec4(c*texture2D(m,gl_PointCoord).a*.85,1.);}'})),{name:'luzes',frustumCulled:false}))}
// montanhas ao fundo
for(const[z,h,s,k]of[[-96,15,4,.0],[-118,25,9,.12]]){const g=new T.PlaneGeometry(330,46,260,30);const p=g.attributes.position;const f=(x,o)=>{let v=0,a=1,q=.045;for(let i=0;i<5;i++){v+=a*(1-Math.abs(Math.sin(x*q+o+i*1.7+1.3*Math.sin(x*q*.37+i))));a*=.5;q*=2.1}return v/1.9};for(let i=0;i<p.count;i++){const x=p.getX(i),t=(p.getY(i)+23)/46,H=f(x,s)*h;p.setXYZ(i,x+Math.sin(t*9+x*.3)*1.2*t,t*H-7,(1-t)*26+3*Math.sin(x*.5+t*14)*(1-t)+2*Math.sin(x*1.3-t*21)*(1-t))}g.computeVertexNormals();const o=new T.Mesh(g,relevo(std('#c9d8ee',{roughness:1}),{f:.5,a:.5}));o.material.fog=true;o.material.onBeforeCompile=(b=>s=>{b(s);s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>',`gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(${.40+k},${.46+k},${.60+k*.8}),${k?.78:.62});`)})(o.material.onBeforeCompile);o.position.set(0,-4,z);cena.add(o)}
// névoa baixa
const nevoa=[];{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');for(let i=0;i<46;i++){const a=rnd(50,206),b=rnd(96,160),r=rnd(18,48),q=x.createRadialGradient(a,b,0,a,b,r);q.addColorStop(0,'rgba(255,255,255,.13)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,256,256)}const t=new T.CanvasTexture(c);for(let i=0;i<20;i++){const s=new T.Sprite(new T.SpriteMaterial({map:t,color:new T.Color(.62,.70,.84),transparent:true,opacity:rnd(.35,.7),depthWrite:false,fog:false,toneMapped:false}));s.position.set(rnd(-60,60),rnd(-7,-2.8),rnd(-44,-8));s.scale.set(rnd(18,36),rnd(6,11),1);cena.add(s);nevoa.push(s)}}

/* ---------- trenó ---------- */
const S=grupo(cena);add(S,mod.treno.g,M.laca);
const larg=(x,y)=>.72+.2*Math.sin(Math.min(1.7,Math.max(0,y))/1.7*1.9)-.06*Math.min(2,Math.max(0,x-.9))**2;
for(const z of[1,-1]){
 tubo(S,mod.treno.borda.filter((_,i)=>i%3===0).map(([x,y])=>[x,y,z*(larg(x,y)-.015)]),.034,M.ouro,150,10);
 const zz=z*.74;
 afina(S,[[-2.35,-.5,zz],[-1.2,-.56,zz],[0,-.57,zz],[1.3,-.56,zz],[2.3,-.44,zz],[2.86,-.02,zz],[2.86,.46,zz],[2.5,.62,zz],[2.28,.4,zz],[2.42,.22,zz]],.048,.03,M.ouro,120,12);
 for(const x of[-1.25,.95]){afina(S,[[x-.42,-.55,zz],[x-.3,-.3,zz],[x-.02,-.14,zz*.95],[x,.12,zz*.9]],.034,.03,M.ouro);afina(S,[[x+.42,-.55,zz],[x+.3,-.3,zz],[x+.02,-.14,zz*.95],[x,.12,zz*.9]],.034,.03,M.ouro);add(S,new T.SphereGeometry(.055,16,12),M.ouro,x,-.14,zz*.95)}
}
for(const x of[-1.25,.95])tubo(S,[[x,-.14,-.7],[x,-.1,0],[x,-.14,.7]],.034,M.ouro,20);
// lanterna
const lant=grupo(S,1.98,1.2,.68);{const g=new T.CylinderGeometry(.1,.1,.24,20,1,true);add(lant,g,new T.MeshBasicMaterial({color:lin('#ffb75e').multiplyScalar(1.5)}),0,-.28,0).castShadow=false;add(lant,new T.CylinderGeometry(.045,.135,.09,20),M.ouro,0,-.12,0);add(lant,new T.CylinderGeometry(.13,.13,.035,20),M.ouro,0,-.41,0);for(let i=0;i<5;i++){const a=i*1.257;tubo(lant,[[Math.cos(a)*.115,-.4,Math.sin(a)*.115],[Math.cos(a)*.12,-.28,Math.sin(a)*.12],[Math.cos(a)*.115,-.15,Math.sin(a)*.115]],.009,M.ouro,6,6)}tubo(lant,[[0,-.08,0],[.05,0,0],[0,.06,0],[-.05,0,0]],.01,M.ouro,20,6,true);tubo(lant,[[-.08,.24,-.06],[.0,.2,0],[0,.05,0]],.016,M.ouro,14,8)}
const lz=new T.PointLight(lin('#ffa14a'),5,5,2);lz.position.set(0,-.28,.3);lant.add(lz);clarao(lant,'#ffa850',1.3,.3,0,-.28,.12);
// saco e presentes
{const s=add(S,mod.saco.g,M.juta,-1.12,.5,-.12,.92);s.rotation.y=.4;s.rotation.z=.08;tubo(S,Array.from({length:14},(_,i)=>{const a=i/14*6.283;return[-1.2+Math.cos(a)*.165,1.84+.012*Math.cos(a),-.12+Math.sin(a)*.165]}),.026,M.ouro,50,8,true)}
const papel=(f,a,b)=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle=a;x.fillRect(0,0,256,256);x.fillStyle=x.strokeStyle=b;f(x);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return relevo(new T.MeshPhysicalMaterial({map:t,roughness:.42,clearcoat:.35,clearcoatRoughness:.3}),{f:7,a:.07})};
const est=(x,cx,cy,r)=>{x.lineWidth=3;for(let i=0;i<6;i++){const a=i*1.047;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);for(const s of[-.5,.5]){x.moveTo(cx+Math.cos(a)*r*.6,cy+Math.sin(a)*r*.6);x.lineTo(cx+Math.cos(a+s)*r*.85,cy+Math.sin(a+s)*r*.85)}x.stroke()}};
const PAP=[papel(x=>{for(let i=0;i<9;i++)est(x,30+i%3*98,34+(i/3|0)*94,30)},'#123f31','#d9c79a'),papel(x=>{for(let i=-9;i<9;i++){x.save();x.translate(i*32,0);x.transform(1,0,-1,1,256,0);x.fillRect(0,0,13,256);x.restore()}},'#f2eadb','#a8141f'),papel(x=>{for(let i=0;i<4;i++){x.globalAlpha=.5;x.fillRect(i*64,0,26,256);x.fillRect(0,i*64,256,26);x.globalAlpha=.9;x.fillRect(i*64+42,0,3,256);x.fillRect(0,i*64+42,256,3)}},'#1b2f52','#c9d3e6'),papel(x=>{for(let i=0;i<32;i++){x.beginPath();x.arc(i%4*64+(i/4&1)*32+16,(i/4|0)*32+16,6,0,7);x.fill()}},'#8f1019','#ecd9a8')];
const cetim=['#c8963c','#0f5a3d','#b3141f','#e8dcc4'].map(c=>new T.MeshPhysicalMaterial({color:lin(c),roughness:.32,clearcoat:.3,side:T.DoubleSide,metalness:.15}));
const redonda=(()=>{const g=new T.BoxGeometry(1,1,1,8,8,8),p=g.attributes.position,n=g.attributes.normal,r=.045;for(let i=0;i<p.count;i++){const q=V(p.getX(i),p.getY(i),p.getZ(i)),c=q.clone().clamp(V(-.5+r,-.5+r,-.5+r),V(.5-r,.5-r,.5-r)),d=q.clone().sub(c);if(d.length()>1e-6){d.normalize();q.copy(c).addScaledVector(d,r)}p.setXYZ(i,q.x,q.y,q.z);if(d.lengthSq()>.5)n.setXYZ(i,d.x,d.y,d.z)}return g})();
const laco=(()=>{const v=[],id=[];const F=(pts,w)=>{const q=v.length/3;pts.forEach(([x,y,z],i)=>{const a=pts[Math.min(pts.length-1,i+1)],b=pts[Math.max(0,i-1)],tx=a[0]-b[0],tz=a[2]-b[2],l=Math.hypot(tx,tz)||1,k=w*(i<2||i>pts.length-3?.5:1);v.push(x-tz/l*k,y,z+tx/l*k,x+tz/l*k,y,z-tx/l*k);if(i)id.push(q+i*2-2,q+i*2-1,q+i*2,q+i*2-1,q+i*2+1,q+i*2)})};for(let k=0;k<6;k++){const a=k*1.047+.3,s=k%2?.75:1,p=[];for(let i=0;i<=16;i++){const t=i/16*Math.PI,r=.36*s*Math.sin(t)**.9*(1),y=.02+.2*s*(1-Math.cos(t))*.62*(i<8?1:1);p.push([Math.cos(a)*(r+.001*i),y*(i>12?1-(i-12)/5:1),Math.sin(a)*(r+.001*i)])}F(p,.075)}for(const a of[.9,3.8]){const p=[];for(let i=0;i<=10;i++){const t=i/10;p.push([Math.cos(a)*t*.6,.05+.05*Math.sin(t*7),Math.sin(a)*t*.6])}F(p,.065)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(id);g.computeVertexNormals();return g})();
function pacote(p,x,y,z,s,i,h=1){const g=grupo(p,x,y,z);g.scale.setScalar(s);const c=cetim[i%4],b=add(g,redonda,PAP[i%4]);b.scale.set(1,h,1);for(const k of[[.17,1],[1,.17]]){const f=add(g,redonda,c);f.scale.set(k[0]*1.0+(k[0]===1?.012:0),h+.014,k[1]+(k[1]===1?.012:0))}add(g,laco,c,0,h/2-.01,0,.95);return g}
pacote(S,-.92,1.02,.62,.44,1).rotation.set(.12,.5,.1);pacote(S,-1.42,1.52,.5,.4,0,.8).rotation.set(.25,.2,-.15);pacote(S,1.22,.86,.42,.42,2,.85).rotation.set(0,.45,.05);pacote(S,1.32,.9,-.2,.5,3).rotation.y=.2;pacote(S,1.2,1.24,.32,.27,1,.7).rotation.set(.05,.9,.05);

/* ---------- Ivanildo ---------- */
const I=grupo(S,.02,.5,.12);
const osso=(pai,b,p)=>{const o=new T.Bone();o.position.copy(p).sub(b);pai&&pai.add(o);return o};
const jC=[V(0,.3,0),V(-.62,1.18,-.02),V(-1.04,.82,.16),V(.62,1.18,-.02),V(.93,.68,.22)];
const bT=osso(null,V(0,0,0),jC[0]),b1=osso(bT,jC[0],jC[1]),b2=osso(b1,jC[1],jC[2]),b3=osso(bT,jC[0],jC[3]),b4=osso(b3,jC[3],jC[4]);
const casaco=new T.SkinnedMesh(mod.casaco.g,M.veludo);casaco.add(bT);casaco.castShadow=casaco.receiveShadow=true;casaco.frustumCulled=false;I.add(casaco);casaco.updateMatrixWorld(true);casaco.bind(new T.Skeleton([bT,b1,b2,b3,b4]));
// peças presas aos ossos, com coordenadas do corpo
const preso=(b,j)=>grupo(b,-j.x,-j.y,-j.z),noTronco=preso(bT,jC[0]),noAntebraco=preso(b2,jC[2]),noOutro=preso(b4,jC[4]);
const BR={n:24,comp:.075,dens:125,cor:'#fbf8f2',tufo:.55};
const anel=(c,rx,rz,r,n=70)=>new T.TubeGeometry(curva(Array.from({length:12},(_,i)=>{const a=i/12*6.283;return[c[0]+Math.sin(a)*rx,c[1],c[2]+Math.cos(a)*rz]}),true),n,r,14,true);
noTronco.add(pelo(anel([0,1.42,.02],.335,.3,.085),BR));
noTronco.add(pelo(new T.TubeGeometry(curva(mod.casaco.frente.filter((_,i)=>i%2===0).map(([x,y,z])=>[x,y,z-.005])),70,.062,12),BR));
tira(noTronco,mod.casaco.cinto.map(([x,y,z])=>[x*1.12,y,z*1.12]),.17,.03,M.couro);
{const[,,z]=mod.casaco.cinto[0],f=new T.Shape(),q=(s,w,h,r)=>{s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h)};q(f,.17,.135,.04);const b=new T.Path();q(b,.115,.082,.025);f.holes.push(b);add(noTronco,new T.ExtrudeGeometry(f,{depth:.02,bevelEnabled:true,bevelSize:.014,bevelThickness:.014,bevelSegments:4,curveSegments:8}),M.ouro,0,.36,z*1.12+.05);const pi=add(noTronco,new T.CylinderGeometry(.013,.013,.17,10).rotateZ(Math.PI/2),M.ouro,.06,.36,z*1.12+.09)}
function mao(p,pos,dir,geo,giro){const g=grupo(p,...pos);g.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());const h=grupo(g);h.rotation.y=giro;h.add(pelo(anel([0,.045,0],.14,.14,.06,44),{...BR,comp:.07}));add(h,geo,M.luva,0,.13,0,1.12);return h}
mao(noAntebraco,[-1.2,1.36,.36],V(-.16,.54,.2),mod.mao.g,.15);
mao(noOutro,[1.22,.72,.7],V(.29,.04,.48),mod.punho.g,.5);
// cabeça: a foto dele, sem retoque, projetada num relevo com nariz, óculos e queixo
const cab=grupo(noTronco,0,1.35,.03),AL=1.36,U=AL/532,cara=grupo(cab,.02,.545,.02);cara.rotation.z=-.15;cab.scale.setScalar(1.12);
{const g=new T.PlaneGeometry(365*U,AL,84,120),p=g.attributes.position,G=(x,y,a,b,s,t=s)=>Math.exp(-(((x-a)/s)**2)-(((y-b)/t)**2));
for(let i=0;i<p.count;i++){const x=p.getX(i)/U+182.5,y=266-p.getY(i)/U,c=163+(y-240)*.06,w=y<330?176:176-Math.max(0,y-330)*.42,u=Math.min(1,Math.abs(x-c)/w),v=(y-215)/330;
 let z=.40*Math.sqrt(Math.max(0,1-u*u*.97))*Math.sqrt(Math.max(.12,1-v*v*.75));z+=.085*G(x,y,163,262,24,34)+.035*G(x,y,150,215,20,40)+.045*G(x,y,95,235,55,34)+.045*G(x,y,228,190,60,34)+.03*G(x,y,175,425,48,30)-.02*G(x,y,175,385,60,14)+.02*G(x,y,180,345,60,20);if(y>455)z-=(y-455)*.0022;p.setZ(i,z-.08)}
g.computeVertexNormals();
const m=new T.MeshStandardMaterial({map:tRosto,emissiveMap:tRosto,emissive:new T.Color(.27,.26,.27),color:new T.Color(.55,.53,.54),transparent:true,alphaTest:.3,roughness:.58,envMapIntensity:.45});
const o=new T.Mesh(g,m);o.castShadow=false;o.receiveShadow=true;cara.add(o)}
const gorro=grupo(cara,-.035,.455,.0);gorro.rotation.set(-.08,0,.17);
add(gorro,mod.gorro.g,M.gorro,0,0,.0,.93);
gorro.add(pelo(anel([0,.0,.0],.355,.375,.075,90),{...BR,n:26,comp:.09}));
const pom=grupo(gorro,.55,.07,.1);pom.add(pelo(new T.SphereGeometry(.085,26,18),{...BR,comp:.09}));

/* ---------- renas ---------- */
const JF=[V(.44,.98,.15),V(.47,.56,.14),V(.44,.17,.14)],JH=[V(-.5,1,.15),V(-.33,.7,.16),V(-.6,.44,.14),V(-.55,.15,.14)],renas=[],ze=v=>V(v.x,v.y,-v.z);
const mRena=relevo(new T.MeshStandardMaterial({vertexColors:true,roughness:.85,skinning:true}),{f:40,a:.3});
const sino=new T.SphereGeometry(.042,14,10);
function rena(x,z,fase){
 const g=grupo(S,x,-.42,z),c0=V(-.05,1.08,0),cn=V(.5,1.2,0),ch=V(.98,1.62,0),B=[];
 const bc=osso(null,V(0,0,0),c0),bn=osso(bc,c0,cn),bh=osso(bn,cn,ch);B.push(bc,bn,bh);const pern=[];
 for(const f of[v=>v,ze]){const a=JF.map(f),b=JH.map(f),F=[osso(bc,c0,a[0])];F.push(osso(F[0],a[0],a[1]));F.push(osso(F[1],a[1],a[2]));const H=[osso(bc,c0,b[0])];for(let i=1;i<4;i++)H.push(osso(H[i-1],b[i-1],b[i]));B.push(...F,...H);pern.push([F,H])}
 const m=new T.SkinnedMesh(mod.rena.g,mRena);m.add(bc);g.add(m);m.updateMatrixWorld(true);const sk=new T.Skeleton(B);m.bind(sk);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;
 const p=pelo(mod.rena.g,{n:12,comp:.075,dens:95,cor:'#ffffff',vento:[-.9,-.45,0],osso:sk,tufo:.7});g.add(p);p.bind(sk,m.bindMatrix);
 const h=preso(bh,ch),co=preso(bc,c0),pe=preso(bn,cn);
 for(const s of[1,-1]){add(h,new T.SphereGeometry(.03,18,14),M.olho,1.105,1.695,s*.094);const q=a=>a.map(([X,Y,Z])=>[X,Y,Z*s]);
  afina(h,q([[.97,1.75,.06],[.84,1.98,.19],[.78,2.26,.33],[.9,2.55,.42],[1.14,2.72,.4]]),.034,.012,M.chifre,34);afina(h,q([[.9,1.88,.13],[1.08,1.93,.13],[1.25,2.06,.09]]),.022,.007,M.chifre);afina(h,q([[.79,2.16,.29],[.95,2.24,.35],[1.1,2.4,.37]]),.022,.007,M.chifre);afina(h,q([[.8,2.34,.36],[.67,2.46,.42],[.62,2.6,.43]]),.018,.006,M.chifre);afina(h,q([[.93,2.58,.42],[.93,2.74,.47],[1.0,2.88,.47]]),.017,.006,M.chifre);afina(h,q([[1.02,2.65,.41],[1.1,2.8,.45],[1.2,2.9,.43]]),.014,.005,M.chifre)}
 // arreio com sinos
 const ar=(p,cx,cy,ry,rz,inc,w)=>{const a=grupo(p,cx,cy,0);a.rotation.z=inc;const pts=Array.from({length:40},(_,i)=>{const t=i/40*6.283;return[Math.cos(t)*ry,0,Math.sin(t)*rz]});tira(a,pts,w,.016,M.arreio);return a};
 ar(co,.2,1.05,.325,.305,Math.PI/2,.075);const cl=ar(pe,.6,1.17,.36,.275,1.0,.1);for(let i=-4;i<=4;i++){const t=Math.PI+i*.36;add(cl,sino,M.ouro,Math.cos(t)*.39,.0,Math.sin(t)*.31)}
 for(const s of[1,-1])tubo(co,[[.2,1.12,s*.32],[.42,1.1,s*.33],[.62,1.05,s*.3]],.016,M.arreio,16,8);
 renas.push({bc,bn,bh,pern,fase,y0:c0.y});
}
rena(3.35,.52,.0);rena(3.35,-.52,.9);rena(5.35,.52,1.9);rena(5.35,-.52,2.7);
for(const s of[1,-1]){tubo(S,[[1.36,1.27,.62+s*.05],[1.75,1.35,s*.5],[2.5,1.02,s*.75],[3.3,.72,s*.86],[4.6,.7,s*.88],[5.55,.72,s*.86]],.016,M.arreio,90,8);tubo(S,[[2.2,.45,s*.4],[2.7,.52,s*.7],[3.4,.6,s*.86]],.02,M.arreio,30,8)}

/* ---------- neve, poeira dourada, confete ---------- */
const px={value:1};
function particulas(n,ini,vs,fs,blend){const a=new Float32Array(n*4);for(let i=0;i<n;i++)a.set([rnd(),rnd(),rnd(),rnd()],i*4);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('a',new T.BufferAttribute(a,4));const p=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:blend,uniforms:{t:relogio,px,...ini},vertexShader:'attribute vec4 a;varying float o;uniform float t,px;'+vs,fragmentShader:'varying float o;'+fs}));p.frustumCulled=false;return p}
cena.add(particulas(1500,{},`void main(){vec3 s=vec3(34.,20.,30.);vec3 q=a.xyz*s;q.x-=t*(3.2+2.*a.w);q.y-=t*(.8+.7*a.w);q.x+=sin(t*1.3+a.w*40.)*.25;q=mod(q,s)-vec3(17.,9.,21.);vec4 p=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;float d=-p.z;gl_PointSize=min(px*(.035+.05*a.w*a.w)/d,26.);o=smoothstep(.8,3.5,d)*mix(.35,.9,smoothstep(2.,9.,d))*(.6+.4*a.w);}`,'void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.93,.96,1.,o*smoothstep(1.,.15,r));}',T.NormalBlending));
const rastro=particulas(520,{},`void main(){float v=fract(a.x+t*(.22+.12*a.w));vec3 q=vec3(-1.6-v*8.5,-.35+.5*(a.y-.5)+sin(v*7.+t*2.+a.w*6.)*.28*v+v*.5,(a.z-.5)*(1.5+v*1.6));vec4 p=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;gl_PointSize=px*(.03+.07*a.w*a.w)*(1.-.4*v)/-p.z;o=smoothstep(0.,.06,v)*(1.-v)*(1.-v)*(.55+.45*sin(t*14.+a.w*90.));}`,'void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.74,.36)*o*(smoothstep(1.,.0,r)+.8*smoothstep(.35,.0,r)),1.);}',T.AdditiveBlending);S.add(rastro);
const NC=300,conf=new T.InstancedMesh(new T.PlaneGeometry(.085,.13),new T.MeshStandardMaterial({side:T.DoubleSide,metalness:.75,roughness:.3,envMapIntensity:1.6}),NC),cp=[],o3=new T.Object3D();conf.frustumCulled=false;cena.add(conf);
const cores=['#e8b75a','#c2202c','#f3ead6','#1f7a55','#e8b75a'].map(lin);for(let i=0;i<NC;i++){conf.setColorAt(i,cores[i%5]);cp.push({v:0,p:V(0,-99,0),d:V(0,0,0),r:rnd(0,6)})}let ci=0;
const estoura=(x,y,z,n)=>{for(let i=0;i<n;i++){const c=cp[ci++%NC];c.v=rnd(2.4,4);c.p.set(x,y,z);c.d.set(rnd(-1,1),rnd(-.2,1.2),rnd(-.6,.5)).normalize().multiplyScalar(rnd(2,7))}};
const queda=Array.from({length:10},(_,i)=>{const g=pacote(cena,0,-99,0,.36,i);g.vy=0;return g});let qi=0;
palco.festa=()=>{if(calmo)return;estoura(-2.6,.8,1.6,70);estoura(2.6,.8,1.6,70);for(let i=0;i<3;i++){const g=queda[qi++%queda.length];g.position.set(S.position.x+rnd(-2,-1.3),S.position.y+1.5,S.position.z+.7);g.vy=rnd(2.5,4.4);g.vx=rnd(-3.4,-.8);g.vz=rnd(0,1.2)}};
let giro=-1;palco.voar=()=>{if(giro<0&&!calmo)giro=0};

/* ---------- pós: brilho, vinheta e grão de filme ---------- */
const tela=new T.Scene(),camT=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;tela.add(quad);
const passe=(u,f)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;'+f});
const op={minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false};
let alvo0;const B=[0,1,2,3].map(()=>new T.WebGLRenderTarget(4,4,op));
const mClaro=passe({a:{value:null},p:{value:new T.Vector2()}},'uniform sampler2D a;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 q=texture2D(a,u+p*vec2(i<2?-1.:1.,i==0||i==2?-1.:1.)).rgb;float l=max(q.r,max(q.g,q.b));c+=q*smoothstep(.84,1.,l);}gl_FragColor=vec4(c*.25,1.);}');
const mBorra=passe({a:{value:null},p:{value:new T.Vector2()}},'uniform sampler2D a;uniform vec2 p;void main(){vec3 c=texture2D(a,u).rgb*.1964;c+=(texture2D(a,u+p*1.41).rgb+texture2D(a,u-p*1.41).rgb)*.2969;c+=(texture2D(a,u+p*3.29).rgb+texture2D(a,u-p*3.29).rgb)*.0945;c+=(texture2D(a,u+p*5.18).rgb+texture2D(a,u-p*5.18).rgb)*.0104;gl_FragColor=vec4(c,1.);}');
const mFim=passe({a:{value:null},b:{value:null},c:{value:null},t:relogio},`uniform sampler2D a,b,c;uniform float t;void main(){vec3 q=texture2D(a,u).rgb,g=texture2D(b,u).rgb*.30+texture2D(c,u).rgb*.42;q=1.-(1.-q)*(1.-clamp(g,0.,1.));float l=dot(q,vec3(.3,.59,.11));q=mix(vec3(l),q,1.08);q+=vec3(-.012,.0,.022)*(1.-l)+vec3(.018,.006,-.014)*l;vec2 v=u-.5;q*=1.-dot(v,v)*.62;q+=(fract(sin(dot(gl_FragCoord.xy+fract(t)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;gl_FragColor=vec4(q,1.);}`);
const roda=(m,d)=>{quad.material=m;R.setRenderTarget(d);R.render(tela,camT)};
let dist=10,cx=0,cy=0,base=0,pr=Math.min(devicePixelRatio||1,1.75);
function mede(){
 const w=innerWidth,h=innerHeight,a=w/h;R.setPixelRatio(pr);R.setSize(w,h,false);const W=Math.round(w*pr),H=Math.round(h*pr);
 alvo0?.dispose();alvo0=R.capabilities.isWebGL2?new T.WebGLMultisampleRenderTarget(W,H,{minFilter:T.LinearFilter,magFilter:T.LinearFilter}):new T.WebGLRenderTarget(W,H);alvo0.texture.encoding=T.sRGBEncoding;
 B.forEach((b,i)=>b.setSize(Math.max(2,W>>(i<2?2:4)),Math.max(2,H>>(i<2?2:4))));
 cam.aspect=a;const tg=Math.tan(cam.fov*Math.PI/360);dist=Math.max(6.95/(2*tg),4.45/(2*tg*a));base=-1.55;cx=a>1.1?.55:a>.75?.3:.12;cy=base+(a<.8?1.62:1.98);cam.updateProjectionMatrix();
 px.value=H/(2*tg);rolo.getObjectByName('luzes').material.uniforms.px.value=px.value;
 const k=(dist+91)/dist,c=V(cx,cy+.35,dist),al=V(a>1.1?-.35:0,base+(a>1.1?2.12:1.95),0).sub(c).multiplyScalar(k).add(c);lua.position.copy(al);lua.scale.setScalar((a>1.1?1.72:1.62)*k);
 quadro()}
let mx=0,my=0,ax=0,ay=0,ini=null;
addEventListener('pointermove',e=>{const y=(e.clientY/innerHeight-.5);if(ini!==null)ax=Math.max(-1,Math.min(1,(ini-e.clientX)/240));else if(e.pointerType==='mouse'){ax=(e.clientX/innerWidth-.5)*.7;ay=y*.6}});
R.domElement.addEventListener('pointerdown',e=>{ini=e.clientX;if(calmo)return;const r=V((e.clientX/innerWidth)*2-1,1-(e.clientY/innerHeight)*2,.5).unproject(cam).sub(cam.position).normalize(),p=cam.position.clone().addScaledVector(r,(1.4-cam.position.z)/r.z);estoura(p.x,p.y,p.z,34)});
for(const n of['pointerup','pointercancel'])addEventListener(n,()=>{ini=null;ax=0});

/* ---------- animação ---------- */
const YAW=-.5;let t=0,en=0,entra=calmo?1:0;
function anda(d){
 t+=d;relogio.value=t;en+=((typeof energia==='function'?energia():0)-en)*Math.min(1,d*12);
 entra=Math.min(1,entra+d/3.4);const k=1-(1-entra)**3;
 let x=-15*(1-k),y=Math.sin(t*1.15)*.1+Math.sin(t*.53)*.06+(1-k)*3,z=-12*(1-k),yaw=YAW+Math.sin(t*.4)*.04,rol=Math.sin(t*1.15+1)*.022,pit=Math.sin(t*.7)*.018;
 if(giro>=0){giro+=d/9;if(giro>=1)giro=-1;else{const s=giro*giro*(3-2*giro),a=s*6.2832;x+=Math.sin(a)*(innerWidth>innerHeight?21:12.5);z-=(1-Math.cos(a))*52;y+=(1-Math.cos(a))*5;yaw+=a;rol+=Math.sin(a)*.1;pit-=Math.sin(a)*.22}}
 S.position.set(x,y+base,z);S.rotation.set(pit,yaw,rol,'YXZ');
 I.rotation.y=-yaw-.12+Math.sin(t*.6)*.06;bT.position.y=.3+en*.05;bT.rotation.z=Math.sin(t*1.7)*.015*(1+en*3);bT.rotation.x=Math.sin(t*1.15)*.02;
 b1.rotation.set(0,0,-.06+Math.sin(t*2.2)*.05);b2.rotation.set(0,Math.sin(t*4.6)*.12,.02+Math.sin(t*4.6)*.30);b3.rotation.z=Math.sin(t*2.6)*.03;b4.rotation.x=Math.sin(t*5.2)*.04;
 cab.rotation.set(Math.sin(t*1.9)*.025+en*.05,Math.sin(t*.8)*.16+.03,Math.sin(t*1.4+.6)*.035+Math.sin(t*3.6)*en*.05);
 pom.position.x=.55+Math.sin(t*4.1)*.008;pom.rotation.z=Math.sin(t*3)*.2;lant.rotation.z=Math.sin(t*2.7)*.09;lz.intensity=5*(.92+.08*Math.sin(t*17)*Math.sin(t*7.3));
 const w=t*7.4;for(const r of renas){const f=w+r.fase;r.bc.position.y=r.y0+Math.sin(f)*.06;r.bc.rotation.z=Math.cos(f)*.055+.02;r.bn.rotation.z=-Math.cos(f)*.085-.12;r.bh.rotation.z=Math.cos(f+.5)*.07+.1;
  r.pern.forEach(([F,H],i)=>{const a=f+i*.5,b=f+2.5+i*.45;F[0].rotation.z=.22+Math.sin(a)*.72;F[1].rotation.z=-.25-Math.max(0,Math.cos(a))*1.25;F[2].rotation.z=-.2-Math.max(0,Math.cos(a-.5))*.6;H[0].rotation.z=-.05+Math.sin(b)*.55;H[1].rotation.z=-.12-Math.max(0,Math.cos(b))*.75;H[2].rotation.z=.12+Math.max(0,Math.cos(b))*1.05;H[3].rotation.z=-.15-Math.max(0,Math.cos(b-.4))*.7})}
 rolo.position.x=-((t*6.5)%L);for(const s of nevoa){s.position.x-=d*5.5;if(s.position.x<-62)s.position.x+=124}
 for(let i=0;i<NC;i++){const c=cp[i];if(c.v>0){c.v-=d;c.d.multiplyScalar(1-d*1.9);c.d.y-=d*2.6;c.p.addScaledVector(c.d,d);c.p.x-=d*.5}o3.position.copy(c.p);o3.rotation.set(t*6+c.r,t*4+c.r*2,c.r);o3.scale.setScalar(c.v>0?Math.min(1,c.v*2):0);o3.updateMatrix();conf.setMatrixAt(i,o3.matrix)}conf.instanceMatrix.needsUpdate=true;
 for(const g of queda){g.visible=g.position.y>-14;if(g.visible){g.vy-=d*6;g.position.x+=g.vx*d;g.position.y+=g.vy*d;g.position.z+=g.vz*d;g.rotation.x+=d*2.4;g.rotation.y+=d*1.7}}
 mx+=(ax-mx)*Math.min(1,d*4);my+=(ay-my)*Math.min(1,d*4);
}
function quadro(){
 const a=mx*.42+Math.sin(t*.23)*.035,e=.35-my*1.6+Math.sin(t*.31)*.08;cam.position.set(cx+Math.sin(a)*dist,cy+e,Math.cos(a)*dist);cam.lookAt(cx,cy,0);
 R.setRenderTarget(alvo0);R.render(cena,cam);R.shadowMap.autoUpdate=false;
 const b=(m,s,d,x,y)=>{m.uniforms.a.value=s.texture;m.uniforms.p.value.set(x,y);roda(m,d)};
 b(mClaro,alvo0,B[0],1/alvo0.width,1/alvo0.height);b(mBorra,B[0],B[1],1.3/B[0].width,0);b(mBorra,B[1],B[0],0,1.3/B[0].height);
 b(mBorra,B[0],B[2],1/B[2].width,0);b(mBorra,B[2],B[3],0,1/B[2].height);b(mBorra,B[3],B[2],2.2/B[2].width,0);b(mBorra,B[2],B[3],0,2.2/B[2].height);
 mFim.uniforms.a.value=alvo0.texture;mFim.uniforms.b.value=B[0].texture;mFim.uniforms.c.value=B[3].texture;roda(mFim,null);R.shadowMap.autoUpdate=true}
let ant=0,soma=0,nq=0,nivel=0;
// se o aparelho não acompanhar, reduz resolução e camadas de pelo até ficar fluido
function ajusta(dt){soma+=dt;if(++nq<50)return;const m=soma/nq;soma=nq=0;if(m>.027&&nivel<5){nivel++;pr=Math.max(.7,pr*.84);for(const[g,n]of pelos)g.instanceCount=Math.max(5,Math.round(n*(1-nivel*.06)));if(nivel===3){sol.shadow.mapSize.set(1024,1024);sol.shadow.map?.dispose();sol.shadow.map=null}mede()}}
function laco_(h){requestAnimationFrame(laco_);const r=(h-ant)/1000||0,d=Math.min(.05,r);ant=h;anda(d);quadro();if(r<.4)ajusta(r)}
anda(.01);mede();addEventListener('resize',mede);document.body.classList.add('pronto');
if(!calmo)requestAnimationFrame(laco_);
}catch(e){console.error(e);document.body.classList.add('semgl','pronto')}
})();
