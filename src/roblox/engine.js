// DIBUAT OTOMATIS oleh scripts/build-roblox-engine.py dari skill roblox-hd. Jangan diedit manual.
// Gratis; dilarang dijual, disewakan, atau dimasukkan ke paket berbayar (lisensi skill roblox-hd).
/* eslint-disable */
export function createRobloxEngine(OUT,options={}){
const G={SS:options.supersample||1},SZ=options.shadow||4096,SKALA_=options.scale||1;

const SS=G.SS||1.5,W=1080,H=1920,GW=Math.round(W*SS),GH=Math.round(H*SS),out=OUT.getContext('2d');OUT.width=Math.round(W*SKALA_);OUT.height=Math.round(H*SKALA_);out.scale(SKALA_,SKALA_);
const gc=document.createElement('canvas');gc.width=GW;gc.height=GH;
const gl=gc.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true});
function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(h);gl.attachShader(p,h)}gl.linkProgram(p);return p}
const P=prog(`precision highp float;attribute vec3 p,n;uniform mat4 M,VP,LV;uniform float o;varying vec3 N,w;varying vec4 l;void main(){N=normalize(mat3(M)*n);vec4 q=M*vec4(p,1.);l=LV*vec4(q.xyz+N*.025,1.);q.xyz+=N*o;w=q.xyz;gl_Position=VP*q;}`,
`precision highp float;uniform vec3 c,eye,fc;uniform vec2 fr;uniform float o,fog,warm;uniform sampler2D sm;varying vec3 N,w;varying vec4 l;
float unp(vec4 v){return dot(v,vec4(1.,1./255.,1./65025.,1./16581375.));}
void main(){vec3 col;if(o>0.){col=c*.28+vec3(.07,.035,.07);}else{vec3 n=normalize(N),L=normalize(vec3(.62,.66,.42));float d=dot(n,L);
vec3 q=l.xyz/l.w*.5+.5;float lit=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)lit+=step(q.z-.004,unp(texture2D(sm,q.xy+vec2(float(i),float(j))/${SZ}.)));lit/=9.;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)lit=1.;
float k=smoothstep(.04,.1,d)*lit;vec3 shade=c*mix(vec3(.52,.6,.74),vec3(.7,.66,.68),warm),sun=c*mix(vec3(.93,.99,1.05),vec3(1.08,1.02,.92),warm);col=mix(shade,sun,k);col*=mix(.9,1.04,smoothstep(0.,2.2,w.y));
float r=pow(1.-max(dot(n,normalize(eye-w)),0.),2.5);col+=vec3(.28,.38,.48)*step(.42,r)*step(0.,dot(n,vec3(-.75,.3,-.3)))*step(n.y,.95);}
float f=fr.y>0.?clamp((distance(w.xz,eye.xz)-fr.x)/fr.y,0.,.93)*fog:clamp((-w.z-3.)/24.,0.,1.)*fog;gl_FragColor=vec4(mix(col,fc,f),1.);}`);
const S=prog(`precision highp float;attribute vec3 p;uniform mat4 M,LV;void main(){gl_Position=LV*M*vec4(p,1.);}`,
`precision highp float;void main(){vec4 e=fract(vec4(1.,255.,65025.,16581375.)*gl_FragCoord.z);e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}`);
const sfb=gl.createFramebuffer(),stex=gl.createTexture(),srb=gl.createRenderbuffer();
gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,stex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,SZ,SZ,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
gl.bindRenderbuffer(gl.RENDERBUFFER,srb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,SZ,SZ);gl.bindFramebuffer(gl.FRAMEBUFFER,sfb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,stex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,srb);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0);
let LV,LIST=[];
function shadowPass(){const e=[.62*14,.66*14,.42*14-1],V_=look(e,[0,0,-1]),O=[1/6,0,0,0,0,1/6,0,0,0,0,-2/30,0,0,0,-1,1];LV=mul(O,V_);
gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,sfb);gl.viewport(0,0,SZ,SZ);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
reset();gl.useProgram(S);gl.uniformMatrix4fv(gl.getUniformLocation(S,'LV'),false,LV);const SM=gl.getUniformLocation(S,'M');for(const d of LIST)if(d.g&&!d.nocast&&!(d.bg&&d.g.rad&&luar(LV,d.g,d.M,1))){gl.uniformMatrix4fv(SM,false,d.M);at(d.g.p,S,'p',3);gl.drawArrays(gl.TRIANGLES,0,d.g.len)}
gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,stex);gl.activeTexture(gl.TEXTURE0)}
const T=prog(`attribute vec3 p;attribute vec2 u;uniform mat4 M,VP;varying vec2 v;void main(){v=u;gl_Position=VP*M*vec4(p,1.);}`,
`precision mediump float;uniform sampler2D s;varying vec2 v;void main(){vec4 c=texture2D(s,v);if(c.a<.05)discard;gl_FragColor=c;}`);
// matrices (column major)
const I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mul=(a,b)=>{const r=Array(16);for(let c=0;c<4;c++)for(let i=0;i<4;i++)r[c*4+i]=a[i]*b[c*4]+a[4+i]*b[c*4+1]+a[8+i]*b[c*4+2]+a[12+i]*b[c*4+3];return r};
const tr=(x,y,z)=>{const m=I();m[12]=x;m[13]=y;m[14]=z;return m};
const ry=a=>{const m=I(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m};
const rz=a=>{const m=I(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m};
const rx=a=>{const m=I(),c=Math.cos(a),s=Math.sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m};
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),sc=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nz=a=>sc(a,1/(Math.hypot(...a)||1));
function persp(f,a,n,far){const t=1/Math.tan(f/2);return[t/a,0,0,0,0,t,0,0,0,0,(far+n)/(n-far),-1,0,0,2*far*n/(n-far),0]}
function look(e,c){const z=nz(sub(e,c)),x=nz(cr([0,1,0],z)),y=cr(z,x);return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]}
// rounded box, optional taper (top scale)
const cache={};let LOWP=0;
function gbuf(P_,Nn){const buf=x=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(x),gl.STATIC_DRAW);return b};
 let a=[1e9,1e9,1e9],z=[-1e9,-1e9,-1e9];for(let i=0;i<P_.length;i+=3)for(let k=0;k<3;k++){a[k]=Math.min(a[k],P_[i+k]);z[k]=Math.max(z[k],P_[i+k])}
 const c=a.map((v,k)=>(v+z[k])/2);return{p:buf(P_),n:buf(Nn),len:P_.length/3,P_,Nn,c,rad:Math.hypot(...a.map((v,k)=>(z[k]-v)/2)),a,z}}
function lbox(w,h,d,r,tp){const half=[w/2,h/2,d/2];r=Math.min(r,...half);if(r<.012)r=0;const k='L'+[w,h,d,r,tp].join();if(cache[k])return cache[k];const P_=[],Nn=[],tk=q=>r?(r>.2?[-q,-q+.36*r,-q+r,q-r,q-.36*r,q]:[-q,-q+r,q-r,q]):[-q,q];
 for(let a=0;a<3;a++)for(const s of[-1,1]){const b=(a+1)%3,c=(a+2)%3,B=tk(half[b]),C=tk(half[c]);const V=(i,j)=>{const q=[0,0,0];q[a]=s*half[a];q[b]=B[i];q[c]=C[j];const inn=q.map((v,m)=>Math.max(-(half[m]-r),Math.min(half[m]-r,v))),n=r?nz(sub(q,inn)):[0,0,0].map((v,m)=>m==a?s:0),p=add(inn,sc(n,r)),t=1+(tp-1)*(p[1]/h+.5);p[0]*=t;p[2]*=t;return[p,n]};
  for(let i=0;i<B.length-1;i++)for(let j=0;j<C.length-1;j++){if(B[i+1]-B[i]<1e-6||C[j+1]-C[j]<1e-6)continue;let q=[V(i,j),V(i+1,j),V(i+1,j+1),V(i,j),V(i+1,j+1),V(i,j+1)];if(s<0)q=[q[0],q[2],q[1],q[3],q[5],q[4]];for(const[p,n]of q){P_.push(...p);Nn.push(...n)}}}
 return cache[k]=gbuf(P_,Nn)}
function rbox(w,h,d,r,tp=1){if(LOWP||options.hemat)return lbox(w,h,d,r,tp);const k=[w,h,d,r,tp].join();if(cache[k])return cache[k];const N=14,P_=[],Nn=[],half=[w/2,h/2,d/2];r=Math.min(r,...half);
for(let a=0;a<3;a++)for(const s of[-1,1]){const b=(a+1)%3,c=(a+2)%3;const V=(i,j)=>{const q=[0,0,0];q[a]=s*half[a];q[b]=(i/N*2-1)*half[b];q[c]=(j/N*2-1)*half[c];const inner=q.map((v,m)=>Math.max(-(half[m]-r),Math.min(half[m]-r,v)));const n=r?nz(sub(q,inner)):[0,0,0].map((v,m)=>m==a?s:0);const p=add(inner,sc(n,r));const t=1+(tp-1)*(p[1]/h+.5);p[0]*=t;p[2]*=t;return[p,n]};
for(let i=0;i<N;i++)for(let j=0;j<N;j++){let q=[V(i,j),V(i+1,j),V(i+1,j+1),V(i,j),V(i+1,j+1),V(i,j+1)];if(s<0)q=[q[0],q[2],q[1],q[3],q[5],q[4]];for(const[p,n]of q){P_.push(...p);Nn.push(...n)}}}
const buf=x=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(x),gl.STATIC_DRAW);return b};
return cache[k]={p:buf(P_),n:buf(Nn),len:P_.length/3}}
function ring(){if(cache.ring)return cache.ring;const P_=[],Nn=[],A=64,B=14,C=k=>Math.sign(k)*Math.pow(Math.abs(k),.62);const V=(i,j)=>{const u=i/A*2*Math.PI,v=j/B*2*Math.PI,x=C(Math.cos(u))*.4,y=C(Math.sin(u))*.39,o=nz([x/.16,y/.15,0]),n=add(sc(o,Math.cos(v)),[0,0,Math.sin(v)]);return[add([x,y,0],[n[0]*.085,n[1]*.085,n[2]*.13]),nz(n)]};for(let i=0;i<A;i++)for(let j=0;j<B;j++)for(const[p,n]of[V(i,j),V(i+1,j),V(i+1,j+1),V(i,j),V(i+1,j+1),V(i,j+1)]){P_.push(...p);Nn.push(...n)}const buf=x=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(x),gl.STATIC_DRAW);return b};return cache.ring={p:buf(P_),n:buf(Nn),len:P_.length/3}}
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);
let VP,eye,fogK=1;
const _al=new Map(),_ul={};function aloc(a,n){let m=_al.get(a);if(!m)_al.set(a,m={});return m[n]===undefined?m[n]=gl.getAttribLocation(a,n):m[n]}
function at(p,a,n,size){gl.bindBuffer(gl.ARRAY_BUFFER,p);const l=aloc(a,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,size,gl.FLOAT,false,0,0)}
function reset(){for(let i=0;i<4;i++)gl.disableVertexAttribArray(i)}
function draw(g,M,col,ol=.012){LIST.push({g,M,col,ol:ol*.62})}
// true bila bola pembungkus benda berada di luar pandangan matriks A (dipakai utk kamera & cahaya)
function luar(A,g,M,orto){const c=g.c||[0,0,0],k=Math.max(Math.hypot(M[0],M[1],M[2]),Math.hypot(M[4],M[5],M[6]),Math.hypot(M[8],M[9],M[10])),r=g.rad*k*1.05+.05,p=[0,1,2].map(i=>M[i]*c[0]+M[4+i]*c[1]+M[8+i]*c[2]+M[12+i]);
 for(const i of[0,1])for(const q of[-1,1]){const a=q*A[i]+A[3],b=q*A[4+i]+A[7],d=q*A[8+i]+A[11],e=q*A[12+i]+A[15];if(a*p[0]+b*p[1]+d*p[2]+e<-r*Math.hypot(a,b,d))return true}
 return !orto&&A[3]*p[0]+A[7]*p[1]+A[11]*p[2]+A[15]<-r}
function paint({g,M,col,ol,bg}){if(bg&&g.rad&&luar(VP,g,M))return;reset();gl.useProgram(P);const U=n=>_ul[n]===undefined?_ul[n]=gl.getUniformLocation(P,n):_ul[n],KB=G.KABUT;gl.uniform3fv(U('fc'),KB?KB.c:[.56,.64,.72]);gl.uniform2fv(U('fr'),KB?[KB.n,KB.f]:[0,0]);gl.uniformMatrix4fv(U('M'),false,M);gl.uniformMatrix4fv(U('VP'),false,VP);gl.uniform3fv(U('c'),hex(col));gl.uniform3fv(U('eye'),eye);gl.uniform1f(U('fog'),fogK);gl.uniform1f(U('warm'),G.WARM||0);gl.uniformMatrix4fv(U('LV'),false,LV);gl.uniform1i(U('sm'),1);at(g.p,P,'p',3);at(g.n,P,'n',3);
gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.uniform1f(U('o'),0);gl.drawArrays(gl.TRIANGLES,0,g.len);
if(ol){gl.cullFace(gl.FRONT);gl.uniform1f(U('o'),ol);gl.drawArrays(gl.TRIANGLES,0,g.len)}}
const box=(M,pos,size,col,r=.06,ol=.022,tp=1)=>draw(rbox(...size,r,tp),mul(M,tr(...pos)),col,ol);
function limb(a,b,th,col){const d=sub(b,a),L=Math.hypot(...d),y=nz(d),x=nz(cr(y,Math.abs(y[2])<.9?[0,0,1]:[1,0,0])),z=cr(x,y),m=sc(add(a,b),.5);draw(rbox(th,+(L+th*.6).toFixed(2),th,th*.45),[...x,0,...y,0,...z,0,...m,1],col)}
function ik(a,b,l1,l2,pole){let d=sub(b,a),L=Math.min(Math.hypot(...d),l1+l2-.001);const u=nz(d),c=(l1*l1+L*L-l2*l2)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-c*c));const p=nz(sub(pole,sc(u,dot(pole,u))));return[add(add(a,sc(u,c)),sc(p,h)),add(a,sc(u,L))]}
// face texture
const fc=document.createElement('canvas');fc.width=fc.height=512;const fx=fc.getContext('2d'),tex=gl.createTexture();
function face(M,size,happy,blink,open,look_,F){LIST.push({M,a:[size,happy,blink,open,look_,F]})}
function paintFace(M,size,happy,blink,open,look_){const c=fx;c.clearRect(0,0,512,512);c.lineCap='round';
for(const s of[-1,1]){const x=256+s*105+look_*16;
c.strokeStyle='#3b2f2f';c.lineWidth=15;c.beginPath();c.moveTo(x-35,150);c.quadraticCurveTo(x,128,x+35,150);c.stroke();
if(happy||blink){c.lineWidth=19;c.beginPath();c.moveTo(x-35,235);c.quadraticCurveTo(x,happy?188:262,x+35,235);c.stroke()}else{c.fillStyle='#2b2425';c.beginPath();c.ellipse(x,222,30,43,0,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x+10,205,11,0,7);c.fill()}
c.fillStyle='rgba(242,125,114,.58)';c.beginPath();c.ellipse(256+s*155,300,52,27,s*.12,0,7);c.fill()}
c.strokeStyle='#3b2f2f';c.lineWidth=15;if(open){c.fillStyle='#7a2e31';c.beginPath();c.moveTo(205,322);c.quadraticCurveTo(256,330,307,322);c.quadraticCurveTo(256,420,205,322);c.fill();c.stroke();c.fillStyle='#e07a7a';c.beginPath();c.ellipse(256,358,25,11,0,0,7);c.fill()}else{c.beginPath();c.moveTo(215,330);c.quadraticCurveTo(256,368,297,330);c.stroke()}
gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fc);
for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
reset();gl.useProgram(T);const h=size/2,b=x=>{const q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(x),gl.STREAM_DRAW);return q};
const p=b([-h,-h,0,h,-h,0,h,h,0,-h,-h,0,h,h,0,-h,h,0]),u=b([0,0,1,0,1,1,0,0,1,1,0,1]);at(p,T,'p',3);at(u,T,'u',2);
gl.uniformMatrix4fv(gl.getUniformLocation(T,'M'),false,M);gl.uniformMatrix4fv(gl.getUniformLocation(T,'VP'),false,VP);
gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,6);gl.disable(gl.BLEND)}
let V=.8,ME={T:1.2,hip:.86,leg:.41};
const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},lerp=(a,b,k)=>a+(b-a)*k,H1=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
function gait(t,s){const u=((t/ME.T+(s>0?.5:0))%1+1)%1,D=.6,S=V*ME.T*D;if(u<D)return{z:S/2-S*u/D,y:0};const k=(u-D)/(1-D),e=k*k*(3-2*k);return{z:-S/2+S*e,y:Math.sin(Math.PI*k)*.17}}
const bob=t=>.032*Math.cos(4*Math.PI*(t/ME.T-.3));
function buffers(P_,Nn){const buf=x=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(x),gl.STATIC_DRAW);return b};return{p:buf(P_),n:buf(Nn),len:P_.length/3}}
const UR=1.12,edge=(a)=>{const k=((a/(Math.PI/4))%1+1)%1;return[UR*(1-.07*Math.sin(Math.PI*k))*Math.cos(a),-.34+.07*Math.sin(Math.PI*k),UR*(1-.07*Math.sin(Math.PI*k))*Math.sin(a)]};
function panel(i){const key='um'+i;if(cache[key])return cache[key];const P_=[],Nn=[],A=8,R=8;const V_=(a,r)=>{const e=edge((i+a/A)*Math.PI/4),k=r/R;return[e[0]*k,e[1]*k*k,e[2]*k]};
for(let a=0;a<A;a++)for(let r=0;r<R;r++){const q=[V_(a,r),V_(a,r+1),V_(a+1,r+1),V_(a,r),V_(a+1,r+1),V_(a+1,r)];for(const side of[1,-1]){const t=side>0?q:[q[0],q[2],q[1],q[3],q[5],q[4]];for(const p of t){P_.push(...p);const n=nz([p[0]*.6,1,p[2]*.6]);Nn.push(...sc(n,side))}}}
return cache[key]=buffers(P_,Nn)}
const SK='#c98d66',HR='#3a2420',JK='#a8323a',JK2='#f0e2c4',PT='#2c2f38',BT='#6d4a2f';
let st={};
let PX=[0],UXS=[0];
const shade=(h,k)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(h.substr(i,2),16)*k))).toString(16).padStart(2,'0')).join('');
// ===== ROBLOX-HD: configurable characters =====
const HAIR6={
 acak(h){h.cap(.3,.33);h.back(.74,0);h.back2();h.sides(.52,.08);h.L(.12,.5,.08,-.12,.62,.24,.62);h.L(-.2,.47,.14,.3,.4,.22,.5);h.L(.3,.44,.2,-.42,.36,.2,.42);h.L(-.26,.31,.36,.55,.38,.17);h.L(.02,.34,.37,-.25,.36,.18);h.L(.29,.27,.36,-.65,.38,.16);h.L(-.4,.13,.34,.12,.11,.34,.15);h.L(.41,.14,.34,-.1,.1,.3,.15)},
 undercut(h){h.cap(.2,.36);h.back(.42,.12);h.sides(.3,.2,h.d);h.L(.05,.52,.08,-.15,.72,.26,.62);h.L(-.16,.37,.34,.4,.5,.18);h.L(.22,.35,.34,-.2,.3,.15);h.L(-.05,.56,.3,.2,.4,.14,.3)},
 ikal(h){h.cap(.26,.35);h.back(.55,.05);h.sides(.42,.14);for(let i=0;i<24;i++){const a=H1(i)*6.28,r=.15+H1(i+30)*.3;h.L(Math.cos(a)*r,.4+H1(i+60)*.2,Math.sin(a)*r*.9+.02,0,.24,.22,.24)}for(const q of[-1,1])for(let i=0;i<4;i++)h.L(q*.43,.18-i*.1,-.1+i*.07,0,.17,.17,.2)},
 cepak(h){h.cap(.14,.4);h.back(.3,.18);h.sides(.26,.22)},
 man_bun(h){h.cap(.22,.36);h.back(.5,.1);h.sides(.4,.15);h.L(0,.6,-.3,0,.3,.3,.3);h.L(0,.45,-.22,0,.4,.1,.3);h.L(-.2,.33,.34,.3,.4,.15);h.L(.2,.33,.34,-.3,.4,.15)},
 belah_tengah(h){h.cap(.26,.35);h.back(.7,0);h.sides(.6,.05);h.L(-.22,.28,.33,.5,.5,.2);h.L(.22,.28,.33,-.5,.5,.2);h.L(-.4,.12,.3,.1,.14,.44,.16);h.L(.4,.12,.3,-.1,.14,.44,.16)},
 gondrong(h){h.cap(.28,.34);h.back(1.05,-.28);h.sides(.9,-.05);for(const q of[-1,1])h.L(q*.42,-.5,.08,q*.2,.2,.32,.4);h.L(-.22,.3,.34,.45,.46,.18);h.L(.2,.3,.34,-.4,.4,.17)},
 jabrik(h){h.cap(.2,.36);h.back(.4,.14);h.sides(.3,.2);for(let i=0;i<7;i++)h.L(-.36+i*.12,.56+.05*Math.sin(i*1.7),.02,(i-3)*.13,.14,.34,.34);h.L(-.15,.46,.3,.3,.3,.2);h.L(.14,.46,.3,-.3,.3,.2)},
 bob(h){h.cap(.3,.34);h.back(.8,-.15);h.sides(.78,-.02);h.L(-.15,.31,.34,.35,.55,.2);h.L(.25,.33,.33,-.3,.34,.18);for(const q of[-1,1])h.L(q*.43,-.42,.05,q*-.15,.18,.22,.56)},
 ponytail(h){h.cap(.3,.34);h.back(.56,.1);h.sides(.4,.12);h.L(0,.52,-.4,0,.3,.26,.28);h.L(0,.3,-.6,0,.28,.5,.3);h.L(0,-.1,-.62,.1,.24,.5,.26);h.L(0,-.45,-.6,.1,.18,.3,.2);h.acc(0,.5,-.4);h.L(-.15,.31,.34,.35,.5,.2);h.L(.25,.33,.33,-.3,.34,.18)},
 twin_tail(h){h.cap(.3,.34);h.back(.5,.12);h.sides(.4,.12);for(const q of[-1,1]){h.L(q*.5,.2,-.15,q*-.35,.26,.28,.3);h.L(q*.62,-.15,-.1,q*-.15,.26,.55,.28);h.L(q*.66,-.55,-.08,0,.2,.4,.22);h.acc(q*.5,.22,-.1)}h.L(-.2,.31,.34,.4,.5,.2);h.L(.2,.31,.34,-.4,.5,.2)},
 ombak(h){h.cap(.3,.34);h.back(1.2,-.35);h.sides(1.1,-.1);for(const q of[-1,1]){h.L(q*.45,-.55,.05,q*.15,.22,.5,.4);h.L(q*.5,-.9,.1,q*-.1,.22,.4,.36)}h.L(-.2,.3,.34,.55,.5,.2);h.L(.2,.3,.34,-.55,.5,.2)},
 kepang(h){h.cap(.3,.34);h.back(.7,-.1);h.sides(.62,.0);for(let i=0;i<6;i++)h.L(.47,-.2-i*.17,.12+i*.02,i%2?.3:-.3,.2-i*.012,.2,.2);h.acc(.47,-1.2,.2);h.L(-.15,.31,.34,.35,.5,.2);h.L(.25,.33,.33,-.3,.34,.18)},
 cepol(h){h.cap(.3,.34);h.back(.4,.15);h.sides(.3,.2);h.L(0,.62,-.1,0,.42,.38,.4);h.L(-.1,.31,.34,.5,.55,.2);h.L(.22,.33,.33,-.3,.3,.16);for(const q of[-1,1])h.L(q*.4,.0,.3,q*.1,.07,.3,.1)},
 pixie(h){h.cap(.28,.35);h.back(.35,.2);h.sides(.34,.18);h.L(-.18,.3,.34,.6,.6,.2);h.L(.2,.32,.33,-.3,.4,.16);h.L(.35,.12,.3,-.1,.12,.4,.14)},
 hime(h){h.cap(.28,.35);h.back(1.0,-.28);h.sides(.95,-.1);for(let i=0;i<5;i++)h.L(-.32+i*.16,.26,.36,0,.17,.2,.14);for(const q of[-1,1])h.L(q*.43,-.1,.33,0,.14,.7,.16)},
 hijab(){}
};
const GIRL_H=['bob','ponytail','twin_tail','ombak','kepang','cepol','pixie','hime','hijab'],BOY_H=['acak','undercut','ikal','cepak','man_bun','belah_tengah','gondrong','jabrik'];
const BT6='#6d4a2f';

// ===== GAYA TENUN: bagian badan & aksesori (ciri khas semua karakter) =====
const campur=(h1,h2,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(h1.substr(i,2),16)*(1-k)+parseInt(h2.substr(i,2),16)*k).toString(16).padStart(2,'0')).join('');
function tenun(R,y,w,d,c1,c2){box(R,[0,y,0],[w,.15,d],c1,.05,.01);const n=5;for(let i=0;i<n;i++)for(const q of[-1,1])box(mul(R,mul(tr((i-(n-1)/2)*w*.175,y,q*(d/2+.004)),rz(.785))),[0,0,0],[.078,.078,.02],c2,.006,.005)}
function lengan(R,a,e,h,w,JK,SK,AK,pdk){limb(a,e,w,JK);limb(e,h,w-.05,pdk?SK:JK);box(R,a,[.3,.3,.32],JK,.145);if(pdk)limb(e.map((v,i)=>v+(a[i]-v)*.12),e.map((v,i)=>v+(a[i]-v)*.02),w+.05,AK);else{const k=i=>h[i]+(e[i]-h[i])*.3,l=i=>h[i]+(e[i]-h[i])*.42;limb([0,1,2].map(k),[0,1,2].map(l),w+.02,AK)}box(R,h,[.25,.25,.25],SK,.124)}
function badan(c,R,b,t,{tw,JK,JK2,PT,AK,SKc,GB,PJ}){const g=(p,s,col,r=.03,ol=.008)=>box(R,[p[0],p[1]+b,p[2]],s,col,r,ol);
 box(R,[0,1.36+b,0],[tw,.76,.56],JK,.2,.022,.86);
 if(PJ){box(R,[0,.93+b,0],[tw+.1,.44,.66],JK,.14,.018,.9);tenun(R,.77+b,tw+.13,.69,AK,JK2)}else if(GB!=='overall')tenun(R,1.06+b,tw+.02,.58,AK,JK2);
 if(GB==='seragam'){const TC=c.tie||'#c8262c';for(const q of[-1,1])box(mul(tr(q*.1,1.7+b,.27),rz(-q*.5)),[0,0,0],[.2,.1,.06],'#fbfbf8',.025,.008);g([0,1.65,.28],[.1,.08,.05],TC,.02);g([0,1.42,.285],[.11,.42,.03],TC,.015);g([-.2,1.46,.28],[.15,.14,.03],shade(JK,.92),.02)}
 else if(GB==='kaos'){g([0,1.73,0],[.36,.08,.36],AK,.035);box(mul(tr(0,1.42+b,.28),rz(.785)),[0,0,0],[.2,.2,.03],AK,.02,.008);box(mul(tr(0,1.42+b,.297),rz(.785)),[0,0,0],[.1,.1,.02],JK2,.01,0)}
 else if(GB==='kemeja'){for(const q of[-1,1])box(mul(tr(q*.11,1.7+b,.25),rz(-q*.5)),[0,0,0],[.22,.11,.07],JK2,.03,.008);g([0,1.42,.28],[.07,.6,.025],JK2,.01);for(let i=0;i<3;i++)g([0,1.58-i*.17,.298],[.045,.045,.02],AK,.02,0);g([-.21,1.46,.275],[.17,.16,.03],shade(JK,.85),.02)}
 else if(GB==='hoodie'){g([0,1.72,-.2],[.62,.3,.34],JK,.14,.014);for(const q of[-1,1]){box(mul(tr(q*.18,1.71+b,.2),rz(q*.45)),[0,0,0],[.25,.14,.18],JK,.06);limb([q*.1,1.68+b,.28],[q*.12,1.46+b+.01*Math.sin(t*8+q),.3],.036,AK)}g([0,1.25,.28],[.44,.2,.05],shade(JK,.86),.05)}
 else if(GB==='overall'){g([0,1.12,0],[tw+.03,.34,.6],PT,.1,.014);g([0,1.42,.27],[.5,.36,.05],PT,.04);for(const q of[-1,1]){g([q*.23,1.62,.25],[.09,.26,.07],PT,.02);g([q*.21,1.56,.3],[.08,.08,.03],AK,.035)}g([0,1.4,.3],[.26,.17,.025],AK,.03);for(const x of[-.07,.07])box(mul(tr(x,1.4+b,.314),rz(.785)),[0,0,0],[.07,.07,.015],JK2,.006,0);g([0,1.74,0],[.34,.07,.34],JK2,.03)}
 else if(GB==='kardigan'){g([0,1.38,.262],[.28,.68,.05],JK2,.02);for(const q of[-1,1])g([q*.17,1.38,.275],[.07,.7,.05],AK,.02);for(let i=0;i<3;i++)g([.17,1.55-i*.19,.305],[.05,.05,.02],JK2,.02,0)}
 else if(GB==='rompi'){g([0,1.4,.255],[.2,.62,.05],JK2,.02);for(const q of[-1,1]){g([q*.3,1.3,.275],[.17,.16,.05],shade(JK,.85),.03);g([q*.3,1.37,.29],[.18,.05,.04],AK,.015)}g([0,1.74,0],[.34,.08,.34],JK2,.03)}
 else if(PJ){g([0,1.73,0],[.36,.1,.36],AK,.04);g([0,1.52,.275],[.09,.34,.03],AK,.015);for(let i=0;i<3;i++)g([0,1.63-i*.11,.295],[.04,.04,.02],JK2,.02,0)}
 if(c.pack){for(const q of[-1,1])g([q*tw*.33,1.46,.255],[.09,.56,.08],shade(c.pack,.75),.03);if(!c.duduk){g([0,1.4,-.4],[.6,.64,.3],c.pack,.15,.014);g([0,1.27,-.56],[.4,.26,.07],shade(c.pack,.82),.04);box(mul(tr(0,1.55+b,-.555),rz(.785)),[0,0,0],[.13,.13,.03],AK,.01,.006)}}}
const AKSESORI=['caping','peci','topi','bando','pita','bunga','headphone','celemek','selempang','ikat_kepala'];
function aksesori(c,M,R,b,AK,JK2){const L=(c.aksesori||[]).filter(a=>!c.helm||a==='celemek'||a==='selempang'),W=c.warna_aksesori||AK,hj=c.hair==='hijab',g=(p,s,col,r=.04,ol=.012,tp=1)=>box(M,p,s,col,r,ol,tp);if(c.topi&&!L.includes('topi'))L.push('topi');
 for(const a of L){
  if(a==='caping'){for(let i=0;i<5;i++)g([0,.42+i*.095,0],[1.5-i*.3,.12,1.5-i*.3],i%2?'#d9b56a':'#e8c988',.05,.012,.86);g([0,.36,0],[1.02,.06,.9],W,.02)}
  else if(a==='peci'&&!hj)g([0,.5,-.02],[.8,.32,.72],c.warna_aksesori||'#33323d',.1,.014,.94);
  else if(a==='topi'&&!hj){const T=c.topi||W;g([0,.42,-.03],[.96,.34,.88],T,.2);g([0,.31,.5],[.66,.07,.36],shade(T,.8),.03);g([0,.44,.41],[.2,.16,.05],JK2,.03)}
  else if(a==='bando'&&!hj){g([0,.45,.12],[1,.12,.16],W,.05);for(const q of[-1,1])g([q*.47,.2,.12],[.09,.5,.14],W,.04)}
  else if(a==='pita'&&!hj){for(const q of[-1,1])box(mul(M,mul(tr(.33+q*.14,.52,.16),rz(q*.45))),[0,0,0],[.25,.22,.12],W,.06,.01);g([.33,.52,.18],[.1,.12,.14],JK2,.04)}
  else if(a==='bunga'){for(let k=0;k<5;k++)g([.45+Math.cos(k*1.257)*.09,.2+Math.sin(k*1.257)*.09,.3],[.12,.12,.08],W,.055,.008);g([.45,.2,.34],[.09,.09,.06],'#e9a93a',.04,.006)}
  else if(a==='headphone'){g([0,.53,0],[1,.09,.2],'#33323d',.04);for(const q of[-1,1]){g([q*.5,.26,0],[.08,.5,.12],'#33323d',.03);g([q*.53,-.05,.02],[.16,.36,.34],W,.075)}}
  else if(a==='ikat_kepala'&&!hj){g([0,.24,-.01],[.93,.13,.85],W,.06);for(let i=0;i<4;i++)box(mul(M,mul(tr(-.24+i*.16,.24,.42),rz(.785))),[0,0,0],[.07,.07,.02],JK2,.006,.004)}
  else if(a==='celemek'){box(R,[0,1.2+b,.31],[.56,.62,.05],W,.05,.012);box(R,[0,1.52+b,.3],[.36,.2,.05],W,.04,.01);box(R,[0,1.1+b,.345],[.34,.16,.03],shade(W,.82),.03,.008)}
  else if(a==='selempang'){for(const z of[-.3,.3])box(mul(R,mul(tr(0,1.4+b,z),rz(.72))),[0,0,0],[.13,.98,.05],W,.02,.01);box(R,[.44,1.0+b,.06],[.2,.34,.42],W,.07,.012)}}}
