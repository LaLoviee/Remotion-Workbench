#!/usr/bin/env python3
"""Mensintesis backsound + sound effect bawaan (orisinal, bebas hak cipta). Butuh numpy, scipy, ffmpeg.
Pakai: python3 scripts/build-audio-library.py"""
import numpy as np,subprocess,pathlib,wave,json
from scipy.signal import butter,lfilter
SR=44100;ROOT=pathlib.Path(__file__).resolve().parent.parent/'public/audio';r=np.random.default_rng(11)
T=lambda d:np.arange(int(d*SR))/SR
def bp(x,lo,hi):b,a=butter(2,[lo/(SR/2),hi/(SR/2)],'band');return lfilter(b,a,x)
def lp(x,f):b,a=butter(2,f/(SR/2));return lfilter(b,a,x)
nz=lambda n:r.standard_normal(n)
sin=lambda f,t:np.sin(2*np.pi*f*t)
sweep=lambda f:np.sin(2*np.pi*np.cumsum(f)/SR)
midi=lambda m:440*2**((m-69)/12)
def put(a,t,x,g=1.,wrap=False):
    i=int(t*SR);n=len(a)
    if wrap:np.add.at(a,(i+np.arange(len(x)))%n,g*x);return
    m=min(len(x),n-i)
    if m>0:a[i:i+m]+=g*x[:m]
def save(path,a,peak=.8,br='96k'):
    a=a/np.abs(a).max()*peak;w=path.with_suffix('.wav')
    with wave.open(str(w),'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(SR);f.writeframes((a*32767).astype('<i2').tobytes())
    if br is None:return w
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(w),'-b:a',br,str(path)],check=True);w.unlink()
# --- instrumen ---
def pluck(m,d=.6,b=6):t=T(d);f=midi(m);return (sin(f,t)+.4*sin(2*f,t)*np.exp(-t*6)+.15*sin(4*f,t)*np.exp(-t*14))*np.exp(-t*b)*np.minimum(1,t*400)
def bell(m,d=1.6):t=T(d);f=midi(m);return (sin(f,t)+.5*sin(2.76*f,t)*np.exp(-t*5)+.2*sin(5.4*f,t)*np.exp(-t*9))*np.exp(-t*3)
def pad(ms,d):
    t=T(d);e=np.minimum(1,np.minimum(t/.5,(d-t)/.5));return sum(sin(midi(m)*(1+q),t)+.3*sin(2*midi(m)*(1-q),t) for m in ms for q in(-.002,.002))*np.clip(e,0,1)/len(ms)
def bass(m,d=.4):t=T(d);f=midi(m);return (sin(f,t)+.3*sin(2*f,t))*np.exp(-t*4)*np.minimum(1,t*200)
def kick():t=T(.25);return sweep(45+90*np.exp(-t*30))*np.exp(-t*14)
def hat(d=.05):t=T(d);return bp(nz(len(t)),6000,14000)*np.exp(-t*70)
def clap():t=T(.15);return bp(nz(len(t)),900,4000)*np.exp(-t*28)
def loop(bpm,bars,fn):
    b=60/bpm;a=np.zeros(int(b*4*bars*SR));fn(a,b);return a
def ceria(a,b):
    ch=[[60,64,67],[65,69,72],[67,71,74],[60,64,67]]*2;mel=[72,76,79,76,77,81,79,77,79,83,81,79,76,72,74,76]*2
    for i,c in enumerate(ch):
        t=i*4*b
        for k in range(4):put(a,t+k*b,bass(c[0]-24+(7 if k==2 else 0)),.6,1);put(a,t+(k+.5)*b,sum(pluck(m,.25,12) for m in c),.18,1);put(a,t+k*b,kick() if k%2==0 else clap()*.7,.5,1);put(a,t+(k+.5)*b,hat(),.12,1)
        for k in range(4):put(a,t+k*b,pluck(mel[(i*4+k)%len(mel)],.6,5),.35,1)
