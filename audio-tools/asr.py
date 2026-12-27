import sherpa_onnx as so,soundfile as sf,sys
from lines import *
W='/tmp/tts/x-w/sherpa-onnx-whisper-small/small-'
for l in sys.argv[1].split(','):
    r=so.OfflineRecognizer.from_whisper(encoder=W+'encoder.int8.onnx',decoder=W+'decoder.int8.onnx',tokens=W+'tokens.txt',language='hi' if l=='ur' else l,num_threads=1)
    for i in range(4):
        x,sr=sf.read(f'out/{l}-{i}.wav',dtype='float32');s=r.create_stream();s.set_option('max_tokens_per_second','40');s.accept_waveform(sr,x);r.decode_stream(s);print(l,i,round(len(x)/sr,2),'|',T[l][i],'|',s.result.text,flush=True)