let SWX=0;function person(c,t,st){let swx=0;const start=LIST.length,R=I(),T=c.T||1.2,walk=c.walk!==false,ph=c.ph||0,F=c.girl,b=walk?.046*(c.pantul||1)*Math.cos(4*Math.PI*(t/T+ph-(c.bobOff||.3))):.014*Math.sin(t*2.1+ph*5),hip=.86+b,SKc=c.skin,JK=c.top,PT=c.pants,JK2=c.inner||'#f0e2c4',dark=k=>shade(JK,k),AK=c.aksen||'#e9a93a',GB=c.seragam?'seragam':(c.gaya_baju||'kaos'),SL=GB==='rompi'?JK2:JK,pdk=c.seragam||(c.lengan?c.lengan==='pendek':(GB==='kaos'||GB==='overall'||GB==='rompi')),PJ=GB==='tunik';
 const g2=s=>{if(!walk)return{z:0,y:0};const u=((t/T+ph+(s>0?.5:0))%1+1)%1,D=c.D||.6,S=V*T*D;if(u<D)return{z:S/2-S*u/D,y:0};const k=(u-D)/(1-D),e=k*k*(3-2*k);return{z:-S/2+S*e,y:Math.sin(Math.PI*k)*.17*(c.angkat||1)}};
 const lw=.24,lw2=c.rok||c.celana_pendek?.2:.29,hw=F?.17:.19,thp=walk?(.1+.1*(c.lari?1:0))*Math.cos(2*Math.PI*(t/T+ph)):0;
 for(const s of[-1,1]){const g=g2(s),a=[s*hw*Math.cos(thp),hip,-s*hw*Math.sin(thp)],f=c.ride?[s*.23,.2+(c.ride.fy.call?c.ride.fy(s):c.ride.fy),c.ride.fz.call?c.ride.fz(s):c.ride.fz]:[s*.21,.2+g.y,g.z],[k,e]=ik(a,f,.41,.41,[0,0,1]);
  if(c.rok){limb(a,k,lw,SKc);limb(k,e,lw2,c.sock||'#f1ede4')}else{limb(a,k,lw+.03,PT);limb(k,e,lw2,c.celana_pendek?SKc:PT)}
  const KK=c.rok||c.celana_pendek?(c.sock||'#fbf6ea'):shade(PT,.86);box(R,[e[0],e[1]+.07,e[2]],[.3,.16,.3],KK,.08);box(R,[e[0],e[1]-.06,e[2]+.02],[.34,.24,.38],c.shoes,.12);box(R,[e[0],e[1]-.085,e[2]+.17],[.36,.17,.34],'#fbf6ea',.085);box(R,[e[0],e[1]-.165,e[2]+.08],[.39,.08,.55],AK,.038,.008);
  if(c.muddy!==false)for(const[dx,dy,dz,w]of[[-.09,-.1,.34,.11],[.08,-.12,.345,.08],[.02,.0,.18,.07],[.1,.11,.165,.06]])box(R,[e[0]+dx,e[1]+dy,e[2]+dz],[w,w*.7,.025],'#4a2f1e',.012,0)}
 if(c.rok&&c.duduk){box(R,[0,.78+b,.1],[.9,.3,.64],c.rok,.1,.016);box(R,[0,.76+b,.42],[.78,.17,.56],c.rok,.07,.012)}else if(c.rok){box(R,[0,.76+b,0],[.92,.46,.66],c.rok,.12,.016,.74);box(R,[0,.57+b,0],[.93,.07,.67],AK,.03,.008)}else box(R,[0,.94+b,0],[F?.7:.74,.24,.5],PT,.09);
 const iU=LIST.length;const tw=F?.78:.84,shx=F?.4:.43,aw=F?.22:.25;
 badan(c,R,b,t,{tw,JK,JK2,PT,AK,SKc,GB,PJ});
 // arm A (umbrella or swinging)
 const sh=[-shx,1.62+b,0];let el,h;
 if(c.umb){const tilt=.05*Math.sin(t*2.6+ph),hand=[-shx-.03,1.45+b,.44];[el,h]=ik(sh,hand,.37,.37,[-.5,-1,-.2]);const top=[-.17+tilt,3.34+b*1.2,.04];limb([h[0],h[1]-.2,h[2]],top,.045,'#b9bec6');LIST[LIST.length-1].nocast=1;limb([h[0],h[1]-.24,h[2]],[h[0],h[1]-.06,h[2]],.085,'#8a5a32');
  const U=mul(tr(...top),rz(-.09+tilt*.5));for(let i=0;i<8;i++){draw(panel(i),U,i%2?c.umb[1]:c.umb[0],0);LIST[LIST.length-1].nocast=1;const q=edge(i*Math.PI/4),w=[0,1,2].map(j=>U[j]*q[0]+U[4+j]*q[1]+U[8+j]*q[2]+U[12+j]);for(let k=0;k<6;k++){const p0=edge((i+k/6)*Math.PI/4),p1=edge((i+(k+1)/6)*Math.PI/4),T_=p=>[0,1,2].map(j=>U[j]*p[0]+U[4+j]*p[1]+U[8+j]*p[2]+U[12+j]);limb(T_(p0),T_(p1),.028,c.umb[2]);LIST[LIST.length-1].nocast=1}box(R,w,[.05,.07,.05],'#d8dde4',.025,0)}
  box(R,[top[0],top[1]+.06,top[2]],[.06,.16,.06],'#b9bec6',.025)}
 else{const w=-Math.cos(2*Math.PI*(t/T+ph))*(walk?(c.swing||1):0),hb=c.item&&HOLD[c.item];[el,h]=ik(sh,c.ride?[-c.ride.hx,c.ride.hy+b,c.ride.hz]:(hb&&hb.two)?[hb.ax,hb.y+b,hb.z]:c.tutup?[-.6,2.28+b,.34]:c.lari?[-shx+.08,1.16+b+.26*Math.max(0,w),w*.56]:[-shx-.16,1.0+b+.04*Math.abs(w),w*.46],.37,.37,c.ride?[-.3,-.2,-.5]:c.tutup?[-1,.2,-.3]:[-.25,0,-1])}
 lengan(R,sh,el,h,aw,SL,SKc,AK,pdk);
 {const w=Math.cos(2*Math.PI*(t/T+ph))*(walk?(c.swing||1):0),a=[shx,1.62+b,0],hb=c.item&&HOLD[c.item],d=c.ride?[c.ride.hxR??c.ride.hx,(c.ride.hyR??c.ride.hy)+b,c.ride.hzR??c.ride.hz]:hb?[hb.x,hb.y+b,hb.z]:c.lari?[shx-.08,1.16+b+.26*Math.max(0,w),w*.56]:[shx+.16,1.0+b+.04*Math.abs(w),w*.46],[e2,h2]=ik(a,d,.37,.37,[.25,0,-1]);lengan(R,a,e2,h2,aw,SL,SKc,AK,pdk);if(c.item)drawItem(c.item,h2,R,b,t,c)}
 box(R,[0,1.8+b,0],[.28,.16,.28],SKc,.07);
 const iH=LIST.length;let M=mul(tr(0,2.29+b*1.1,.02),ry(st.yaw));M=mul(M,rz(st.roll));M=mul(M,rx(st.nod));M=mul(M,SCALE(1.17));
 let poniA=0;const HC=c.hairColor,UJ=c.ujung||campur(HC,AK,.55),Lk=(x,y,z,a,w,hh,d=.2,col=HC)=>{const N=mul(M,mul(tr(x,y,z),rz(a+(c.lari?.07:.025)*Math.sin(t*(c.lari?9.5:5)+x*9+ph))));const poni=z>.32&&!poniA&&!c.helm&&col===HC;if(poni)poniA=1;box(N,[0,0,0],[w,hh,d],poni?UJ:col,Math.min(.13,.49*Math.min(w,hh,d)),.014);if(hh>.28&&y<-.38&&col===HC)box(N,[0,-hh/2+.07,0],[w*1.03,.17,d*1.03],UJ,.07,.012)};
 if(c.hair==='hijab'){const C=HC;box(M,[0,.02,-.07],[.98,.99,.78],C,.36);box(M,[0,-.5,-.04],[.93,.44,.62],C,.2,.018,.72);box(M,[0,-.01,.13],[.74,.72,.52],SKc,.22,.016);draw(ring(),mul(M,tr(0,-.01,.34)),C,.014);LIST[LIST.length-1].nocast=1}
 else{box(M,[0,0,0],[.84,.8,.74],SKc,.3);for(const q of[-1,1])box(M,[q*.45,-.12,.03],[.12,.19,.13],SKc,.055);
  const hp={L:Lk,cap:(hh,y,col=HC)=>box(M,[0,y,-.04],[.9,hh,.82],col,.2),back:(len,y,col=HC)=>box(M,[0,y,-.29],[.89,len,.28],col,.17),back2:()=>box(M,[0,-.36,-.3],[.6,.22,.2],HC,.08),sides:(len,y,col=HC)=>{for(const q of[-1,1])box(M,[q*.42,y,-.05],[.1,len,.42],col,.048)},d:shade(HC,.55),acc:(x,y,z)=>box(mul(M,tr(x,y,z)),[0,0,0],[.15,.13,.15],c.tie||'#e0453a',.05,.01)};
  HAIR6[c.helm&&BOY_H.includes(c.hair)&&c.hair!=='gondrong'?'cepak':c.hair](hp);}aksesori(c,M,R,b,AK,JK2);
 if(c.helm&&c.hair!=='hijab'){box(M,[0,.31,-.02],[1.06,.6,1.02],c.helm,.27,.018);box(M,[0,.57,-.03],[.8,.1,.74],shade(c.helm,1.15),.05,0);box(M,[0,.14,.43],[.74,.07,.24],shade(c.helm,.7),.03,.01);box(M,[0,.02,-.35],[.96,.28,.3],c.helm,.1,.016)}
 if(c.masker){box(M,[0,-.19,.39],[.52,.3,.07],c.masker,.06,.012);box(M,[0,-.19,.43],[.5,.02,.02],shade(c.masker,.85),.01,0)}
 if(c.syal){box(R,[0,1.78+b,.02],[.6,.2,.56],c.syal,.09,.014);box(R,[.16,1.58+b,.3],[.16,.55,.06],c.syal,.03,.01)}
 {const W_=c.wajah||{},FC=W_.hair_wajah||HC,mx=(p,sz,a,r=.04)=>box(mul(M,mul(tr(...p),rz(a))),[0,0,0],sz,FC,r,.012);
  if(W_.kumis){mx([0,-.148,.388],[.3,.07,.1],0,.034);for(const q of[-1,1]){mx([q*.19,-.168,.372],[.15,.062,.085],q*.5,.03);mx([q*.055,-.135,.395],[.12,.05,.08],q*-.15,.024)}}
  if(W_.jenggot){const f=W_.jenggot==='penuh',mc=(h1,h2,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(h1.substr(i,2),16)*(1-k)+parseInt(h2.substr(i,2),16)*k).toString(16).padStart(2,'0')).join(''),BC=f?FC:mc(c.skin,FC,.55),my=(p,sz,r)=>box(mul(M,tr(...p)),[0,0,0],sz,BC,r,.012);
   my([0,-.402,.2],[.64,.075,.4],.035);my([0,-.335,.31],[f?.5:.3,.125,.1],.05);if(f)my([0,-.45,.3],[.4,.1,.16],.04);
   for(const q of[-1,1]){my([q*.37,-.24,.1],[.07,f?.3:.24,.34],.028);}}
  else if(W_.jambang){for(const q of[-1,1])mx([q*.375,-.2,.12],[.09,.28,.3],0,.04)}}
 face(mul(M,tr(0,c.hair==='hijab'?-.02:-.06,c.hair==='hijab'?.4:.378)),c.hair==='hijab'?.68:.79,st.happy,st.blink,st.open,st.look,Object.assign({},c.wajah,{hc:c.hairColor,sk:c.skin,aksen:AK}));
 {const p2=2*Math.PI*(t/T+ph),pv=.9+b;let tw_,rl_,ln_;
  if(c.duduk){tw_=.035*Math.sin(t*.9+ph*4);rl_=.015*Math.sin(t*1.3+ph*3);ln_=(c.duduk.lean||.12)+.012*Math.sin(t*1.7+ph)}else if(c.ride){tw_=.02*Math.sin(t*1.7+ph);rl_=.012*Math.sin(t*2.3);ln_=.05+.01*Math.sin(t*9)}
  else if(walk){const L=c.lari?1:0;tw_=-(.09+.11*L)*(c.putar||1)*Math.cos(p2);rl_=.035*(c.goyang||1)*(1+L)*Math.cos(p2-1.88);ln_=.06+(c.condong||0)+L*.25+(.02+.03*L)*Math.cos(2*p2-1.9);swx=-(.03+.03*L)*Math.cos(p2-1.88)}
  else{tw_=.04*Math.sin(t*1.1+ph*4);rl_=.015*Math.sin(t*.9+ph*3);ln_=.01+.012*Math.sin(t*1.9+ph)}
  const U=mul(tr(0,pv,0),mul(rz(rl_),mul(ry(tw_),mul(rx(ln_),tr(0,-pv,0))))),ny=1.85+b,fr=c.kepala!==undefined?c.kepala:.25,fl=c.lari?.55:.45,Rn=mul(tr(0,ny,0),mul(rz(-rl_*(1-fr)),mul(ry(-tw_*(1-fr)),mul(rx(-ln_*(1-fl)),tr(0,-ny,0)))));for(let i=iU;i<LIST.length;i++)LIST[i].M=mul(U,i>=iH?mul(Rn,LIST[i].M):LIST[i].M);SWX=swx}
 const S=tr((c.x||0)+SWX,c.ride?c.ride.oy:0,c.ride?c.ride.oz:0);for(let i=start;i<LIST.length;i++)LIST[i].M=mul(S,LIST[i].M)}
// ===== face painter (girl/boy) =====
paintFace=function(M,size,happy,blink,open,look_,F){F=F||{};const c=fx,g=F.girl,INK='#2a1a17';c.clearRect(0,0,512,512);c.lineCap='round';c.lineJoin='round';
 for(const q of[-1,1]){const x=256+q*(g?104:108),y=g?218:215,bw=g?9:(F.alis==='tipis'?9:F.alis==='tebal'?24:16);
  c.fillStyle=INK;c.beginPath();if(g){c.moveTo(x-q*46,140);c.quadraticCurveTo(x,112,x+q*48,128);c.lineTo(x+q*48,138);c.quadraticCurveTo(x,126,x-q*44,152);c.closePath()}else{c.moveTo(x-q*48,128);c.lineTo(x+q*50,112);c.lineTo(x+q*52,112+bw);c.lineTo(x-q*46,128+bw);c.closePath()}c.fill();
  if(blink||happy){c.strokeStyle=INK;c.lineWidth=g?15:17;c.beginPath();c.moveTo(x-48,y+8);c.quadraticCurveTo(x,y+(happy?-32:30),x+48,y+8);c.stroke();if(g)for(let k=0;k<3;k++){c.lineWidth=6;c.beginPath();c.moveTo(x+q*(40-k*8),y+(happy?-10:12));c.lineTo(x+q*(56-k*7),y+(happy?-24:20)+k*3);c.stroke()}}
  else{const ew=g?56:50,eh=g?52:46;c.save();c.beginPath();c.moveTo(x-ew,y+4);c.quadraticCurveTo(x,y-eh,x+ew,y-4);c.quadraticCurveTo(x+4,y+eh,x-ew,y+4);c.fillStyle='#fdf8f2';c.fill();c.clip();c.fillStyle=F.iris||'#7a4a2a';c.beginPath();c.arc(x+look_*18,y,g?38:33,0,7);c.fill();c.fillStyle='#1d100c';c.beginPath();c.arc(x+look_*20,y+2,g?20:18,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x+look_*18+13,y-12,10,0,7);c.arc(x+look_*18-12,y+13,5,0,7);c.fill();c.restore();
   c.strokeStyle=INK;c.lineWidth=g?16:14;c.beginPath();c.moveTo(x-ew-2,y+4);c.quadraticCurveTo(x,y-eh-2,x+ew+2,y-4);c.stroke();if(g)for(let k=0;k<3;k++){c.lineWidth=7;c.beginPath();c.moveTo(x+q*(ew-6-k*9),y-eh*.62+k*4);c.lineTo(x+q*(ew+10-k*5),y-eh*.8+k*8-4);c.stroke()}}
  const bl=c.createRadialGradient(256+q*158,300,4,256+q*158,300,g?64:50);bl.addColorStop(0,g?'rgba(246,105,125,.6)':'rgba(242,125,114,.45)');bl.addColorStop(1,'rgba(242,125,114,0)');c.fillStyle=bl;c.fillRect(256+q*158-70,230,140,140)}
 if(F.kacamata){c.strokeStyle='#2b2a2f';c.lineWidth=11;for(const q of[-1,1]){c.beginPath();if(F.kacamata==='bulat')c.arc(256+q*106,218,68,0,7);else c.roundRect(256+q*106-66,218-52,132,104,18);c.stroke()}c.beginPath();c.moveTo(256-40,214);c.lineTo(256+40,214);c.stroke()}
 if(!g){c.strokeStyle='#8a5238';c.lineWidth=10;c.beginPath();c.moveTo(262,245);c.lineTo(276,287);c.lineTo(250,292);c.stroke()}else{c.fillStyle='rgba(150,85,60,.55)';c.beginPath();c.ellipse(262,284,9,6,0,0,7);c.fill()}
 if(F.ciri){for(const m of F.ciri){if(m==='bintik'){c.fillStyle='rgba(140,75,45,.6)';for(const q of[-1,1])for(const[dx,dy]of[[0,0],[25,-12],[-22,-9],[12,17],[-10,15]]){c.beginPath();c.arc(256+q*150+dx,292+dy,6,0,7);c.fill()}}
  if(m==='tahi_lalat'){c.fillStyle='#3b2420';c.beginPath();c.arc(322,366,9,0,7);c.fill()}
  if(m==='lesung')for(const q of[-1,1]){c.strokeStyle='rgba(120,60,40,.7)';c.lineWidth=7;c.beginPath();c.moveTo(256+q*92,340);c.quadraticCurveTo(256+q*108,358,256+q*94,376);c.stroke()}
  if(m==='plester'){c.save();c.translate(400,302);c.rotate(-.35);c.fillStyle='#f0d9b8';c.strokeStyle='#a8805c';c.lineWidth=5;c.beginPath();c.roundRect(-46,-19,92,38,17);c.fill();c.stroke();c.fillStyle='#dcbb94';c.fillRect(-17,-15,34,30);c.restore()}
  if(m==='bekas_luka'){c.strokeStyle='#b4604c';c.lineWidth=8;c.beginPath();c.moveTo(384,100);c.lineTo(352,172);c.moveTo(352,128);c.lineTo(384,142);c.stroke()}}}
 const lip=g?(F.bibir||'#e0607a'):'#4a2620';
 if(open){c.fillStyle='#6e2b2a';c.strokeStyle=lip;c.lineWidth=13;c.beginPath();c.moveTo(g?226:212,345);c.lineTo(g?296:308,g?345:335);c.quadraticCurveTo(268,g?400:412,g?226:212,345);c.fill();c.stroke()}
 else if(g){c.fillStyle=lip;c.beginPath();c.moveTo(224,342);c.quadraticCurveTo(242,328,258,340);c.quadraticCurveTo(274,328,294,342);c.quadraticCurveTo(258,happy?398:380,224,342);c.fill();c.fillStyle='rgba(255,255,255,.6)';c.beginPath();c.ellipse(270,360,10,5,0,0,7);c.fill()}
 else{c.strokeStyle=lip;c.lineWidth=13;c.beginPath();c.moveTo(218,350);c.quadraticCurveTo(264,happy?390:368,308,334);c.stroke()}
 gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fc);
 for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 reset();gl.useProgram(T);const h=size/2,bf=x=>{const q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(x),gl.STREAM_DRAW);return q};
 const p=bf([-h,-h,0,h,-h,0,h,h,0,-h,-h,0,h,h,0,-h,h,0]),u=bf([0,0,1,0,1,1,0,0,1,1,0,1]);at(p,T,'p',3);at(u,T,'u',2);gl.uniformMatrix4fv(gl.getUniformLocation(T,'M'),false,M);gl.uniformMatrix4fv(gl.getUniformLocation(T,'VP'),false,VP);
 gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,6);gl.disable(gl.BLEND)};
// ===== the cast =====
// Isi CAST berasal dari assets/karakter.json (lewat setup), bukan dari kode.
const CAST={};

const wrap=(z,t)=>((z-V*t+32)%44+44)%44-32;
function world(t){const R=I();box(R,[0,-.3,-14],[40,.6,62],'#5f7a45',0,0);box(R,[0,-.29,-14],[3.9,.6,62],'#8a6446',0,0);
for(const q of[-1,1])box(R,[q*.95,.008,-14],[.34,.012,62],'#6f4d36',0,0);
for(let i=0;i<150;i++){const z=wrap(H1(i)*44,t),x=(H1(i+400)-.5)*3.6;box(R,[x,.02,z],[.06+H1(i+7)*.13,.04,.06+H1(i+9)*.12],i%3?'#75533a':'#9a8a7a',.02,i%3?0:.006)}
for(let i=0;i<90;i++){const q=i%2?1:-1,z=wrap(H1(i+50)*44,t),x=q*(2+H1(i+60)*.5);for(let k=-1;k<2;k++)limb([x+k*.07,0,z],[x+k*.15+.03*Math.sin(t*4+i),.22+H1(i+k+5)*.2,z+k*.04],.04,i%3?'#6f9a48':'#85ad55')}
for(let r=0;r<22;r++)for(const q of[-1,1])for(let k=0;k<4;k++){const z=wrap(r*2,t),x=q*(4+k*.8);box(R,[x,.14,z],[.34,.3,1.5],k%2?'#789f4c':'#8cb058',.14,0)}
for(let i=0;i<22;i++){const z=wrap(i*2,t);box(R,[-2.75,.42,z],[.14,.84,.14],'#8a6a48',.04);box(R,[-2.75,.62,z+1],[.07,.09,2],'#9d7b54',.02,.008);box(R,[-2.75,.34,z+1],[.07,.09,2],'#9d7b54',.02,.008)}
for(let i=0;i<6;i++){const z=wrap(i*7.3+3,t),x=i%2?3.4:-3.7,h=2.1+H1(i)*.8;limb([x,0,z],[x+.15,h,z],.2,'#8d7a4e');for(let k=0;k<7;k++){const a=k*.9+i,dx=Math.cos(a),dz=Math.sin(a),sw=.06*Math.sin(t*3+k);limb([x+.15,h,z],[x+.15+dx*.6,h+.45+sw,z+dz*.6],.11,'#4f8a48');box(mul(tr(x+.15+dx*.95,h+.34+sw,z+dz*.95),mul(ry(-a),rz(-.4))),[0,0,0],[.85,.05,.42],k%2?'#4f8a48':'#629c50',.02,.01)}}
{const z=wrap(17,t),x=4.1;for(const dx of[-1,1])for(const dz of[-1,1])box(R,[x+dx,.8,z+dz],[.16,1.6,.16],'#6d4f38',.04);box(R,[x,1,z],[2.3,1.3,2.3],'#9d7452',.05);box(R,[x-1.16,1.05,z],[.05,.55,1],'#ffd27a',.02);
 for(const q of[-1,1])box(mul(tr(x+q*.7,2.05,z),rz(-q*.5)),[0,0,0],[1.75,.13,2.9],'#7b4a44',.04,.02)}
for(let i=0;i<4;i++){const z=wrap(i*11+6,t);box(R,[2.8,1.9,z],[.13,3.8,.13],'#5c5049',.04);box(R,[2.8,3.55,z],[.75,.08,.08],'#5c5049',.02)}}
// splash, puddles, rain
const proj=p=>{const x=VP[0]*p[0]+VP[4]*p[1]+VP[8]*p[2]+VP[12],y=VP[1]*p[0]+VP[5]*p[1]+VP[9]*p[2]+VP[13],w=VP[3]*p[0]+VP[7]*p[1]+VP[11]*p[2]+VP[15];return w>.2?[(x/w+1)*W/2,(1-y/w)*H/2,w]:null};
const PUD=[];for(let i=0;i<26;i++)PUD.push({x:(H1(i+11)-.5)*3,z:i*1.7+H1(i)*.8,rx:.3+H1(i+3)*.55,rz:.35+H1(i+5)*.5});PUD.push({x:.2,z:2.1,rx:.75,rz:.8},{x:-.45,z:3.3,rx:.55,rz:.7});
function pudPath(p,z){const pts=[];for(let k=0;k<30;k++){const a=k/30*2*Math.PI,r=1+.2*Math.sin(3*a+p.x*9)+.12*Math.sin(5*a+p.z),q=proj([p.x+Math.cos(a)*p.rx*r,.016,z+Math.sin(a)*p.rz*r]);if(!q)return false;pts.push(q)}out.beginPath();pts.forEach((q,i)=>i?out.lineTo(q[0],q[1]):out.moveTo(q[0],q[1]));out.closePath();return true}
function ring3(x,y,z,r,alpha,lw){const pts=[];for(let k=0;k<=24;k++){const q=proj([x+Math.cos(k/24*6.283)*r,y,z+Math.sin(k/24*6.283)*r]);if(!q)return;pts.push(q)}out.strokeStyle=`rgba(225,238,250,${alpha})`;out.lineWidth=lw;out.beginPath();pts.forEach((q,i)=>i?out.lineTo(q[0],q[1]):out.moveTo(q[0],q[1]));out.stroke()}
const refl=document.createElement('canvas');refl.width=W;refl.height=H;const rc=refl.getContext('2d');
function puddles(t){clear();gl.frontFace(gl.CW);const keep=VP;VP=mul(keep,[1,0,0,0,0,-1,0,0,0,0,1,0,0,0,0,1]);for(const d of LIST)if(!d.bg||d.M[13]>.5||(d.mesh&&d.mesh.top>.9)){if(d.g)paint({...d,ol:0});else{paintFace(d.M,...d.a)}}VP=keep;gl.frontFace(gl.CCW);rc.clearRect(0,0,W,H);rc.drawImage(gc,0,0);
for(const p of PUD){const z=wrap(p.z,t);if(z>9||z<-16||!pudPath(p,z))continue;out.save();out.clip();out.fillStyle='#7b8791';out.fillRect(0,0,W,H);out.globalAlpha=.68;for(let y=700;y<H;y+=8)out.drawImage(refl,0,y,W,8,Math.sin(y*.07+t*9)*4,y,W,8);out.globalAlpha=1;out.fillStyle='rgba(90,66,48,.2)';out.fillRect(0,0,W,H);
 for(let k=0;k<3;k++){const u=(t*1.7+H1(p.z+k))%1,n=Math.floor(t*1.7+H1(p.z+k));ring3(p.x+(H1(n+k*7+p.z)-.5)*p.rx,.02,z+(H1(n+k*13+p.x)-.5)*p.rz,.03+u*.22,.8*(1-u),3)}out.restore();if(pudPath(p,z)){out.strokeStyle='rgba(70,46,32,.75)';out.lineWidth=5;out.stroke()}}}
function splashes(t,front){for(const P of PX)for(const s of[-1,1]){const T_=P.T,h=s>0?.5:0,n0=Math.floor(t/T_+P.ph+h);for(let k=n0-1;k<=n0;k++){const t0=(k-P.ph-h)*T_,a=t-t0;if(a<0||a>.55)continue;const x=P.x+s*.21,z=V*T_*.3-V*a+(P.z||0);
  if(!front){ring3(x,.03,z,.15+a*1.1,Math.max(0,.9-a*1.8),5)}else for(let i=0;i<46;i++){const an=H1(i+k*31+s)*6.283,sp=.5+H1(i*3+k)*1.2,vy=1.3+H1(i*7+s)*2.3,y=.05+vy*a-5.5*a*a;if(y<0)continue;const q=proj([x+Math.cos(an)*sp*a+Math.cos(an)*.18,y,z+Math.sin(an)*sp*a*.7+.15]);if(!q)continue;out.fillStyle=i%3?'rgba(92,58,36,.98)':'rgba(214,230,244,.92)';out.beginPath();out.arc(q[0],q[1],(i%3?66:42)*(.5+H1(i)*.8)/q[2],0,7);out.fill()}}}}
function rain(t,n,len,speed,w,alpha,seed){out.strokeStyle=`rgba(214,230,246,${alpha})`;out.lineWidth=w;out.lineCap='round';out.beginPath();for(let i=0;i<n;i++){const y=(H1(i+seed)*2200+t*speed*(.85+H1(i+seed+2)*.3))%2200-150,x=H1(i+seed+1)*1300-60-y*.09;out.moveTo(x,y);out.lineTo(x-len*.09,y+len)}out.stroke()}
function drips(t){for(const ux of UXS)for(let i=0;i<8;i++){const u=(t*1.6+H1(i+80))%1,a=i*Math.PI/4,e=edge(a),top=[ux-.17,3.34,.04],y=top[1]+e[1]-u*u*2.2,p=proj([top[0]+e[0],y,top[2]+e[2]]);if(p&&y>.05){out.fillStyle='rgba(225,240,255,.85)';out.beginPath();out.ellipse(p[0],p[1],26/p[2],(30+60*u)/p[2],0,0,7);out.fill()}}}
function clear(){gl.viewport(0,0,GW,GH);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST)}
function flush(bg){clear();fogK=bg*(G.NOFOG?0:1);
 // objek dekat aktor ikut mengisi kedalaman, jadi aktor di balik meja/pagar tertutup dengan benar
 if(!bg&&LIST.some(d=>d.sekat)){gl.colorMask(false,false,false,false);for(const d of LIST)if(d.sekat)paint(d);gl.colorMask(true,true,true,true)}
 for(const d of LIST)if(!!d.bg==!!bg){if(d.g)paint(d);else paintFace(d.M,...d.a)}}
// ===== ROBLOX-HD faces v2 =====
paintFace=function(M,size,happy,blink,open,look_,F){F=F||{};const c=fx,g=F.girl,INK='#2b1914',SK=F.sk||'#d9a47c',HC=F.hc||'#2a1a17';c.clearRect(0,0,512,512);c.lineCap='round';c.lineJoin='round';
 const mix=(h1,h2,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(h1.substr(i,2),16)*(1-k)+parseInt(h2.substr(i,2),16)*k).toString(16).padStart(2,'0')).join('');
 const SKd=shade(SK,.62),BR=mix(HC,'#1a0f0c',.35);
 const MT={normal:[43,60,40],sipit:[52,26,27],besar:[49,72,47],sayu:[47,48,37],tajam:[50,50,37],bulat:[50,56,42],kecil:[33,45,31]}[F.mata||(g?'besar':'normal')];const AK=F.aksen||'#e9a93a';
 const[ew,eh,ir]=MT;
 const gap=F.jarak==='lebar'?132:F.jarak==='rapat'?100:116;
 for(const q of[-1,1]){const x=256+q*gap,y=g?238:236;
  // brows: tapered, hair coloured
  const al=F.alis||(g?'tipis':'normal'),bw={tipis:9,normal:15,tebal:24,naik:14,sedih:14,tajam:16}[al]||14,by=F.mata==='sipit'?168:146;
  const P={naik:[[-46,22],[0,-22],[50,-4]],sedih:[[-46,-8],[0,2],[50,22]],tajam:[[-48,-14],[0,6],[50,22]]}[al]||(g?[[-46,24],[0,-14],[48,0]]:[[-48,2],[0,-12],[52,-14]]);
  c.fillStyle=BR;c.beginPath();c.moveTo(x+q*P[0][0],by+P[0][1]+bw*.3);c.quadraticCurveTo(x+q*P[1][0],by+P[1][1]-bw*.4,x+q*P[2][0],by+P[2][1]);c.quadraticCurveTo(x+q*P[1][0],by+P[1][1]+bw,x+q*P[0][0],by+P[0][1]+bw*.3);c.fill();
  if(blink||happy){c.strokeStyle=INK;c.lineWidth=g?14:16;c.beginPath();c.moveTo(x-ew+4,y+10);c.quadraticCurveTo(x,y+(happy?-36:28),x+ew-4,y+10);c.stroke();if(g){c.lineWidth=6;for(let k=0;k<3;k++){c.beginPath();c.moveTo(x+q*(ew-14-k*9),y+(happy?-14:10));c.lineTo(x+q*(ew+4-k*6),y+(happy?-26:18)+k*4);c.stroke()}}}
  else{const tilt=F.mata==='tajam'?-q*12:F.mata==='sayu'?q*7:0,top=y-eh+(F.mata==='sayu'?20:0),bot=y+eh*(F.mata==='sipit'?.55:.85);
   const path=()=>{c.beginPath();c.moveTo(x-ew,y+6+tilt);c.bezierCurveTo(x-ew,top-eh*.18,x+ew,top-eh*.18,x+ew,y-6-tilt);c.bezierCurveTo(x+ew,bot+eh*.3,x-ew,bot+eh*.3,x-ew,y+6+tilt)};
   c.save();path();c.fillStyle='#fffaf2';c.fill();c.clip();
   const ix=x+look_*16,iy=y+4,irr=Math.min(ir,eh*.95);c.fillStyle=F.iris||'#7a4a2a';c.beginPath();c.arc(ix,iy,irr,0,7);c.fill();
   c.fillStyle=shade(F.iris||'#7a4a2a',.55);c.beginPath();c.arc(ix,iy,irr,Math.PI*1.02,Math.PI*1.98);c.fill();c.fillStyle='#160c0a';c.beginPath();c.ellipse(ix,iy,irr*.46,irr*.6,0,0,7);c.fill();c.fillStyle=AK;c.beginPath();c.arc(ix,iy,irr*.92,.25,Math.PI-.25);c.arc(ix,iy-irr*.3,irr*.98,Math.PI-.42,.42,true);c.fill();
   c.fillStyle='#fff';c.beginPath();c.ellipse(ix-irr*.3,iy-irr*.34,irr*.26,irr*.3,-.3,0,7);c.fill();c.beginPath();c.arc(ix+irr*.38,iy+irr*.38,irr*.11,0,7);c.fill();
   c.fillStyle='rgba(60,30,25,.28)';c.beginPath();c.rect(x-ew-4,top-4,ew*2+8,eh*.42);c.fill();
   c.restore();
   // upper lid: thick tapered, flick outward
   c.strokeStyle=INK;c.lineWidth=g?15:13;c.beginPath();c.moveTo(x-ew-1,y+6+tilt);c.bezierCurveTo(x-ew,top-eh*.2,x+ew,top-eh*.2,x+ew,y-6-tilt);c.stroke();
   c.lineWidth=g?9:7;c.beginPath();c.moveTo(x+q*(ew-4),y-6-tilt);c.quadraticCurveTo(x+q*(ew+12),y-12-tilt,x+q*(ew+22),y-(g?26:14)-tilt);c.stroke();
   
   if(F.kantung){c.strokeStyle='rgba(90,50,60,.5)';c.lineWidth=6;c.beginPath();c.moveTo(x-34,bot+14);c.quadraticCurveTo(x,bot+28,x+34,bot+14);c.stroke()}}
  // blush: flat cel patch + hatch
  {const bx=256+q*(gap+40),by2=332,bs=(F.pipi==='tembem'?1.35:1)*(g?1:.82);c.save();c.translate(bx,by2);c.scale(bs,bs);c.fillStyle=mix(SK,'#f0586a',.42);c.beginPath();c.moveTo(-36,0);c.quadraticCurveTo(-8,-7,0,-23);c.quadraticCurveTo(8,-7,36,0);c.quadraticCurveTo(8,7,0,23);c.quadraticCurveTo(-8,7,-36,0);c.fill();c.fillStyle=mix(SK,'#ffffff',.55);c.beginPath();c.ellipse(-9,-5,6,4,0,0,7);c.fill();c.restore()}}
 const hd=F.hidung||'normal';c.strokeStyle=SKd;c.fillStyle=SKd;
 if(hd==='pesek'){c.lineWidth=7;c.beginPath();c.ellipse(246,292,9,6,0,0,7);c.ellipse(270,292,9,6,0,0,7);c.stroke();c.beginPath();c.moveTo(256,268);c.quadraticCurveTo(262,282,258,286);c.stroke()}
 else if(hd==='besar'){c.lineWidth=9;c.beginPath();c.moveTo(262,240);c.quadraticCurveTo(284,278,284,298);c.quadraticCurveTo(262,306,236,298);c.stroke();c.beginPath();c.ellipse(246,300,6,4,0,0,7);c.ellipse(276,300,6,4,0,0,7);c.fill()}
 else if(hd==='kecil'||hd==='normal'||g){c.beginPath();c.ellipse(256,300,11,7,0,0,7);c.fill()}
 else{c.lineWidth=8;c.beginPath();c.moveTo(262,250);c.quadraticCurveTo(hd==='mancung'?284:278,286,hd==='mancung'?274:268,hd==='mancung'?300:292);c.quadraticCurveTo(258,300,246,294);c.stroke()}
 // marks
 for(const m of(F.ciri||[])){
  if(m==='bintik'){c.fillStyle='rgba(140,75,45,.6)';for(const q of[-1,1])for(const[dx,dy]of[[0,0],[25,-12],[-22,-9],[12,17],[-10,15],[2,-22]]){c.beginPath();c.arc(256+q*150+dx,292+dy,6,0,7);c.fill()}c.beginPath();c.arc(256,262,5,0,7);c.fill()}
  if(m==='tahi_lalat'){c.fillStyle='#3b2420';c.beginPath();c.arc(322,366,9,0,7);c.fill()}
  if(m==='tahi_lalat_dagu'){c.fillStyle='#3b2420';c.beginPath();c.arc(236,404,8,0,7);c.fill()}
  if(m==='lesung')for(const q of[-1,1]){c.strokeStyle='rgba(120,60,40,.7)';c.lineWidth=7;c.beginPath();c.moveTo(256+q*92,340);c.quadraticCurveTo(256+q*108,358,256+q*94,376);c.stroke()}
  if(m==='plester'){c.save();c.translate(400,302);c.rotate(-.35);c.fillStyle='#f0d9b8';c.strokeStyle='#a8805c';c.lineWidth=5;c.beginPath();c.roundRect(-46,-19,92,38,17);c.fill();c.stroke();c.fillStyle='#dcbb94';c.fillRect(-17,-15,34,30);c.restore()}
  if(m==='bekas_luka'){c.strokeStyle='#b4604c';c.lineWidth=8;c.beginPath();c.moveTo(384,100);c.lineTo(352,172);c.moveTo(352,128);c.lineTo(384,142);c.stroke()}
  if(m==='perban_hidung'){c.fillStyle='#f0d9b8';c.strokeStyle='#a8805c';c.lineWidth=5;c.beginPath();c.roundRect(222,262,80,28,12);c.fill();c.stroke()}
  if(m==='pipi_merah'&&g){for(const q of[-1,1]){const gg=c.createRadialGradient(256+q*168,300,2,256+q*168,300,56);gg.addColorStop(0,'rgba(230,60,60,.55)');gg.addColorStop(1,'rgba(230,60,60,0)');c.fillStyle=gg;c.fillRect(256+q*168-60,240,120,120)}}
  if(m==='alis_terbelah'){c.strokeStyle='#d9a98a';c.lineWidth=7;c.beginPath();c.moveTo(396,126);c.lineTo(364,150);c.stroke()}
  if(m==='kerutan'){c.strokeStyle='rgba(90,50,40,.5)';c.lineWidth=6;for(let k=0;k<3;k++){c.beginPath();c.moveTo(190,96+k*14);c.quadraticCurveTo(256,84+k*14,322,96+k*14);c.stroke()}}}
 // glasses
 if(F.kacamata){c.strokeStyle=F.framewarna||'#2b2a2f';c.lineWidth=11;for(const q of[-1,1]){const x=256+q*gap;c.beginPath();if(F.kacamata==='bulat')c.arc(x,238,78,0,7);else if(F.kacamata==='oval')c.ellipse(x,238,80,66,0,0,7);else if(F.kacamata==='setengah'){c.moveTo(x-72,214);c.lineTo(x+72,214);c.lineTo(x+66,270);c.quadraticCurveTo(x,300,x-66,270);c.closePath()}else c.roundRect(x-72,238-64,144,128,26);c.stroke()}c.beginPath();c.moveTo(256-42,232);c.lineTo(256+42,232);c.stroke()}
 // mouth
 c.save();c.translate(-6,22);
 const lip=g?(F.bibir||'#d9566f'):shade(SK,.4),mt=F.mulut||'normal',up=happy?1:0;
 if(open){c.fillStyle='#5e2226';c.strokeStyle=lip;c.lineWidth=11;c.beginPath();c.moveTo(214,338);c.quadraticCurveTo(264,326,310,336);c.quadraticCurveTo(300,410,262,412);c.quadraticCurveTo(224,408,214,338);c.fill();c.stroke();c.fillStyle='#fffaf2';c.fillRect(226,336,70,15);c.fillStyle='#d9677a';c.beginPath();c.ellipse(262,396,26,13,0,0,7);c.fill()}
 else if(mt==='cemberut'){c.strokeStyle=lip;c.lineWidth=11;c.beginPath();c.moveTo(222,368);c.quadraticCurveTo(264,338,304,366);c.stroke();if(g){c.fillStyle=lip;c.globalAlpha=.6;c.beginPath();c.ellipse(264,356,18,7,0,0,7);c.fill();c.globalAlpha=1}}
 else{const w=mt==='kecil'?22:mt==='lebar'?-16:0,d=happy?44:30;c.strokeStyle=lip;c.lineWidth=g?11:12;c.beginPath();c.moveTo(222+w,346);c.quadraticCurveTo(264,346+d,306-w,342);c.stroke();
  c.lineWidth=7;for(const[px,py,dx]of[[222+w,346,-8],[306-w,342,8]]){c.beginPath();c.moveTo(px+dx*.2,py-10);c.lineTo(px+dx,py+2);c.stroke()}
  if(g&&mt!=='kecil'){c.fillStyle=lip;c.globalAlpha=.55;c.beginPath();c.ellipse(266,352+d*.4,22,8,0,0,7);c.fill();c.globalAlpha=1}
  if(mt==='kelinci'){c.fillStyle='#fffaf2';c.strokeStyle=SKd;c.lineWidth=3;c.fillRect(248,352+d*.25,16,20);c.strokeRect(248,352+d*.25,16,20);c.fillRect(266,350+d*.25,16,20);c.strokeRect(266,350+d*.25,16,20)}
  if(F.behel&&happy){c.strokeStyle='#8890a0';c.lineWidth=5;c.beginPath();c.moveTo(236,372);c.lineTo(292,362);c.stroke()}}
 c.restore();
 gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fc);
 for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 reset();gl.useProgram(T);const h=size/2,bf=x=>{const q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(x),gl.STREAM_DRAW);return q};
 const p=bf([-h,-h,0,h,-h,0,h,h,0,-h,-h,0,h,h,0,-h,h,0]),u=bf([0,0,1,0,1,1,0,0,1,1,0,1]);at(p,T,'p',3);at(u,T,'u',2);gl.uniformMatrix4fv(gl.getUniformLocation(T,'M'),false,M);gl.uniformMatrix4fv(gl.getUniformLocation(T,'VP'),false,VP);
 gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,6);gl.disable(gl.BLEND)};