def santai(a,b):
    ch=[[57,60,64,67],[53,57,60,64],[55,59,62,65],[52,55,59,62]]*2
    for i,c in enumerate(ch):
        t=i*4*b;put(a,t,pad(c,4*b+.5),.35,1);put(a,t,bass(c[0]-12,1.2),.5,1);put(a,t+2.5*b,bass(c[0]-12,.8),.35,1)
        for k,m in enumerate([c[2],c[3],c[1]+12,c[3],c[2]+12,c[3]]):put(a,t+k*b*.66,pluck(m+12,1.,4),.16,1)
        for k in range(4):put(a,t+k*b,kick() if k in(0,) else hat(.08),.35 if k==0 else .1,1)
        put(a,t+2*b,clap(),.2,1)
def tegang(a,b):
    for i in range(8):
        t=i*4*b;root=[45,45,46,44][i%4];put(a,t,pad([root-12,root-5,root+1],4*b+.5),.5,1)
        for k in range(8):put(a,t+k*b/2,bass(root-12,.22),.45 if k%2==0 else .25,1)
        put(a,t,kick(),.8,1);put(a,t+.35*b,kick(),.5,1)
        if i%2:put(a,t+3*b,bell(root+37,1.5),.1,1)
def sedih(a,b):
    ch=[[57,60,64],[53,57,60],[60,64,67],[55,59,62]]*2;mel=[76,74,72,69,72,71,67,69]*2
    for i,c in enumerate(ch):
        t=i*4*b;put(a,t,pad(c,4*b+.6),.35,1)
        for k,m in enumerate([c[0],c[1],c[2],c[1]+12]):put(a,t+k*b,pluck(m,1.4,2.5),.28,1)
        put(a,t+b*.02,pluck(mel[i],2.4,1.6),.4,1);put(a,t+2*b,pluck(mel[(i+1)%8]+0,2,1.8),.25,1)
def petualangan(a,b):
    ch=[[50,57,62],[46,53,58],[48,55,60],[45,52,57]]*2;mel=[74,77,81,79,74,77,82,81,72,76,79,84,73,76,81,79]*2
    for i,c in enumerate(ch):
        t=i*4*b;put(a,t,pad(c,4*b+.3),.3,1)
        for k in range(8):put(a,t+k*b/2,pluck(c[k%3]+(12 if k%2 else 0),.3,9),.3,1);put(a,t+k*b/2,hat(),.12,1)
        for k in(0,1.5,2):put(a,t+k*b,kick(),.7,1)
        for k in(1,3):put(a,t+k*b,clap(),.35,1)
        for k in range(4):put(a,t+k*b,bell(mel[i*4+k],1.),.16,1)
def lucu(a,b):
    ln=[60,67,64,67,62,69,65,69,59,65,62,65,60,64,67,72]
    for i in range(8):
        t=i*4*b
        for k in range(4):put(a,t+k*b,bass(ln[(i*4+k)%16]-12,.18),.7,1);put(a,t+(k+.5)*b,pluck(ln[(i*4+k+1)%16]+12,.18,16),.35,1);put(a,t+(k+.5)*b,hat(.03),.1,1)
        if i%2:put(a,t+3*b,pluck(84,.2,16),.3,1);put(a,t+3.5*b,pluck(79,.3,12),.3,1)
BS=ROOT/'backsound';FX=ROOT/'sfx'
for n,(bpm,bars,f) in dict(ceria=(116,8,ceria),santai=(78,8,santai),tegang=(92,8,tegang),sedih=(66,8,sedih),petualangan=(124,8,petualangan),lucu=(132,8,lucu)).items():save(BS/f'{n}.mp3',loop(bpm,bars,f),.7,'112k')
# --- efek ---
def step(d=1.,f=(150,1400),n=2,gap=.42):
    a=np.zeros(int(n*gap*SR+.2*SR))
    for k in range(n):t=T(.16);put(a,k*gap+.02,bp(nz(len(t)),f[0]+k*30,f[1])*np.exp(-t*34)+.7*sin(85,t)*np.exp(-t*40))
    return a
