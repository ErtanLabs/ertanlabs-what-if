"""ErtanLabs What If | Compile a story against its reviewed recording or a silent clock."""
from pathlib import Path
import argparse, hashlib, json, math, re, wave, sys
from fractions import Fraction
from cues import timeline, RATES
from transcribe import finalize

def expect(ok,message):
    if not ok: raise ValueError(message)

def fields(obj,allowed,where):
    expect(isinstance(obj,dict),where+' needs an object')
    extra=set(obj)-set(allowed.split())
    expect(not extra,f"{where} unknown fields {sorted(extra)}")

def number(n,low=-50,high=50):
    expect(type(n) in (float,int) and math.isfinite(n) and low<=n<=high,f'Expected a number from {low} to {high}, got {n!r}')
    return n

def read(p):
    return json.loads(p.read_text(encoding='utf-8-sig'))

def colors(cast):
    expect(isinstance(cast,dict) and set(cast)=={'lead','partner','visitor'},'Provide lead, partner and visitor in cast.json. See examples/donuts/cast.json.')
    for name,actor in cast.items():
        expect(re.fullmatch('[a-zA-Z][a-zA-Z0-9_]{0,25}',name),'Use short actor IDs')
        fields(actor,'cut coat skin hair style',name)
        expect(actor.get('style','classic') in ['classic','round','cat','fox'],'Unknown cast style')
        expect(actor.get('cut') in ['crop','curl','bob','sweep','smooth'],'Unknown haircut')
        for k in ('coat','hair','skin'):
            expect(re.fullmatch('#[0-9a-fA-F]{6}',actor.get(k,'')),f'{name} needs a hex color in {k}')

def camera(c):
    expect(isinstance(c,list) and len(c)==8,'Camera needs [x,y,z,aimX,aimY,aimZ,fov,rollDegrees]')
    for a in c: number(a,-90,100)
    expect(c[2]>c[5]+0.2 and 10<=c[6]<=78 and abs(c[7])<=40,'Check camera distance, fov or roll')