// ===== ROBLOX-HD v10: holding items + scooters =====
const HOLD={tas_belanja:{x:.66,y:.95,z:.2},kantong:{x:.66,y:1.0,z:.22},gelas:{x:.42,y:1.4,z:.58},bunga:{x:.45,y:1.3,z:.52},helm:{x:.66,y:1.0,z:.2},hp:{x:.3,y:1.48,z:.52},bola:{x:.56,y:.98,z:.32},buku:{x:.34,y:1.3,z:.58,two:1,ax:-.34},kardus:{x:.4,y:1.25,z:.66,two:1,ax:-.4},payung_lipat:{x:.5,y:1.0,z:.3},pancing:{x:.36,y:1.22,z:.5},gembor:{x:.5,y:1.08,z:.42},sapu:{x:.5,y:1.3,z:.34},cangkul:{x:.52,y:1.3,z:.3}};
function drawItem(nm,h,R,b,t,c){const ic=c.itemColor||'#e0453a',D='#2b2a32';
 if(nm==='pancing'){limb([h[0],h[1]-.15,h[2]-.1],[h[0]+.05,h[1]+1,h[2]+1.7],.05,'#8a5a32');limb([h[0]+.05,h[1]+1,h[2]+1.7],[h[0]+.05,.1,h[2]+1.9],.014,'#f4f4f0')}
 if(nm==='gembor'){box(R,[h[0],h[1]-.3,h[2]+.04],[.34,.34,.34],ic,.09,.012);limb([h[0],h[1]-.36,h[2]+.2],[h[0],h[1]-.12,h[2]+.5],.07,ic);box(R,[h[0],h[1]-.1,h[2]+.52],[.18,.08,.1],shade(ic,.8),.03)}
 if(nm==='sapu'){limb([h[0],.35,h[2]+.12],[h[0]-.02,h[1]+.75,h[2]-.05],.05,'#b5875a');box(R,[h[0],.22,h[2]+.14],[.42,.36,.16],'#d9b56a',.05,.012,.6)}
 if(nm==='cangkul'){limb([h[0],.12,h[2]+.1],[h[0],h[1]+.8,h[2]-.02],.06,'#8a5a32');box(R,[h[0],h[1]+.78,h[2]+.16],[.3,.06,.38],'#8a929c',.02,.01)}
 if(nm==='tas_belanja'){limb([h[0]-.08,h[1]+.02,h[2]],[h[0]-.1,h[1]-.3,h[2]],.04,'#d8c6a0');box(R,[h[0]-.1,h[1]-.52,h[2]],[.46,.42,.26],ic,.1,.016);box(R,[h[0]-.1,h[1]-.34,h[2]],[.48,.06,.28],shade(ic,.8),.03,.01);for(const q of[-1,1])limb([h[0]-.1+q*.12,h[1]-.34,h[2]],[h[0]-.08,h[1]-.04,h[2]],.03,'#d8c6a0');for(const[dx,dy,col]of[[.12,.36,'#6faa45'],[-.1,.38,'#e8b838']])box(R,[h[0]-.1+dx*0,h[1]-.28+dy*.3,h[2]],[.14,.18,.1],col,.05,.008)}
 if(nm==='kantong'){for(const q of[-1,1])limb([h[0]-.08,h[1]+.0,h[2]],[h[0]-.1+q*.1,h[1]-.26,h[2]],.03,'#f4f4f0');box(R,[h[0]-.1,h[1]-.48,h[2]],[.38,.4,.22],'#f4f4f0',.14,.012);box(R,[h[0]-.1,h[1]-.52,h[2]+.12],[.2,.12,.03],'#e0453a',.02,0);box(R,[h[0]-.1,h[1]-.26,h[2]],[.14,.1,.1],'#f4f4f0',.05,.01)}
 if(nm==='gelas'){box(R,[h[0],h[1]+.12,h[2]+.02],[.17,.26,.17],'#e9f1f5',.06,.012);box(R,[h[0],h[1]+.07,h[2]+.02],[.15,.14,.15],'#c9852f',.05,0);box(R,[h[0],h[1]+.27,h[2]+.02],[.19,.04,.19],'#f4f4f0',.02,.008);limb([h[0]+.03,h[1]+.2,h[2]+.02],[h[0]+.07,h[1]+.46,h[2]-.02],.03,'#e0453a')}
 if(nm==='bunga'){limb([h[0],h[1]-.02,h[2]],[h[0]+.02,h[1]+.5,h[2]+.04],.035,'#4f8a3e');for(let k=0;k<6;k++){const a=k*1.047;box(R,[h[0]+.02+Math.cos(a)*.11,h[1]+.52+Math.sin(a)*.11,h[2]+.07],[.12,.12,.06],ic,.05,.008)}box(R,[h[0]+.02,h[1]+.52,h[2]+.1],[.1,.1,.05],'#f4d03f',.045,.008);box(R,[h[0]-.1,h[1]+.34,h[2]],[.16,.1,.05],'#4f8a3e',.04,0)}
 if(nm==='helm'){box(R,[h[0]-.02,h[1]-.28,h[2]],[.42,.36,.46],ic,.17,.016);box(R,[h[0]-.02,h[1]-.28,h[2]+.17],[.34,.16,.16],'#1a1f28',.06,.008);limb([h[0]-.02,h[1]-.02,h[2]],[h[0]-.02,h[1]-.1,h[2]],.04,'#222')}
 if(nm==='hp'){box(R,[h[0],h[1]+.14,h[2]+.02],[.17,.3,.035],'#1c1f26',.03,.01);box(R,[h[0]-.002,h[1]+.14,h[2]+.045],[.14,.26,.01],'#8fd0ff',.01,0);box(R,[h[0]-.03,h[1]+.19,h[2]+.052],[.07,.02,.005],'#fff',.004,0)}
 if(nm==='bola'){box(R,[h[0]+.02,h[1]-.04,h[2]+.1],[.44,.44,.44],ic,.22,.016);box(R,[h[0]+.02,h[1]-.04,h[2]+.33],[.36,.03,.03],'#f4f4f0',.01,0);box(R,[h[0]+.02,h[1]+.18,h[2]+.1],[.03,.3,.03],'#f4f4f0',.01,0)}
 if(nm==='buku'||nm==='kardus'){const hb=HOLD[nm];if(nm==='buku'){box(mul(tr(0,hb.y+b+.02,hb.z+.04),rx(-.35)),[0,0,0],[.62,.06,.46],ic,.025,.012);box(mul(tr(0,hb.y+b+.06,hb.z+.04),rx(-.35)),[0,0,0],[.56,.03,.4],'#f4ead4',.012,0);box(mul(tr(0,hb.y+b+.04,hb.z+.04),rx(-.35)),[0,0,0],[.6,.02,.44],shade(ic,.7),.01,0)}else{box(R,[0,hb.y+b+.06,hb.z+.02],[.72,.52,.5],'#c9a36a',.04,.016);box(R,[0,hb.y+b+.33,hb.z+.02],[.74,.04,.12],'#b5875a',.015,.008);box(R,[0,hb.y+b+.04,hb.z+.28],[.3,.2,.02],'#f4ead4',.01,0)}}
 if(nm==='payung_lipat'){limb([h[0],h[1]-.05,h[2]],[h[0]+.02,h[1]-.62,h[2]+.15],.1,ic);limb([h[0],h[1]+.05,h[2]],[h[0],h[1]+.1,h[2]],.07,'#8a5a32')}}
function wheelGeo(){if(cache.wheel)return cache.wheel;const P_=[],Nn=[],A=28,v=(a,r,x)=>[x,Math.cos(a)*r,Math.sin(a)*r];const tri=(a,b,c,na,nb,nc)=>{P_.push(...a,...b,...c);Nn.push(...na,...nb,...nc)};
 for(let i=0;i<A;i++){const a=i/A*6.2832,b=(i+1)/A*6.2832,na=[0,Math.cos(a),Math.sin(a)],nb=[0,Math.cos(b),Math.sin(b)];for(const q of[1,-1]){const c=[q*.11,0,0],n=[q,0,0],p=v(a,.43,q*.11),r=v(b,.43,q*.11);q>0?tri(c,p,r,n,n,n):tri(c,r,p,n,n,n)}
  tri(v(a,.43,-.11),v(b,.43,-.11),v(b,.43,.11),na,nb,nb);tri(v(a,.43,-.11),v(b,.43,.11),v(a,.43,.11),na,nb,na)}
 const buf=x=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(x),gl.STATIC_DRAW);return b};return cache.wheel={p:buf(P_),n:buf(Nn),len:P_.length/3,P_,Nn}}
function moveItems(s,M){for(let i=s;i<LIST.length;i++)LIST[i].M=mul(M,LIST[i].M)}
const SCALE=k=>[k,0,0,0,0,k,0,0,0,0,k,0,0,0,0,1];
// three generic scooter styles: 'retro', 'sport', 'bulat'
const SCOOTERS={retro:{C:'#7fb8a4',C2:'#f1e6c8',D:'#2b2a32',seat:'#7a4a2a',ws:.86},sport:{C:'#d9382f',C2:'#22232a',D:'#2b2a32',seat:'#1c1c22',ws:.86},bulat:{C:'#f4f4f0',C2:'#3f6fb5',D:'#2b2a32',seat:'#26262c',ws:.8},bebek:{C:'#c8262c',C2:'#1d1e24',D:'#2b2a32',seat:'#1c1c22',ws:1.12}};
function scooter(type,spin,col,S=1.1){const o=Object.assign({},SCOOTERS[type]||SCOOTERS.retro,col||{}),R=SCALE(S),lm=(a,b,th,cl)=>limb(a.map(v=>v*S),b.map(v=>v*S),th*S,cl),{C,C2,D,seat}=o,ws=o.ws,wy=.43*ws,fz=type==='bulat'?.82:type==='bebek'?1.02:.98,rz_=type==='bulat'?-.72:type==='bebek'?-1.0:-.9;
 for(const z of[fz,rz_]){const wx=type==='bebek'?.6:1;draw(wheelGeo(),mul(R,mul(tr(0,wy,z),[ws*wx,0,0,0,0,ws,0,0,0,0,ws,0,0,0,0,1])),'#25232a',.018);for(const q of[-1,1]){const W_=mul(R,mul(tr(q*.12*ws*wx,wy,z),mul(rx(spin),SCALE(ws))));box(W_,[0,0,0],[.03,.5,.09],'#c9ced6',.012,0);box(W_,[0,0,0],[.03,.09,.5],'#c9ced6',.012,0);box(W_,[q*.015,0,0],[.04,.16,.16],'#8a909b',.07,0)}}
 // fenders
 box(R,[0,wy+.38,fz+.02],[.26,.1,.7],type==='retro'?C:C2,.05,.014);box(R,[0,wy+.28,rz_-.15],[.3,.08,.6],D,.04,.01);
 for(const q of[-1,1]){lm([q*.15,wy,fz],[q*.13,1.28,fz-.2],.08,'#9aa0aa')}
 // floorboard + body
 if(type!=='bebek')box(R,[0,.52,.1],[.58,.1,.72],type==='retro'?C2:D,.04,.014);
 if(type==='bebek'){const M2=I();box(R,[0,.64,.08],[.4,.42,.6],'#5a5e68',.1,.016);box(R,[.2,.62,.1],[.06,.3,.34],'#9aa0aa',.05,.01);lm([0,1.18,.74],[0,.82,.02],.12,D);lm([0,.82,.02],[0,.6,-.9],.1,D);box(R,[0,.92,.7],[.42,.62,.3],C,.12,.016);box(R,[0,.9,-.42],[.52,.36,.82],C,.1,.016);box(R,[0,.76,-.42],[.46,.12,.72],C2,.05,.012);for(const q of[-1,1]){box(R,[q*.27,.92,-.42],[.03,.16,.6],'#e8c26a',.01,0);box(R,[q*.3,.56,.2],[.14,.06,.3],D,.02,.01)}box(R,[0,1.2,-.36],[.42,.14,1.1],o.seat,.07,.012);box(mul(R,mul(tr(0,1.18,-1.02),rx(-.28))),[0,0,0],[.34,.08,.5],C,.04,.012);box(R,[0,wy+.4*ws,fz+.02],[.24,.08,.64],C,.05,.014);lm([0,.5,.1],[0,.46,-.9],.05,'#9aa0aa');box(R,[.2,.5,.0],[.2,.2,.3],'#9aa0aa',.07,.01)}
 if(type==='retro'){box(R,[0,.95,.72],[.54,.92,.24],C,.12,.016);box(R,[0,.82,-.62],[.54,.6,.96],C,.15,.016);box(R,[0,.58,-.1],[.5,.28,.5],C2,.1,.012);box(R,[0,1.17,-.35],[.5,.16,1.06],o.seat,.07,.012)}
 if(type==='sport'){box(R,[0,.95,.7],[.5,.9,.26],C,.1,.016);box(mul(R,tr(0,1.42,.78)),[0,0,0],[.44,.3,.34],C,.09,.016);box(R,[0,.84,-.6],[.5,.64,1.0],C,.1,.016);box(mul(R,mul(tr(0,1.2,-1.15),rx(-.4))),[0,0,0],[.4,.1,.5],C,.05,.012);for(const q of[-1,1])box(R,[q*.26,.86,-.6],[.03,.12,.8],C2,.01,0);box(R,[0,1.17,-.35],[.46,.16,1.06],o.seat,.07,.012);box(R,[0,.64,.76],[.52,.12,.28],C2,.05,.01)}
 if(type==='bulat'){box(R,[0,.95,.58],[.56,.8,.34],C,.2,.016);box(R,[0,.82,-.52],[.56,.66,.9],C,.25,.016);box(R,[0,.58,-.06],[.52,.24,.5],C2,.1,.012);box(R,[0,1.15,-.3],[.5,.18,.88],o.seat,.09,.012);box(R,[0,.84,.58],[.4,.12,.36],C2,.1,.012)}
 // handlebar cover, headlight, mirrors
 const hz=type==='bulat'?.52:.6;box(R,[0,1.36,hz],[.5,.3,.34],type==='sport'?C2:C,.13,.016);
 if(type==='bebek'){for(const q of[-1,1]){box(mul(R,mul(tr(q*.15,1.4,hz+.2),rz(q*.18))),[0,0,0],[.2,.18,.1],'#e9f4ff',.07,.01);box(mul(R,mul(tr(q*.15,1.4,hz+.26),rz(q*.18))),[0,0,0],[.14,.12,.04],'#fff3b0',.05,.008)}box(R,[0,1.22,hz+.28],[.34,.1,.2],C,.05,.012)}
 if(type==='retro'){box(R,[0,1.37,hz+.2],[.34,.34,.12],'#c9ced6',.16,.012);box(R,[0,1.37,hz+.27],[.26,.26,.05],'#fff3b0',.12,.008)}
 if(type==='sport'){for(const q of[-1,1])box(mul(R,mul(tr(q*.15,1.38,hz+.2),rz(q*.3))),[0,0,0],[.2,.1,.08],'#fff3b0',.04,.008)}
 if(type==='bulat'){box(R,[0,1.36,hz+.2],[.3,.24,.12],'#fff3b0',.12,.01)}
 box(R,[0,1.52,hz-.04],[1.0,.08,.09],D,.035,.01);
 for(const q of[-1,1]){box(R,[q*.49,1.52,hz-.04],[.18,.11,.12],'#17161c',.05,.008);lm([q*.3,1.54,hz-.04],[q*.5,1.86,hz-.06],.035,D);box(R,[q*.52,1.9,hz-.06],[.17,.11,.05],type==='retro'?'#c9ced6':'#2b2a32',.024,.008)}
 // taillight, exhaust, rear rack
 box(R,[0,.98+.1,rz_-.5],[.22,.1,.08],'#e0453a',.03,.008);lm([.22,.45,-.2],[.24,.5,rz_-.5],.12,'#9aa0aa');
 for(const q of[-1,1])lm([q*.22,1.0,rz_-.1],[q*.22,1.0,rz_-.7],.04,'#c9ced6')}

function rideCfg(type){const hz=type==='bulat'?.52:.6;return{oy:.56,oz:.1,fy:.07,fz:.35,hx:.54,hy:1.11,hz:(hz-.04)*1.1-.1}}

let RIDE_LIST=[['bebek','GALIH',{C:'#c8262c'}],['bebek','DIMAS',{C:'#2fb5c4'}],['bebek','LIA',{C:'#2f5fb5'}]];G.renderRide=f=>{const t=f/30,sh=Math.min(2,Math.floor(t/1.67)),k=(t-sh*1.667)/1.667;V=7;const T=RIDE_LIST[sh];let e,c,fv=30;
 if(sh==0){e=[lerp(4.2,5.6,k),lerp(1.0,1.5,k),lerp(11.5,9.5,k)];c=[0,1.4,0]}else if(sh==1){e=[lerp(11.5,10.5,k),1.6,lerp(1.5,3.0,k)];c=[0,1.4,-.1]}else{const a=lerp(2.5,.5,k);e=[Math.sin(a)*11,1.9,Math.cos(a)*11-.5];c=[0,1.4,0]}
 eye=e;VP=mul(persp(fv*Math.PI/180,W/H,.1,80),look(e,c));LIST=[];PX=[0];UXS=[0];world(t);LIST.forEach(d=>d.bg=1);
 const s0=LIST.length;scooter(T[0],t*V/.5,T[2]);const c0=Object.assign({},CAST[T[1]],{x:0,walk:false,muddy:false,umb:null,ride:rideCfg(T[0])});st={yaw:.05*Math.sin(t*2),roll:0,nod:.04,happy:false,blink:(t%2.2)<.14,open:false,look:0};person(c0,t,st);
 moveItems(s0,tr(0,.012*Math.sin(t*31),0));shadowPass();
 const g=out.createLinearGradient(0,0,0,1100);g.addColorStop(0,'#7fb3e6');g.addColorStop(.6,'#cfe3f2');g.addColorStop(1,'#f3ead2');out.fillStyle=g;out.fillRect(0,0,W,H);
 flush(1);out.drawImage(gc,0,0);flush(0);out.drawImage(gc,0,0);
 out.strokeStyle='rgba(255,255,255,.35)';out.lineWidth=3;out.beginPath();for(let i=0;i<22;i++){const y=(H1(i+3)*1500+300),x=((H1(i)*1300-(t*3400))%1400+1400)%1400-150;out.moveTo(x,y);out.lineTo(x+170,y)}out.stroke();
 const v=out.createRadialGradient(540,960,560,540,960,1250);v.addColorStop(0,'rgba(10,20,40,0)');v.addColorStop(1,'rgba(10,20,40,.4)');out.fillStyle=v;out.fillRect(0,0,W,H);
 return OUT};
// ===== ROBLOX-HD v13: cars, angkot, bus, bicycle =====
const VK=1.6,GLS='#27384a',GLS2='#6f8aa5',DK='#1d1e24';
function wheelM(R,x,y,z,r,w,spin){const k=r/.43,wx=w/.22;draw(wheelGeo(),mul(R,mul(tr(x,y,z),[k*wx,0,0,0,0,k,0,0,0,0,k,0,0,0,0,1])),'#25232a',.018);
 for(const q of(x===0?[-1,1]:[Math.sign(x)])){const W_=mul(R,mul(tr(x+q*(w*.5+.004),y,z),rx(spin)));for(let i=0;i<3;i++)box(mul(W_,rx(i*1.0472)),[0,0,0],[.03,r*1.55,.07],'#c9ced6',.012,0);box(W_,[0,0,0],[.04,r*.6,r*.6],'#8a909b',.08,0)}}
function carBox(C,K){return{R:SCALE(K),b(p,s,col,r=.06,ol=.014){box(this.R,p,s,col,r,ol)},t(p,a,s,col,r=.04){box(mul(this.R,mul(tr(...p),rx(a))),[0,0,0],s,col,r,.01)},ln(a,b2,th,col){limb(a.map(v=>v*K),b2.map(v=>v*K),th*K,col)}}}
function mobil(C,spin){const v=carBox(C,VK);
 v.b([0,.58,0],[1.72,.55,4.1],C,.2,.016);v.b([0,.92,1.35],[1.62,.14,1.3],C,.07);v.b([0,1.18,-.3],[1.5,.62,2.15],C,.16,.016);
 v.b([0,1.22,-.34],[1.54,.36,1.8],GLS,.06,.01);for(const z of[-1.2,-.34,.52])v.b([0,1.22,z],[1.56,.4,.07],C,.02,0);
 v.t([0,1.2,.66],-.55,[1.4,.52,.06],GLS,.03);v.t([0,1.2,-1.3],.55,[1.4,.5,.06],GLS,.03);v.b([0,1.52,-.34],[1.42,.06,1.9],shade(C,.85),.03);
 for(const q of[-1,1]){v.b([q*.62,.78,2.06],[.36,.16,.08],'#fff3b0',.06,.008);v.b([q*.62,.8,-2.06],[.3,.14,.06],'#d9322f',.05,.008);v.b([q*.93,1.06,.58],[.2,.12,.12],C,.05);v.ln([q*.88,.98,.55],[q*.88,1.06,.58],.04,DK);v.b([q*.87,.66,-.34],[.02,.5,.02],DK,.01,0);v.b([q*.87,.66,.62],[.02,.5,.02],DK,.01,0);v.b([q*.87,.78,.3],[.05,.04,.18],'#9aa0aa',.015,0)}
 v.b([0,.7,2.07],[.7,.14,.06],DK,.04);v.b([0,.4,1.98],[1.74,.2,.24],DK,.08);v.b([0,.4,-1.98],[1.74,.2,.24],DK,.08);v.b([0,.52,-2.08],[.5,.14,.02],'#f4f4f0',.01,0);
 for(const[x,z]of[[-.8,1.3],[.8,1.3],[-.8,-1.3],[.8,-1.3]]){wheelM(v.R,x,.33,z,.33,.2,spin);v.b([x*1.06,.55,z],[.05,.1,.8],DK,.02,0)}}
function angkot(C,spin){const v=carBox(C,VK);
 v.b([0,.68,0],[1.72,.72,4.0],C,.14,.016);v.b([0,1.42,-.3],[1.68,.82,2.9],C,.1,.016);v.b([0,1.52,-.3],[1.72,.44,2.6],GLS,.05,.01);for(const z of[-1.5,-.7,.1,.9])v.b([0,1.52,z-.3],[1.74,.46,.07],C,.02,0);
 v.t([0,1.45,1.16],-.32,[1.5,.62,.06],GLS,.03);v.b([0,1.0,1.82],[1.66,.56,.32],C,.1);v.b([0,1.84,-.3],[1.66,.08,2.9],'#f4f4f0',.04,.012);
 v.b([0,.8,-.5],[1.74,.16,3.5],'#f4f4f0',.04,0);v.b([0,.96,1.98],[.8,.12,.04],DK,.03,0);v.b([0,.42,1.98],[1.74,.2,.24],DK,.08);v.b([0,.42,-2.0],[1.74,.2,.24],DK,.08);
 for(const q of[-1,1]){v.b([q*.62,.98,2.0],[.3,.18,.06],'#fff3b0',.06,.008);v.b([q*.64,1.0,-2.02],[.26,.2,.06],'#d9322f',.05,.008);v.b([q*.9,1.34,1.2],[.18,.14,.1],DK,.05);v.ln([q*.86,1.26,1.12],[q*.9,1.34,1.2],.04,DK)}
 v.b([.865,1.2,-.4],[.03,.9,1.3],shade(C,.8),.02,.008);v.b([.88,1.2,-.4],[.04,.06,.2],'#9aa0aa',.02,0);v.b([0,1.0,-2.02],[1.2,.9,.03],shade(C,.85),.02,0);v.b([0,.54,-2.04],[.5,.14,.02],'#f4f4f0',.01,0);
 v.b([0,2.0,.95],[.9,.22,.1],'#e8b838',.05,.01);for(const q of[-1,1])v.ln([q*.75,1.9,-1.6],[q*.75,1.9,.9],.04,'#9aa0aa');for(const z of[-1.5,-.3,.9])v.ln([-.75,1.9,z],[.75,1.9,z],.04,'#9aa0aa');v.b([0,2.06,-.5],[.9,.22,.9],'#b5875a',.1,.012);v.b([.2,2.1,-1.1],[.5,.3,.5],'#3f6fb5',.1,.012);
 for(const[x,z]of[[-.8,1.25],[.8,1.25],[-.8,-1.2],[.8,-1.2]])wheelM(v.R,x,.34,z,.34,.22,spin)}
function bus(C,spin,C2){C2=C2||'#f4f4f0';const v=carBox(C,VK);
 v.b([0,1.7,0],[2.5,2.1,10.5],C2,.22,.018);v.b([0,.95,0],[2.52,.9,10.4],C,.12,.016);v.b([0,2.35,-.5],[2.54,.86,8.6],GLS,.06,.01);for(let i=0;i<9;i++)v.b([0,2.35,-4.55+i*1.0],[2.56,.9,.09],C2,.02,0);
 v.b([0,2.3,5.28],[2.2,1.1,.08],GLS,.06,.01);v.b([0,3.0,5.3],[1.6,.28,.06],'#15161a',.03,0);v.b([0,3.0,5.34],[1.1,.12,.02],'#f0a020',.02,0);
 v.b([1.26,1.65,3.9],[.05,1.9,1.3],GLS,.04,.01);v.b([1.26,1.65,-.5],[.05,1.9,1.2],GLS,.04,.01);v.b([1.28,.95,-.5],[.04,.02,1.2],DK,.01,0);
 v.b([0,3.3,-2],[1.6,.32,2.4],'#e8e8e8',.1,.012);v.b([0,3.2,2.2],[1.2,.14,1.2],'#e8e8e8',.05,.01);
 v.b([0,.55,5.25],[2.5,.34,.18],DK,.08);v.b([0,.55,-5.25],[2.5,.34,.18],DK,.08);for(const q of[-1,1]){v.b([q*.92,1.0,5.28],[.44,.24,.06],'#fff3b0',.07,.008);v.b([q*.95,1.2,-5.28],[.36,.4,.06],'#d9322f',.05,.008);v.b([q*1.5,2.3,5.0],[.1,.5,.1],DK,.03);v.b([q*1.58,2.5,5.0],[.14,.5,.12],DK,.04)}
 v.b([0,.8,5.27],[.8,.14,.04],'#f4f4f0',.01,0);v.b([0,1.0,-5.28],[1.2,.7,.03],shade(C,.8),.02,0);
 for(const[x,z]of[[-1.05,3.4],[1.05,3.4],[-1.05,-3.0],[1.05,-3.0]]){wheelM(v.R,x,.52,z,.52,.3,spin);v.b([x*1.19,.95,z],[.05,.78,1.5],DK,.02,0)}}
function speda(C,t,col2){const S_=1.0,F='#2b2a32',pa=t*3;const R=I(),lm=limb,mt=(a,b2,th,c2)=>limb(a,b2,th,c2||C);
 wheelM(R,0,.5,.88,.5,.1,t*8);wheelM(R,0,.5,-.88,.5,.1,t*8);
 mt([0,.55,0],[0,1.2,-.28],.06);mt([0,1.18,-.26],[0,1.32,.46],.06);mt([0,.55,0],[0,1.05,.5],.07);mt([0,.55,0],[0,.5,-.88],.045,F);mt([0,1.18,-.26],[0,.52,-.88],.045,F);
 mt([0,1.05,.5],[0,.55,.88],.05,'#9aa0aa');mt([0,1.32,.46],[0,1.5,.47],.06,F);mt([0,1.5,.47],[0,1.72,.45],.05,F);box(R,[0,1.72,.45],[.9,.06,.06],F,.025,.008);
 for(const q of[-1,1]){box(R,[q*.46,1.72,.45],[.2,.1,.1],'#17161c',.045,.008);}box(R,[0,1.23,-.3],[.2,.07,.46],F,.03,.01);mt([0,1.2,-.28],[0,1.1,-.28],.03,F);
 box(R,[0,.55,0],[.12,.12,.12],'#8a909b',.04,0);for(const[s,a] of[[1,pa],[-1,pa+Math.PI]]){const px=Math.sin(a)*.3,py=.55+Math.cos(a)*.3;limb([s*.14,.55,0],[s*.14,py,px],.04,'#8a909b');box(R,[s*.2,py,px],[.2,.04,.14],F,.02,0)}
 const cy=.55;box(mul(R,tr(.1,cy,0)),[0,0,0],[.03,.3,.3],'#9aa0aa',.1,0);
 if(col2==='keranjang'){box(R,[0,1.5,.88],[.5,.3,.4],'#b5875a',.06,.012)}
 box(R,[0,.86,-.88],[.04,.02,.04],'#d9322f',.01,0);box(R,[0,.82,-.95],[.2,.05,.2],'#d9322f',.02,.008)}
function bikeRide(t){const pa=t*3,oy=.44;const ped=s=>{const a=pa+(s>0?0:Math.PI);return{y:.55+Math.cos(a)*.3,z:Math.sin(a)*.3}};
 return{oy,oz:-.15,fy:s=>ped(s).y+.03-oy,fz:s=>ped(s).z+.15,hx:.46,hy:1.72-oy-.0,hz:.45+.15}}

// ROBLOX-HD - scene layer: reads a JSON script, builds characters/vehicles/worlds, renders frame f.
// Everything is deterministic from the frame number (no Math.random) so frames can be rendered in parallel.

let CFG=null;
const ID=x=>x;
// ---------- Indonesian names -> engine names ----------
const KENDARAAN={matic_retro:'retro',matic_sport:'sport',matic_bulat:'bulat',bebek:'bebek'};
const BESAR={mobil:{f:mobil,r:.33*VK,v:12,sz:2.6},angkot:{f:angkot,r:.34*VK,v:12,sz:2.8},bus:{f:bus,r:.52*VK,v:9,sz:6}};
const MOTOR_R={retro:.41,sport:.41,bulat:.38,bebek:.53};
const WARNA_KENDARAAN={mobil:'#c8262c',angkot:'#2f6fb5',bus:'#2f8f5a',speda:'#f0c030'};
const FACE_PRESET={
 SARI:{girl:1,mata:'besar',alis:'tipis',ciri:['lesung'],iris:'#6b3f26'},
 DEWI:{girl:1,mata:'sayu',alis:'tipis',mulut:'kecil',ciri:['tahi_lalat'],bibir:'#c94f6b',iris:'#2a1a17'},
 YUNA:{girl:1,mata:'bulat',alis:'naik',mulut:'kelinci',ciri:['bintik'],iris:'#8a5a30'},
 RINI:{girl:1,mata:'sipit',alis:'tipis',mulut:'lebar',kacamata:'oval',framewarna:'#c0506a',iris:'#2a1a17'},
 TARI:{girl:1,mata:'tajam',alis:'tajam',ciri:['tahi_lalat_dagu'],iris:'#4a2c22',bibir:'#b0405a'},
 MIRA:{girl:1,mata:'besar',alis:'sedih',mulut:'cemberut',ciri:['bintik'],iris:'#2a1a17'},
 OMA:{girl:1,mata:'sayu',alis:'tipis',kacamata:'bulat',ciri:['kerutan'],kantung:1,iris:'#4a2c22'},
 NANDA:{girl:1,mata:'normal',mulut:'lebar',ciri:['plester','alis_terbelah'],iris:'#6b3f26'},
 BUDI:{mata:'normal',alis:'tebal',hidung:'besar',mulut:'lebar',kumis:1,iris:'#2a1a17'},
 REZA:{mata:'tajam',alis:'tajam',hidung:'mancung',mulut:'kecil',ciri:['bekas_luka'],iris:'#2a1a17'},
 AGUS:{mata:'bulat',alis:'naik',hidung:'pesek',mulut:'kelinci',ciri:['bintik'],iris:'#2a1a17'},
 HADI:{mata:'sayu',kacamata:'kotak',jenggot:'tipis',jambang:1,kantung:1,iris:'#6b3f26'},
 JOKO:{mata:'sipit',alis:'tebal',jenggot:'penuh',kumis:1,iris:'#2a1a17'},
 KEVIN:{mata:'besar',alis:'naik',hidung:'kecil',mulut:'lebar',ciri:['perban_hidung'],iris:'#4a6b8f',behel:1},
 KAKEK:{mata:'sayu',alis:'tebal',hidung:'besar',mulut:'cemberut',kumis:1,hair_wajah:'#cfcfd4',ciri:['kerutan'],kantung:1,iris:'#4a2c22'},
 DODI:{mata:'normal',alis:'tebal',hidung:'pesek',mulut:'kecil',ciri:['bintik'],pipi:'tembem',jarak:'lebar',iris:'#2a1a17'}};