def fx():
    o={};o['langkah-kaki']=step(n=4);o['lari']=step(n=6,gap=.22)
    t=T(.9);creak=sweep(260+120*np.sin(t*9)+80*t)*(np.sign(np.sin(2*np.pi*38*t))+1)*np.exp(-((t-.4)/.3)**2);o['pintu-buka']=np.concatenate([bp(nz(int(.05*SR)),800,5000)*.8,lp(creak,2500)*.5])
    t=T(.5);o['pintu-tutup']=(sin(70,t)*np.exp(-t*14)*1.4+bp(nz(len(t)),200,2500)*np.exp(-t*30)*1.2)
    a=np.zeros(int(.7*SR))
    for k in range(3):t=T(.12);put(a,k*.2+.01,sin(190,t)*np.exp(-t*45)+bp(nz(len(t)),400,2500)*np.exp(-t*70)*.8)
    o['ketuk-pintu']=a
    a=np.zeros(int(1.1*SR));put(a,0,bell(84,1));put(a,.13,bell(88,.95));o['notifikasi']=a
    t=T(.6);o['boing']=sweep(180+260*t/.6+90*np.sin(2*np.pi*13*t)*np.exp(-t*3))*np.exp(-t*4.5)
    t=T(.12);o['pop']=sweep(300+1100*t/.12)*np.sin(np.pi*t/.12)
    t=T(.5);w=nz(len(t));e=np.sin(np.pi*t/.5)**2;o['whoosh']=(bp(w,300,1500)*(1-t)+bp(w,1500,6000)*t)*e
    a=np.zeros(int(1.5*SR));put(a,0,bell(91,1.5));o['ding']=a
    a=np.zeros(int(1.2*SR))
    for k,m in enumerate([72,76,79,84]):put(a,k*.1,pluck(m,.8,4))
    o['berhasil']=a
    a=np.zeros(int(1.6*SR))
    for k,m in enumerate([58,57,56,55]):
        d=.32 if k<3 else .7;t=T(d);put(a,k*.3,lp(np.sign(np.sin(2*np.pi*midi(m)*t+(.9*np.sin(2*np.pi*6*t) if k==3 else 0))),1300)*np.minimum(1,(d-t)*12))
    o['gagal-lucu']=a
    t=T(.55);o['klakson']=lp(np.sign(sin(420,t))+np.sign(sin(530,t)),3000)*np.minimum(1,t*60)*np.minimum(1,(.55-t)*20)
    t=T(2.4);o['petir']=np.tanh(3*lp(nz(len(t)),180)*4*np.minimum(1,t*14)*np.exp(-t*1.6)+.3*nz(len(t))*np.exp(-t*30))
    a=np.zeros(int(2*SR))
    for k in range(160):t=T(.05);put(a,r.uniform(0,1.8),bp(nz(len(t)),700+r.uniform(0,900),4200)*np.exp(-t*90),r.uniform(.3,1))
    o['tepuk-tangan']=a*np.interp(np.arange(len(a))/SR,[0,.2,1.4,2],[.2,1,.9,0])
    t=T(4);w=nz(len(t));h=.6*bp(w,1500,9000)+.6*lp(w,900);f=int(.4*SR);h[:f]=h[:f]*np.linspace(0,1,f)+h[-f:]*np.linspace(1,0,f);o['hujan']=h[:-f]
    a=np.zeros(int(2.2*SR))
    for k in range(7):x=T(.14);f0=r.uniform(2500,3800);put(a,.1+k*.28+r.uniform(0,.08),np.sin(2*np.pi*f0*x+9*np.sin(x*2*np.pi*22))*np.sin(np.pi*x/.14))
    o['burung']=a
    a=np.zeros(int(1.*SR))
    for k in range(2):x=T(.35);put(a,k*.5,sum(sin(f,x) for f in(1900,2400))*(.5+.5*np.sign(sin(22,x)))*np.exp(-x*3))
    o['bel-sekolah']=np.tile(a,2)
    t=T(.9);o['kaget']=sum(pluck(m,.9,3) for m in(60,63,66,69,75))+.5*np.concatenate([bp(nz(int(.2*SR)),1000,8000)*np.exp(-T(.2)*25),np.zeros(int(.9*SR)-int(.2*SR))])
    return o
for n,a in fx().items():save(FX/f'{n}.mp3',a,.85,'96k')