def compile_story(plan,cast,recording=None,words=None):
    fields(plan,'title fps seconds cues shots language','story')
    fps=plan.get('fps',30)
    expect(type(fps)==int and fps in RATES,'Unsupported fps')
    colors(cast)
    cues=plan.get('cues',[])
    sha=None
    marks=[]
    if recording:
        with wave.open(str(recording)) as a:
            expect(a.getcomptype()=='NONE' and a.getsampwidth()==2 and a.getframerate()==48000,'Use a 48 kHz PCM 16-bit WAV')
            length=Fraction(a.getnframes(),a.getframerate())
        expect('seconds' not in plan,'Remove seconds. The actual WAV determines the length')
        lang=plan.get('language','auto')
        words=finalize(words,lang)
        expect(len(words)>0,'Mark the spoken words')
        sha=hashlib.sha256(recording.read_bytes()).hexdigest()
        expect(sha==words[0].get('audio_sha256'),'Review the current WAV in review.html. Audio fingerprint missing or changed')
        marks=timeline(words,cues,fps,lang,float(length))['cues']
    else:
        expect(not cues and not words,'Voice cues require a WAV and reviewed words')
        length=Fraction(str(number(plan.get('seconds'),.1,7200)))
    frames=math.ceil(length*fps)
    expect(1<=frames<=fps*7200,'Invalid duration')
    table={m['id']:m['frame'] for m in marks}
    expect('start' not in table,'start is reserved')
    table['start']=0
    def absolute(id):
        if isinstance(id,str):
            expect(id in table,f'Unknown cue {id}')
            return table[id]
        if isinstance(id,dict):
            fields(id,'cue offset','marker')
            expect(type(id.get('offset')) is int and isinstance(id.get('cue'),str),'Use an integer frame offset')
            return absolute(id['cue'])+id['offset']
        expect(not sha,'For voice, set shot boundaries with cue IDs')
        return math.floor(number(id,0,float(length))*fps+.5)
    shots=plan.get('shots')
    expect(isinstance(shots,list) and 0<len(shots)<=2000,'Add shots')
    for i,s in enumerate(shots):
        fields(s,'at set camera to actors props',f'shot {i+1}')
    cuts=[absolute(s.get('at')) for s in shots]+[frames]
    expect(cuts[0]==0,'Open with at=start')
    result=[]
    for i,s in enumerate(shots):
        a,b=cuts[i:i+2]
        loc=f'shot {i+1}'
        expect(0<=a<b<=frames,f'{loc} must start after the previous shot and before the end')
        expect(s.get('set') in ('classroom','park','street','museum'),loc+' unknown set')
        cam=s.get('camera',[0,1.38,4.7,0,1,0,34,0])
        camera(cam)
        camera(s.get('to',cam))
        row=dict(start=a,end=b,set=s['set'],camera=cam,to=s.get('to',cam),actors=[],props=[])
        actors=s.get('actors',[])
        props=s.get('props',[])
        expect(isinstance(actors,list) and isinstance(props,list) and 1<=len(actors)+len(props)<=60,loc+' needs actors or props')
        ids=set()
        for group,items in [('actors',actors),('props',props)]:
            for obj in items:
                person=group=='actors'
                common='x z scale angle opacity'
                propspec='y hold'
                actspec='lift pose mood face look up tilt lean left right back blink'
                fixed='id role' if person else 'kind color path'
                live=common+' '+(actspec if person else propspec)
                fields(obj,fixed+' '+live+' keys',loc)
                spec={k:v for k,v in obj.items() if k in fixed.split()}
                if person:
                    name=obj.get('id')
                    expect(name in cast and name not in ids,f'{loc} missing or duplicate cast member {name}')
                    ids.add(name)
                    expect(obj.get('role','lead') in ('lead','partner','visitor','extra'),loc+' unknown role')
                else:
                    expect(obj.get('kind') in 'ball apple star kite book pencil clock cloud paperplane phone gift donut bubble lightning icecream key cup spark burst puff speed custom'.split(),loc+' unknown prop '+str(obj.get('kind')))
                    if 'color' in obj:expect(re.fullmatch('#[0-9a-fA-F]{6}',obj['color']),loc+' invalid prop color')
                    if obj['kind']=='custom':expect(re.fullmatch(r'[Mm][MmZzLlHhVvCcSsQqTtAa0-9., \-]{1,5000}',obj.get('path','')),loc+' invalid path')
                keys=obj.get('keys',[])
                expect(isinstance(keys,list) and len(keys)<=1000,loc+' invalid keys')
                vals={k:v for k,v in obj.items() if k in live.split()}
                rows=[]
                for n,key in enumerate([dict(at=0,**vals)]+keys):
                    fields(key,live+' at',loc)
                    at=key.get('at')
                    frame=a+math.floor(number(at,0,1)*(b-a-1)+.5) if type(at) in (float,int) else absolute(at)
                    expect(a<=frame<b and (not rows or frame>rows[-1]['frame']),f'{loc} key {at} frame {frame} outside [{a},{b}) or out of order. Use base fields for the first pose')
                    for k,v in key.items():
                        if k=='at':continue
                        if k=='pose': expect(v in 'idle walk run wave point hold throw catch reach cheer recoil shrug crouch jump think fall'.split(),f'{loc} unknown pose {v}')
                        elif k=='mood': expect(v in 'smile flat focus worry shock gasp squint grin laugh yay'.split(),f'{loc} unknown mood {v}')
                        elif k in ('face','look','up'):number(v,-1,1)
                        elif k in ('opacity','blink'):number(v,0,1)
                        elif k=='back':expect(type(v) is bool,'back must be true or false')
                        elif k=='hold':expect(v=='free' or v in {x+'.'+side for x in ids for side in ('L','R')},loc+' unknown hand '+str(v))
                        elif k in ('left','right'):
                            expect(isinstance(v,list) and len(v)==2,'Use a wrist [x,y]')
                            for u in v:number(u,-180,150)
                        elif k=='scale':number(v,.001,12)
                        elif k=='angle':number(v,-7200,7200)
                        else:number(v)
                    rows.append({**{k:v for k,v in key.items() if k!='at'},'frame':frame})
                spec['keys']=rows
                row[group].append(spec)
        result.append(row)
    expect(any(s["actors"] for s in result),"Give the story at least one actor")
    return dict(title=plan.get('title',''),fps=fps,frames=frames,seconds=float(length),cast=cast,audioSha256=sha,shots=result,cues=marks)

def srt(words):
    def stamp(v):
        ms=int(round(v*1000))
        return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
    lines=[]
    chunk=[]
    for i,w in enumerate(words):
        chunk.append(w)
        last=i==len(words)-1
        count=sum(len(q['word'])+1 for q in chunk)
        break_here=(last or w['word'][-1] in '.?!' or words[i+1]['start']-w['end']>.43 or
                    (count>=22 and w['word'].endswith(',')) or
                    (count>=53 and not words[i+1]['word'].endswith(('.','?','!'))))
        if break_here:
            tokens=[q['word'] for q in chunk]
            text=' '.join(tokens)
            if len(text)>35 and len(tokens)>2:
                cut=min(range(1,len(tokens)),key=lambda n: abs(len(' '.join(tokens[:n]))-len(' '.join(tokens[n:])))+(6 if tokens[n-1].lower() in ('a','an','the','your','and','to') else 0))
                text=' '.join(tokens[:cut])+'\n'+' '.join(tokens[cut:])
            lines.append(f"{len(lines)+1}\n{stamp(chunk[0]['start'])} --> {stamp(w['end'])}\n{text}\n")
            chunk=[]
    return '\n'.join(lines)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('project',type=Path)
    p.add_argument('--silent',action='store_true')
    a=p.parse_args()
    root=a.project
    words=None if a.silent else read(root/'words.json')
    data=compile_story(read(root/'story.json'),read(root/'cast.json'),None if a.silent else root/'take.wav',words)
    (root/'compiled.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
    if words:(root/'subtitles.srt').write_text(srt(words),encoding='utf-8')
    print(f"{data['frames']} frames at {data['fps']} fps, {len(data['shots'])} shots, {len(data['cues'])} cues")
    print('Suggested frames: '+','.join(str((s['start']+s['end']-1)//2) for s in data['shots']))
if __name__=='__main__':
    try:main()
    except (OSError,ValueError,KeyError,TypeError,wave.Error) as e: sys.exit('Check project: '+str(e))