const GLOBAL_FACE=FACE_PRESET;
const SERAGAM={sd:{bawah:'#c8262c',dasi:'#c8262c',tas:'#2f6fb5'},smp:{bawah:'#27408b',dasi:'#27408b',tas:'#c8262c'},sma:{bawah:'#6b6f78',dasi:'#6b6f78',tas:'#2f3a4a'},pramuka:{atas:'#c49a5a',bawah:'#6b4a2a',dasi:'#c8262c',tas:'#3f5a3a',hijab:'#c49a5a'}};

// Palet khas: nama warna ini boleh dipakai di semua field warna karakter & aktor (atau #rrggbb).
const PALET={bata:'#c8553d',kunyit:'#e9a93a',daun:'#5f8f4e',nila:'#34558b',terakota:'#d98559',krem:'#f0dfbd',manggis:'#7c3f6b',toska:'#2f9c95',langit:'#7fb7d6',melati:'#fbf6ea',arang:'#33323d',jambu:'#e57f8f',kopi:'#6b4632',abu:'#8d8f9a'};
const wrn=v=>typeof v==='string'&&PALET[v.toLowerCase()]||v;
const acakNama=(n,k)=>{let h=7+k*31;for(const c of n)h=(h*33+c.charCodeAt(0))%99991;return h};
const DASAR={cewek:{girl:1,skin:'#dba57c',hair:'bob',hairColor:'#3a2420',inner:'#fbf6ea',pants:'#34558b',shoes:'#c8553d',gaya_baju:'kardigan'},cowok:{girl:0,skin:'#c98d66',hair:'acak',hairColor:'#33262a',inner:'#fbf6ea',pants:'#33323d',shoes:'#34558b',gaya_baju:'kaos'}};
const URUT=['bata','kunyit','daun','nila','terakota','manggis','toska','jambu'];
const cariCast=p=>p&&CAST[Object.keys(CAST).find(k=>k.toLowerCase()===String(p).toLowerCase())];
function resolveChar(name,def){
 const ps=cariCast(def.preset),base=Object.assign({},ps||DASAR[def.gender==='cewek'?'cewek':'cowok']);
 if(!ps){const a=acakNama(name,1)%8;base.top=PALET[URUT[a]];base.aksen=PALET[URUT[(a+1+acakNama(name,2)%6)%8]]}
 const m={kulit:'skin',rambut:'hair',warna_rambut:'hairColor',baju:'top',dalaman:'inner',celana:'pants',sepatu:'shoes',kaus_kaki:'sock',tas:'pack',dasi:'tie'};
 if(def.seragam){const U=SERAGAM[def.seragam]||SERAGAM.smp,gl=def.gender?def.gender==='cewek':base.girl;base.seragam=1;base.top=U.atas||'#f4f4f0';base.inner='#ffffff';base.pants=U.bawah;base.tie=U.dasi;base.shoes=U.sepatu||'#1e1e22';base.sock='#f4f4f0';base.pack=U.tas||'#3f4b66';base.rok=gl?U.bawah:undefined;if(base.hair==='hijab')base.hairColor=U.hijab||'#f4f4f0'}
 for(const k of Object.keys(def)){if(['preset','wajah','payung','peran','tempat','titik','dialog','catatan'].includes(k))continue;if(k==='gender'){base.girl=def[k]==='cewek'?1:0;continue}base[m[k]||k]=wrn(def[k])}
 if(def.seragam&&base.hair==='hijab'&&!def.warna_rambut)base.hairColor=(SERAGAM[def.seragam]||SERAGAM.smp).hijab||'#f4f4f0';
 if(def.wajah!==undefined){let w=def.wajah;if(typeof w==='string')w=FACE_PRESET[w.toUpperCase()]||{};base.wajah=Object.assign({},w)}
 base.wajah=Object.assign({},base.wajah||{});for(const k of['iris','bibir','framewarna','hair_wajah'])if(base.wajah[k])base.wajah[k]=wrn(base.wajah[k]);base.wajah.girl=base.girl?1:0;
 if(!HAIR6[base.hair])base.hair=base.girl?'bob':'acak';
 {const c=wrn(typeof def.payung==='string'?def.payung:null)||(!base.umb||def.baju?base.aksen||'#e9a93a':null);if(c)base.umb=[c,shade(c,.85),shade(c,.6)]}
 base.name=name;return base}

function setup(cfg){CFG=cfg;CFG.fps=cfg.fps||30;let t0=0;
 for(const[n,d]of Object.entries(cfg._pustaka||{}))CAST[n]=resolveChar(n,d);
 CFG.adegan.forEach(a=>{a.start=t0;a.durasi=a.durasi||2;t0+=a.durasi});
 CFG.chars={};for(const[n,d]of Object.entries(cfg.karakter||{}))CFG.chars[n]=resolveChar(n,d);
 CFG.total=t0;return{frames:Math.round(t0*CFG.fps),fps:CFG.fps}}

// ---------- LATAR v2 (dunia penuh objek) ----------
// Semua objek dibangun sekali sebagai mesh gabungan (bake) lalu dipasang berulang. Posisi hanya bergantung pada t & H1.
const PJG=120,ulang=(z,t)=>((z-V*t+70)%PJG+PJG)%PJG-70;
const PADAT={ringan:.3,normal:.65,padat:1};let DNS=1;
const ada=n=>H1(n*1.37+.5)<DNS;
function bake(key,fn){key='B'+key;if(cache[key])return cache[key];const s=LIST,lp=LOWP;LIST=[];LOWP=1;fn();const it=LIST;LIST=s;LOWP=lp;const G={};
 for(const d of it){const k=d.col+'|'+d.ol,o=G[k]=G[k]||{col:d.col,ol:d.ol,P:[],N:[]},M=d.M,a=d.g.P_,n=d.g.Nn;for(let i=0;i<a.length;i+=3){const x=a[i],y=a[i+1],z=a[i+2],u=n[i],v=n[i+1],w=n[i+2],q=nz([M[0]*u+M[4]*v+M[8]*w,M[1]*u+M[5]*v+M[9]*w,M[2]*u+M[6]*v+M[10]*w]);
  o.P.push(M[0]*x+M[4]*y+M[8]*z+M[12],M[1]*x+M[5]*y+M[9]*z+M[13],M[2]*x+M[6]*y+M[10]*z+M[14]);o.N.push(...q)}}
 const B={bagian:[],top:0,rx:0,a:[1e9,1e9,1e9],z:[-1e9,-1e9,-1e9]};for(const o of Object.values(G)){const g=gbuf(o.P,o.N);delete g.P_;delete g.Nn;B.bagian.push({g,col:o.col,ol:o.ol});B.top=Math.max(B.top,g.z[1]);for(let k=0;k<3;k++){B.a[k]=Math.min(B.a[k],g.a[k]);B.z[k]=Math.max(B.z[k],g.z[k])}B.rx=Math.max(B.rx,Math.abs(g.a[0]),Math.abs(g.z[0]),Math.abs(g.a[2]),Math.abs(g.z[2]))}
 return cache[key]=B}
function pasang(key,fn,x,z,o={}){const B=bake(key,fn);let M=tr(x,o.y||0,z);if(o.rot)M=mul(M,ry(o.rot));if(o.s)M=mul(M,SCALE(o.s));if(o.goyang){const S=I();S[4]=o.goyang;S[6]=o.goyang*.6;M=mul(M,S)}if(o.M)M=mul(M,o.M);for(const p of B.bagian)LIST.push({g:p.g,M,col:p.col,ol:p.ol,mesh:B,sk:o.sk||o.s||1,bebas:o.bebas,rendah:o.rendah})}
// bentuk dasar
const kt=(x,y,z,w,h,d,col,r=.04,ol=.012,tp=1)=>box(tr(x,y,z),[0,0,0],[w,h,d],col,r,ol,tp);
const kr=(x,y,z,R,w,h,d,col,r=.04,ol=.012,tp=1)=>box(mul(tr(x,y,z),R),[0,0,0],[w,h,d],col,r,ol,tp);
function putar(r1,r2,h,n=10){const k='P'+[r1,r2,h,n].join();if(cache[k])return cache[k];const P_=[],Nn=[],q=(r,i,y)=>[Math.cos(i/n*6.28318)*r,y,Math.sin(i/n*6.28318)*r],sl=(r1-r2)/h;
 for(let i=0;i<n;i++){const a=q(r1,i,0),b=q(r1,i+1,0),c=q(r2,i+1,h),d=q(r2,i,h),na=nz([a[0]/(r1||1),sl,a[2]/(r1||1)]),nb=nz([b[0]/(r1||1),sl,b[2]/(r1||1)]);for(const[p,m]of[[a,na],[c,nb],[b,nb],[a,na],[d,na],[c,nb]]){P_.push(...p);Nn.push(...m)}if(r2>0)for(const p of[[0,h,0],c,d]){P_.push(...p);Nn.push(0,1,0)}}
 return cache[k]=gbuf(P_,Nn)}
const tabung=(x,y,z,r1,r2,h,col,ol=.012,n=10)=>draw(putar(r1,r2,h,n),tr(x,y,z),col,ol);
const bilah=(x,z,h,w,ax,az,col,y=0)=>{const M=I();M[0]=w;M[10]=w;M[5]=h;M[4]=ax*h;M[6]=az*h;M[12]=x;M[13]=y;M[14]=z;draw(putar(1,.12,1,4),M,col,0)};
// warna per waktu: langit atas/tengah/horizon, kabut, awan (terang, bayang), gunung (jauh -> dekat)
const LGT={pagi:{l:['#69abe8','#b9def3','#ffe6c4'],k:'#e6dcc9',a:['#fffaf2','#f3d9c6'],g:['#a3b9d4','#8fb3b9','#83aa8c']},siang:{l:['#4c95e0','#9fd0f1','#e4f3f6'],k:'#c5dce6',a:['#ffffff','#cfe0ee'],g:['#98b8d6','#7fb0b4','#74a47e']},sore:{l:['#5a70bd','#f0a58f','#ffd38c'],k:'#e8b397',a:['#ffe3c8','#e2957f'],g:['#a98cad','#95768f','#7c6a74']},malam:{l:['#0f1734','#27346a','#5663a0'],k:'#46538a',a:['#6b78ad','#46528a'],g:['#34406f','#2a3663','#222d54']},hujan:{l:['#3d4c63','#74859c','#a9b7c4'],k:'#92a2b0',a:['#8494a8','#5a6a80'],g:['#8495a8','#73889b','#66797f']}};
const lgt=sc=>sc.cuaca==='hujan'?LGT.hujan:LGT[sc.waktu]||LGT.siang;
const rgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);

// ---------- langit: gradasi, matahari/bulan, bintang, awan, burung, gunung, bangunan jauh ----------
function langit(t,sc,cam,loc){const L=lgt(sc),hu=sc.cuaca==='hujan',mal=sc.waktu==='malam',e=cam.e,F=cam.fv*Math.PI/180,ppr=H/2/Math.tan(F/2);
 const ti=(a,b)=>proj([e[0]+Math.sin(a)*Math.cos(b)*900,e[1]+Math.sin(b)*900,e[2]-Math.cos(a)*Math.cos(b)*900]);
 const yaw=c=>Math.atan2(c.c[0]-c.e[0],-(c.c[2]-c.e[2])),a0=yaw(cam),hp=ti(a0,0),hy=hp?Math.max(-400,Math.min(H+400,hp[1])):-400;
 const lebar=Math.atan(W/2/ppr)+.06,dari=a0-lebar,ke=a0+lebar;
 let g=out.createLinearGradient(0,hy-Math.max(900,.3*ppr),0,hy);g.addColorStop(0,L.l[0]);g.addColorStop(.55,L.l[1]);g.addColorStop(1,L.l[2]);out.fillStyle=g;out.fillRect(0,0,W,H);
 const el=(b)=>hy-Math.tan(b)*ppr,ax=a=>W/2+Math.tan(a-a0)*ppr,ulg=(st,n,fn)=>{for(let i=Math.floor(dari/st)-3;i<=ke/st+3;i++)fn(i*st,((i%n)+n)%n)};
 if(mal&&!hu)ulg(.0075,838,(a,i)=>{const y=el(.035+H1(i+.3)*.42),r=1.5+H1(i*3.1)*3;out.fillStyle=`rgba(255,250,225,${.45+.5*Math.abs(Math.sin(t*(.6+H1(i))+i))})`;out.fillRect(ax(a)-r,y-r,r*2,r*2)});
 // matahari/bulan: ditempatkan relatif ke arah kamera di tengah adegan supaya selalu punya peluang masuk frame
 const cm=camera(sc,sc.durasi/2),sd=yaw(cm)+Math.atan(W/2/ppr)*(mal?.6:-.62),sx=ax(sd),wk=sc.waktu||'siang';
 if(!hu&&Math.abs(sd-a0)<1){const sy=el(({pagi:.125,sore:.1,malam:.19}[wk]||.19)*F/.5236),r=(wk==='sore'?92:mal?66:72);const gl_=out.createRadialGradient(sx,sy,r*.6,sx,sy,r*4.6),cg=mal?'200,215,255':wk==='sore'?'255,190,110':'255,244,200';gl_.addColorStop(0,`rgba(${cg},.62)`);gl_.addColorStop(1,`rgba(${cg},0)`);out.fillStyle=gl_;out.fillRect(sx-r*5,sy-r*5,r*10,r*10);
  out.fillStyle=mal?'#f3f0dc':wk==='sore'?'#ffc06a':'#fff2b8';out.beginPath();out.arc(sx,sy,r,0,7);out.fill();if(mal){out.fillStyle='rgba(170,175,190,.55)';for(const[x,y,q]of[[-22,-12,13],[16,18,17],[24,-26,9],[-8,30,8]]){out.beginPath();out.arc(sx+x,sy+y,q,0,7);out.fill()}}}
 // awan berlapis (bergerak pelan)
 const awan=(x,y,s,i,c1,c2)=>{for(const[c,dy,k]of[[c2,.13,1],[c1,0,.97]]){out.fillStyle=c;out.beginPath();const n=3+Math.floor(H1(i+2)*3);out.roundRect(x-s*1.25*k,y-s*.2+dy*s,s*2.5*k,s*.42,s*.2);for(let j=0;j<n;j++){const w=s*(.5+H1(i*5+j)*.42),h=w*(.78+H1(i+j)*.25);out.roundRect(x+(j/(n-1)-.5)*s*1.65-w/2,y+dy*s-h*.78+s*.1,w,h,w*.32)}out.fill()}};
 for(const[st,n,b0,b1,s0,sp,al]of[[.085,74,.05,.06,.024,.0022,.72],[.13,48,.1,.09,.042,.0042,.9],[.19,33,.19,.16,.062,.0066,.97]]){out.globalAlpha=al;const ge=t*sp,k0=Math.floor((dari-ge)/st)-2,k1=(ke-ge)/st+2;for(let i=k0;i<=k1;i++){const q=((i%n)+n)%n;if(!hu&&H1(q*2.7+st)>.35+.6*DNS)continue;awan(ax(i*st+ge+H1(q+st)*st*.6),el(b0+H1(q*1.9+st)*b1),s0*(.7+H1(q+9)*.7)*ppr*(hu?1.35:1),q,L.a[0],L.a[1])}out.globalAlpha=1}
 if(hu)clouds(t,sc);
 // burung jauh
 if(!hu&&!mal){out.strokeStyle='rgba(50,56,78,.72)';out.lineCap='round';out.lineJoin='round';ulg(.17,37,(a,i)=>{if(!ada(i+70))return;for(let j=0;j<3+i%3;j++){const x=ax(a+((t*.006+H1(i)*.1)%.17)+j*.012-(j%2)*.004),y=el(.085+H1(i+5)*.13+Math.abs(j-1.5)*.005),w=(.006+.002*H1(i+j))*ppr,f=Math.sin(t*(5+H1(i+j))+j*1.7+i)*.5;out.lineWidth=Math.max(3,w*.22);out.beginPath();out.moveTo(x-w,y-w*f);out.quadraticCurveTo(x-w*.4,y-w*.35,x,y);out.quadraticCurveTo(x+w*.4,y-w*.35,x+w,y-w*f);out.stroke()}})}
 if(hy<-300)return;
 // gunung & bukit dua nada
 const puncak=(a,i,lb,tg,c,salju)=>{const x=ax(a),w=lb*ppr,y=el(tg),b=hy+6,dx=w*(.12-.24*H1(i+3));out.fillStyle=c;out.beginPath();out.moveTo(x-w,b);out.lineTo(x-w*.42+dx,y+(b-y)*.42);out.lineTo(x-w*.1+dx,y);out.lineTo(x+w*.1+dx,y);out.lineTo(x+w*.46+dx,y+(b-y)*.46);out.lineTo(x+w,b);out.fill();
  out.fillStyle='rgba(20,30,60,.10)';out.beginPath();out.moveTo(x+w*.02+dx,y);out.lineTo(x+w*.1+dx,y);out.lineTo(x+w*.46+dx,y+(b-y)*.46);out.lineTo(x+w,b);out.lineTo(x+w*.2,b);out.lineTo(x+w*.16+dx,y+(b-y)*.5);out.fill();
  if(salju){out.fillStyle='rgba(255,255,255,.5)';out.beginPath();out.moveTo(x-w*.1+dx,y);out.lineTo(x+w*.1+dx,y);out.lineTo(x+w*.21+dx,y+(b-y)*.14);out.lineTo(x+w*.08+dx,y+(b-y)*.1);out.lineTo(x+dx,y+(b-y)*.17);out.lineTo(x-w*.09+dx,y+(b-y)*.09);out.lineTo(x-w*.2+dx,y+(b-y)*.14);out.fill()}};
 ulg(.2094,30,(a,i)=>puncak(a+(H1(i)-.5)*.08,i,.17+H1(i+1)*.09,.062+H1(i+2)*.05,L.g[0],i%2===0));
 ulg(.1122,56,(a,i)=>puncak(a+(H1(i+7)-.5)*.05,i+40,.1+H1(i+8)*.06,.028+H1(i+9)*.024,L.g[1]));
 if(loc==='kota'){for(const[st,n,h0,h1,c,sd2]of[[.034,185,.035,.075,mix2(L.g[0],L.g[1],.6),0],[.026,242,.02,.045,shade(L.g[1],.88),50]])ulg(st,n,(a,i)=>{const x=ax(a),w=st*ppr*(.62+H1(i+sd2)*.5),y=el(h0+H1(i*1.7+sd2)*h1);out.fillStyle=c;out.fillRect(x-w/2,y,w,hy-y+6);if(i%4===0)out.fillRect(x-w*.05,y-w*.5,w*.1,w*.5);if(i%5===1)out.fillRect(x-w*.3,y-w*.18,w*.6,w*.2);
   const cw=w/5;for(let r=0;r<Math.min(14,(hy-y)/cw/1.5);r++)for(let k=0;k<3;k++){const on=H1(i*31+r*7+k*3+sd2)>.55;if(mal?!on:false)continue;out.fillStyle=mal?'rgba(255,214,120,.85)':on?'rgba(255,255,255,.28)':'rgba(30,45,75,.13)';out.fillRect(x-w/2+cw*(.7+k*1.4),y+cw*(.8+r*1.5),cw*.8,cw*.8)}})}
 else{out.fillStyle=L.g[2];ulg(.0105,598,(a,i)=>{const r=(.008+H1(i+4)*.01)*ppr;out.beginPath();out.roundRect(ax(a)-r,hy-r*(1.1+H1(i)),r*2,r*2.6,r*.7);out.fill();if(i%17===3){const x=ax(a),h=.034*ppr;out.fillRect(x-2.5,hy-h,5,h);for(let k=0;k<5;k++){out.beginPath();out.ellipse(x+Math.cos(k*1.26)*h*.24,hy-h+Math.sin(k*1.26)*h*.09,h*.26,h*.07,k*.6,0,7);out.fill()}}})}
 g=out.createLinearGradient(0,hy-.02*ppr,0,hy+4);g.addColorStop(0,L.k+'00');g.addColorStop(1,L.k+'cc');out.fillStyle=g;out.fillRect(0,hy-.02*ppr,W,.02*ppr+4);out.fillStyle=L.k;out.fillRect(0,hy+2,W,H)}
const mix2=(h1,h2,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(h1.substr(i,2),16)*(1-k)+parseInt(h2.substr(i,2),16)*k).toString(16).padStart(2,'0')).join('');
function clouds(t,sc){if(sc.cuaca!=='hujan')return;out.filter='blur(30px)';for(let i=0;i<22;i++){out.fillStyle=i%2?'rgba(45,56,76,.5)':'rgba(160,176,194,.3)';out.beginPath();out.ellipse((H1(i)*1400+t*14)%1400-150,H1(i+5)*520,190,60,0,0,7);out.fill()}out.filter='none'}

function skyFill(sc){const w=sc.waktu||'siang',hu=sc.cuaca==='hujan';let g;
 const P={pagi:['#7fb6e6','#cfe6f2','#ffe9c4'],siang:['#6fa6df','#bcd9ef','#eaf2f4'],sore:['#6f8fc9','#f3bfae','#ffd09a'],malam:['#141a35','#26305a','#414c7c']};
 const c=hu?['#3d4c63','#8697aa','#a9b7c4']:P[w]||P.siang;g=out.createLinearGradient(0,0,0,1100);g.addColorStop(0,c[0]);g.addColorStop(.6,c[1]);g.addColorStop(1,c[2]);out.fillStyle=g;out.fillRect(0,0,W,H)}
// ---------- pabrik objek luar ruang ----------
const HIJAU=['#4f8a48','#5f9c4c','#43793f','#6fa854'];
const mPohon=v=>()=>{const c=HIJAU[v%4],c2=shade(c,1.16),h=2.1+(v%3)*.45;limb([0,0,0],[.1,h,.05],.32,'#7b5a3c');limb([.05,h*.7,0],[.8,h+.55,.2],.17,'#7b5a3c');limb([.05,h*.75,0],[-.7,h+.5,-.3],.16,'#7b5a3c');kt(0,h+1.05,0,2.5,1.7,2.4,c,.6);kt(.9,h+.6,.4,1.6,1.25,1.6,c2,.5);kt(-.95,h+.7,-.35,1.7,1.3,1.6,shade(c,.88),.5);kt(.1,h+1.95,.1,1.6,1.1,1.5,c2,.45);if(v%3===1)for(let i=0;i<9;i++){const a=i*2.4;kt(Math.cos(a)*1.32,h+.5+H1(i)*1.2,Math.sin(a)*1.28,.2,.2,.2,'#e8923a',.1,.008)}};
const mKelapa=v=>()=>{let p=[0,0,0];const h=5+v*.7,bx=v%2?.9:-.8;for(let i=1;i<=7;i++){const k=i/7,q=[bx*k*k,h*k,.3*k];limb(p,q,.3-.1*k,i%2?'#a08a62':'#8d7a4e');p=q}for(let k=0;k<9;k++){const a=k*.698+v,dx=Math.cos(a),dz=Math.sin(a),c=k%2?'#4f8a48':'#66a04f';let o=p;for(let j=1;j<=3;j++){const r=j*.72,y=[.32,.22,-.32][j-1],q=[p[0]+dx*r,p[1]+y,p[2]+dz*r],d=sub(q,o),pj=Math.hypot(...d);kr((o[0]+q[0])/2,(o[1]+q[1])/2,(o[2]+q[2])/2,mul(ry(-a),rz(Math.asin(d[1]/pj))),pj+.1,.06,[.5,.62,.36][j-1],c,.02,.008);o=q}}for(let k=0;k<4;k++)kt(p[0]+Math.cos(k*1.6)*.26,p[1]-.22,p[2]+Math.sin(k*1.6)*.26,.3,.32,.3,k%2?'#8a9a3e':'#a87838',.14,.01)};
const mPisang=v=>()=>{for(const[x,z,s]of[[0,0,1],[.7,.4,.72],[-.5,.6,.6]]){const h=1.9*s;limb([x,0,z],[x+.08,h,z],.3*s,'#a9b06a');for(let k=0;k<6;k++){const a=k*1.05+x*3+v,dx=Math.cos(a),dz=Math.sin(a);kr(x+.08+dx*.55*s,h+.42*s,z+dz*.55*s,mul(ry(-a),rz(.62)),1.15*s,.05,.5*s,k%2?'#5fa548':'#78b957',.02,.009);kr(x+.08+dx*1.22*s,h+.5*s,z+dz*1.22*s,mul(ry(-a),rz(-.62)),.8*s,.05,.44*s,k%2?'#5fa548':'#78b957',.02,.009)}}for(let i=0;i<6;i++)kt(.34,1.75-i*.09,.12+(i%2)*.1,.14,.24,.14,'#e8c838',.06,.008);kt(.34,1.1,.17,.16,.26,.16,'#8a3a5a',.07,.008)};
const mSemak=v=>()=>{const c=HIJAU[(v+1)%4];kt(0,.3,0,.9,.62,.8,c,.28);kt(.5,.22,.25,.6,.46,.6,shade(c,1.15),.22);kt(-.45,.2,-.15,.6,.42,.6,shade(c,.88),.2);if(v%2)for(let i=0;i<8;i++)kt(Math.cos(i*2.4)*.42,.42+H1(i)*.22,Math.sin(i*2.4)*.4,.11,.11,.11,['#f4d03f','#e8527a','#fbfbf4'][(v>>1)%3],.05,.005)};
const mRumput=v=>()=>{for(let i=0;i<9;i++){const a=H1(i+v*9)*6.28,r=H1(i+v*5)*.24;bilah(Math.cos(a)*r,Math.sin(a)*r,.24+H1(i*3+v)*.3,.035,(H1(i+v)-.5)*.7,(H1(i*2+v)-.5)*.7,i%3?'#6f9a48':'#8fb85c')}if(v%3===0){kt(.1,.32,.05,.1,.1,.1,'#f4d03f',.04,.005);kt(-.12,.26,-.08,.1,.1,.1,'#fbfbf4',.04,.005)}};
const mBatu=v=>()=>{kt(0,.12,0,.5+.2*H1(v),.32,.42,'#9a958c',.13);kt(.34,.07,.16,.28,.2,.26,'#8a857c',.09);kt(-.3,.05,.2,.2,.14,.2,'#aaa59b',.06)};
const mListrik=v=>()=>{kt(0,3.3,0,.2,6.6,.2,'#7a6a5c',.05);kt(0,6.1,0,1.7,.12,.14,'#6a5c50',.02);kt(0,5.6,0,1.1,.1,.12,'#6a5c50',.02);for(const x of[-.75,0,.75])kt(x,6.24,0,.12,.18,.12,'#d8dde4',.05,.006);if(v){kt(.26,4.9,0,.42,.7,.42,'#8a929c',.08);kt(.26,5.32,0,.26,.14,.26,'#d8dde4',.05,.006)}kt(0,1.6,.11,.3,.42,.02,'#e8c838',.01,.005);kt(0,.12,0,.42,.24,.42,'#a8a298',.04)};
const mKabel=(L,dx,sag)=>()=>{for(const[x,y]of[[-.75,6.33],[0,6.33],[.75,6.33],[-.45,5.66],[.45,5.66]]){let p=[x,y,0];for(let i=1;i<=6;i++){const k=i/6,q=[x+dx*k,y-sag*4*k*(1-k),L*k];const d=sub(q,p),l=Math.hypot(...d),m=sc3(add(p,q),.5),yy=nz(d),xx=nz(cr(yy,[0,1,0])),zz=cr(xx,yy);draw(rbox(.035,+l.toFixed(3),.035,0),[...xx,0,...yy,0,...zz,0,...m,1],'#2f3138',0);p=q}}};
const sc3=(a,k)=>a.map(v=>v*k);

// ---------- sawah ----------
const PETAK=['#7fae4e','#a9b94c','#8fc05a','#d9b84a','#6fa24e','#9ccb66'];
const mPadi=v=>()=>{const kn=v===3,c=PETAK[v],c2=shade(c,1.17),c3=shade(c,.82);for(let i=0;i<8;i++)for(let j=0;j<11;j++){const s=i*13+j*7+v*31,x=-3.6+i*1.02+(H1(s)-.5)*.3,z=-4.3+j*.86+(H1(s+3)-.5)*.3,h=(kn?.62:.5)+H1(s+5)*.24;for(let k=0;k<6;k++){const a=k*1.047+H1(s),l=.2+H1(s+k)*.2;bilah(x+Math.cos(a)*.07,z+Math.sin(a)*.07,h*(.8+H1(s+k*3)*.35),.046,Math.cos(a)*l,Math.sin(a)*l,[c,c2,c3][k%3])}if(kn&&(i+j)%2)kt(x+.12,h*.92,z,.1,.18,.1,'#eed27a',.04,0)}};
const mBibit=()=>{for(let i=0;i<8;i++)for(let j=0;j<11;j++){const s=i*11+j*5;for(let k=0;k<3;k++)bilah(-3.6+i*1.02,-4.3+j*.86,.2+H1(s+k)*.14,.03,(k-1)*.4,(H1(s)-.5)*.5,k%2?'#8fcf62':'#74b850')}};
const mPematang=()=>{kt(0,.07,0,.62,.24,120,'#8a6b45',.05,.008)};
const mPematangX=()=>{kt(0,.06,0,8.2,.22,.55,'#93734c',.05,.008);for(let i=0;i<9;i++){const x=-3.7+i*.9+H1(i)*.4;for(let k=0;k<4;k++)bilah(x+k*.07,(H1(i+k)-.5)*.4,.3+H1(i*3+k)*.2,.035,(H1(k+i)-.5)*.7,0,k%2?'#7aa84e':'#94bd62',.12)}};
const mSaung=()=>{const K='#8a6642',D='#6d4f38';for(const x of[-1.25,1.25])for(const z of[-1.05,1.05])kt(x,1.45,z,.17,2.9,.17,D);kt(0,.82,0,2.9,.14,2.5,K);for(let i=0;i<7;i++)kt(-1.2+i*.4,.9,0,.34,.04,2.44,i%2?'#a67c50':'#b88b5c',.01,.005);for(const z of[-1.2,1.2])kt(0,1.38,z,2.7,.08,.08,K,.02);kt(-1.36,1.38,0,.08,.08,2.4,K,.02);for(let i=0;i<5;i++)kt(-1.36,1.14,-1+i*.5,.06,.48,.06,K,.02,.006);
 for(const q of[-1,1])for(let i=0;i<4;i++)kr(q*(.32+i*.44),3.72-i*.34,0,rz(-q*.66),.66,.14,3.3+i*.06,i%2?'#c39a55':'#b0863f',.03,.012);kt(0,3.96,0,.36,.16,3.4,'#94703a',.05);for(let i=0;i<4;i++)kt(1.55,.12+i*.2,-.5+i*.02,.1,.06,.7,K,.02,.006);kt(.5,1.02,.5,.34,.24,.34,'#e8a43a',.1,.008);kt(-.4,1.02,-.4,.3,.2,.3,'#d8dde4',.06,.008);kt(0,2.7,.9,.2,.28,.2,'#ffd27a',.07,.008)};
const mOrang=v=>()=>{const b=['#c8453a','#3a6fb5','#e8a43a'][v%3];kt(0,.95,0,.1,1.9,.1,'#8a6642',.02);kt(0,1.45,0,1.9,.09,.09,'#8a6642',.02);kt(0,1.28,0,.66,.72,.32,b,.08);for(const q of[-1,1]){kt(q*.58,1.44,0,.6,.26,.27,b,.07);kt(q*.96,1.36,0,.2,.3,.1,'#e8d08a',.03,.008);kt(q*.17,.78,0,.26,.4,.24,'#4a5a7a',.05)}kt(0,1.88,0,.42,.42,.38,'#ead9b0',.13);tabung(0,2.02,0,.55,.06,.42,'#d9b05c');for(const q of[-1,1])kt(q*.1,1.9,.19,.06,.07,.03,'#2a2024',.01,0);kt(0,1.78,.19,.16,.03,.03,'#8a3a3a',.01,0);kt(.12,1.3,.17,.18,.16,.02,'#f4d88a',.01,.005)};
const mPagarB=()=>{for(let i=0;i<6;i++){const z=-2.5+i;tabung(0,0,z,.075,.07,1.02,'#c9b05a',.009,7);kt(0,1.03,z,.17,.04,.17,'#a8903f',.02,.004)}for(const y of[.38,.78])kr(.06,y,0,rx(Math.PI/2),.08,6.05,.08,'#d9c26e',.03,.008);for(let i=0;i<6;i++)kr(.09,.58,-2.5+i,rx(i%2?.72:-.72),.05,1.1,.05,'#bfa650',.02,.005)};
const mTanggul=()=>{for(const q of[-1,1])kt(q*.62,.1,0,.2,.3,120,'#a9a294',.03,.008);kt(0,.05,0,1.1,.05,120,'#5f9fb8',0,0)};
const mJembatan=()=>{for(let i=0;i<6;i++)kt(0,.3,-.55+i*.22,1.7,.07,.19,i%2?'#a67c50':'#94703f',.02,.008);for(const q of[-1,1])kt(0,.24,q*.5,1.8,.1,.08,'#6d4f38',.02)};
function sawah(t,sc){const R=I(),hu=sc.cuaca==='hujan',an=s=>.05*Math.sin(t*1.7+s)*(hu?2:1),ex=eye[0];
 box(R,[0,-.3,-10],[170,.6,170],'#5f7a45',0,0);box(R,[0,-.29,-10],[3.9,.6,170],hu?'#7a583f':'#8a6446',0,0);for(const q of[-1,1]){box(R,[q*.95,.008,-10],[.34,.012,170],'#6f4d36',0,0);box(R,[q*2.05,-.28,-10],[.5,.6,170],'#7a7a48',0,0)}
 // jalan: kerikil + rumput tepi + batu + semak
 for(let i=0;i<10;i++)pasang('krk'+i%3,()=>{for(let k=0;k<34;k++){const s=k+(i%3)*50;kt((H1(s+400)-.5)*3.5,.02,(H1(s)-.5)*12,.06+H1(s+7)*.13,.04,.06+H1(s+9)*.12,k%3?'#75533a':'#a29384',.02,k%3?0:.006)}},0,ulang(i*12,t));
 for(let i=0;i<96;i++)for(const q of[-1,1]){const n=i*2+(q>0?1:0);if(!ada(n))continue;pasang('rpt'+n%6,mRumput(n%6),q*(2.08+H1(n+60)*.5),ulang(i*1.25+H1(n)*.8,t),{goyang:an(n)})}
 for(let i=0;i<20;i++){const q=i%2?1:-1;if(ada(i+31))pasang('bt'+i%4,mBatu(i%4),q*(2.25+H1(i)*.3),ulang(i*6+2.2,t),{rot:i*1.3})}
 for(let i=0;i<20;i++)if(ada(i+55))pasang('smk'+i%6,mSemak(i%6),i%2?4.75+H1(i)*.2:-3.35,ulang(i*6+.7,t),{rot:i,s:.75+H1(i+2)*.4});
 // kiri: pagar bambu + tiang listrik; kanan: saluran irigasi + jembatan papan
 for(let i=0;i<20;i++)pasang('pgr',mPagarB,-2.8,ulang(i*6,t));
 for(let i=0;i<8;i++){const z=ulang(i*15+4,t);pasang('ltr'+(i%3===1?1:0),mListrik(i%3===1?1:0),-3.45,z);pasang('kbl',mKabel(15,0,.75),-3.45,z,{bebas:1})}
 pasang('tgl',mTanggul,3.55,-10,{bebas:1});for(let i=0;i<40;i++){const z=ulang(i*3+H1(i)*2+t*.7,t);box(R,[3.55+(H1(i+3)-.5)*.7,.085,z],[.05,.012,.5+H1(i)*.6],'#cfe8f0',0,0)}for(let i=0;i<5;i++)pasang('jmb',mJembatan,3.55,ulang(i*24+9,t));
 // petak sawah 3 lajur per sisi, warna & tahap tanam berbeda
 for(const q of[-1,1])for(let l=0;l<3;l++){const xc=q>0?9.2+l*8.7:-(7.9+l*8.7);pasang('pmt',mPematang,xc-q*4.35,-10,{bebas:1});if(l===2)pasang('pmt',mPematang,xc+q*4.35,-10,{bebas:1});
  for(let i=0;i<12;i++){const n=i*7+l*3+(q>0?1:0),z=ulang(i*10+l*3+(q>0?4:0),t),v=Math.floor(H1(n+.7)*7.99);pasang('pmx',mPematangX,xc,z+4.95,{rendah:1});const air=v>=6;box(R,[xc,.0,z],[8.1,.06,9.4],air?(hu?'#8fa3ae':'#8ec3d4'):v===3?'#a8893f':'#5e7a3c',0,0);if(air){pasang('bbt',mBibit,xc,z);for(let k=0;k<4;k++)box(R,[xc-2.6+k*1.7,.035,z-3+H1(n+k)*6],[.9,.01,.06],'#dff1f6',0,0)}else pasang('pd'+v,mPadi(v),xc,z,{goyang:an(n)*1.5,rendah:1})}}
 // pepohonan di pematang, saung, orang-orangan
 for(let i=0;i<12;i++){const z=ulang(i*10+4.9,t);for(const q of[-1,1]){const n=i*2+(q>0?1:0);if(!ada(n+90))continue;const x=q>0?5.1:-4.1,k=n%6;if(k===0||k===3)pasang('klp'+n%3,mKelapa(n%3),x+q*.2,z,{rot:n,goyang:an(n)*.2});else if(k===1||k===4)pasang('psg'+n%2,mPisang(n%2),x+q*.4,z,{rot:n*2,goyang:an(n)*.4,s:1.15});else pasang('phn'+n%4,mPohon(n%4),x+q*8.7,z,{rot:n,s:1.1})}
  if(ada(i+200)){pasang('phn'+(i+1)%4,mPohon((i+1)%4),21.9,z+3,{rot:i,s:1.35});pasang('klp'+i%3,mKelapa(i%3),-20.9,z+2,{rot:i*2,s:1.25});pasang('phn'+i%4,mPohon(i%4),-30.5,z-2,{s:1.6,rot:i});pasang('klp'+(i+1)%3,mKelapa((i+1)%3),31.5,z,{s:1.4,rot:i})}}
 for(const[x,z0,r]of[[8.4,17,Math.PI],[-7.6,44,0],[9.4,77,Math.PI],[-15,99,0]])pasang('sng',mSaung,x,ulang(z0,t),{rot:r,s:1.1});
 for(let i=0;i<8;i++){const q=i%2?1:-1;if(ada(i+140))pasang('org'+i%3,mOrang(i%3),q*(q>0?6.9:5.9)+q*(i%3)*1.6,ulang(i*15+8.5,t),{rot:q>0?-.7:.6,goyang:an(i)*.5})}}

