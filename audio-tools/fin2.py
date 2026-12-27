import sys; sys.argv=['x','none']
import numpy as np,soundfile as sf,subprocess,json
from scipy.signal import butter,sosfilt,fftconvolve
from lines import *
from gen import say,f0
import importlib.util,re
src=open('make.py').read().split("if job=='zh'")[0]; exec(src)
for l,i,sid,sp,p in [('ko',3,9,.92,.98),('tr',1,3,.8,1.32)]:
    w,sr=say(T[l][i],l,sid,sp,20);post(w,sr,f'{l}-{i}',i,p)
w,sr=say(T['tr'][1],'tr',8,.9,16);post(w,sr,'tr-flat-1',1,1.0)
OUT='/mnt/project-files/website/site3/audio/'
SR=32000;LEN=16;rng=np.random.default_rng(4);N=SR*LEN
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def wrapadd(d,s,x):
    k=np.arange(s,s+len(x))%N; np.add.at(d,k,x)
bg=np.zeros((2,N))
for ch in range(2):
    n=rng.standard_normal(N+SR); a=bp(n,900,7000,1)*.028+bp(n,180,700,1)*.03
    f=np.linspace(0,1,SR); a[:SR]=a[:SR]*np.sqrt(f)+a[N:N+SR]*np.sqrt(1-f); bg[ch]+=a[:N]        # seamless rain
def pan(x,s,p): wrapadd(bg[0],s,x*np.sqrt(1-p)); wrapadd(bg[1],s,x*np.sqrt(p))
for _ in range(420):                                                                              # drops on the sill
    m=int(.05*SR);t=np.arange(m)/SR;f=rng.uniform(1300,4800);pan(np.sin(2*np.pi*f*t*(1+t*3))*np.exp(-t*rng.uniform(90,220))*rng.uniform(.006,.035),rng.integers(N),rng.uniform(.05,.6))
for _ in range(330):                                                                              # fire crackle
    m=int(rng.uniform(.002,.03)*SR);e=np.exp(-np.arange(m)/(m/5));pan(rng.standard_normal(m)*e*rng.pareto(2.6)*.05,rng.integers(N),rng.uniform(.5,.85))
r=np.cumsum(rng.standard_normal(N))*.0;lo=bp(rng.standard_normal(N),45,170,1)*(.6+.4*np.sin(np.arange(N)/N*2*np.pi*9))*.055;bg+=lo
g=np.zeros(int(2.2*SR));m=int(.05*SR);g[:m]+=rng.standard_normal(m)*np.exp(-np.arange(m)/(m/7))*.5
for _ in range(70):
    s=int(rng.beta(1,4)*1.2*SR);t=np.arange(len(g)-s)/SR;f=rng.uniform(1800,9500);g[s:]+=np.sin(2*np.pi*f*t+rng.uniform(0,6))*np.exp(-t*rng.uniform(14,60))*rng.uniform(.02,.11)
ir=rng.standard_normal(int(.35*SR))*np.exp(-np.arange(int(.35*SR))/(.07*SR))*.03;g=g+fftconvolve(g,ir)[:len(g)];g*=.75/abs(g).max()
bg*=.6/np.percentile(abs(bg),99.9);bg=np.tanh(bg)*.8
def mp3(x,name,br):
    sf.write('out/t.wav',x.T if x.ndim>1 else x,SR);subprocess.run(['ffmpeg','-v','error','-y','-i','out/t.wav','-c:a','libmp3lame','-b:a',br,OUT+name],check=True)
mp3(bg,'room.mp3','96k');mp3(g,'glass.mp3','64k')
NB=22;edges=np.geomspace(90,8000,NB+1)
def bands(x,fps):
    h=SR//fps;n=1024;x=np.pad(x,(n//2,n));o=[]
    for i in range(0,len(x)-n-n//2,h):
        S=np.abs(np.fft.rfft(x[i:i+n]*np.hanning(n)))**2;fr=np.fft.rfftfreq(n,1/SR);o.append([S[(fr>=a)&(fr<b)].mean() if ((fr>=a)&(fr<b)).any() else S[np.argmin(abs(fr-a))] for a,b in zip(edges,edges[1:])])
    d=10*np.log10(np.array(o)+1e-9);return d
q=lambda d,lo,hi:np.clip((d-lo)/(hi-lo)*99,0,99).astype(int)
FPS=20;data={'len':LEN,'fps':FPS,'bands':NB,'voice':{}}
for l in T:
    data['voice'][l]=[]
    for i in range(4):
        x,sr=sf.read(f'out/{l}-{i}.wav',dtype='float32');assert sr==SR
        subprocess.run(['ffmpeg','-v','error','-y','-i',f'out/{l}-{i}.wav','-c:a','libmp3lame','-b:a','64k',OUT+f'{l}-{i}.mp3'],check=True)
        if l!='ko': subprocess.run(['ffmpeg','-v','error','-y','-i',f'out/{l}-flat-{i}.wav','-c:a','libmp3lame','-b:a','56k',OUT+f'{l}-flat-{i}.mp3'],check=True)
        p=f0(x,sr)[::5];h=SR//FPS;e=[float(np.sqrt((x[k:k+h]**2).mean())) for k in range(0,len(x),h)]
        v=p[p>0];med=float(np.median(v))
        p=[int(a) if a>0 and med*.55<a<med*1.8 else 0 for a in p]
        data['voice'][l].append({'who':WHO[i],'at':SLOT[i][0],'dur':round(len(x)/SR,2),'hz':round(med),'env':[int(min(99,a/.32*99)) for a in e],'pitch':p,'b':q(bands(x,FPS),-8,34).ravel().tolist()})
    print(l,[(v['dur'],v['hz']) for v in data['voice'][l]])
mono=bg.mean(0);full=mono.copy();s=int(4.7*SR);full[s:s+len(g)]+=g*.6
data['room']=q(bands(mono,10),-22,26).ravel().tolist();data['roomfps']=10
data['glass']={'at':4.7,'b':q(bands(g*.6,10),-22,30).ravel().tolist()}
h=SR//25;data['wave']=[int(min(99,abs(mono[k:k+h]).max()/.8*99)) for k in range(0,N,h)];data['gwave']=[int(min(99,abs(g[k:k+h]).max()*99)) for k in range(0,len(g),h)]
open(OUT+'../sound.js','w').write('// Measured from the demo audio: loudness, pitch in Hz, and energy in 22 frequency bands.\nwindow.SOUND = '+json.dumps(data,separators=(',',':'))+';\n')
print('bg rms',np.sqrt((mono**2).mean()),'voice rms',np.sqrt((x**2).mean()))
