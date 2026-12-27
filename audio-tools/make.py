import sys,subprocess,numpy as np,soundfile as sf
from lines import *
job=sys.argv[1]
def post(x,sr,name,i,pitch=1.0):
    sf.write(f'out/{name}.raw.wav',x,sr); d=len(x)/sr; tempo=max(1.0,d/SLOT[i][1]); tempo=min(tempo,1.35)
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'out/{name}.raw.wav','-af',f'rubberband=pitch={pitch}:tempo={tempo}:formant=shifted:pitchq=quality,highpass=f=70,loudnorm=I=-17:TP=-2:LRA=7,aresample=32000,afade=t=in:d=0.01','-ac','1',f'out/{name}.wav'],check=True)
    print(name,round(d,2),'tempo',round(tempo,2),flush=True)
if job=='zh':
    import sherpa_onnx as so
    K='/tmp/tts/x-kokoro-int8-multi-lang-v1_1/kokoro-int8-multi-lang-v1_1/';c=so.OfflineTtsConfig();k=c.model.kokoro
    k.model=K+'model.int8.onnx';k.voices=K+'voices.bin';k.tokens=K+'tokens.txt';k.data_dir=K+'espeak-ng-data';k.dict_dir=K+'dict';k.lexicon=K+'lexicon-us-en.txt,'+K+'lexicon-zh.txt';c.model.num_threads=2
    t=so.OfflineTts(c); from gen import trim,f0
    V={'elder':(62,.86),'girl':(18,1.22),'mother':(8,.97)}
    for i,x in enumerate(T['zh']):
        for tag,(sid,p) in [('zh',V[WHO[i]]),('zh-flat',(70,1.0))]:
            a=t.generate(x,sid=sid,speed=1.0);w=trim(np.array(a.samples,dtype=np.float32));q=f0(w,a.sample_rate);print('f0',np.median(q[q>0]));post(w,a.sample_rate,f'{tag}-{i}',i,p)
else:
    from gen import say
    V={'elder':(9,.98),'girl':(3,1.32),'mother':(4,1.06)}
    for l in job.split(','):
        for i,x in enumerate(T[l]):
            code='hi' if l=='ur' else l
            w,sr=say(x,code,V[WHO[i]][0],{'elder':.72,'girl':.86,'mother':.82}[WHO[i]],16);post(w,sr,f'{l}-{i}',i,V[WHO[i]][1])
            if l!='ko': w,sr=say(x,code,8,.9,16);post(w,sr,f'{l}-flat-{i}',i,1.0)