// ---------- kota ----------
const DND=['#f0e0c0','#e8c9a0','#cfe0c4','#c4dbe8','#f2cdbc','#dccfe8'],ATP=['#b0553c','#5f6b7c','#8a4a3a','#4f7a6a'];
const mRumah=(v,mal)=>()=>{const two=v%3===1,w=6.6,d=7,hh=two?5.7:3.3,D=DND[v],D2=DND[(v+2)%6],A=ATP[(v>>1)%4],KC=mal?'#ffdf8a':'#7fb0cf',xf=w/2,PT='#fbf7ec';
 kt(0,1.65,0,w,3.3,d,D,.03);kt(0,.2,0,w+.12,.4,d+.12,'#a39a8c',.02);if(two){kt(-.3,4.5,0,w-.6,2.4,d-.4,D2,.03);kt(0,3.32,0,w+.4,.18,d+.4,PT,.02);for(let i=0;i<9;i++)kt(xf+.1,3.75,-2.8+i*.7,.06,.7,.06,PT,.01,.005);kt(xf+.1,4.1,0,.1,.09,5.9,PT,.02,.006)}
 if(v%2===0){for(const k of[-1,1])for(let i=0;i<3;i++)kr(k*(.7+i*1.18),hh+1.52-i*.62,0,rz(-k*.48),1.42,.2,d+1.3,i%2?shade(A,1.1):A,.03,.012);kt(0,hh+1.86,0,.42,.24,d+1.4,shade(A,.78),.06);for(const z of[-1,1])kt(0,hh+.55,z*(d/2-.12),3.6,1.1,.2,D,0,0,.25)}
 else{kt(0,hh+.1,0,w+1.2,.2,d+1.2,shade(A,.8),.03);kt(0,hh+.95,0,w+1.1,1.5,d+1.1,A,0,.012,.34);for(let i=0;i<3;i++)kt(0,hh+.42+i*.42,0,(w+1.18)*(1-.185*(i+.3)),.05,(d+1.18)*(1-.185*(i+.3)),shade(A,.82),0,0)}
 const jdl=(y,z,h,l)=>{kt(xf+.03,y,z,.1,h+.24,l+.24,PT,.02,.009);kt(xf+.07,y,z,.08,h,l,KC,0,.004);kt(xf+.11,y,z,.05,h,.06,PT,0,0);kt(xf+.11,y,z,.05,.06,l,PT,0,0);kt(xf+.16,y-h/2-.16,z,.28,.08,l+.4,PT,.02,.006)};
 const pz=v%2?-2.1:-.4;kt(xf+.05,1.25,pz,.1,2.3,1.15,'#7a4a2a',.03,.01);kt(xf+.11,1.7,pz,.04,.8,.7,mal?'#ffdf8a':'#a9804f',.02,.005);kt(xf+.14,1.2,pz+.42,.06,.1,.1,'#e8c838',.03,.004);
 if(v%2){kt(xf+.05,1.3,1.4,.1,2.3,3,'#aab0ba',.02);for(let r=0;r<5;r++)kt(xf+.11,.45+r*.45,1.4,.03,.05,2.9,'#8f96a2',0,0)}else{jdl(1.75,2.1,1.15,1.5);jdl(1.75,-2.5,1.15,1.1)}
 if(two){kt(xf-.55,4.45,-1.7,.1,1.9,1,'#7a4a2a',.02,.008);for(const z of[.3,2]){kt(xf-.57,4.5,z,.1,1.3,1.3,PT,.02,.008);kt(xf-.52,4.5,z,.08,1.08,1.08,KC,0,.004)}}
 // teras
 kt(xf+.95,.12,pz,1.9,.24,2.6,'#cfc4ae',.02);for(const z of[-1.1,1.1])kt(xf+1.7,1.4,pz+z,.18,2.5,.18,PT,.03);kr(xf+.95,2.75,pz,rz(-.16),2.3,.14,2.9,shade(A,1.05),.03);kt(xf+1.1,.5,pz+.75,.5,.5,.5,'#b5875a',.05);kt(xf+1.1,.92,pz+.98,.5,.5,.08,'#b5875a',.03);
 // perabot luar: AC, toren, antena, jemuran
 kt(xf+.22,2.65,v%2?-3:3,.4,.42,.8,'#eceff2',.05);kt(xf+.43,2.65,v%2?-3:3,.02,.3,.3,'#8a929c',.1,0);if(v%3===2){for(const x of[-.5,.5])for(const z of[-.5,.5])kt(x-1.4,hh+1.1,z+2.4,.09,2.2,.09,'#7a828c',.01);tabung(-1.4,hh+2.2,2.4,.72,.72,1.25,'#e8823a');tabung(-1.4,hh+3.45,2.4,.72,.2,.26,'#d0702c')}else{limb([-1.2,hh+.6,-2],[-1.2,hh+3.1,-2],.06,'#5a6068');for(let i=0;i<4;i++)kt(-1.2,hh+2.2+i*.26,-2,.04,.04,1.3-i*.24,'#5a6068',0,.005)}
 // halaman: pagar 4 gaya, gerbang, tanaman pagar, pot, jalan setapak
 const fx=5.2,sty=v%4;kt(4.4,.03,pz,2.6,.08,1.3,'#d8cdb6',.02,.006);for(const s of[-1,1]){const zc=s*2.85+(s>0?.35:-.05),l=3;
  if(sty===0){kt(fx,.42,zc,.26,.84,l,D2,.03);kt(fx,.9,zc,.36,.12,l+.1,PT,.03)}else if(sty===1){kt(fx,.2,zc,.24,.4,l,'#b8ab96',.03);for(let i=0;i<8;i++)kt(fx,.78,zc-l/2+.2+i*.37,.05,.9,.05,'#3a4250',.01,.006);for(const y of[.55,1.12])kt(fx,y,zc,.07,.06,l,'#3a4250',.01,.005)}else if(sty===2){for(let i=0;i<8;i++)kt(fx,.5,zc-l/2+.2+i*.37,.08,1,.24,PT,.03,.008);for(const y of[.3,.72])kt(fx-.08,y,zc,.06,.09,l,PT,.01,.005)}else{for(let r=0;r<3;r++)for(let i=0;i<4;i++)kt(fx,.18+r*.3,zc-l/2+.4+i*.74+(r%2?.1:-.1),.28,.27,.7,(r+i)%2?'#b0634a':'#c07358',.03,.008)}
  kt(4.6,.42,zc+s*.1,.75,.82,l-.3,HIJAU[(v+(s>0?1:0))%4],.24);for(let i=0;i<5;i++)kt(4.72+H1(i+v)*.2,.84,zc-1.1+i*.55,.13,.13,.13,['#e8527a','#f4d03f','#fbfbf4','#e8823a'][(v+i)%4],.06,.005)}
 for(const s of[-1,1]){kt(fx,.75,s*4.45,.5,1.5,.5,shade(D,.9),.04);kt(fx,1.56,s*4.45,.64,.14,.64,PT,.04);kt(fx,.72,(s>0?1.45:-1.1)*1,.42,1.44,.42,shade(D,.9),.04);kt(fx,1.6,(s>0?1.45:-1.1),.26,.26,.26,mal?'#ffe9a0':'#f4f0e0',.1)}
 for(let i=0;i<4;i++)pot3(3.75,2.6+i*.52-(v%2?6.2:0),i+v)};
function pot3(x,z,i,s=1){const c=['#c8643c','#3f7fa8','#e8b838','#efe9dc'][i%4];tabung(x,0,z,.17*s,.25*s,.38*s,c,.01,9);tabung(x,.36*s,z,.28*s,.28*s,.07*s,shade(c,1.12),.008,9);if(i%3===0){for(let k=0;k<7;k++)bilah(x,z,.75*s,.07*s,Math.cos(k*.9)*.45,Math.sin(k*.9)*.45,k%2?'#4f9a52':'#7ac05c',.4*s)}else if(i%3===1){kt(x,.68*s,z,.52*s,.5*s,.52*s,'#5aa04c',.2*s,.01);for(let k=0;k<6;k++)kt(x+Math.cos(k)*.24*s,.78*s+(k%2)*.1,z+Math.sin(k)*.24*s,.1*s,.1*s,.1*s,'#e8527a',.05,.004)}else{limb([x,.4*s,z],[x,.85*s,z],.06*s,'#7b5a3c');kt(x,1.08*s,z,.5*s,.5*s,.5*s,'#4f8a48',.24*s,.01)}}
const mToko=(v,mal)=>()=>{const C=['#e0503f','#2f8fa0','#e8a02f'][v],D=['#f4e2c0','#e6efe4','#f0d6c8'][v],PT='#fbf7ec';kt(.6,1.8,0,7,3.6,7.6,D,.03);kt(.6,3.72,0,7.4,.3,8,shade(D,.8),.03);const x=4.1;
 kt(x+.05,1.45,0,.14,2.5,6.6,mal?'#ffe2a0':'#5a4636',0,.008);for(let r=0;r<3;r++){kt(x+.08,.95+r*.62,-1.7,.3,.06,2.9,'#b88b5c',.01,.006);for(let i=0;i<8;i++)kt(x+.1,1.17+r*.62,-2.95+i*.36,.2,.34+.08*H1(i+r*9),.24,['#e8453f','#3d8cf0','#38c07a','#f5b820','#9a62e0','#fbfbf4'][(i*5+r*3+v)%6],.05,.006)}
 kt(x+.6,.55,-1.6,.8,1.1,3.2,shade(C,.9),.04);kt(x+.6,1.13,-1.6,.95,.1,3.35,PT,.02);for(let i=0;i<4;i++){tabung(x+.6,1.18,-2.7+i*.72,.18,.18,.36,['#cfe6ee','#e8d08a','#e8a0a8','#bfe0b0'][i],.008,9);tabung(x+.6,1.54,-2.7+i*.72,.2,.17,.1,C,.006,9)}
 kt(x+.12,1.2,1.9,.1,2.3,1.6,'#8a5a36',.02);kt(x+.18,1.5,1.9,.04,1.3,1.2,mal?'#ffe9b0':'#a9d4f0',.02,.005);
 for(let i=0;i<11;i++)kr(x+1.05,2.92,-3.5+i*.7,rz(-.3),2.3,.1,.68,i%2?PT:C,.02,.008);for(let i=0;i<11;i++)kt(x+2.12,2.46,-3.5+i*.7,.06,.3,.62,i%2?PT:C,.03,.006);for(const z of[-3.6,3.6])kt(x+2,1.25,z,.1,2.5,.1,'#7a828c',.02);
 // papan nama generik (gambar, tanpa merek)
 kt(x+.15,4.15,0,.24,1.25,5.4,C,.06);kt(x+.29,4.15,0,.04,1,5.1,PT,.03,.005);tabung(x+.3,3.9,-1.75,.24,.34,.5,C,.008,10);kt(x+.33,4.02,-1.36,.05,.24,.16,C,.02,.004);for(let i=0;i<4;i++)kt(x+.33,4.34-(i%2)*.36,-.2+(i>>1)*1.35,.05,.16,1.05-(i%3)*.2,i%2?shade(C,1.15):'#3a3f4a',.05,0);
 for(const[z,h,c]of[[2.9,.5,'#e8a43a'],[3.25,.34,'#c98d50'],[-3.4,.42,'#5aa0d8']]){kt(x+1,h/2,z,.6,h,.46,c,.03);kt(x+1,h+.05,z,.5,.12,.38,['#e8453f','#f5b820','#6fb04a'][Math.round(h*10)%3],.05,.006)}kt(x+1.5,.42,.9,.42,.08,1.5,'#b88b5c',.02);for(const z of[.35,1.45])kt(x+1.5,.2,z,.36,.4,.08,'#7a5a3a',.01);pot3(x+1.6,3.1,v+1);tabung(-1,3.87,-2,.6,.6,1.1,'#4a90c8');limb([.5,3.8,2],[.5,5.8,2],.06,'#5a6068')};
const mGedung=(v,mal)=>()=>{const h=10+v*3.2,c=['#c4ccd8','#d8c8b8','#b8c8c4','#ccc0d0'][v%4];kt(0,h/2,0,8.5,h,9,c,.03);kt(0,h+.3,0,8.9,.6,9.4,shade(c,.86),.03);kt(-1,h+1.2,1.5,2.6,1.6,2.6,shade(c,.92),.03);kt(1.5,h+1,-2,.1,2.6,.1,'#7a828c',0);for(let r=0;r<Math.floor(h/1.7)-1;r++){for(let k=0;k<5;k++)kt(4.27,2.2+r*1.7,-3.4+k*1.7,.06,1,1.1,mal?(H1(r*7+k+v)>.45?'#ffdf8a':'#3a4668'):(r+k)%4?'#8fb4cc':'#a9cbdd',0,0);for(const q of[-1,1])for(let k=0;k<4;k++)kt(-2.7+k*1.8,2.2+r*1.7,q*4.52,1.1,1,.06,mal?(H1(r*5+k*3+v+q)>.5?'#ffdf8a':'#3a4668'):'#8fb4cc',0,0);if(r%2)kt(4.3,1.45+r*1.7,0,.3,.12,9,shade(c,1.1),0,0)}};
const mLampu=mal=>()=>{tabung(0,0,0,.2,.14,.4,'#4a525e',.01,8);kt(0,2.4,0,.13,4.8,.13,'#4f5866',.04);limb([0,4.7,0],[1.25,5.05,0],.09,'#4f5866');kt(1.3,5,0,.62,.14,.3,'#3f4754',.05);kt(1.3,4.91,0,.5,.06,.22,mal?'#fff3b0':'#f4eed2',.02,.004);kt(0,3.1,.22,.05,.9,.5,'#3a78c9',.02,.006)};
const mTrotoar=()=>{for(let i=0;i<10;i++){kt(0,.225,-5.4+i*1.2,2.2,.02,.03,'#a39d90',0,0);if(i%2)kt(.1,.226,-4.8+i*1.2,.42,.02,.34,'#d9a86a',0,0)}kt(-1.18,.17,-3,.22,.2,3,'#e8c838',.02,0);kt(-1.18,.17,3,.22,.2,3,'#e8c838',.02,0);kt(-1.18,.17,0,.22,.2,3,'#33363e',.02,0)};
const mBangku=()=>{for(const z of[-.65,.65]){kt(0,.24,z,.5,.48,.08,'#3f4754',.02);kt(.24,.68,z,.07,.6,.08,'#3f4754',.02)}for(let i=0;i<3;i++)kt(-.16+i*.17,.5,0,.14,.06,1.75,'#b5804c',.02,.008);for(let i=0;i<2;i++)kt(.29,.72+i*.2,0,.06,.15,1.75,'#b5804c',.02,.008)};
const mSampah=()=>{for(const[z,c]of[[-.32,'#3f9a5a'],[.32,'#e8b838']]){tabung(0,0,z,.2,.25,.68,c,.01,10);tabung(0,.68,z,.28,.2,.14,shade(c,.8),.01,10);kt(-.23,.42,z,.03,.16,.2,'#fbfbf4',.02,.004)}};
const mBakPohon=v=>()=>{kt(0,.2,0,1.15,.4,1.15,'#b8ab96',.05);kt(0,.4,0,.95,.06,.95,'#6d4f38',.02,.005);mPohon(v)();for(let k=0;k<8;k++)kt(Math.cos(k*.79)*.38,.5,Math.sin(k*.79)*.38,.2,.2,.2,k%2?'#e8527a':'#6fa854',.09,.006)};
const mParkir=v=>()=>{if(v<3)scooter(['retro','bulat','bebek'][v],0,{C:['#5fa8b8','#e8a0a8','#3f8a5a'][v]});else speda('#e8623a',0,'keranjang')};
const mMarka=()=>{for(let i=0;i<8;i++)kt(-3.2+i*.91,.016,0,.5,.02,3,'#ece8dc',0,0)};
const mPanah=()=>{kt(0,.016,0,.2,.02,1.8,'#ece8dc',0,0);for(const q of[-1,1])kr(q*.2,.016,.95,ry(-q*.7),.18,.02,.85,'#ece8dc',0,0)};
function kota(t,sc){const R=I(),hu=sc.cuaca==='hujan',mal=sc.waktu==='malam',m=mal?'m':'',ex=eye[0];
 box(R,[0,-.3,-10],[170,.6,170],hu?'#6f8a5a':'#86a866',0,0);box(R,[0,-.29,-10],[8.4,.6,170],hu?'#3e434c':'#4a4d55',0,0);
 for(const q of[-1,1]){box(R,[q*5.6,.07,-10],[2.4,.3,170],'#c4beb0',0,0);box(R,[q*4.3,.1,-10],[.2,.34,170],'#d8d2c4',0,0);box(R,[q*7.1,.03,-10],[.6,.24,170],'#9aa58a',0,0);box(R,[q*3.7,.012,-10],[.12,.02,170],'#ece8dc',0,0);box(R,[q*8.3,-.27,-10],[1.8,.6,170],hu?'#658254':'#7a9f5c',0,0)}
 for(let i=0;i<48;i++)box(R,[0,.014,ulang(i*2.5,t)],[.2,.02,1.1],'#ece8dc',0,0);
 // lajur sepeda berwarna di kedua tepi jalan
 for(const q of[-1,1]){box(R,[q*3.05,.006,-10],[1.1,.02,170],hu?'#74483f':'#96584a',0,0);for(let i=0;i<30;i++)box(R,[q*2.45,.014,ulang(i*4+1,t)],[.1,.02,2],'#ece8dc',0,0);for(let i=0;i<10;i++)pasang('spd',()=>{for(const z of[-.42,.42])for(let k=0;k<10;k++){const a=k*.628;kr(Math.cos(a)*.24,.02,z+Math.sin(a)*.24,ry(-a),.05,.012,.17,'#ece8dc',0,0)}kr(0,.02,0,ry(0),.05,.012,.8,'#ece8dc',0,0);for(const q2 of[-1,1])kr(q2*.14,.02,1.35,ry(-q2*.75),.08,.012,.5,'#ece8dc',0,0)},q*3.05,ulang(i*12+2,t),{rot:q>0?0:Math.PI,bebas:1})}
 for(let i=0;i<4;i++)pasang('mrk',mMarka,0,ulang(i*30+22,t),{bebas:1});for(let i=0;i<6;i++){const q=i%2?1:-1;pasang('pnh',mPanah,q*1.9,ulang(i*20+7,t),{rot:q>0?0:Math.PI,bebas:1})}
 for(let i=0;i<10;i++){const q=i%2?1:-1,z=ulang(i*12+3,t);pasang('lbg',()=>{tabung(0,-.04,0,.42,.42,.06,'#5f636c',.006,14);for(let k=0;k<3;k++)kt(0,.024,-.2+k*.2,.5,.01,.05,'#3a3d45',0,0)},q*2.4,z,{bebas:1});pasang('tmb'+i%3,()=>{for(let k=0;k<4;k++)kt((H1(k+i)-.5)*1.4,.012,(k-1.5)*1,.7+H1(k+i*3)*.6,.012,.5+H1(k*2+i)*.6,k%2?'#43464e':'#53565f',.05,0);for(let k=0;k<9;k++)kt((H1(k*3+i)-.5)*3,.02,(H1(k*5+i)-.5)*9,.13,.02,.09,k%2?'#c98a3a':'#8fa04a',.02,0)},-q*1.9,z+5,{bebas:1})}
 for(let i=0;i<10;i++)for(const q of[-1,1])pasang('trt',mTrotoar,q*5.6,ulang(i*12,t),{rot:q>0?0:Math.PI});
 for(let i=0;i<12;i++)for(const q of[-1,1])for(let l=0;l<5;l++)if(ada(i*10+l*2+q+930))pasang('tmn'+(i+l)%3,mTaman((i+l)%3),q*(12.6+l*8.4),ulang(i*10+l*3,t),{rendah:1});
 // rumah + toko, pohon di sela rumah, gedung di belakang
 for(let i=0;i<12;i++)for(const q of[-1,1]){const j=i*2+(q>0?1:0),z=ulang(i*10+(q>0?3:0),t),x=q*14.6,rot=q>0?Math.PI:0;
  if(i%4===(q>0?1:3)){const v=(i>>2)%3;pasang('tko'+v+m,mToko(v,mal),x,z,{rot})}else pasang('rmh'+j%6+m,mRumah((j*5+1)%6,mal),x,z,{rot});
  if(ada(j+300))pasang('phn'+j%4,mPohon(j%4),q*(12.6-(j%3)),z+5,{rot:j,s:1.05});if(i%2===0)pasang('gdg'+(j>>1)%4+m,mGedung((j>>1)%4,mal),q*27.5,z+4,{rot})
  else if(ada(j+320))pasang('phn'+(j+2)%4,mPohon((j+2)%4),q*22,z,{s:1.7})}
 // trotoar: tiang listrik (kiri) + kabel, kabel melintang, lampu, pohon, pot, bangku, tempat sampah, parkir
 for(let i=0;i<8;i++){const z=ulang(i*15+4,t);pasang('ltr'+i%2,mListrik(i%2),-7.1,z);pasang('kbl',mKabel(15,0,.75),-7.1,z,{bebas:1});if(i%2===0)pasang('kbx',()=>{for(const dz of[0,.5]){let p=[0,5.9,dz];for(let k=1;k<=8;k++){const u=k/8,q=[17*u,5.9-2.6*u*(1-u)-.6*u,dz+1.5*u];limb(p,q,.035,'#2f3138');p=q}}},-7.1,z,{bebas:1})}
 for(let i=0;i<12;i++){const q=i%2?1:-1,z=ulang(i*10+1.5,t);if(ada(i+400)||i%2)pasang('lmp'+m,mLampu(mal),q*4.75,z,{rot:q>0?Math.PI:0,y:.2})}
 for(let i=0;i<24;i++)for(const q of[-1,1]){const n=i*2+(q>0?1:0),z=ulang(i*5+(q>0?1.4:3.6),t),k=n%8;if(!ada(n+500))continue;
  if(k===0||k===5)pasang('bkp'+n%4,mBakPohon(n%4),q*6.75,z,{y:.15,s:.95,rot:n});else if(k===1||k===6)pasang('bku',mBangku,q*6.45,z,{y:.22,rot:q>0?0:Math.PI});else if(k===2)pasang('smp',mSampah,q*6.5,z,{y:.22,rot:q>0?0:Math.PI});else if(k===3||k===7)pasang('pks'+n%3,()=>{for(let a=0;a<3;a++)pot3(0,a*.75-.75,a+n%3,1.15)},q*6.45,z,{y:.22});else pasang('prk'+(n>>3)%4,mParkir((n>>3)%4),q*5.9,z,{y:.22,rot:q*1.1+(n%16>7?Math.PI:0)})}
 for(let i=0;i<56;i++)for(const q of[-1,1])if(ada(i*2+q+640))pasang('smk'+(i*3+(q>0?1:0))%6,mSemak((i*3+(q>0?1:0))%6),q*(7.6+H1(i+q)*.45),ulang(i*2.14+q*.5,t),{rot:i,s:.5+H1(i)*.25,rendah:1});
 for(let i=0;i<20;i++)for(const q of[-1,1]){pasang('bta',()=>{for(let k=0;k<8;k++)kt(0,.12,-2.65+k*.76,.16,.24,.7,k%2?'#c07358':'#efe6d4',.03,.008)},q*7.25,ulang(i*6,t),{rendah:1})}
 for(let i=0;i<60;i++){const q=i%2?1:-1;if(ada(i+600))pasang('rpt'+i%6,mRumput(i%6),q*(7.4+H1(i)*1.5),ulang(i*2+H1(i+4),t))}
 if(mal)for(let i=0;i<12;i++){const q=i%2?1:-1,z=ulang(i*10+1.5,t);CAHAYA.push([q*3.45,5,z])}}
const mTaman=v=>()=>{for(let i=0;i<5;i++)if(i%2)kt(0,.035,-4+i*2,8.4,.03,2,'#8fb468',0,0);for(let i=0;i<7;i++)kr(-3.6+i*1.2,.06,Math.sin(i*1.1+v)*.7+(v%2?2.4:-2.2),ry(H1(i+v)*1.5),.85,.06,.7,i%2?'#d0c6b2':'#beb39e',.1,.008);
 for(let i=0;i<46;i++){const x=(H1(i*2.1+v)-.5)*8.2,z=(H1(i*3.7+v*5)-.5)*9.6;for(let k=0;k<4;k++)bilah(x+k*.06,z+(k%2)*.07,.2+H1(i+k)*.2,.035,(k-1.5)*.35,(H1(i*k)-.5)*.6,k%2?'#6f9a48':'#8fc060')}
 for(let i=0;i<16;i++){const x=(H1(i*4.1+v+2)-.5)*8,z=(H1(i*1.9+v*3)-.5)*9.4,c=['#e8527a','#f4d03f','#fbfbf4','#8a6ad0'][(i+v)%4];limb([x,0,z],[x,.3,z],.03,'#4f8a3e');kt(x,.34,z,.17,.12,.17,c,.06,.006);kt(x,.41,z,.07,.04,.07,'#f5b820',.02,0)}
 for(let i=0;i<3;i++){const x=(H1(i*7+v)-.5)*7,z=(H1(i*5+v)-.5)*8;kt(x,.24,z,.8,.48,.75,HIJAU[(i+v)%4],.23);kt(x+.4,.17,z+.2,.5,.34,.5,shade(HIJAU[(i+v)%4],1.15),.16);kt(x-1.2,.1,z+.6,.4,.24,.34,'#a5a097',.1)}};
let CAHAYA=[];

// ---------- studio pamer ----------
function studioFloor(sc){const R=I();box(R,[0,-.3,0],[160,.6,160],sc.lantai||'#c9c2b5',0,0)}
const mSoft=k=>()=>{for(let i=0;i<3;i++)limb([0,.9,0],[Math.cos(i*2.09)*.75,.03,Math.sin(i*2.09)*.75],.06,'#2b2e36');kt(0,1.9,0,.07,2.3,.07,'#3a3e48',.02);if(k){kr(0,3.2,.1,rx(.25),1.5,1.9,.34,'#23262e',.06);kr(0,3.16,.3,rx(.25),1.34,1.74,.06,'#fffbe8',.03,.006)}else{tabung(0,3,0,.1,.1,.2,'#2b2e36');kr(0,3.35,.06,rx(.2),.66,.66,.66,'#2b2e36',.2);kr(0,3.32,.42,rx(.2),.5,.5,.08,'#fff0b0',.2,.006);for(const q of[-1,1])kr(q*.42,3.34,.5,ry(-q*.5),.05,.62,.5,'#3a3e48',.01,.008)}};
const mTanaman=v=>()=>{tabung(0,0,0,.36,.48,.8,['#efe9dc','#d98f62','#5a6a8a'][v],.012,12);tabung(0,.8,0,.52,.52,.1,shade(['#efe9dc','#d98f62','#5a6a8a'][v],1.05),.01,12);if(v===1){for(let i=0;i<9;i++)bilah(0,0,1.7+H1(i)*.6,.13,Math.cos(i*.7)*.28,Math.sin(i*.7)*.28,i%2?'#4f9a62':'#7fc07a',.85)}else for(let k=0;k<9;k++){const a=k*.698,h=1.5+(k%3)*.42;limb([0,.85,0],[Math.cos(a)*.42,h,Math.sin(a)*.42],.05,'#4f7a48');kr(Math.cos(a)*.8,h+.16,Math.sin(a)*.8,mul(ry(-a),rz(.25-(k%3)*.22)),.95,.05,.58,k%2?'#4f9a52':'#6fb562',.02,.01)}};
const mRak=()=>{const K='#c79a68';for(const x of[-1.1,1.1])kt(x,1.5,0,.1,3,.6,K,.02);for(let r=0;r<4;r++)kt(0,.1+r*.94,0,2.3,.1,.6,K,.02);for(let r=0;r<3;r++)for(let i=0;i<5;i++){const s=r*7+i,h=.3+H1(s)*.35,x=-.85+i*.42;if(s%4===3)tabung(x,.15+r*.94,0,.12,.17,h,'#3f8fa8',.008,9);else kt(x,.15+r*.94+h/2,0,.28,h,.36,['#e8623a','#f5b820','#3d8cf0','#fbfbf4','#38a06a'][s%5],.05,.008)}pot3(.6,0,1,0)};
const mKubus=()=>{kt(0,.4,0,1,.8,1,'#e8623a',.05);kt(.95,.27,.35,.65,.54,.65,'#f5b820',.05);tabung(-.95,0,.25,.45,.45,.42,'#3f8fa8',.012,14);kt(0,1.05,0,.5,.5,.5,'#fbfbf4',.25);kt(.95,.7,.35,.3,.34,.3,'#3f8fa8',.04)};
const mBingkai=()=>{const c=['#e8623a','#3f8fa8','#f5b820'];for(let i=0;i<3;i++){const x=(i-1)*1.35,h=[1.5,1.9,1.4][i];kt(x,2.6,0,1.12,h,.09,'#fbf7ec',.02,.012);kt(x,2.6,.05,.92,h-.2,.04,shade(c[i],1.1),0,0);kt(x,2.6-h*.12,.08,.5,.5,.03,'#fff3d8',i?.24:.02,0);kt(x+.1,2.6-h*.3,.09,.7,.14,.03,shade(c[i],.7),.05,0)}};
const mTirai=()=>{kt(0,2.1,0,2.5,4.2,.08,'#e9dcc8',.03);for(let i=0;i<8;i++)kt(-1.1+i*.31,2.1,.05,.14,4.2,.08,i%2?'#f4ead8':'#ddcdb4',.04,0);kt(0,4.22,0,2.8,.09,.12,'#5a4a3e',.03)};
function studioPamer(t,sc){const R=I(),c0=Object.assign({},sc,{durasi:1}),K=sc.kamera||{},cm=camera(c0,.5),fp=focusPoint(sc),D=Math.hypot(cm.e[0]-fp.x,cm.e[2]-fp.z),semua=subjects(sc);
 let ra=0;semua.forEach(a=>ra=Math.max(ra,Math.hypot((a.x||0)-fp.x,(a.z||0)-fp.z)+actorSize(a)*1.3));const RR=Math.max(8.5,ra+5),X=fp.x,Z=fp.z,n=16,th=2*RR*Math.tan(Math.PI/n)+.05,jr=D+RR,HH=Math.max(7,jr*.33+2),sk=Math.max(1,Math.min(2.2,jr/21)),w=.9*sk,dw=sc.dinding||'#8fc3cc',db=sc.dinding_bawah||shade(dw,.72),lt=sc.lantai||'#d9b78a',C=(x,y,z)=>mul(tr(X,0,Z),tr(x,y,z));
 box(R,[X,-.3,Z],[160,.6,160],shade(lt,.8),0,0);
 // lantai papan + podium lingkaran
 for(let i=-30;i<30;i++){box(R,[X+i*w+w/2,.0,Z],[w-.03*sk,.02,jr*2.6],i%3===0?lt:i%3===1||i%3===-2?shade(lt,1.07):shade(lt,.94),0,0)}
 const rp=Math.max(2.6,ra+.9);draw(putar(rp+.35,rp+.35,.02,40),C(0,.0,0),'#fbf5e8',0);draw(putar(rp,rp,.02,40),C(0,.008,0),shade(dw,.92),0);draw(putar(rp*.72,rp*.72,.02,40),C(0,.014,0),shade(dw,1.12),0);
 // dinding melingkar berpanel: gradasi 4 pita; panel di sisi kamera dilewati
 for(let i=0;i<n;i++){const a=(i+.5)/n*6.28318,dx=Math.sin(a),dz=Math.cos(a);if((X+dx*RR-eye[0])*dx+(Z+dz*RR-eye[2])*dz<3)continue;const M=mul(tr(X+dx*RR,0,Z+dz*RR),ry(a+Math.PI)),al=i%2?1:1.05;
  for(let b=0;b<5;b++)box(M,[0,1.25+(HH-1.25)*(b+.5)/5,0],[th,(HH-1.25)/5+.01,.2],shade(dw,al*(.98+b*.075)),0,0);box(M,[0,.62,.02],[th,1.26,.24],shade(db,al),0,0);box(M,[0,1.28,.1],[th,.12,.16],'#fbf5e8',0,0);box(M,[0,.1,.12],[th,.2,.14],'#fbf5e8',0,0);
  if(ada(i+700)){box(M,[0,.68,.16],[th*.78,.78,.05],shade(db,1.14),.03,.008);for(const q of[-1,1])box(M,[q*th*.44,HH/2+.6,.13],[.09,HH-1.4,.1],shade(dw,1.22),0,0);
   const k=i%4;const P=(key,fn,x,z,o={})=>pasang(key,fn,0,0,{M:mul(M,mul(tr(x*sk,0,z*(o.bebas?1:sk)),SCALE(sk))),bebas:o.bebas,sk});
   if(k===0){P('bgk',mBingkai,0,.16,{bebas:1});P('kbs',mKubus,-.2,1.3)}else if(k===1){P('sf1',mSoft(1),.5,1.7);P('tn0',mTanaman(0),-1,1)}else if(k===2){P('rak',mRak,.1,.6);P('tn1',mTanaman(1),1.5,1)}else{P('tri',mTirai,-.4,.2,{bebas:1});P('sf0',mSoft(0),-.7,1.7);P('tn2',mTanaman(2),.95,1.1)}
   // lampu gantung
   if(i%2===0){const yl=eye[1]+.2*jr;box(M,[0,(HH+yl)/2,1.5],[.04*sk,HH-yl,.04*sk],'#3a3e48',0,0);box(M,[0,yl,1.5],[.9*sk,.54*sk,.9*sk],'#f5b820',.14,.014,.5);box(M,[0,yl-.29*sk,1.5],[.5*sk,.08*sk,.5*sk],'#fff3c0',.03,0)}}}
 // untaian bendera kecil di bagian atas dinding
 if(DNS>.5)for(let i=0;i<n*4;i++){const a=i/(n*4)*6.28318,dx=Math.sin(a),dz=Math.cos(a),r=RR-.5;if((X+dx*RR-eye[0])*dx+(Z+dz*RR-eye[2])*dz<3)continue;const y=Math.min(HH-1,5.1*sk)-.35*sk*Math.abs(Math.sin(i/4*Math.PI));box(mul(tr(X+dx*r,y,Z+dz*r),ry(a)),[0,0,0],[.42*sk,.5*sk,.03],['#e8623a','#f5b820','#fbf5e8','#3f8fa8'][i%4],0,.01,.99)}
 pasang('kpg',()=>{for(let i=0;i<150;i++){const a=H1(i)*6.283,r=2+H1(i+300)*13;kr(Math.cos(a)*r,.013,Math.sin(a)*r,ry(H1(i+9)*6),.1+H1(i+5)*.2,.006,.08+H1(i+6)*.1,['#e8623a','#f5b820','#fbf5e8','#3f8fa8'][i%4],0,0)}},X,Z,{bebas:1,s:sk});draw(putar(rp+2.3,rp+2.3,.012,48),C(0,.0,0),shade(lt,.86),0);
 for(let i=0;i<10;i++)if(ada(i+740)){const a=i*.628+.1,r=rp+2.35+(i%3)*.5;pasang('puf'+i%4,()=>{const c=['#e8623a','#f5b820','#3f8fa8','#fbf5e8'][i%4];tabung(0,0,0,.42,.46,.3,c,.012,16);tabung(0,.3,0,.46,.38,.09,shade(c,1.1),.01,16);tabung(0,.12,0,.47,.47,.05,shade(c,.75),.005,16)},X+Math.sin(a)*r,Z+Math.cos(a)*r,{rendah:1,s:sk})}
 // properti rendah dekat tepi podium (foreground)
 for(let i=0;i<8;i++)if(ada(i+720)){const a=i*.785+.39,r=rp+1.15;pasang('ptk'+i%4,()=>{pot3(0,0,i%4,1.1);pot3(.55,.25,i%4+1,.75)},X+Math.sin(a)*r,Z+Math.cos(a)*r,{s:.8*sk})}}

