import json,os,re,sys,subprocess,base64,numpy as np,soundfile as sf
from pocketsphinx import Decoder
voice=sys.argv[1] if len(sys.argv)>1 else 'temp'
cl=json.load(open('clips.json'));D=Decoder(samprate=16000,loglevel='FATAL')
out=[np.zeros(4800,'f4')];t=4800;cues={};weak=[]
for k,txt in cl.items():
    a,sr=sf.read(f'wav/{voice}/{k}.wav',dtype='float32');assert sr==24000;a=a/max(.05,abs(a).max())*.88
    W=txt.split(' ');clean=[re.sub("[^a-z]","",w.lower()) for w in W]
    for w in clean:
        if not D.lookup_word(w): D.add_word(w,{'whoosh':'W UH SH','bonk':'B AA NG K','woodcutters':'W UH D K AH T ER Z'}.get(w,'AH'),True);weak.append(w)
    x=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'wav/{voice}/{k}.wav','-ar','16000','-f','f32le','-'],capture_output=True).stdout,'f4');x=np.concatenate([np.zeros(3200),x/abs(x).max()*.7,np.zeros(3200)])
    T=None
    try:
        D.set_align_text(' '.join(clean));D.start_utt();D.process_raw((x*32767).astype('<i2').tobytes(),full_utt=True);D.end_utt()
        s=[q.start_frame/100-.2 for q in D.seg() if not q.word.startswith('<') and not q.word.startswith('[')]
        if len(s)==len(W): T=[round(max(0,v)+.0,2) for v in s]
    except Exception: pass
    if not T: # fall back to word length
        n=np.cumsum([0]+[len(w)+1 for w in W[:-1]]);T=[round(float(v)/sum(len(w)+1 for w in W)*len(a)/sr,2) for v in n];weak.append('~'+k)
    cues[k]=[round(t/sr,3),round(len(a)/sr+.08,3),T];out+=[a,np.zeros(4800,'f4')];t+=len(a)+4800
sf.write('/tmp/st.wav',np.concatenate(out),24000);subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/st.wav','-ac','1','-b:a','48k','/tmp/st.mp3'],check=True)
b=base64.b64encode(open('/tmp/st.mp3','rb').read()).decode()
g=open('../village/game.js').read();i=g.index("let canRec=");rec=g[i:g.index("const SAME={")]
js=lambda s:'<script>\n'+re.sub(r'</(script)',r'<\\/\1',s,flags=re.I)+'\n</script>'
R=lambda f:open(f).read()
h='''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Story time</title>
<meta name="claude:search" content="Story time is an animated picture book for young children with six short stories in simple English. Each line is spoken while its words light up and the scene moves. The child can go back a line, say it, hear the recording, and repeat what the story tells us.">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Andika:wght@400;700&family=Baloo+2:wght@700;800&display=swap"><style>'''+R('app.css')+R('anim.css')+'</style></head><body><div id="app"></div><script type="text/plain" id="snd">'+b+'</script>'
h+=js(R('../village/art.js'))+js('const ST='+R('stories.json')+',CUES='+json.dumps(cues)+';')+js(R('scenes.js'))+js(R('app.js').replace('/*REC*/',rec))+'</body></html>'
os.makedirs('dist',exist_ok=True);open('dist/index.html','w').write(h);print(len(h),'clips',len(cues),'sec',t/24000,'weak',weak)
