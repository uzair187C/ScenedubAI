import sherpa_onnx as so, numpy as np, soundfile as sf, os, sys
T='/tmp/tts/x-sherpa-onnx-supertonic-3-tts-int8-2026-05-11/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/'
c=so.OfflineTtsConfig()
s=c.model.supertonic
s.duration_predictor=T+'duration_predictor.int8.onnx';s.text_encoder=T+'text_encoder.int8.onnx';s.vector_estimator=T+'vector_estimator.int8.onnx';s.vocoder=T+'vocoder.int8.onnx';s.tts_json=T+'tts.json';s.unicode_indexer=T+'unicode_indexer.bin';s.voice_style=T+'voice.bin'
c.model.num_threads=1
st=so.OfflineTts(c)
def say(text,lang,sid,speed=1.0,steps=12):
    g=so.GenerationConfig();g.sid=sid;g.num_steps=steps;g.speed=speed;g.extra['lang']=lang
    a=st.generate(text,g);x=np.array(a.samples,dtype=np.float32);return trim(x),a.sample_rate
def trim(x):
    e=np.abs(x);k=np.where(e>.012*max(1e-6,e.max())/0.5*0.5+.004)[0]
    return x[max(0,k[0]-300):k[-1]+800] if len(k) else x
def f0(x,sr):
    out=[];n=int(.05*sr);h=int(.01*sr)
    for i in range(0,len(x)-n,h):
        w=x[i:i+n]-x[i:i+n].mean();r=np.sqrt((w*w).mean())
        if r<.02: out.append(0);continue
        a=np.fft.irfft(np.abs(np.fft.rfft(w*np.hanning(n),2*n))**2)[:n];lo,hi=int(sr/420),int(sr/65);j=lo+a[lo:hi].argmax()
        out.append(sr/j if a[j]>.4*a[0] else 0)
    return np.array(out)
if __name__=='__main__':
    for sid in range(10):
        x,sr=say("Come, sit down. The tea is still warm.",'en',sid);p=f0(x,sr);p=p[p>0];print(sid,sr,round(len(x)/sr,2),'median f0',round(float(np.median(p))),'range',np.percentile(p,[10,90]).round())