// ---------- kelas ----------
const mLantaiK=v=>()=>{if(v===0)mTumpuk(1)();else if(v===1){kt(0,.24,0,.48,.48,.48,'#e8623a',.24,.012);kt(0,.24,.02,.5,.05,.46,'#fbfbf4',.02,0)}else if(v===2){kt(0,.3,0,.56,.6,.3,'#3f6fb5',.1,.012);kt(0,.22,.18,.4,.28,.08,'#345f9e',.04,.008);kt(0,.62,0,.26,.06,.06,'#2a4c80',.02,.005)}else if(v===3){kt(0,.2,0,.8,.4,.56,'#e8b838',.05,.012);for(let i=0;i<4;i++)kt(-.26+i*.18,.44,.02*i,.17,.2,.2,BUKU[i],i%2?.09:.02,.006)}else{for(let i=0;i<4;i++)kr((H1(i)-.5)*.9,.02+i*.012,(H1(i+4)-.5)*.7,ry(H1(i+2)*3),.4,.012,.52,['#fbfbf4','#fff3b0','#fbfbf4','#d5ecf5'][i],0,.004);limb([.1,.05,.1],[.45,.05,.25],.045,'#f5b820')}};
const mKipas=()=>{kt(0,-.3,0,.07,.6,.07,'#9aa0aa',.01);kt(0,-.66,0,.34,.22,.34,'#f4f4f0',.1);for(let k=0;k<4;k++)kr(Math.cos(k*1.5708)*.75,-.68,Math.sin(k*1.5708)*.75,ry(-k*1.5708),1.25,.04,.26,'#d9a868',.02,.008)};
const mGlobe=()=>{tabung(0,0,0,.26,.2,.07,'#8a5a36',.01,12);kt(0,.12,0,.06,.2,.06,'#d8b45a',.02);kt(0,.52,0,.62,.62,.62,'#4f9ad0',.31,.012);for(const[x,y,z,w,h]of[[.14,.6,.26,.26,.2],[-.16,.44,.26,.2,.16],[.24,.42,.12,.14,.2],[-.24,.62,.1,.14,.16],[0,.74,.1,.24,.1]])kt(x,y,z,w,h,.1,'#6fb562',.05,0)};
const mTumpuk=v=>()=>{for(let i=0;i<4+v%3;i++)kr(0,.05+i*.1,0,ry((H1(i+v)-.5)*.5),.52-.03*i,.09,.4,BUKU[(i+v)%5],.015,.007)};
const mLemari=()=>{kt(0,1.45,0,2.2,2.9,.8,'#8fa8b8',.04);for(const q of[-1,1]){kt(q*.53,1.5,.41,1,2.6,.05,'#a9c0ce',.02,.008);kt(q*.12,1.5,.46,.05,.4,.05,'#5a6a78',.02,.005);for(let i=0;i<3;i++)kt(q*.55,2.5-i*.12,.44,.5,.04,.02,'#7f98a8',0,0)}};
const mRakR=()=>{kt(0,.55,0,.5,1.1,3,'#c79a5e',.03);for(let r=0;r<2;r++){kt(.24,.32+r*.48,0,.06,.4,2.8,'#6b4a2a',0,0);for(let i=0;i<13;i++)kt(.24,.3+r*.48,-1.28+i*.21,.14,.3+H1(i+r*9)*.08,.16,BUKU[(i*3+r)%5],.015,.004)}};
const mPoster=v=>()=>{const c=['#f5b820','#3d8cf0','#e8527a','#38a06a'][v%4];kt(0,0,0,1.15,1.5,.04,'#fbfbf4',.01,.01);kt(0,.12,.025,1,1.05,.02,shade(c,1.1),0,0);if(v%4===0){for(let i=0;i<9;i++)kt((i%3-1)*.3,.42-Math.floor(i/3)*.3,.045,.2,.2,.02,BUKU[i%5],.06,0)}else if(v%4===1){kt(0,.12,.045,.56,.56,.02,'#fff3b0',.28,0);for(let i=0;i<4;i++)kt([-.36,.36,0,0][i],[.12,.12,.5,-.26][i],.045,.13,.13,.02,'#fbfbf4',.06,0)}else if(v%4===2){kt(0,-.12,.045,.1,.5,.02,'#4f8a48',0,0);for(let i=0;i<6;i++)kt(Math.cos(i*1.05)*.18,.24+Math.sin(i*1.05)*.18,.045,.18,.18,.02,'#fbfbf4',.08,0);kt(0,.24,.055,.16,.16,.02,'#f5b820',.07,0)}else{for(let i=0;i<4;i++)kt(-.33+i*.22,-.32+(.12+i*.09),.045,.14,.2+i*.18,.02,BUKU[i],0,0)}for(let i=0;i<2;i++)kt(-.1*i,-.52-i*.1,.025,.8-.2*i,.045,.02,'#5a6068',0,0)};
const mFoto=v=>()=>{kt(0,0,0,.8,1,.07,'#8a5a36',.02,.01);kt(0,0,.04,.64,.84,.03,['#cfe0ea','#f0dcc0','#d8e6cc'][v%3],0,0);if(v%3===2){kt(0,-.2,.06,.6,.3,.02,'#6fa854',0,0);kr(.05,-.02,.06,rz(.785),.3,.3,.015,'#7f98b8',0,0);kt(-.18,.25,.06,.13,.13,.02,'#f5b820',.06,0)}else{kt(0,-.26,.06,.46,.3,.02,v%3?'#a8323a':'#2f5f9a',.08,0);kt(0,.03,.07,.26,.3,.03,'#dba57c',.08,0);kt(0,.17,.08,.29,.11,.03,'#2a1a17',.04,0)}};
const mBendera=()=>{tabung(0,0,0,.3,.24,.14,'#d8b45a',.01,12);kt(0,1.45,0,.06,2.8,.06,'#d8b45a',.02);kt(0,2.9,0,.13,.13,.13,'#f5d060',.06);for(let i=0;i<4;i++){kr(.13+i*.22,2.5-i*.03,.05*Math.sin(i*1.6),ry(i%2?.3:-.3),.25,.4,.03,'#d9322f',.01,.006);kr(.13+i*.22,2.1-i*.03,.05*Math.sin(i*1.6),ry(i%2?.3:-.3),.25,.4,.03,'#fbfbf8',.01,.006)}};
const mPapan=()=>{kt(0,2.35,0,6.6,2.3,.1,'#b8864e',.03);kt(0,2.35,.06,6.3,2.02,.04,'#2f6b52',0,0);kt(0,1.16,.16,6.3,.08,.24,'#b8864e',.02);const P='#eef4ea',g=(a,b)=>{const d=sub(b,a),l=Math.hypot(...d);kr((a[0]+b[0])/2,(a[1]+b[1])/2,.09,rz(Math.atan2(d[1],d[0])),l,.035,.012,P,0,0)};
 g([-2.8,1.7,0],[-1.7,1.7,0]);g([-1.7,1.7,0],[-2.8,2.8,0]);g([-2.8,2.8,0],[-2.8,1.7,0]);for(let i=0;i<4;i++)g([-1.1,2.95-i*.34,0],[.9-(i%3)*.4,2.95-i*.34,0]);for(let i=0;i<14;i++){const a=i*.4488;g([2.1+Math.cos(a)*.55,2.4+Math.sin(a)*.55,0],[2.1+Math.cos(a+.4488)*.55,2.4+Math.sin(a+.4488)*.55,0])}g([2.1,2.4,0],[2.65,2.4,0]);g([2.1,2.4,0],[2.3,2.9,0]);kt(-1,1.23,.2,.3,.08,.12,'#e8a43a',.02,.005);for(let i=0;i<3;i++)kt(.2+i*.16,1.22,.2,.12,.04,.04,['#fff','#f5b820','#e8527a'][i],.01,.003)};
const mGuru=()=>{const K='#a6784a';kt(0,.98,0,2.5,.1,1.1,K,.02);kt(0,.55,.45,2.3,.8,.08,shade(K,.86),.02);for(const q of[-1,1])kt(q*1.12,.5,0,.12,.95,.95,shade(K,.92),.02);kt(.7,1.12,.1,.5,.18,.36,'#e8453f',.02);kt(.7,1.25,.1,.44,.08,.32,'#3d8cf0',.02);tabung(-.8,1.03,.1,.1,.12,.26,'#38c07a',.008,9);for(let i=0;i<4;i++)limb([-.8,1.2,.1],[-.9+i*.07,1.5,.06+i*.03],.03,['#f5b820','#e8527a','#3d8cf0','#fff'][i])};
const mTanamanK=v=>()=>{kt(0,.32,0,.62,.64,.62,['#e4a07a','#5aa0b8'][v],.08);mPot2()};const mPot2=()=>{for(let k=0;k<8;k++){const a=k*.785,h=1.1+(k%3)*.3;limb([0,.6,0],[Math.cos(a)*.3,h,Math.sin(a)*.3],.045,'#4f7a48');kr(Math.cos(a)*.55,h+.1,Math.sin(a)*.55,mul(ry(-a),rz(.25-(k%3)*.25)),.66,.05,.42,k%2?'#4f9a52':'#6fb562',.02,.009)}};
const mJendela=mal=>()=>{const PT='#f6f2e6';kt(0,0,0,2.94,2.34,.06,PT,.02,.01);kt(0,0,.035,2.7,2.1,.03,mal?'#2c3a66':'#a9d8f4',0,0);if(!mal){kt(-.5,-.62,.055,1.5,.7,.012,'#7fb562',.3,0);kt(.62,-.7,.058,1.3,.6,.012,'#5f9c4c',.28,0);kt(.35,.45,.055,.9,.22,.012,'#ffffff',.1,0);kt(.15,.56,.056,.45,.24,.012,'#ffffff',.1,0)}else{for(let i=0;i<7;i++)kt(-1.1+H1(i)*2.2,H1(i+3)*.9,.055,.05,.05,.012,'#fff6d0',0,0);kt(.5,.55,.056,.36,.36,.012,'#f3f0dc',.17,0)}kt(0,0,.08,.07,2.1,.04,PT,0,0);kt(0,.2,.08,2.7,.06,.04,PT,0,0);kt(0,-1.2,.16,3.1,.08,.28,'#e7dfcc',.02,.006);kt(0,1.24,.14,3.3,.07,.07,'#8a5a36',.02,.006);for(const q of[-1,1])for(let i=0;i<4;i++)kt(q*(1.42-i*.15),0,.13+(i%2)*.03,.16,2.44,.07,i%2?'#e8a43a':'#f0b552',.03,.005)};
function kelas(t,sc){const R=I(),ak=subjects(sc),mal=sc.waktu==='malam',mm=mal?'m':'';let x0=0,x1=0,z0=0,z1=0;ak.forEach(a=>{x0=Math.min(x0,a.x||0);x1=Math.max(x1,a.x||0);z0=Math.min(z0,a.z||0);z1=Math.max(z1,a.z||0)});
 const Wh=Math.max(9,Math.max(-x0,x1)+5),zb=z0-3.4,zp=z1+8.5,zf=z1+34,HT=4.4,[ex,ey,ez]=eye,wc=sc.dinding||'#fff1cf',bc=sc.dinding_bawah||'#6fc79b';
 // dinding hanya digambar bila kamera berada di sisi dalamnya (ruang "potongan" seperti rumah boneka)
 const bk=ez>zb+1.5,dp=ez<zp-3,kr_=ex>-Wh+1.4,kn=ex<Wh-1.4,at=ey<HT-.05,ze=dp?zp:Math.max(zp,Math.min(zf,ez+3)),zm=(zb+ze)/2,zl=ze-zb;
 box(R,[0,-.3,0],[170,.6,170],'#d8c39a',0,0);const L0=kr_?-Wh:-Wh-12,L1=kn?Wh:Wh+12,B0=bk?zb:zb-14,lx=(L0+L1)/2,lw=L1-L0,lz=(B0+ze)/2,ld=ze-B0;box(R,[lx,-.29,lz],[lw+.6,.6,ld+.6],sc.lantai||'#ecd9b0',0,0);
 for(let i=Math.ceil(L0);i<=L1;i++)box(R,[i,.014,lz],[.025,.01,ld],'#c9b58a',0,0);for(let z=Math.ceil(B0);z<ze;z++)box(R,[lx,.014,z],[lw,.01,.025],'#c9b58a',0,0);
 if(!sc.lantai)for(let i=Math.ceil(L0);i<L1-.5;i++)for(let z=Math.ceil(B0);z<Math.min(ze,z1+14);z++)if((i+z)%2===0&&(bk||z>zb-1||Math.abs(i)<9)&&(Math.abs(i)<=Wh||z<z1+9))box(R,[i+.5,.008,z+.5],[.97,.008,.97],'#e2cb9b',0,0);
 const dgn=(M,l)=>{box(M,[0,HT/2,-.15],[l,HT,.3],wc,0,0);box(M,[0,.65,.005],[l,1.3,.02],bc,0,0);box(M,[0,1.32,.02],[l,.07,.05],'#fbf7ea',0,0);box(M,[0,.08,.03],[l,.16,.06],'#a6784a',0,0);box(M,[0,HT-.08,.04],[l,.16,.1],'#fbf7ea',0,0)};
 const xk=Math.max(-x0,x1)+2.3,FP=focusPoint(sc),dl=Math.hypot(ex-FP.x,ez-FP.z)||1,tepi=(x,z)=>Math.abs((x-FP.x)*(ez-FP.z)-(z-FP.z)*(ex-FP.x))/dl>1;for(let i=0;i<26;i++){if(!ada(i+860))continue;const dpn=i>=16,q=i%2?1:-1,x=dpn?-xk+(i-16)*(2*xk/9):q*(xk+H1(i)*1.6),z=dpn?z1+3.4+H1(i+2)*1.6:zb+2+(i>>1)*((z1+4-zb)/8);if(!dpn&&Math.abs(x)>Wh-1)continue;if(Math.hypot(x-ex,z-ez)<2.2||!tepi(x,z))continue;pasang('ltk'+i%5,mLantaiK(i%5),x,z,{rot:H1(i+5)*6.28,bebas:1})}
 for(let i=0;i<14;i++){if(!ada(i+870))continue;const u=H1(i*3.3+1),w=(i%7-3)*1.25;if(!(bk?tepi(ex,(z0+z1)/2+w)||Math.abs((z0+z1)/2+w-FP.z)>1:Math.abs((x0+x1)/2+w-FP.x)>1))continue;if(!bk)pasang('ltk'+(i+1)%5,mLantaiK((i+1)%5),(x0+x1)/2+w,zb+1.6-u*5.5,{rot:u*9,bebas:1});else if(!kn||!kr_)pasang('ltk'+(i+1)%5,mLantaiK((i+1)%5),(kn?-1:1)*(xk+1.4+u*5),(z0+z1)/2+w,{rot:u*9,bebas:1})}
 if(ada(890))box(R,[0,.02,z1+3.9],[xk*1.5,.02,2.6],'#5aa0b8',.01,.008),box(R,[0,.032,z1+3.9],[xk*1.5-.35,.014,2.25],'#7fc4cf',0,0),box(R,[0,.042,z1+3.9],[xk*1.5-.8,.012,1.8],'#f0dcae',0,0);
 const TP=(M,key,fn,x,y,z,Q)=>pasang(key,fn,0,0,{M:mul(M,Q?mul(tr(x,y,z),Q):tr(x,y,z)),bebas:1});
 // garis bendera kertas
 const bnd=(M,l,y=3.98)=>{if(DNS>.5)for(let i=0;i<l/.42;i++)box(M,[-l/2+.21+i*.42,y-.2*Math.abs(Math.sin(i*.42/2.1*Math.PI)),.12],[.26,.28,.02],BUKU[i%5],0,.006,.2)};
 if(bk){const M=tr(0,0,zb);dgn(M,Wh*2+.6);bnd(M,Wh*2);
  TP(M,'jd'+mm,mJendela(mal),-4.7,2.6,.03);TP(M,'jd'+mm,mJendela(mal),-1.4,2.6,.03);
  box(R,[2.2,2.6,zb+.05],[3.0,1.9,.07],'#c79a5e',.04,.012);box(R,[2.2,2.6,zb+.09],[2.76,1.66,.03],'#d9b27a',0,0);
  const PC=['#e8527a','#3a78c9','#e8b838','#3aa66a','#fbfbf4','#8a5ac9'];for(let i=0;i<9;i++)box(R,[1.3+(i%3)*.9+H1(i)*.1,3.15-Math.floor(i/3)*.62+H1(i+4)*.06,zb+.12],[.6,.46,.03],PC[i%6],0,.005);
  box(R,[4.6,1.95,zb+.04],[1.9,2.4,.06],'#cfe0d2',.03,.01);box(R,[4.6,2.4,zb+.08],[1.6,1.2,.02],'#5fa0d8',0,0);for(const[x,y,w,h]of[[4.2,2.6,.5,.3],[4.5,2.25,.35,.4],[5.05,2.55,.45,.45],[4.95,2.1,.3,.2]])box(R,[x,y,zb+.095],[w,h,.02],'#7fb562',.08,0);box(R,[4.6,1.4,zb+.08],[1.6,.5,.02],'#e6d9a8',0,0);
  {const cx=4.6,cy=3.65,cr=1.3;box(R,[cx,cy,zb+.17],[cr,cr,.09],'#fbfbf4',.65,.015);const a1=t/60*Math.PI*2,a2=t/720*Math.PI*2;for(const[ang,len,w]of[[a1,.5,.045],[a2,.34,.07]])limb([cx,cy,zb+.24],[cx+Math.sin(ang)*len,cy+Math.cos(ang)*len,zb+.24],w,'#23232a');for(let i=0;i<12;i++)box(R,[cx+Math.sin(i*.5236)*.53,cy+Math.cos(i*.5236)*.53,zb+.23],[.05,.05,.02],'#23232a',0,0);box(R,[cx,cy,zb+.25],[.1,.1,.05],'#23232a',.05,0)}
  box(R,[-7.6,1.3,zb+.5],[2.6,2.6,.9],'#a6784a',.04,.012);for(let r=0;r<3;r++){box(R,[-7.6,.55+r*.8,zb+.96],[2.3,.66,.04],'#5a3f26',.01,0);if(r<3)for(let i=0;i<9;i++)box(R,[-8.6+i*.25,.5+r*.8,zb+.98],[.2,.42+H1(i+r*7)*.14,.05],BUKU[(i*2+r)%5],.015,.005)}
  TP(M,'glb',mGlobe,-8.1,2.6,.5);TP(M,'tpk1',mTumpuk(1),-7,2.6,.5);TP(M,'tnk0',mTanamanK(0),-5.85,0,.6);
  if(Wh>=9){TP(M,'lmr',mLemari,7.2,0,.45);TP(M,'tpk2',mTumpuk(2),6.8,2.9,.5);TP(M,'glb',mGlobe,7.7,2.9,.5)}TP(M,'tnk1',mTanamanK(1),5.8,0,.55);if(ada(801)){TP(M,'tpk4',mTumpuk(4),3.4,0,.4);TP(M,'tpk0',mTumpuk(0),.9,0,.4);kotakMainan(M,2.1)}
  for(let i=0;i<3;i++)TP(M,'fto'+i,mFoto(i),[-3.05,.25,-6.55][i],[2.7,2.9,3.5][i],.05)}
 if(dp){const M=mul(tr(0,0,zp),ry(Math.PI));dgn(M,Wh*2+.6);TP(M,'ppn',mPapan,0,0,.06);TP(M,'gru',mGuru,-2.3,0,1.9);TP(M,'bdr',mBendera,4,0,.6);TP(M,'fto0',mFoto(0),-.6,3.95,.08);TP(M,'fto1',mFoto(1),.6,3.95,.08);TP(M,'lmr',mLemari,-6.6,0,.45);TP(M,'glb',mGlobe,-1.6,1.04,1.9);for(let i=0;i<3;i++)TP(M,'pst'+i,mPoster(i),[-4.4,5.4,7][i],2.6,.04);TP(M,'tnk0',mTanamanK(0),7.8,0,.6)}
 // dinding samping: M menghadap ke dalam ruangan, x lokal = sepanjang dinding
 for(const q of[-1,1]){if(q<0?!kr_:!kn)continue;const M=mul(tr(q*Wh,0,zm),ry(-q*Math.PI/2));dgn(M,zl);bnd(M,zl);const L=z=>q*(z-zm);
  for(let k=0,z=zb+1.4;z<ze-1;z+=2.9,k++){const x=L(z);if(q>0){if(k%2===0)TP(M,'jd'+mm,mJendela(mal),x,2.6,.03);else TP(M,'pst'+k%4,mPoster(k),x,2.65,.04)}
   else{if(k===2){box(M,[x,1.25,.04],[1.4,2.5,.1],'#8a5a36',.02,.012);box(M,[x,1.2,.1],[1.2,2.3,.06],'#b5804c',.02,.008);box(M,[x,1.75,.14],[.7,.7,.03],'#a9d8f4',.02,.006);box(M,[x+.42,1.15,.17],[.08,.1,.08],'#e8c838',.03,.004)}else if(k%2)TP(M,'pst'+(k+1)%4,mPoster(k+1),x,2.65,.04);else{TP(M,'fto'+k%3,mFoto(k),x-.55,2.8,.05);TP(M,'fto'+(k+1)%3,mFoto(k+1),x+.55,2.8,.05)}}
   if(k!==2||q>0){if(k%2===0)TP(M,'rkr',mRakR,x,0,.35,ry(-Math.PI/2));else if(ada(k+830)){TP(M,'tnk'+(k>>1)%2,mTanamanK((k>>1)%2),x+.4,0,.5);TP(M,'tpk'+k,mTumpuk(k),x-.5,0,.4)}if(k%4===0)TP(M,'glb',mGlobe,x,1.1,.35);else if(k%2===0)TP(M,'tpk'+k,mTumpuk(k),x+.4,1.1,.35)}}}
 if(at){box(R,[0,HT+.15,zm],[Wh*2+1,.3,zl],'#ffe6bd',0,0);
  for(let i=0;i<4;i++)for(let j=0;j<Math.min(5,zl/3);j++)box(R,[-Wh*.6+i*Wh*.4,HT-.03,zb+2+j*3.2],[.24,.06,1.8],'#fffef4',.02,.006);for(let j=0;j<zl/3.2;j++)box(R,[0,HT-.06,zb+.4+j*3.2],[Wh*2,.12,.16],'#e8c890',0,0);
  for(let i=0;i<3;i++)for(let j=0;j<Math.min(3,zl/5);j++)pasang('kps',mKipas,(i-1)*Wh*.4,zb+3.6+j*5,{y:HT,rot:t*7+i+j*2,bebas:1})}
 LIST.forEach(d=>d.nocast=1)}
function kotakMainan(M,x){box(M,[x,.32,.55],[1.5,.64,.7],'#e8a43a',.04,.012);for(let i=0;i<5;i++)box(M,[x-.5+i*.25,.72,.55],[.24,.24,.3],BUKU[i],i%2?.12:.03,.008)}

// ---------- subtitle ----------
function wrapText(s,maxW){const words=s.split(' '),lines=[];let cur='';for(const w of words){const t=cur?cur+' '+w:w;if(out.measureText(t).width>maxW&&cur){lines.push(cur);cur=w}else cur=t}if(cur)lines.push(cur);return lines}
function subtitle(sc,t){const l=(sc.dialog||[]).find(l=>t>=l.mulai&&t<l.selesai);if(!l)return;out.save();out.translate(W/2,1540);out.textAlign='center';out.textBaseline='middle';out.lineJoin='round';
 let size=104;out.font=size+'px Os';let ls=wrapText(l.teks,W-140);while(ls.length>2){size-=6;out.font=size+'px Os';ls=wrapText(l.teks,W-140)}
 if(l.nama){out.font='38px Os';const bw=out.measureText(l.nama).width+38;out.fillStyle=l.warna||'#ffa23e';out.beginPath();out.roundRect(-bw/2,-108,bw,54,9);out.fill();out.fillStyle='#14121c';out.fillText(l.nama,0,-80)}
 out.font=size+'px Os';out.strokeStyle='#17131a';out.lineWidth=14;out.fillStyle='#fff';ls.forEach((s,i)=>{out.strokeText(s,0,12+i*(size+14));out.fillText(s,0,12+i*(size+14))});out.restore()}

// ---------- actors ----------
function actorSize(a){if(a._sz)return a._sz;let sz=1;if(a.kendaraan){const k=a.kendaraan;sz=BESAR[k]?BESAR[k].sz:(k==='speda'?1.3:1.3)}return a._sz=sz}
const GAYA={lari:{T:.66,swing:1.15,pantul:2.4,angkat:2.5,putar:1.2,goyang:1,condong:0,D:.4,bobOff:.45,lari:1,kepala:.2},santai:{T:1.35,swing:.8,pantul:.8,angkat:.9,putar:.8,goyang:1.2,condong:0},riang:{T:1.05,swing:1.3,pantul:1.5,angkat:1.2,putar:1.1,goyang:1,condong:.02},gagah:{T:1.2,swing:1.2,pantul:.9,angkat:1,putar:1.3,goyang:.7,condong:-.03},buru_buru:{T:.85,swing:1.5,pantul:1.1,angkat:1.1,putar:1,goyang:.8,condong:.1},loyo:{T:1.5,swing:.5,pantul:.7,angkat:.6,putar:.6,goyang:1,condong:.12}},GAYA_URUT=['santai','riang','gagah','buru_buru','loyo'];
// kota: benda trotoar yang menempel pada orang berdiri disingkirkan supaya tidak saling menembus
function trotoarBersih(sc){const o=subjects(sc).filter(a=>!a.kendaraan&&a.aksi==='diam');if(o.length)LIST=LIST.filter(d=>!d.mesh||d.bebas||d.rendah||d.mesh.top<.5||d.mesh.rx>5||!o.some(a=>Math.hypot(d.M[12]-(a.x||0),d.M[14]-(a.z||0))<d.mesh.rx*d.sk*.8+.6))}
function drawActor(a,t,sc,speed){const s0=LIST.length,pos=[a.x||0,0,a.z||0];const moving=a.aksi!=='diam',berlari=a.aksi==='lari';const kd=a.kendaraan;
 const seedPh=H1((a.x||0)*7+3);
 if(kd&&BESAR[kd]){const B=BESAR[kd];B.f(a.warna||WARNA_KENDARAAN[kd],moving?t*speed/B.r:0,a.warna2);moveItems(s0,mul(tr(pos[0],.012*Math.sin(t*23+pos[0])*(moving?1:0),pos[2]),mul(ry(a.arah||0),mul(rz(.006*Math.sin(t*1.7+pos[0])*(moving?1:0)),rx(.008*Math.sin(t*5.3)*(moving?1:0))))));return}
 const ch=Object.assign({},CFG.chars[a.nama]||CFG.chars[Object.keys(CFG.chars)[0]]);
 for(const k of['top','pants','shoes'])if(a[k])ch[k]=wrn(a[k]);
 const emo=a.emosi||'netral',tt=t+seedPh*3;
 const st={yaw:(a.lihat||0)*.6+.08*Math.sin(t*1.7+seedPh*6),roll:0,nod:.04,happy:emo==='senang',blink:(tt%2.6)<.13,open:emo==='tawa'||emo==='kaget',look:a.lihat||0};
 ch.muddy=sc.cuaca==='hujan'&&sc.lokasi!=='studio'&&sc.lokasi!=='kota'&&sc.lokasi!=='kelas';
 if(kd&&KENDARAAN[kd]||kd==='speda'){
  const tp=KENDARAAN[kd];ch.walk=false;ch.umb=null;ch.x=0;if(tp){if(a.helm!==false&&!ch.helm&&ch.hair!=='hijab')ch.helm=a.helm_warna||'#d9382f';ch.ride=rideCfg(tp);scooter(tp,moving?t*speed/MOTOR_R[tp]:0,a.warna_kendaraan)}
  else{ch.ride=bikeRide(moving?t:0);speda(a.warna||WARNA_KENDARAAN.speda,moving?t:0,a.keranjang?'keranjang':null)}
  if(a.helm_warna&&tp)ch.helm=a.helm_warna;
  person(ch,t,st);moveItems(s0,mul(tr(pos[0],.014*Math.sin(t*27)*(moving?1:0),pos[2]),mul(ry(a.arah||0),mul(rz(.02*Math.sin(t*1.5+pos[0])*(moving?1:0)),rx(.012*Math.sin(t*6.1)*(moving?1:0))))));return}
 if(a.aksi==='duduk'){duduk(a,ch,pos,t,st,seedPh,s0);return}
 // pedestrian
 ch.walk=moving;ch.x=0;
 ch.D=ch.bobOff=ch.kepala=undefined;
 {const ni=Math.max(0,Object.keys(CFG.chars).indexOf(a.nama)),gn=berlari?'lari':(a.gaya||ch.gaya||GAYA_URUT[ni%5]),g=GAYA[gn]||GAYA.santai;
  if(!berlari&&(a.serentak||ch.serentak)){ch.ph=0;ch.T=1.2;ch.lari=0}else{Object.assign(ch,g);ch.lari=berlari?1:0;if(berlari){ch.T=.6+.12*H1(ni*5.3+2);ch.condong=.03*H1(ni*2.1);ch.tutup=!!a.tutup_kepala}else{ch.tutup=false}ch.ph=a.fase!==undefined?a.fase:H1(ni*3.7+1+(a.x||0)*.13)}}
 if(a.payung===true)ch.umb=ch.umb||CAST.GALIH.umb;else if(a.payung===false)ch.umb=null;else ch.umb=(sc.cuaca==='hujan'&&moving&&!berlari)?(ch.umb||CAST.GALIH.umb):null;
 if(typeof a.payung==='string'){ch.umb=[a.payung,shade(a.payung,.85),shade(a.payung,.6)]}
 ch.item=a.barang||null;ch.itemColor=a.warna_barang||ch.itemColor;if(a.helm_warna)ch.helm=a.helm_warna;
 person(ch,t,st);moveItems(s0,mul(tr(pos[0],0,pos[2]),ry(a.arah||0)));
 if(moving&&(ch.umb||sc.cuaca==='hujan'))PX.push({x:pos[0],T:ch.T||1.2,ph:ch.ph||0,z:pos[2]});if(ch.umb&&moving)UXS.push(pos[0])}

// ---------- sitting at a school desk ----------
const KURSI=['#ff8a3d','#3d8cf0','#38c07a','#f5b820','#e8504a'],BUKU=['#e8453f','#3d8cf0','#38c07a','#f5b820','#9a62e0'];
function bangku(a,ch,sd){const R=I(),mj=a.meja||'#e8b878',ks=a.kursi||KURSI[Math.floor(sd*97)%5],lg='#7d848f',K=(CFG.skala_properti||1.5);
 box(R,[0,.41,-.05],[.62,.08,.6],ks,.04,.01);box(R,[0,.8,-.36],[.6,.54,.07],ks,.04,.01);
 for(const x of[-.25,.25])for(const z of[-.29,.19])box(R,[x,.19,z],[.06,.38,.06],lg,.02,0);
 box(R,[0,.735,.74],[1.62,.08,1.0],mj,.035,.01);box(R,[0,.69,.74],[1.54,.03,.94],shade(mj,.75),0,0);
 for(const x of[-.74,.74])for(const z of[.3,1.18])box(R,[x,.36,z],[.07,.72,.07],lg,.025,0);
 box(R,[0,.5,1.18],[1.44,.32,.04],shade(mj,.8),.015,.008);
 const pk=ch.pack||'#3f5660';box(R,[0,.98,-.52],[.58,.64,.22],pk,.09,.012);box(R,[0,.88,-.65],[.42,.28,.07],shade(pk,.8),.04,.008);box(R,[0,1.24,-.52],[.3,.06,.06],shade(pk,.7),.02,.006);
 const bk=BUKU[Math.floor(sd*13)%5],bz=.56;
 box(R,[.06,.795,bz],[.3*K+.1,.04,.22*K+.1],bk,.015,.007);box(R,[.08,.82,bz],[.3*K+.05,.02,.22*K],'#fbf8ee',.005,0);box(R,[.08,.835,bz],[.012,.01,.22*K],'#9aa3ad',0,0);
 box(R,[.55,.82,bz-.02],[.045*K,.045*K,.2*K],'#e8b838',.02,.006);box(R,[.55,.82,bz-.02-.11*K],[.045*K,.045*K,.04*K],'#e8527a',.015,.004);
 box(R,[-.55,.84,.98],[.3*K,.1*K,.12*K],BUKU[Math.floor(sd*29)%5],.04,.008);
 if(DNS>.5){const v=Math.floor(sd*37)%4,c=BUKU[Math.floor(sd*53)%5];if(v===0){box(R,[.6,.93,1.05],[.17,.3,.17],c,.06,.01);box(R,[.6,1.11,1.05],[.12,.08,.12],'#fbfbf8',.03,.007)}else if(v===1){for(let i=0;i<3;i++)box(mul(tr(.5,.81+i*.07,1.02),ry(.2-i*.17)),[0,0,0],[.36,.06,.26],BUKU[(i+Math.floor(sd*61))%5],.012,.006)}else if(v===2){box(R,[.55,.86,1.02],[.2,.18,.2],'#e0453a',.09,.01);box(R,[.55,.98,1.02],[.03,.08,.03],'#5a7a3a',.01,0)}else{box(R,[.55,.86,1.04],[.16,.2,.16],c,.04,.01);for(let i=0;i<3;i++)limb([.51+i*.04,.9,1.04],[.47+i*.08,1.12,1.02],.03,['#f5b820','#3d8cf0','#e8527a'][i])}}}
function duduk(a,ch,pos,t,st,seedPh,s0){
 const sd=H1(pos[0]*3.1+pos[2]*1.7+9),kg=a.kegiatan||['menulis','dengar','ngobrol','menulis'][Math.floor(sd*4)];
 ch.walk=false;ch.umb=null;ch.x=0;ch.item=null;ch.muddy=false;ch.helm=null;
 const r={oy:-.3,oz:-.05,fy:.3,fz:.5,hx:.34,hy:1.09,hz:.42};let lean=.12;
 if(kg==='menulis'){r.hz+=.03*Math.sin(t*4.6+sd*6);r.hx+=.02*Math.sin(t*2.3+sd*5);st.nod=.3;lean=.2;st.look=0;st.yaw=.04*Math.sin(t*.8+sd*5)}
 else if(kg==='ngobrol'){const d=a.lihat||(sd>.5?1:-1);st.yaw=d*.7+.05*Math.sin(t*2+sd*7);st.look=d;st.open=Math.sin(t*7+sd*9)>.35;st.happy=true;ch.duduk={lean:.06};
  lean=.06;st.nod=.02}
 else if(kg==='angkat_tangan'){r.hyR=2.05;r.hxR=.44+.04*Math.sin(t*5+sd);r.hzR=.1;lean=.02;st.nod=-.05;st.happy=true}
 else if(kg==='santai'){r.oy=-.2;r.fz=.42;r.hx=.26;r.hy=.98;r.hz=.46;lean=.03;st.nod=.03;st.yaw=(a.lihat||0)*.6+.1*Math.sin(t*.6+sd*5);if(a.emosi==='senang')st.happy=true}
 else if(kg==='tidur'){lean=.5;st.nod=.5;st.blink=true;r.hz=.3}
 else{st.nod=.05;st.yaw=.06*Math.sin(t*.7+sd*5)}
 ch.duduk={lean};ch.ride=r;
 if(kg==='santai'){if(!a.bangku){const R=I();draw(putar(.32,.36,.5,12),tr(0,0,.04),PALET.terakota,.012);box(R,[0,.52,.04],[.7,.08,.7],PALET.kunyit,.04,.01)}}else bangku(a,ch,sd);person(ch,t,st);
 moveItems(s0,mul(tr(pos[0],0,pos[2]),ry(a.arah||0)))}

