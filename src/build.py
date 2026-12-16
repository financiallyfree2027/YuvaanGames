import json,os,re,subprocess,shutil,numpy as np,soundfile as sf
os.makedirs('dist/audio',exist_ok=True)
pl=json.load(open('places.json'));cl=json.load(open('clips.json'))
sid=lambda t:'s_'+re.sub('[^a-z ]','',t.lower()).strip().replace(' ','_')
def keys(p):
    k=[]
    for w in p['words']:
        k+=['q_'+w['w'],'a_'+w['w']]
        f=w['first'].rstrip('.').split()
        for s in w['s']:
            for o in w['o']: x=f[:];x[1]=s;x[5]=o;k.append(sid(' '.join(x)))
    return list(dict.fromkeys(k))
secs={'common':[k for k in cl if k[:2] in('c_','w_','f_')],**{p['id']:keys(p) for p in pl}}
for k in sum(secs.values(),[]): assert k in cl,k
cues={}
for v in('amy','bf_emma','af_heart'):
    cues[v]={}
    S2=dict(secs)
    if v=='amy': S2['more']=sorted('w_'+w for w in {f[2:-4] for f in os.listdir('wav/amy') if f[:2]=='w_'} if 'w_'+w not in cl)
    for s,ks in S2.items():
        out=[np.zeros(6000,'f4')];t=6000;c={}
        for k in ks:
            f=f'wav/{v}/{k}.wav'
            if not os.path.exists(f): continue
            a,sr=sf.read(f,dtype='float32');a=a/max(.05,abs(a).max())*.85
            c[k]=[round(t/sr-.02,3),round(len(a)/sr+.08,3)];out+=[a,np.zeros(6000,'f4')];t+=len(a)+6000
        cues[v][s]=c
        if not c: continue
        sf.write('/tmp/x.wav',np.concatenate(out),24000)
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/x.wav','-ac','1','-b:a','48k',f'dist/audio/{v}-{s}.mp3'],check=True)
js=lambda b:'<script>\n'+re.sub(r'</(script)',r'<\\/\1',b,flags=re.I)+'\n</script>'
rd=lambda f:open(f).read()
G='/home/claude/game/'
h=f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Word Village</title>
<meta name="claude:search" content="Word Village is a spoken and written English game for young children. The player builds 36 short words from letter tiles, finds the picture, puts a sentence in order, says it aloud and answers a question, and each word becomes part of an illustrated village with six places. Phonics, sight words and CVC words practice.">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Andika:wght@400;700&family=Baloo+2:wght@600;700;800&display=swap"><style>{rd('style.css')}</style></head><body><div id="app"></div>'''
h+=js('window.__DICT__='+json.dumps(rd(G+'dict.txt')))+js(rd(G+'src/core.js'))+js(rd('art.js'))
h+='<svg width="0" height="0" style="position:absolute" aria-hidden="true" id="defs"></svg>'+js("document.getElementById('defs').innerHTML=Art.DEFS;")
h+=js('const PLACES='+json.dumps(pl)+',TEXT='+json.dumps(cl)+',CUES='+json.dumps(cues)+';')+js(rd('game.js'))+'</body></html>'
open('dist/index.html','w').write(h);print(len(h),{v:sum(map(len,c.values())) for v,c in cues.items()},sum(os.path.getsize('dist/audio/'+f) for f in os.listdir('dist/audio')))