// ---------- camera ----------
function subjects(sc){return sc.aktor||[]}
function focusPoint(sc,k){const ak=subjects(sc),f=sc.kamera&&sc.kamera.fokus;let list=ak.some(a=>a._fk)?ak.filter(a=>a._fk):ak;if(f&&f!=='semua'){const m=ak.filter(a=>a.nama===f||a.kendaraan===f);if(m.length)list=m}
 let x=0,z=0,sz=1;list.forEach(a=>{x+=a.x||0;z+=a.z||0;sz=Math.max(sz,actorSize(a))});const n=Math.max(1,list.length);
 let dy=0;if(list.length&&list.every(a=>a.aksi==='duduk'))dy=-.3;let spread=0;list.forEach(a=>{spread=Math.max(spread,Math.abs((a.x||0)-x/n))});return{x:x/n,z:z/n,sz,spread,dy}}
function camera(sc,tl){const K=Object.assign({tipe:'depan',dorong:'tetap'},sc.kamera||{}),fp=focusPoint(sc),k0=Math.min(1,tl/Math.max(.01,sc.durasi)),k=k0*k0*(3-2*k0);
 const base=(K.jarak||9.5)*Math.max(1,fp.sz*.95)+fp.spread*(K.tebar!==undefined?K.tebar:3.6);const h=(K.tinggi!==undefined?K.tinggi:1.4)*Math.max(1,fp.sz*.55);
 const dz=K.dorong==='masuk'?lerp(1.18,.84,k):K.dorong==='keluar'?lerp(.84,1.18,k):1,D=base*dz;let e,c=[fp.x,K.sasaran!==undefined?K.sasaran:h,fp.z],fv=K.fov||30;
 const t=K.tipe;
 if(t==='depan'){e=[fp.x+D*(K.geser!==undefined?K.geser:.35),h*.8+.4,fp.z+D]}
 else if(t==='depan_rendah'){e=[fp.x+D*.25,h*.35,fp.z+D]}
 else if(t==='samping'){e=[fp.x+D,h*.9,fp.z+D*.12]}
 else if(t==='samping_depan'){e=[fp.x+D*.8,h*.7,fp.z+D*.65]}
 else if(t==='belakang'){e=[fp.x+D*.2,h*.9,fp.z-D];c=[fp.x,h,fp.z+2]}
 else if(t==='orbit'){const a=lerp(K.dari??2.4,K.ke??.5,k);e=[fp.x+Math.sin(a)*D,h*.9+.3,fp.z+Math.cos(a)*D]}
 else if(t==='dekat'){e=[fp.x+D*.16,2.35+fp.dy,fp.z+D*.5];c=[fp.x,2.2+fp.dy,fp.z];fv=K.fov||24}
 else if(t==='atas'){e=[fp.x+D*.3,h*3.5+3,fp.z+D*.7]}
 else e=[fp.x+D*.3,h+1,fp.z+D];
 if(K.getar!==false){const sh=sc.cuaca==='hujan'?.0:.0;e=[e[0]+.05*Math.sin(tl*.9)+.02*Math.sin(tl*2.3)+sh,e[1]+.04*Math.sin(tl*1.1)+.012*Math.sin(tl*3.1),e[2]+.04*Math.sin(tl*.7)];c=[c[0]+.03*Math.sin(tl*1.3),c[1]+.02*Math.sin(tl*.8),c[2]]}
 return{e,c,fv}}

// Sembunyikan properti tinggi yang berdiri di antara kamera dan aktor. Mesh gabungan dibuang utuh (tidak setengah-setengah).
// Kamera searah jalan: koridor sempit (objek lewat di tepi frame); kamera dari samping: koridor selebar frame.
// kamera berada di dalam (atau < 0.7 dari) kotak pembungkus mesh?
function didalam(d){const M=d.M,B=d.mesh,v=[eye[0]-M[12],eye[1]-M[13],eye[2]-M[14]];for(const k of[0,1,2]){const s2=M[k*4]**2+M[k*4+1]**2+M[k*4+2]**2,l=(v[0]*M[k*4]+v[1]*M[k*4+1]+v[2]*M[k*4+2])/s2,m=.7/Math.sqrt(s2);if(l<B.a[k]-m||l>B.z[k]+m)return false}return true}
function cullProps(e,list,fv){const pts=list.map(a=>[a.x||0,a.z||0]);if(!pts.length)pts.push([0,0]);const tg=Math.tan(fv*Math.PI/360)*W/H,mem=new Map();
 const buang=(px,pz,rr,mesh)=>{for(const[ax,az]of pts){const dx=ax-e[0],dz=az-e[2],L2=dx*dx+dz*dz;if(L2<1)continue;const u=((px-e[0])*dx+(pz-e[2])*dz)/L2;if(u<-.05||u>1.03)continue;
   const L1=Math.sqrt(L2),sisi=Math.abs(dx)/L1,mg=mesh?rr+lerp(.9,Math.max(1.4,tg*L1*Math.min(1,u)+.6),Math.min(1,sisi*1.25)):2.8;if(Math.hypot(px-(e[0]+dx*u),pz-(e[2]+dz*u))<mg)return true}return false};
 LIST=LIST.filter(d=>{if(d.bebas)return true;if(!d.mesh)return d.M[13]<.25||d.tetap||!buang(d.M[12],d.M[14],0,false);const rr=d.mesh.rx*d.sk;if(!d.rendah&&didalam(d))return false;if(d.rendah||d.mesh.top*d.sk<.75)return e[1]>d.mesh.top*d.sk+.2||Math.hypot(d.M[12]-e[0],d.M[14]-e[2])>rr+.5;
  let r=mem.get(d.M);if(r===undefined)mem.set(d.M,r=buang(d.M[12],d.M[14],rr*.8,true));return!r})}
// ---------- frame ----------
function sceneAt(g){return CFG.adegan.find(a=>g<a.start+a.durasi)||CFG.adegan[CFG.adegan.length-1]}
function hasMoving(sc){return subjects(sc).some(a=>a.kendaraan&&a.aksi!=='diam')}
let _pc=null;function postCanvas(){if(!_pc){_pc=document.createElement('canvas');_pc.width=W;_pc.height=H}return _pc}
function render(f){const g=f/CFG.fps,sc0=sceneAt(g),tl=Math.min(g-sc0.start,sc0.durasi),t=g,pd=sc0._hadap!==undefined?pandangDesa(sc0,tl):null,sc=pd?pd.sc:sc0;
 const loc=sc.lokasi||'sawah',hujan=sc.cuaca==='hujan'&&loc!=='kelas';
 const veh=hasMoving(sc),walkers=subjects(sc).some(a=>!a.kendaraan&&a.aksi!=='diam');
 let speed=sc.kecepatan;if(speed===undefined){const ks=subjects(sc).filter(a=>a.kendaraan&&a.aksi!=='diam').map(a=>a.kendaraan==='speda'?4:KENDARAAN[a.kendaraan]?10:BESAR[a.kendaraan].v);speed=ks.length?Math.min(...ks):(subjects(sc).some(a=>a.aksi==='lari')?3.4:.8)}
 if(loc==='studio'||loc==='kelas'||pd)speed=0;V=speed;
 const cam=camera(sc,tl);eye=cam.e;VP=mul(persp(cam.fv*Math.PI/180,W/H,.1,160),look(cam.e,cam.c));
 LIST=[];PX=[];UXS=[];CAHAYA=[];DNS=PADAT[sc.kepadatan_latar]||1;G.NOFOG=loc==='kelas';
 const polos=loc==='studio'&&sc.dekorasi===false,luarR=loc!=='kelas'&&loc!=='studio';{const fp=focusPoint(sc),dj=Math.hypot(cam.e[0]-fp.x,cam.e[2]-fp.z);G.KABUT=polos?null:{c:rgb(lgt(sc).k),n:loc==='studio'?1e4:dj+7,f:loc==='studio'?1:80}}LOWP=1;G.WARM=loc==='kelas'?1:(sc.waktu==='sore'?.6:0);
 if(loc==='studio')polos?studioFloor(sc):studioPamer(t,sc);else if(pd)desa(t,sc,pd);else if(loc==='kota'){kota(t,sc);trotoarBersih(sc)}else if(loc==='kelas')kelas(t,sc);else sawah(t,sc);LOWP=0;
 LIST.forEach(d=>d.bg=1);if(pd){const s1=LIST.length;LOWP=1;pd.warga.forEach(a=>drawActor(a,t,sc,0));LOWP=0;const w=LIST.splice(s1);if(luarR)cullProps(cam.e,subjects(sc),cam.fv);const e=cam.e;w.forEach(d=>{d.bg=1;d.bebas=1;LIST.push(d)})}else if(luarR||loc==='studio')cullProps(cam.e,subjects(sc),cam.fv);
 subjects(sc).forEach(a=>{V=a._v||speed;drawActor(a,t,sc,speed)});V=speed;
 shadowPass();
 out.save();out.clearRect(0,0,W,H);if(polos){skyFill(sc);clouds(t,sc)}else if(loc==='studio'){out.fillStyle=shade(sc.dinding||'#8fc3cc',1.25);out.fillRect(0,0,W,H)}else langit(t,sc,cam,loc);
 flush(1);out.drawImage(gc,0,0,W,H);
 for(const p of CAHAYA){const q=proj(p);if(!q||q[2]>70)continue;const r=1500/q[2]+20,g_=out.createRadialGradient(q[0],q[1],0,q[0],q[1],r);g_.addColorStop(0,'rgba(255,232,160,.75)');g_.addColorStop(.25,'rgba(255,214,130,.28)');g_.addColorStop(1,'rgba(255,210,120,0)');out.fillStyle=g_;out.fillRect(q[0]-r,q[1]-r,r*2,r*2)}
 const sawahRain=hujan&&loc==='sawah';
 if(sawahRain){puddles(t);if(PX.length)splashes(t,0)}
 if(hujan)rain(t,280,45,2100,2,.3,10);
 flush(0);out.drawImage(gc,0,0,W,H);
 if(sawahRain&&PX.length)splashes(t,1);if(hujan&&UXS.length)drips(t);
 if(hujan){rain(t,130,95,2900,3.5,.45,500);out.filter='blur(3px)';rain(t,26,230,4200,7,.3,900);out.filter='none'}
 if(sc.petir){for(const pt of sc.petir){const fl=Math.max(0,1-Math.abs(tl-pt)*14)+.6*Math.max(0,1-Math.abs(tl-pt-.17)*18);if(fl>0){out.fillStyle=`rgba(225,235,255,${.3*fl})`;out.fillRect(0,0,W,H)}}}
 if((sc.waktu||'siang')==='malam'){out.fillStyle=sc.tempat==='dalam_rumah'?'rgba(60,30,20,.16)':'rgba(10,18,60,.42)';out.fillRect(0,0,W,H)}
 if(sc.waktu==='sore'){out.fillStyle='rgba(255,140,60,.14)';out.fillRect(0,0,W,H)}
 if(sc.waktu==='pagi'){out.fillStyle='rgba(255,220,170,.08)';out.fillRect(0,0,W,H)}
 const v=out.createRadialGradient(540,960,520,540,960,1250);v.addColorStop(0,'rgba(10,20,40,0)');v.addColorStop(1,`rgba(10,20,40,${hujan?.55:loc==='kelas'?.2:.38})`);out.fillStyle=v;out.fillRect(0,0,W,H);
 if(CFG.sinematik!==false&&sc.sinematik!==false){out.fillStyle='#000';out.fillRect(0,0,W,120);out.fillRect(0,H-120,W,120)}
  // ultra grade: bloom + gentle contrast/saturation
 if(CFG.ultra!==false){const tmp=postCanvas(),tc=tmp.getContext('2d'),cv=OUT;tc.clearRect(0,0,W,H);tc.filter='brightness(1.1) contrast(1.4)';tc.drawImage(cv,0,0,W,H);tc.filter='none';out.save();out.globalCompositeOperation='screen';out.globalAlpha=.2;out.filter='blur(24px)';out.drawImage(tmp,0,0);out.restore()}
 // fades
 const fi=CFG.fade_in!==undefined?CFG.fade_in:0,fo=CFG.fade_out!==undefined?CFG.fade_out:.5;
 if(g<fi){out.fillStyle=`rgba(0,0,0,${1-g/fi})`;out.fillRect(0,0,W,H)}
 if(g>CFG.total-fo){out.fillStyle=`rgba(0,0,0,${(g-(CFG.total-fo))/fo})`;out.fillRect(0,0,W,H)}
 subtitle(sc,tl);out.restore();
 return OUT}

// ---------- studio portraits (used by katalog.py) ----------
function studio(o){G.KABUT=null;const t=o.t||0;eye=o.e;VP=mul(persp((o.fv||24)*Math.PI/180,W/H,.1,160),look(o.e,o.c));LIST=[];PX=[];UXS=[];V=0;
 const R=I();box(R,[0,-.3,0],[160,.6,160],o.floor||'#c9c2b5',0,0);LIST.forEach(d=>d.bg=1);
 for(const n of o.cast){const s0=LIST.length;
  if(n.veh&&BESAR[n.veh]){BESAR[n.veh].f(n.warna||WARNA_KENDARAAN[n.veh],0,n.warna2);moveItems(s0,mul(tr(n.x||0,0,n.z||0),ry(n.rot||0)));continue}
  const c=Object.assign({},cariCast(n.name)||resolveChar(n.name||'X',{}),n.over||{});if(n.wajah)c.wajah=Object.assign({},FACE_PRESET[n.wajah]||{});c.wajah=Object.assign({},c.wajah||{});c.wajah.girl=c.girl?1:0;c.x=0;c.walk=false;c.muddy=false;if(!n.payung)c.umb=null;
  const st={yaw:n.yaw??.3,roll:0,nod:0,happy:!!n.happy,blink:false,open:!!n.open,look:0};
  if(n.veh==='speda'){speda(n.warna||'#f0c030',t,n.keranjang?'keranjang':null);c.ride=bikeRide(t);c.umb=null}
  else if(n.veh&&KENDARAAN[n.veh]){scooter(KENDARAAN[n.veh],0,n.warna_kendaraan);c.ride=rideCfg(KENDARAAN[n.veh]);c.umb=null;if(n.helm)c.helm=n.helm}
  if(n.barang){c.item=n.barang;c.itemColor=n.warna_barang}
  person(c,t,st);moveItems(s0,mul(tr(n.x||0,0,n.z||0),ry(n.rot||0)))}
 shadowPass();out.save();out.clearRect(0,0,W,H);const gg=out.createLinearGradient(0,0,0,1920);gg.addColorStop(0,o.top||'#dfe6ee');gg.addColorStop(.55,o.mid||'#c7d2de');gg.addColorStop(1,o.bot||'#b2bfcc');out.fillStyle=gg;out.fillRect(0,0,W,H);
 flush(1);out.drawImage(gc,0,0,W,H);flush(0);out.drawImage(gc,0,0,W,H);out.restore();return OUT}
G.setup=setup;G.render=render;G.studio=studio;G.OR={CAST,PALET,AKSESORI,HAIR6,GIRL_H,BOY_H,FACE_PRESET,HOLD:Object.keys(HOLD)};

// Lokasi berpeta: "desa" (assets/peta.json) dan "kota" + tempat (assets/peta_kota.json). Bentuk objek ada di MESH; letak & tabrakannya ada di peta.json.
// Setiap objek menghadap +z. Tambah objek baru = satu entri MESH + satu entri "jenis" di peta.json.
const PT_='#fbf6ea',KY='#8a6242',KY2='#a67c50',KC_=m=>m?'#ffdf8a':'#8fc0d8';
const pitaT=(x,y,z,w,c1=PALET.bata,c2=PALET.krem)=>{kt(x,y,z,w,.3,.06,c1,.02,.008);const n=Math.max(2,Math.round(w/.42));for(let i=0;i<n;i++)kr(x-w/2+(i+.5)*w/n,y,z+.035,rz(.785),.14,.14,.03,c2,.005,0)};
const atapP=(y,w,d,c,h=.34,n=4)=>{for(let i=0;i<n;i++)kt(0,y+i*h,0,w*(1-i*.2),h,d*(1-i*.2),i%2?shade(c,1.1):c,.04,.012,.86);kt(0,y+n*h+.06,0,w*(1-n*.2)+.1,.14,.3,shade(c,.75),.04)};
const jdlD=(x,y,z,w,h,m)=>{kt(x,y,z,w+.24,h+.24,.1,PT_,.03,.009);kt(x,y,z+.04,w,h,.08,KC_(m),0,.004);kt(x,y,z+.09,.06,h,.03,PT_,0,0);kt(x,y,z+.09,w,.06,.03,PT_,0,0);kt(x,y-h/2-.2,z+.12,w+.3,.16,.24,KY2,.03,.007);for(let i=0;i<4;i++)kt(x-w/2+.15+i*(w-.3)/3,y-h/2-.05,z+.14,.16,.16,.16,[PALET.jambu,PALET.kunyit,PT_][i%3],.07,.005)};
const sayur=(f)=>()=>{kt(0,.12,0,1.1,.24,4.8,'#7a5438',.06);for(let i=0;i<7;i++)for(const q of[-.26,.26])f(q,-2.05+i*.68,i*2+(q>0?1:0))};
const mBuku_=(x0,y,z,w,s)=>{for(let i=0;i*.17<w-.1;i++)kt(x0+.1+i*.17,y+.2+.05*H1(i+s),z,.13,.4+.1*H1(i+s),.24,[PALET.bata,PALET.kunyit,PALET.toska,PALET.nila,PALET.jambu,PALET.daun][Math.abs(i*5+s)%6],.02,.004)};
const MESH={
 rumah_mc:m=>()=>{const D='#f3dfba',A=PALET.bata;kt(0,.12,.8,8.9,.24,7.8,'#b8a890',.03);kt(0,1.85,0,8.4,3.3,6,D,.04);kt(0,.55,3.02,8.4,.7,.06,PALET.toska,0,.006);pitaT(-2.75,1.02,3.05,2.8);pitaT(2.75,1.02,3.05,2.8);
  atapP(3.5,10,7.6,A);kt(2.6,5.4,-1,.7,1.7,.7,'#b0634a',.04);kt(2.6,6.3,-1,.9,.18,.9,PT_,.03);
  // teras beratap + tiang
  for(const x of[-3.8,-1.9,1.9,3.8]){kt(x,1.7,4.5,.24,3,.24,PT_,.05);kt(x,.5,4.5,.38,.6,.38,PALET.toska,.05)}kr(0,3.35,4,rx(.2),9,.16,2.6,shade(A,1.12),.04);pitaT(0,3.02,4.66,7.9,PALET.kunyit,PALET.bata);
  // pintu terbuka: ruang dalam terang, daun pintu terlipat ke samping
  kt(0,1.45,3.0,1.75,2.5,.12,PT_,.03);kt(0,1.4,3.05,1.45,2.35,.06,'#5a3f34',0,0);kt(0,.9,3.07,1.4,1.3,.03,'#e8b86a',0,0);kt(0,1.9,3.07,1.4,.7,.03,'#f7d999',0,0);kr(-1.05,1.4,3.45,ry(-1.25),1.1,2.35,.1,PALET.toska,.03);kr(-1.0,1.4,3.5,ry(-1.25),.12,.12,.2,PALET.kunyit,.04,.004);kt(0,.27,3.7,1.5,.05,.8,PALET.manggis,.02,.006);
  jdlD(-2.75,2,3.03,1.7,1.3,m);jdlD(2.75,2,3.03,1.7,1.3,m);kt(-2.9,.65,3.7,1.1,.12,.6,KY2,.03);for(const x of[-3.3,-2.5])kt(x,.42,3.7,.1,.4,.5,KY,.02);kt(-2.9,.95,3.42,1.1,.45,.08,KY2,.03);tabung(3.2,.24,3.8,.28,.2,.6,PALET.terakota);for(let k=0;k<6;k++)kr(3.2+Math.cos(k)*.2,1.15,3.8+Math.sin(k)*.2,rz(Math.cos(k)*.5),.12,.8,.3,'#5f9c4c',.05,.006)},
 gerbang:()=>()=>{for(const q of[-1,1]){kt(q*1.75,1.05,0,.42,2.1,.42,PT_,.05);kt(q*1.75,.3,0,.52,.6,.52,PALET.toska,.05)}kt(0,2.55,0,4.5,.2,.5,PALET.bata,.05);kt(0,2.75,0,3.6,.22,.4,shade(PALET.bata,1.12),.06,.012,.8);pitaT(0,2.24,.12,3.1,PALET.kunyit,PALET.bata)},
 pagar:()=>()=>{for(let i=0;i<4;i++){kt(-.64+i*.425,.46,0,.27,.86,.09,PT_,.03,.008);kr(-.64+i*.425,.9,0,rz(.785),.19,.19,.088,PT_,.02,.006)}for(const y of[.3,.68])kt(0,y,-.07,1.7,.1,.06,PALET.toska,.01,.006)},
 kotak_surat:()=>()=>{kt(0,.5,0,.12,1,.12,KY,.02);kt(0,1.15,0,.5,.42,.4,PALET.bata,.1);kt(0,1.2,.21,.3,.05,.02,PALET.arang,0,0);kt(.3,1.35,0,.05,.3,.12,PALET.kunyit,.01)},
 sumur:()=>()=>{for(let i=0;i<10;i++)kr(Math.cos(i*.628)*.72,.4,Math.sin(i*.628)*.72,ry(-i*.628),.24,.8,.46,i%2?'#a8a296':'#95907f',.06);tabung(0,.1,0,.6,.6,.45,'#4f86a0',0,14);for(const q of[-1,1])kt(q*.8,1.2,0,.13,2.2,.13,KY,.02);kr(-.45,2.45,0,rz(.5),1.2,.1,1.5,PALET.bata,.03);kr(.45,2.45,0,rz(-.5),1.2,.1,1.5,PALET.bata,.03);limb([-.8,1.8,0],[.8,1.8,0],.1,KY2);limb([.2,1.8,0],[.2,1.1,0],.03,PT_);tabung(.2,.85,0,.13,.17,.28,PALET.toska)},
 jemuran:()=>()=>{for(const q of[-1,1]){kt(q*1.4,.95,0,.1,1.9,.1,KY,.02);kt(q*1.4,1.85,0,.1,.08,.6,KY,.02)}limb([-1.4,1.85,0],[1.4,1.85,0],.03,PT_);[PALET.jambu,PALET.langit,PALET.kunyit,PT_].forEach((c,i)=>kt(-1+i*.66,1.42,0,.52,.8-.16*(i%2),.05,c,.02,.008))},
 warung:m=>()=>{const C=PALET.terakota;kt(0,.08,-1.4,6.6,.16,4.2,'#c9ab86',.02);kt(0,1.6,-3.2,6.2,3,.3,'#f0d9b0',.03);kt(-3,1.6,-1.7,.2,3,2.9,'#f0d9b0',.03);for(const x of[-3,3])kt(x,1.45,.9,.18,2.8,.18,KY,.03);kt(3,1.45,-3,.18,2.8,.18,KY,.03);
  for(let r=0;r<3;r++){kt(0,.9+r*.68,-2.86,5.6,.08,.42,KY2,.02,.007);for(let i=0;i<13;i++)kt(-2.55+i*.42,1.13+r*.68,-2.84,.26,.36+.08*H1(i+r*7),.26,[PALET.bata,PALET.kunyit,PALET.toska,PALET.nila,PALET.jambu,PT_][(i*5+r)%6],.06,.006)}
  kt(-.9,.55,0,3.8,1.02,.8,C,.05);pitaT(-.9,.62,.41,3.5,PT_,PALET.bata);kt(-.9,1.1,0,4,.12,1,KY2,.03);for(let i=0;i<4;i++){tabung(-2.4+i*.62,1.16,-.05,.2,.2,.38,['#cfe6ee','#f0d08a','#efb0a8','#c8dfb0'][i],.008,10);tabung(-2.4+i*.62,1.54,-.05,.22,.18,.1,PALET.bata,.006,10)}kt(.45,1.22,0,.8,.1,.55,PT_,.03);for(let i=0;i<5;i++)kt(.17+i*.14,1.32,(i%2-.5)*.2,.17,.14,.2,'#d99a48',.06,.006);
  for(let i=0;i<9;i++)kr(-3.2+i*.8,3.12,-.95,rx(.13),.8,.12,5,i%2?PT_:PALET.bata,.03,.01);for(let i=0;i<9;i++)kt(-3.2+i*.8,2.62,1.52,.76,.38,.08,i%2?PT_:PALET.bata,.08,.008);
  kt(0,3.75,.2,3.6,.95,.16,PALET.toska,.08);kt(0,3.75,.29,3.3,.7,.04,PT_,.04,.004);tabung(-1.1,3.56,.32,.22,.3,.34,PALET.bata,.008,10);for(let i=0;i<3;i++)kt(.45,3.95-i*.2,.33,1.5-i*.3,.09,.04,PALET.arang,.03,0);limb([-1.9,2.7,.9],[-1.9,2.3,.9],.03,PALET.arang);kt(-1.9,2.2,.9,.3,.26,.3,m?'#ffe9a0':PALET.kunyit,.1)},
 meja_makan:()=>()=>{kt(0,.78,0,1.8,.1,1,KY2,.04);for(const x of[-.7,.7])kt(x,.38,0,.12,.76,.7,KY,.03);kt(0,.84,0,.5,.03,1.02,PALET.bata,0,.005);tabung(-.4,.84,.1,.09,.12,.22,PT_,.007,10);tabung(.45,.84,-.1,.2,.26,.08,PALET.toska,.007,12);kt(.45,.95,-.1,.2,.1,.2,'#d99a48',.05,.005)},
 bangku:()=>mBangku,
 air_mancur:()=>()=>{tabung(0,0,0,1.75,1.65,.5,'#b9b2a4',.014,18);tabung(0,.42,0,1.45,1.45,.1,'#7fc4dc',.004,18);tabung(0,.4,0,.3,.22,.9,'#cfc8b8',.012,12);tabung(0,1.25,0,.35,.85,.22,'#b9b2a4',.012,16);tabung(0,1.42,0,.75,.75,.07,'#9ad6ea',.004,16);tabung(0,1.45,0,.1,.03,.85,'#d8f0f8',0,8);for(let i=0;i<8;i++){const a=i*.785;limb([Math.cos(a)*.78,1.45,Math.sin(a)*.78],[Math.cos(a)*1.05,.55,Math.sin(a)*1.05],.05,'#d8f0f8')}},
 ayunan:()=>()=>{for(const q of[-1,1]){limb([q*1.6,0,-.65],[q*1.45,2.5,0],.13,PALET.bata);limb([q*1.6,0,.65],[q*1.45,2.5,0],.13,PALET.bata)}limb([-1.6,2.5,0],[1.6,2.5,0],.14,PALET.kunyit);for(const x of[-.6,.6]){for(const q of[-.26,.26])limb([x+q,2.45,0],[x+q,.62,0],.03,PALET.arang);kt(x,.6,0,.7,.08,.34,PALET.toska,.03)}},
 petak_bunga:()=>()=>{kt(0,.12,0,2.6,.24,1.2,'#b0634a',.05);kt(0,.24,0,2.4,.06,1,'#6b4632',0,0);for(let i=0;i<14;i++){const x=-1.05+(i%7)*.35,z=i<7?-.25:.25,h=.42+.2*H1(i);limb([x,.24,z],[x,.2+h,z],.04,'#4f8a3e');kt(x,.24+h,z,.24,.18,.24,[PALET.jambu,PALET.kunyit,PT_,PALET.manggis][(i*3)%4],.08,.007);kt(x,.34+h,z,.09,.05,.09,'#f5c840',.02,0)}},
 kanvas:()=>()=>{limb([-.4,0,.2],[-.1,1.7,0],.07,KY);limb([.4,0,.2],[.1,1.7,0],.07,KY);limb([0,0,-.4],[0,1.6,0],.07,KY);kt(0,1.15,.12,1,.8,.06,PT_,.02);kt(0,1.0,.16,.9,.35,.02,PALET.daun,0,0);kt(.2,1.35,.16,.2,.2,.02,PALET.kunyit,.09,0);kt(0,.72,.16,1.1,.06,.14,KY2,.01)},
 perpustakaan:m=>()=>{kt(0,.15,.6,11.2,.3,6.6,'#b8a8ac',.03);kt(0,2.1,0,10.8,3.7,5.2,'#ead9dc',.04);for(const x of[-4.2,4.2])kt(x,2.1,2.62,1.6,3.3,.16,PALET.manggis,.04);for(const x of[-3,3]){kt(x,2.05,2.62,2,2.5,.1,PT_,.04);kt(x,2.05,2.66,1.75,2.25,.08,KC_(m),0,.004);for(let r=0;r<3;r++){kt(x,1.05+r*.78,2.72,1.75,.07,.08,KY2,0,.004);mBuku_(x-.87,1.05+r*.78,2.74,1.75,r+x)}}
  for(const x of[-2.2,2.2]){tabung(x,.3,3.3,.27,.22,3.1,PT_,.012,12);kt(x,.4,3.3,.62,.2,.62,PALET.manggis,.03)}kt(0,3.6,2.9,5.4,.35,1.5,PALET.manggis,.05);kt(0,4.05,2.9,4.6,.7,.4,PT_,.04,.012,.2);pitaT(0,3.6,3.67,5,PALET.kunyit,PALET.manggis);
  kt(0,1.5,2.64,1.9,2.6,.1,PT_,.04);kt(0,1.45,2.7,1.6,2.4,.05,'#6b4632',0,0);kt(0,1.45,2.72,1.5,2.2,.03,'#f3cf86',0,0);for(const q of[-1,1])kr(q*1.15,1.45,3.05,ry(q*1.3),.9,2.4,.08,PALET.toska,.03);
  kt(0,4.15,0,11.4,.35,5.8,PALET.manggis,.05);kt(0,4.5,-.2,9.6,.4,4.4,shade(PALET.manggis,1.2),.05,.012,.8);for(const q of[-1,1])kr(q*.62,5.1,2.4,rz(-q*.22),1.25,.95,.14,PT_,.05);for(const q of[-1,1])for(let i=0;i<3;i++)kr(q*.62,5.32-i*.2,2.49,rz(-q*.22),.85,.06,.03,PALET.manggis,0,0)},
 rak_luar:()=>()=>{kt(0,.7,0,2.2,1.4,.6,PALET.toska,.05);kt(0,.72,.06,2,1.2,.56,'#5a4636',0,0);for(let r=0;r<2;r++){kt(0,.2+r*.6,.1,2,.07,.55,KY2,0,.005);mBuku_(-1,.24+r*.6,.2,2,r*3)}kr(0,1.5,0,rx(.16),2.5,.1,.95,PALET.kunyit,.03)},
 bedeng:()=>sayur((x,z,i)=>{for(let k=0;k<5;k++){const a=k*1.26+i;kr(x+Math.cos(a)*.13,.34,z+Math.sin(a)*.13,rz(-Math.cos(a)*.5),.2,.2,.2,k%2?'#8fc05a':'#6fa24e',.08,.006)}kt(x,.4,z,.2,.2,.2,'#b9d97a',.09,.005)}),
 bedeng_tomat:()=>sayur((x,z,i)=>{limb([x,.2,z],[x,1.35,z],.05,KY2);for(let k=0;k<3;k++)kt(x+(k%2-.5)*.12,.5+k*.3,z,.36,.3,.36,k%2?'#5f9c4c':'#4f8a48',.12,.007);for(let k=0;k<3;k++)kt(x+[.17,-.17,.1][k],.5+k*.28,z+[.12,.1,-.16][k],.15,.15,.15,(i+k)%4?'#dc4a34':'#e8a43a',.07,.005)}),
 bedeng_jagung:()=>sayur((x,z,i)=>{const h=1.5+.3*H1(i);limb([x,.2,z],[x,h+.2,z],.07,'#7fae4e');for(let k=0;k<4;k++)kr(x+(k%2-.5)*.24,.5+k*.27,z,rz((k%2?-1:1)*.8),.09,.5,.12,k%2?'#8fc05a':'#6fa24e',.03,.005);kt(x+.09,.95,z+.08,.13,.32,.13,'#f0c23a',.05,.006);kt(x,h+.3,z,.1,.24,.1,'#d9b56a',.04,.004)}),
 gubuk:()=>()=>{kt(0,1.1,0,3,2.2,2.6,KY2,.03);for(let i=0;i<7;i++)kt(-1.3+i*.43,1.1,1.32,.05,2.1,.03,KY,0,0);kt(.3,.95,1.34,.95,1.8,.06,'#5a3f34',.02);for(const q of[-1,1])kr(q*.85,2.75,0,rz(-q*.6),2.2,.16,3.2,'#d9b56a',.05);limb([-1.75,0,1.2],[-1.6,1.7,1.35],.06,KY)},
 orang_sawah:()=>mOrang(0),
 keranjang:()=>()=>{tabung(0,0,0,.36,.45,.42,'#c99a58',.012,12);tabung(0,.36,0,.47,.47,.08,'#a67c50',.01,12);for(let i=0;i<6;i++)kt(Math.cos(i)*.2,.5+(i%2)*.08,Math.sin(i)*.2,.24,.22,.24,['#dc4a34','#f0c23a','#8fc05a'][i%3],.09,.006)},
 danau:()=>()=>{for(let i=0;i<22;i++){const a=i*.2856,x=Math.cos(a)*9,z=Math.sin(a)*6.7;if(z>5&&Math.abs(x)<1.7)continue;kr(x,.1,z,ry(-a),.9+.4*H1(i),.34,1.7,i%2?'#a8a296':'#c2b48c',.14)}
  for(let i=0;i<9;i++)kt(0,.17,6.75-i*.92,2.5,.1,.84,i%2?KY2:shade(KY2,.9),.02,.008);for(const z of[6,3.4,.8,-.7])for(const q of[-1.22,1.22])tabung(q,-.1,z,.13,.13,.85,KY,.01,8);
  for(const[x,z,s]of[[-5,2,1],[-6.2,-1.5,1.2],[4.6,-2.5,1.1],[6.4,1.6,.9],[-2.6,-4.4,1],[3,3,.8]]){tabung(x,.05,z,.55*s,.55*s,.05,'#5f9c4c',.008,12);tabung(x+.7*s,.05,z+.4,.36*s,.36*s,.05,'#7ab25a',.008,12);for(let k=0;k<5;k++)kt(x+Math.cos(k*1.257)*.13,.2,z+Math.sin(k*1.257)*.13,.16,.2,.16,PALET.jambu,.06,.006)}
  for(let i=0;i<26;i++){const a=2.2+i*.17+(i>10?.5:0),x=Math.cos(a)*8.1,z=Math.sin(a)*6;if(z>4.5)continue;for(let k=0;k<3;k++)bilah(x+k*.13,z+(k%2)*.1,1+H1(i+k)*.7,.05,(k-1)*.12,.05,k%2?'#6fa24e':'#8fb468');limb([x+.1,.9,z],[x+.1,1.35,z],.1,'#8a5a36')}},
 perahu:()=>()=>{kt(0,.3,0,1.3,.42,2.6,PALET.bata,.18,.014,1.15);kt(0,.46,0,1.05,.16,2.2,'#6b4632',.1,0);for(const z of[-.6,.5])kt(0,.52,z,1.2,.08,.34,KY2,.02);limb([-.9,.6,.3],[1.1,.75,-.4],.07,KY2);pitaT(.0,.33,1.36,.9,PALET.kunyit,PALET.bata)},
 gawang:()=>()=>{for(const q of[-1,1]){tabung(q*1.8,0,0,.09,.09,2.1,PT_,.01,8);limb([q*1.8,2.05,0],[q*1.8,.05,-.8],.06,PT_)}limb([-1.85,2.1,0],[1.85,2.1,0],.17,PT_);for(let i=0;i<9;i++)limb([-1.6+i*.4,2.05,0],[-1.6+i*.4,.05,-.8],.022,'#dfe6ea');for(let i=0;i<4;i++)limb([-1.8,1.7-i*.45,-.13-i*.18],[1.8,1.7-i*.45,-.13-i*.18],.022,'#dfe6ea')},
 tribun:()=>()=>{for(let r=0;r<3;r++){kt(0,.25+r*.42,.7-r*.7,8.6,.12,.62,[PALET.bata,PALET.kunyit,PALET.toska][r],.03);for(const x of[-4,0,4])kt(x,.12+r*.21,.7-r*.7,.14,.25+r*.42,.5,'#8d8f9a',.01)}},
 bengkel:m=>()=>{const D='#c8cdd2';kt(0,1.8,-2.7,8.2,3.6,.3,D,.03);for(const q of[-1,1]){kt(q*3.95,1.8,-.45,.3,3.6,4.8,D,.03);kt(q*3.9,1.8,2,.42,3.6,.36,PALET.nila,.04)}kt(0,3.85,-.2,9,.3,5.6,PALET.nila,.04);pitaT(0,3.42,2.05,7.6,PALET.kunyit,PALET.nila);kt(0,4.4,1.9,4.4,.95,.2,PALET.bata,.08);kt(0,4.4,2.01,4.1,.7,.04,PT_,.04,.004);for(const[x,y,w,h,a]of[[-1.1,4.4,.9,.16,.7],[-1.1,4.4,.9,.16,-.7]])kr(x,y,2.05,rz(a),w,h,.04,PALET.nila,.05,.004);for(let i=0;i<2;i++)kt(.7,4.52-i*.24,2.05,1.7-i*.4,.11,.04,PALET.arang,.03,0);
  kt(0,2,-2.5,5.6,1.7,.08,'#b98a58',.02);for(let i=0;i<8;i++){const x=-2.4+i*.68;kt(x,2.1,-2.43,.12,.75-.1*(i%3),.06,i%2?'#8d8f9a':PALET.bata,.03,.005);kt(x,2.5,-2.42,.26,.18,.07,i%2?'#6b6e78':PALET.kunyit,.05,.005)}kt(-1.7,.5,-2.15,3.2,1,.7,PALET.bata,.04);for(let i=0;i<3;i++)kt(-2.7+i*1,.5,-1.78,.85,.75,.04,shade(PALET.bata,1.15),.03,.005);kt(-1.7,1.04,-2.15,3.4,.1,.85,'#6b6e78',.02);kt(2.6,.35,-2.1,1.2,.7,.7,PALET.kunyit,.06);if(m)kt(0,3.55,0,2.4,.1,.2,'#fff2c0',.02,0)},
 motor_servis:()=>()=>{scooter('retro',0,{C:PALET.toska});kt(0,.05,0,.9,.1,1.9,PALET.bata,.03)},
 ban:()=>()=>{for(let i=0;i<3;i++){tabung(0,i*.24,0,.5,.5,.22,'#33323d',.012,16);tabung(0,i*.24+.215,0,.27,.27,.012,'#8d8f9a',0,12)}},
 balai:()=>()=>{const A=PALET.bata;kt(0,.06,0,8.2,.12,6,'#c98d66',.02);for(let i=0;i<8;i++)kt(-3.5+i,.125,0,.04,.01,5.8,'#a86f4c',0,0);for(const x of[-3.6,3.6])for(const z of[-2.4,2.4]){kt(x,1.7,z,.3,3.2,.3,KY,.04);kt(x,.35,z,.5,.6,.5,'#b8ab96',.05);for(const q of[-1,1])kr(x+q*.4,3,z,rz(q*.78),.12,.9,.12,KY2,.02)}
  kt(0,3.35,0,8,.28,5.6,KY,.03);pitaT(0,3.35,2.84,7.6,PALET.kunyit,PALET.manggis);kt(0,3.75,0,9.6,.55,7.2,A,.03,.014,.82);kt(0,4.25,0,7.4,.5,5.4,shade(A,1.1),.03,.014,.62);kt(0,5.1,0,4.3,1.3,3,A,.03,.014,.5);kt(0,5.85,0,2.4,.2,.5,shade(A,.7),.05);for(const q of[-1,1])kr(q*1.15,6.05,0,rz(-q*.5),.2,.55,.3,PALET.kunyit,.05)},
 gong:()=>()=>{for(const q of[-1,1])kt(q*.8,.85,0,.15,1.7,.3,PALET.manggis,.03);kt(0,1.72,0,2.1,.18,.32,PALET.manggis,.05);kr(0,.95,0,rx(1.5708),1.1,.12,1.1,PALET.kunyit,.05,.012);kt(0,.95,.1,.3,.3,.14,shade(PALET.kunyit,1.15),.1,.008)},
 ruang:m=>()=>{for(const x of[-2.6]){jdlD(x,2.55,-3.48,2.2,1.5,m);for(const q of[-1,1])kt(x+q*1.35,2.5,-3.33,.5,2,.12,PALET.jambu,.08)}
  for(const[x,y,w,h,c]of[[1.2,3.1,.9,.7,PALET.langit],[3.6,3.1,.75,.95,PALET.terakota],[.1,2.8,.5,.65,PALET.daun]]){kt(x,y,-3.46,w,h,.07,KY,.02);kt(x,y,-3.41,w-.14,h-.14,.03,c,0,0)}kt(-2.6,.03,-1,4,.05,2.6,PALET.manggis,.02,.006);kt(-2.6,.045,-1,3.4,.05,2,PALET.krem,.02,0);for(let i=0;i<5;i++)kr(-4+i*.7,.06,-1,ry(.785),.35,.04,.35,PALET.bata,0,0)},
 sofa:()=>()=>{kt(0,.32,0,2.9,.42,1.1,PALET.nila,.12);kt(0,.8,-.42,2.9,.8,.32,PALET.nila,.12);for(const q of[-1,1])kt(q*1.4,.58,0,.3,.6,1.1,shade(PALET.nila,.85),.1);for(const q of[-1,1])kr(q*.95,.75,-.12,rz(q*.2),.5,.45,.2,PALET.kunyit,.08)},
 meja_tamu:()=>()=>{kt(0,.42,0,1.5,.1,.75,KY2,.04);for(const x of[-.6,.6])kt(x,.2,0,.1,.4,.6,KY,.02);tabung(0,.47,0,.1,.14,.24,PALET.toska,.008,10);for(let k=0;k<4;k++)kt(Math.cos(k*1.6)*.12,.85,Math.sin(k*1.6)*.12,.18,.18,.18,[PALET.jambu,PALET.kunyit][k%2],.07,.006)},
 tv:()=>()=>{kt(0,.35,0,1.8,.7,.6,KY2,.04);for(const q of[-1,1])kt(q*.45,.35,.31,.8,.5,.03,KY,.02,.005);kt(0,1.2,0,1.3,.95,.4,PALET.bata,.1);kt(-.12,1.2,.21,.85,.68,.03,'#7fc4dc',.06,.005);for(let i=0;i<2;i++)kt(.47,1.35-i*.25,.22,.13,.13,.04,PALET.kunyit,.05,0);limb([0,1.65,0],[-.35,2.15,0],.03,PALET.arang);limb([0,1.65,0],[.35,2.15,0],.03,PALET.arang)},
 lemari:()=>()=>{kt(0,.95,0,1.7,1.9,.6,KY2,.04);kt(0,1,.08,1.5,1.7,.5,'#5a4636',0,0);for(let r=0;r<3;r++){kt(0,.2+r*.55,.1,1.5,.06,.5,KY2,0,.005);if(r!==1)mBuku_(-.75,.24+r*.55,.2,1.5,r*4)}for(let i=0;i<3;i++)tabung(-.45+i*.45,.78,.2,.1,.15,.3,[PALET.toska,PALET.kunyit,PALET.jambu][i],.007,10)},
 pohon:()=>mPohon(0),kelapa:()=>mKelapa(0),pisang:()=>mPisang(0),semak:()=>mSemak(1),
 lampu:m=>()=>{tabung(0,0,0,.2,.15,.35,PALET.arang,.01,8);kt(0,1.7,0,.12,3.2,.12,PALET.arang,.03);kt(0,3.4,0,.5,.55,.5,m?'#ffe9a0':'#f4ecd0',.12);kt(0,3.75,0,.7,.14,.7,PALET.toska,.05)},
 tiang:()=>mListrik(0),sampah:()=>mSampah,pot:()=>()=>{pot3(0,0,0,1.25);kt(0,.75,0,.6,.6,.6,'#5f9c4c',.2);for(let k=0;k<4;k++)kt(Math.cos(k*1.57)*.22,.98,Math.sin(k*1.57)*.22,.16,.14,.16,[PALET.jambu,PALET.kunyit][k%2],.06,.005)},
 // ----- kota -----
 minimarket:m=>()=>{const C=PALET.nila,W='#eef2f4';kt(0,.05,-2.5,9,.1,5,'#dfe4e6',0);kt(0,1.8,-5,9,3.6,.3,W,.02);for(const q of[-1,1]){kt(q*4.4,1.8,-2.5,.3,3.6,5,W,.02);kt(q*4.4,1.75,.02,.42,3.5,.3,C,.04)}kt(0,3.75,-2.4,9.6,.3,5.6,shade(C,.85),.03);
  kt(0,3.35,.12,9.3,.9,.3,PT_,.04);kt(0,3.62,.29,9.3,.22,.04,PALET.bata,0,.004);kt(0,3.1,.29,9.3,.22,.04,C,0,.004);for(let i=0;i<14;i++)kr(-4.2+i*.646,3.36,.29,rz(.785),.15,.15,.03,PALET.kunyit,0,0);
  kt(0,4.55,.1,3.6,1,.22,C,.1);kt(0,4.55,.22,3.3,.76,.04,PT_,.05,.004);kt(-1,4.5,.27,.6,.36,.05,PALET.bata,.05,.005);for(const q of[-1,1])kt(-1+q*.2,4.25,.27,.12,.12,.05,PALET.arang,.05,0);kr(-1.42,4.72,.27,rz(.5),.3,.06,.05,PALET.bata,0,0);for(let i=0;i<2;i++)kt(.55,4.66-i*.24,.27,1.5-i*.4,.1,.04,PALET.arang,.03,0);
  for(let i=0;i<5;i++){const x=-3.2+i*1.6;kt(x,1.4,-4.6,1.5,2.7,.5,'#b9c6cc',.04);kt(x,1.45,-4.34,1.3,2.4,.04,m?'#e2f6ff':'#cfeaf4',0,.004);for(let r=0;r<4;r++)for(let k=0;k<4;k++)kt(x-.45+k*.3,.5+r*.58,-4.3,.18,.38,.06,[PALET.bata,PALET.kunyit,PALET.toska,PALET.langit,PALET.jambu,PALET.daun][(i+r*2+k)%6],.04,.004)}
  for(const x of[.6,3]){kt(x,.8,-2.9,.3,1.6,2.2,PT_,.02);for(let r=0;r<3;r++){kt(x,.25+r*.5,-2.9,.76,.06,2.2,'#aab4ba',0,.004);for(const q of[-1,1])for(let k=0;k<7;k++)kt(x+q*.25,.42+r*.5,-3.8+k*.3,.2,.28,.22,[PALET.kunyit,PALET.jambu,PALET.daun,PALET.nila,PALET.bata][(k+r*2+(q>0?1:0))%5],.03,.004)}for(let k=0;k<3;k++)kt(x,.42,-1.76,.6-k*.15,.3,.06,PALET.kunyit,0,0)}
  kt(-2.6,.52,-1.2,2.6,1.04,.8,C,.05);pitaT(-2.6,.6,-.79,2.3,PALET.kunyit,PALET.bata);kt(-2.6,1.08,-1.2,2.7,.1,.9,PT_,.03);kt(-3.2,1.3,-1.25,.5,.34,.4,PALET.arang,.05);kr(-3.2,1.62,-1.2,rx(-.3),.55,.4,.06,PALET.arang,.03);for(let i=0;i<4;i++)kt(-2.1+i*.2,1.24,-1,.14,.22,.16,[PALET.jambu,PALET.kunyit,PALET.toska][i%3],.03,.004);for(let i=0;i<3;i++)kt(-2.8+i*2.8,3.55,-2.4,1.4,.06,.3,m?'#fffbe0':'#f6fafa',0,0)},
 kafe:m=>()=>{const K1=PALET.kopi,D='#ead5b7';kt(0,.05,-2,8,.1,4,KY2,0);kt(0,1.8,-4,8,3.6,.3,D,.02);for(const q of[-1,1])kt(q*3.9,1.8,-2,.3,3.6,4,D,.02);for(let i=0;i<16;i++)kt(-3.75+i*.5,3.35,.1,.44,1,.2,i%2?K1:shade(K1,1.18),.02,.006);kt(0,3.95,-2,8.6,.25,4.8,shade(K1,.8),.03);
  for(let i=0;i<10;i++)kr(-3.6+i*.8,2.72,.65,rx(.35),.78,.09,1.4,i%2?PT_:PALET.toska,.02,.008);kt(0,4.75,.1,1.7,1.4,.2,PT_,.3);kt(-.1,4.65,.22,.7,.6,.06,K1,.12);kt(.35,4.7,.22,.26,.3,.06,K1,.1);kt(.33,4.7,.25,.12,.16,.05,PT_,.05,0);for(let i=0;i<3;i++)kt(-.32+i*.22,5.12,.22,.07,.24,.05,PALET.terakota,.03,0);
  kt(-1.4,.55,-.4,4.2,1.1,.8,PALET.terakota,.05);pitaT(-1.4,.6,.01,3.9,PALET.krem,PALET.toska);kt(-1.4,1.13,-.4,4.4,.1,1,K1,.03);kt(-.1,1.4,-.5,.8,.5,.5,'#aeb6bc',.06);kt(-.1,1.7,-.5,.6,.12,.4,PALET.bata,.03);for(let i=0;i<4;i++)tabung(-3.1+i*.3,1.18,-.4,.08,.11,.2,i%2?PT_:PALET.toska,.006,9);kt(-1.7,1.36,-.4,.9,.36,.5,'#d8eef4',.05);for(let i=0;i<3;i++)kt(-1.95+i*.25,1.26,-.35,.18,.14,.2,[PALET.jambu,K1,PALET.kunyit][i],.05,.004);
  kt(-1.4,.5,-3.6,4.6,1,.5,K1,.03);for(let r=0;r<2;r++){kt(-1.4,1.6+r*.7,-3.7,4.4,.08,.4,KY,.02);for(let i=0;i<11;i++)tabung(-3.4+i*.4,1.64+r*.7,-3.7,.1,.13,.26+.12*H1(i+r*5),[PT_,PALET.toska,PALET.kunyit,PALET.bata][(i+r)%4],.006,8)}kt(2.5,2.2,-3.82,1.7,1.5,.06,PALET.arang,.02);for(let i=0;i<5;i++)kt(2.35,2.7-i*.24,-3.77,1.1-(i%3)*.25,.05,.02,PT_,0,0);for(const x of[-2.8,-1.2,.4,2.4]){limb([x,3.8,-1.4],[x,2.9,-1.4],.03,PALET.arang);kt(x,2.75,-1.4,.34,.3,.34,m?'#ffe39a':PALET.kunyit,.12)}},
 meja_kafe:()=>()=>{tabung(0,0,0,.32,.28,.07,PALET.arang,.01,12);kt(0,.4,0,.1,.75,.1,PALET.arang,.02);tabung(0,.76,0,.62,.62,.08,KY2,.01,16);tabung(.25,.84,.1,.09,.12,.18,PT_,.006,9);kt(0,1.9,0,.07,2.1,.07,KY,.02);for(let i=0;i<4;i++)kt(0,2.62+i*.12,0,2.3-i*.55,.13,2.3-i*.55,i%2?PT_:PALET.toska,.05,.01,.82)},
 kursi_kafe:()=>()=>{kt(0,.48,0,.6,.08,.58,PALET.terakota,.05);kt(0,.88,-.27,.58,.6,.08,PALET.terakota,.05);for(const x of[-.24,.24])for(const z of[-.22,.22])kt(x,.22,z,.06,.46,.06,PALET.arang,0,.005)},
 papan_menu:()=>()=>{for(const q of[-1,1])kr(0,.62,q*.17,rx(-q*.24),.75,1.25,.07,KY2,.03);kr(0,.65,.215,rx(-.24),.6,1,.04,PALET.arang,0,0);for(let i=0;i<4;i++)kr(0,.95-i*.2,.17+i*.05,rx(-.24),.42-(i%2)*.14,.05,.02,i?PT_:PALET.kunyit,0,0)},
 sekolah:m=>()=>{const D='#f4e6c8',C=PALET.bata;kt(0,.15,.3,15.4,.3,6,'#b8ab96',.03);kt(0,3.2,0,15,6.1,5,D,.03);kt(0,3.25,2.54,15.1,.4,.12,C,.02);kt(0,.7,2.53,15,.8,.08,C,0,.006);for(const y of[2.05,4.75])for(const x of[-6.2,-4.4,-2.6,2.6,4.4,6.2])jdlD(x,y,2.55,1.15,1.25,m);
  kt(0,3.2,2.6,3.6,6.2,.5,shade(D,.94),.04);kt(0,6.9,2.5,4,1.5,.7,C,.05);tabung(0,0,0,.01,.01,.01,C,0,4);kr(0,6.95,2.88,rx(1.5708),1.05,.08,1.05,PT_,.4,.01);kt(0,7.12,2.95,.07,.4,.03,PALET.arang,0,0);kt(.13,6.95,2.95,.3,.07,.03,PALET.arang,0,0);pitaT(0,5.6,2.87,3.4,PALET.kunyit,PALET.bata);jdlD(0,4.6,2.88,1.8,1.1,m);
  for(const q of[-1,1])kt(q*1.9,1.55,3.4,.36,2.8,.36,PT_,.04);kt(0,3.05,3.3,4.6,.3,1.8,C,.04);for(const q of[-1,1])kt(q*.62,1.45,2.9,1.15,2.4,.08,PALET.toska,.03);for(const q of[-1,1]){kt(q*.62,1.95,2.96,.7,.8,.04,KC_(m),.02,.004);kt(q*.14,1.35,2.97,.07,.4,.06,PALET.kunyit,.02,0)}
  for(const q of[-1,1]){kt(q*4.8,6.5,0,5.9,.4,5.6,C,.03);kt(q*4.8,6.95,0,5.4,.5,4.6,shade(C,1.12),.03,.012,.74)}},
 tiang_bendera:()=>()=>{kt(0,.12,0,1.1,.24,1.1,'#b8ab96',.04);kt(0,.32,0,.7,.18,.7,PT_,.04);tabung(0,.3,0,.06,.04,5.6,'#c9ced4',.008,8);kt(0,5.95,0,.16,.16,.16,PALET.kunyit,.07);for(let i=0;i<4;i++){kr(.22+i*.36,5.5,.05*Math.sin(i*1.7),ry(.25*Math.cos(i*1.7)),.4,.42,.04,'#d02c34',0,.005);kr(.22+i*.36,5.08,.05*Math.sin(i*1.7),ry(.25*Math.cos(i*1.7)),.4,.42,.04,'#fbfbf8',0,.005)}},
 gerbang_sekolah:()=>()=>{for(const q of[-1,1]){kt(q*1.85,1.15,0,.5,2.3,.5,PT_,.04);kt(q*1.85,2.36,0,.64,.16,.64,PALET.bata,.04);kt(q*1.85,.3,0,.56,.6,.56,PALET.bata,.04)}kt(0,2.75,0,4.3,.55,.2,PALET.nila,.06);for(let i=0;i<3;i++)kt(-.9+i*.9,2.75,.11,.6,.1,.03,PT_,.02,0)},
 pagar_besi:()=>()=>{kt(0,.18,0,1.7,.36,.24,'#c0664a',.03);for(let i=0;i<6;i++){kt(-.7+i*.28,.78,0,.05,.95,.05,PALET.nila,0,.005);kr(-.7+i*.28,1.28,0,rz(.785),.1,.1,.05,PALET.kunyit,0,0)}for(const y of[.5,1.1])kt(0,y,0,1.7,.06,.07,PALET.nila,0,.005)},
 jam_kota:()=>()=>{kt(0,.2,0,1.6,.4,1.6,'#a8a296',.05);kt(0,.55,0,1.1,.4,1.1,PALET.toska,.05);kt(0,2.1,0,.42,2.8,.42,PALET.toska,.05);kt(0,3.9,0,1.05,1.05,1.05,PT_,.1);for(const r of[0,1.5708,3.1416,-1.5708]){const M=[Math.sin(r)*.54,Math.cos(r)*.54];kr(M[0],3.9,M[1],ry(r),.8,.8,.04,PALET.krem,.02,.005);kr(M[0]*1.06,4.02,M[1]*1.06,ry(r),.06,.3,.03,PALET.arang,0,0);kr(M[0]*1.06,3.9,M[1]*1.06,ry(r),.3,.06,.03,PALET.arang,0,0)}kt(0,4.58,0,1.3,.34,1.3,PALET.bata,.04,.012,.5);kt(0,4.85,0,.16,.3,.16,PALET.kunyit,.06)},
 perosotan:()=>()=>{for(const x of[-.55,.55])for(const z of[-1.8,-.8])kt(x,1.2,z,.13,2.4,.13,PALET.nila,.02);kt(0,1.55,-1.3,1.25,.12,1.15,PALET.kunyit,.03);for(let i=0;i<4;i++)kt(0,.3+i*.35,-1.95,.9,.09,.12,PALET.bata,.02);kr(0,.85,.55,rx(.52),1,.1,2.9,PALET.bata,.03);for(const q of[-1,1])kr(q*.52,.98,.55,rx(.52),.1,.28,2.9,PALET.kunyit,.03);for(const q of[-1,1])kr(q*.4,2.6,-1.3,rz(-q*.6),1.1,.12,1.4,PALET.toska,.03)},
 jungkat:()=>()=>{kt(0,.3,0,.4,.6,.5,PALET.toska,.08);kr(0,.66,0,rz(.16),3.5,.12,.36,PALET.kunyit,.04);for(const q of[-1,1]){kt(q*1.15,.86+q*.18,0,.07,.4,.4,PALET.arang,.02);kr(q*1.55,.74+q*.25,0,rz(.16),.42,.1,.44,PALET.bata,.04)}},
 gerobak_es:()=>()=>{kt(0,.8,0,1.9,.85,.9,PALET.jambu,.08);pitaT(0,.8,.46,1.7,PT_,PALET.toska);kt(0,1.26,0,2,.08,1,PT_,.03);for(const q of[-1,1]){kr(q*.62,.32,.42,rx(1.5708),.62,.12,.62,PALET.arang,.28,.01);kt(q*.9,1.9,0,.07,1.3,.07,PT_,.02)}for(let i=0;i<5;i++)kt(-.88+i*.44,2.6,0,.44,.16,1.3,i%2?PT_:PALET.toska,.04,.008);for(let i=0;i<3;i++){tabung(-.5+i*.4,1.3,.05,.05,.15,.28,'#d9a45c',.006,9);kt(-.5+i*.4,1.68,.05,.3,.28,.3,[PALET.jambu,PT_,PALET.toska][i],.13,.007)}},
 halte:m=>()=>{const C=PALET.toska;kt(0,.1,-.05,6,.12,1.5,'#b5b0a4',.03);for(const q of[-1,1]){kt(q*2.75,1.4,-.55,.14,2.7,.14,PALET.arang,.02);kt(q*2.75,1.4,.35,.14,2.7,.14,PALET.arang,.02);kt(q*2.75,1.35,-.1,.05,1.7,.8,'#a8d4e2',0,.005)}for(let i=0;i<3;i++)kt(-1.8+i*1.8,1.5,-.6,1.65,1.8,.05,i===2?PALET.kunyit:'#a8d4e2',.02,.007);kt(1.8,1.5,-.56,1.3,1.4,.03,PT_,0,0);for(let i=0;i<4;i++)kt(1.8,1.95-i*.27,-.53,1-(i%2)*.3,.08,.02,[PALET.bata,PALET.nila,PALET.daun,PALET.arang][i],0,0);
  kt(0,2.85,.05,6.3,.2,1.9,C,.05);pitaT(0,2.84,1.02,6,PALET.kunyit,PALET.bata);kt(-.9,.5,-.1,2.6,.1,.5,KY2,.03);for(const q of[-1,1])kt(-.9+q*1.05,.28,-.1,.1,.4,.4,PALET.arang,.02);if(m)kt(0,2.72,.05,3,.05,.2,'#fff2c0',0,0)},
 rambu_bus:()=>()=>{tabung(0,0,0,.18,.18,.1,PALET.arang,.008,10);kt(0,1.4,0,.09,2.8,.09,'#c9ced4',.02);kt(0,2.75,0,.95,.95,.1,PALET.nila,.12);kt(0,2.82,.06,.6,.42,.03,PT_,.06,0);kt(0,2.88,.08,.48,.18,.02,PALET.langit,.02,0);for(const q of[-1,1])kt(q*.18,2.58,.07,.14,.14,.03,PT_,.06,0)},
 lampu_kota:m=>mLampu(m),bak_pohon:()=>mBakPohon(0)};
// Tanah kota berpeta: bahan sama dengan lokasi kota biasa (aspal, trotoar, lajur sepeda, zebra cross).
function tanahKota(R,ex,hu,K){box(R,[0,-.32,0],[320,.6,320],hu?'#6f8a5a':'#86a866',0,0);box(R,[0,-.29,0],[8.4,.6,190],hu?'#3e434c':'#4a4d55',0,0);
 for(const q of[-1,1]){box(R,[q*5.6,-.13,0],[2.4,.3,190],'#c4beb0',0,0);box(R,[q*4.3,-.1,0],[.2,.3,190],'#d8d2c4',0,0);box(R,[q*3.05,.006,0],[1.1,.02,190],hu?'#74483f':'#96584a',0,0);box(R,[q*3.7,.012,0],[.12,.02,190],'#ece8dc',0,0);for(let i=-6;i<7;i++)if(Math.abs(i*12-ex[1])<75)pasang('trt',mTrotoar,q*5.6,i*12,{rot:q>0?0:Math.PI,y:-.19,rendah:1})}
 for(let i=-32;i<33;i++){const z=i*2.5;if(Math.abs(z-ex[1])<75&&!K.zebra.some(k=>Math.abs(k-z)<2.4))box(R,[0,.014,z],[.2,.02,1.1],'#ece8dc',0,0)}for(const z of K.zebra)pasang('mrk',mMarka,0,z,{bebas:1})}
const VAR={pohon:mPohon,kelapa:mKelapa,semak:mSemak,pisang:mPisang},GOYANG={pohon:.25,kelapa:.35,pisang:.5,semak:.3},MAL_=new Set(['rumah_mc','warung','perpustakaan','bengkel','ruang','lampu','minimarket','kafe','sekolah','halte','lampu_kota']);
const BANGUNAN={rumah_warga:['rmh',mRumah,6],toko:['tko',mToko,3],gedung:['gdg',mGedung,4]};

// Pusat & arah hadap adegan: dunia digeser/diputar supaya panggung selalu di 0,0 menghadap kamera "depan".
function pandangDesa(sc,tl){const w=sc._hadap||0;let p=sc._pusat;const ak=(sc.aktor||[]);
 const pos=a=>{if(a._jejak){const k=Math.max(0,Math.min(a._jejak.length-1.001,tl/.1)),i=Math.floor(k),f=k-i,A=a._jejak[i],B=a._jejak[Math.min(i+1,a._jejak.length-1)];let d=B[2]-A[2];d=Math.atan2(Math.sin(d),Math.cos(d));return[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f,A[2]+d*f]}return a._p||[0,0,0]};
 const P=ak.map(pos);if(!p){let x=0,z=0,n=0;ak.forEach((a,i)=>{if(a._jejak){x+=P[i][0];z+=P[i][1];n++}});p=n?[x/n,z/n]:[0,0]}
 const V_=mul(ry(-w),tr(-p[0],0,-p[1])),L=(x,z)=>[V_[0]*x+V_[8]*z+V_[12],V_[2]*x+V_[10]*z+V_[14]];
 const jadi=(a,q)=>{const[x,z]=L(q[0],q[1]);return Object.assign({},a,{x,z,arah:q[2]-w})};
 const ber=ak.some(a=>a._jejak),aktor=ak.map((a,i)=>{const o=jadi(a,P[i]);if(a._jejak&&tl>=a._henti)o.aksi='diam';if(ber&&a._jejak)o._fk=1;return o});
 const warga=(sc._warga||[]).filter(k=>Math.hypot(k.x-p[0],k.z-p[1])<34).map(k=>jadi(Object.assign({emosi:'senang'},k),[k.x,k.z,k.arah]));
 return{V:V_,pusat:p,sc:Object.assign({},sc,{aktor}),warga}}
function desa(t,sc,pd){const s0=LIST.length,R=I(),K=CFG._peta[sc.lokasi],hu=sc.cuaca==='hujan',mal=sc.waktu==='malam',ex=pd.pusat;const T0=K.tempat[sc.tempat||'rumah_mc'],dalam=T0&&T0.dalam;
 const dt=(x,y,z,w,d,c)=>box(R,[x,y,z],[w,.04,d],c,0,0),W_=K.jalan.setengah_lebar;
 if(dalam){box(R,[ex[0],-.1,0],[60,.2,60],'#8a6a50',0,0);for(let i=0;i<14;i++)box(R,[ex[0]-6.5+i,.0,0],[.96,.03,16],i%2?'#c79a68':'#bd8f5e',0,0);
  // dinding hanya di sisi yang tidak menghalangi kamera
  const dd=(x,z,a,l)=>{const M=mul(tr(ex[0]+x,0,ex[1]+z),ry(a)),n=LIST.length;box(M,[0,3.5,-.1],[l,7,.2],sc.dinding||'#f3e2c2',0,0);box(M,[0,.55,.03],[l,1.1,.06],sc.dinding_bawah||PALET.toska,0,0);box(M,[0,1.22,.04],[l,.3,.06],PALET.kunyit,.02,.008);for(let i=0;i<l/.45;i++)box(mul(M,mul(tr(-l/2+.22+i*.45,1.22,.075),rz(.785))),[0,0,0],[.14,.14,.03],PALET.bata,0,0);for(let i=n;i<LIST.length;i++)LIST[i].bebas=1};
  if(eye[2]>-3)dd(0,-3.5,0,9.8);if(eye[0]>-4.4)dd(-4.9,3,1.5708,13);if(eye[0]<4.4)dd(4.9,3,-1.5708,13);if(eye[2]<8.8)dd(0,9.4,3.1416,9.8)}
 else if(sc.lokasi==='kota')tanahKota(R,ex,hu,K);
 else{box(R,[0,-.32,0],[320,.6,320],hu?'#6f8a55':'#86ab5e',0,0);
  for(let i=0;i<90;i++){const x=ex[0]+(H1(i)-.5)*70,z=ex[1]+(H1(i+300)-.5)*70,gx=Math.round(x/4)*4+H1(Math.round(x/4)*7)*2,gz=Math.round(z/4)*4;dt(gx,-.036,gz,1.6,.8,i%2?'#93b86a':'#7a9f55')}
  dt(0,-.01,0,W_*2,190,hu?'#5b5a5c':'#77747a');for(const q of[-1,1]){box(R,[q*(W_+.14),.02,0],[.28,.16,190],'#d8ccb0',0,0)}for(let i=-30;i<31;i++)if(Math.abs(i*3-ex[1])<60)dt(0,.0,i*3,.16,1.4,'#f0e6cc');
  for(const[a,b,c,d]of K.setapak)dt((a+c)/2,.0,(b+d)/2,Math.abs(a-c)||2.4,Math.abs(b-d)||2.4,hu?'#a08660':'#d8bf8e');
  // zebra di depan setiap jalan masuk
  for(const z of[-33,-22,-11,0,11,22,33])for(let i=0;i<6;i++)dt(-2.6+i*1.04,.004,z,.5,2,'#f0e6cc')}
 for(const[n,T]of Object.entries(K.tempat)){if(!!T.dalam!==!!dalam||Math.hypot(T.pos[0]-ex[0],T.pos[1]-ex[1])>75)continue;const M=mul(tr(T.pos[0],0,T.pos[1]),ry(T.hadap));T.lantai.forEach(([x,z,hx,hz],i)=>{box(M,[x,.012+i*.002,z],[hx*2+.3,.03,hz*2+.3],shade(T.warna_lantai,.86),0,0);box(M,[x,.02+i*.002,z],[hx*2,.03,hz*2],T.warna_lantai,0,0)});
  if(n==='rumah_mc'){for(let i=0;i<8;i++)box(M,[(i%2-.5)*.7,.045,5.4-i*1.15],[.9,.03,.7],'#b8a888',.1,0)}
  if(n==='lapangan'){box(M,[0,.0,-4.5],[18.6,.03,13.4],hu?'#5f8a48':'#6fa24e',0,0);for(let i=0;i<4;i++)box(M,[-6.9+i*4.6,.006,-4.5],[2.3,.03,13.2],'#7bb058',0,0);const g=(x,z,w,d)=>box(M,[x,.014,z],[w,.03,d],'#f4f0e0',0,0);for(const q of[-1,1]){g(0,-4.5+q*6.4,17.6,.12);g(q*8.8,-4.5,.12,12.8);g(q*6.4,-4.5,.12,6);g(q*7.6,-4.5+3,2.4,.12);g(q*7.6,-4.5-3,2.4,.12)}g(0,-4.5,.12,12.8);for(let i=0;i<20;i++)box(M,[Math.cos(i*.314)*1.8,.016,-4.5+Math.sin(i*.314)*1.8],[.3,.03,.3],'#f4f0e0',.1,0)}
  if(n==='danau'){const N=mul(M,tr(0,0,-9.4));draw(putar(1,1,.05,28),mul(N,[9,0,0,0,0,1,0,0,0,0,6.8,0,0,0,0,1]),hu?'#6f95a8':'#5fb0d0',0);draw(putar(1,1,.055,28),mul(N,[7.4,0,0,0,0,1,0,0,0,0,5.3,0,0,0,0,1]),hu?'#618a9e':'#4a9cc2',0);for(let i=0;i<14;i++){const a=i*2.4,r=.25+.6*H1(i);box(N,[Math.cos(a)*r*7.6+.25*Math.sin(t*.8+i),.062,Math.sin(a)*r*5.4],[.8+H1(i)*.8,.01,.07],'#d4eef6',0,0)}}}
 K.obj.forEach((o,i)=>{const[j,x,z,r,s,m]=o;if(dalam?m!=='dalam_rumah':m==='dalam_rumah')return;if(Math.hypot(x-ex[0],z-ex[1])>78)return;
  if(m==='luar'&&['semak','pisang'].includes(j)&&DNS<.5&&i%2)return;const v=i%4,W=VAR[j],opt={rot:r,s:s===1?undefined:s};if(GOYANG[j])opt.goyang=.03*GOYANG[j]*Math.sin(t*1.6+i)*(hu?2:1);
  const B=BANGUNAN[j];if(B){const n=i%B[2];pasang(B[0]+n+(mal?'m':''),B[1](n,mal),x,z,opt);return}
  if(j==='danau'||j==='pagar_besi'||j==='bedeng'||j==='petak_bunga')opt.rendah=1;if(j==='danau'||j==='ruang'&&eye[2]>-3)opt.bebas=1;else if(j==='ruang')return;
  if(sc._pusat&&eye[2]>2&&m===(sc.tempat||'rumah_mc')&&['warung','balai','bengkel','gong','minimarket','kafe','halte','gerobak_es'].includes(j))opt.bebas=1;
  pasang('D'+j+(W?v:'')+(mal&&MAL_.has(j)?'m':''),W?W(v):MESH[j](mal),x,z,opt);if(mal&&j==='lampu')CAHAYA.push([x,3.4,z]);if(mal&&j==='lampu_kota')CAHAYA.push([x+1.3*Math.cos(r),5,z])});
 moveItems(s0,pd.V);for(let i=s0;i<LIST.length;i++){const d=LIST[i];if(d.mesh&&d.mesh.top>.3&&Math.hypot(d.M[12],d.M[14])<d.mesh.rx+9)d.sekat=1}
 CAHAYA=CAHAYA.map(p=>[0,1,2].map(j=>pd.V[j]*p[0]+pd.V[4+j]*p[1]+pd.V[8+j]*p[2]+pd.V[12+j]))}

return {setup:G.setup,render:G.render,gl};
}
