#!/usr/bin/env python3
# Packs bootprints.json, the boot prints that the crew's photographs show, into the letters of walk/moon/bootprints.js.
#   python3 survey/make_bootprints.py [list.json] [bootprints.js]
# It writes the texts between quotes and leaves the code beside them alone. That code says how the letters are read.
import json,math,os,re,sys
HERE=os.path.dirname(os.path.abspath(__file__))
SOURCE=sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'bootprints.json')
TARGET=sys.argv[2] if len(sys.argv)>2 else os.path.join(HERE,'..','walk','moon','bootprints.js')
# See 'words' in walk/moon/ground.js.
LETTERS='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
# The west and north edge of the ground that is kept, how many squares it has that way and that way, and how wide one is. And the
# second from which time is counted: the hatch.
WEST,NORTH,WIDE,DEEP,SIDE,BEGIN=-22,-24,352,256,.25,393558
# Photograph 5901 is out of focus from three metres on. 5902, five seconds later, shows prints there that cannot be seen in it, so
# it is no witness for ground without prints.
BLIND={'5901'}
def letters(n,many):return ''.join(LETTERS[n>>6*k&63] for k in range(many-1,-1,-1))
def three(*parts):
    # numbers with their widths in bits, together eighteen: three letters
    n=0
    for v,wide in parts:
        if not 0<=v<1<<wide:raise ValueError(f'{v} needs more than {wide} bits')
        n=n<<wide|v
    assert sum(w for _,w in parts)==18
    return letters(n,3)
def inside(x,z,shape):
    hit=False;j=len(shape)-1
    for i in range(len(shape)):
        (a,b),(c,d)=shape[i],shape[j]
        if (b>z)!=(d>z) and x<(c-a)*(z-b)/(d-b)+a:hit=not hit
        j=i
    return hit
def share(shapes,every=4):
    # for each square the part of it that lies in one of the shapes
    out={}
    for shape in shapes:
        xs=[p[0] for p in shape];zs=[p[1] for p in shape]
        for j in range(max(0,math.floor((min(zs)-NORTH)/SIDE)),min(DEEP-1,math.floor((max(zs)-NORTH)/SIDE))+1):
            for i in range(max(0,math.floor((min(xs)-WEST)/SIDE)),min(WIDE-1,math.floor((max(xs)-WEST)/SIDE))+1):
                hits=out.setdefault((i,j),set())
                for k in range(every*every):
                    if inside(WEST+(i+(k%every+.5)/every)*SIDE,NORTH+(j+(k//every+.5)/every)*SIDE,shape):hits.add(k)
    return {c:len(h)/every/every for c,h in out.items()}
# Where a photograph shows a print from nearby, it shows the soil round it as well: so far, in metres. That counts where no
# photograph calls the ground trodden.
ROUND=.6
# And round a place that was looked at by itself, and has no print, only so far.
CLOSE=.3
def ground(rows):
    # The last second at which a photograph shows a square without a print that is not in the list, and where so many boots went
    # that nobody can tell them apart.
    # Round the shadow of the camera itself (glare) the Sun stands behind it, and it sees no shadow that would tell a print from soil.
    last={};circle=lambda x,z,r:[(x+r*math.cos(k*math.pi/8),z+r*math.sin(k*math.pi/8)) for k in range(16)]
    trodden=share([q for g in rows for q in g['trodden']]);mixed={c for c,s in trodden.items() if s>=.5}
    for g in sorted(rows,key=lambda g:g['t']):
        if g['photograph'] in BLIND:continue
        now=share(g['trodden']);glare=share([g['glare']] if 'glare' in g else [])
        for c,s in share(g['shown']).items():
            if s>=.6 and now.get(c,0)<.1 and glare.get(c,0)<.5:last[c]=max(last.get(c,0),g['t'])
        for c,s in share([circle(x,z,ROUND) for x,z in g['near']]).items():
            if s>=.6 and trodden.get(c,0)<.1 and glare.get(c,0)<.5:last[c]=max(last.get(c,0),g['t'])
        for x,z in g.get('bare',[]):
            own=(math.floor((x-WEST)/SIDE),math.floor((z-NORTH)/SIDE))
            for c,s in share([circle(x,z,CLOSE)]).items():
                if s>=.6 or c==own:last[c]=max(last.get(c,0),g['t'])
    # A letter has room for 62 seconds. Photographs taken within a few seconds of each other share the first of theirs.
    for gap in range(99):
        code={};seconds=[]
        for t in sorted(set(last.values())):
            if not seconds or t-seconds[-1]>gap:seconds.append(t)
            code[t]=len(seconds)+1
        if len(seconds)<=62:break
    cells=[code[last[i,j]] if (i,j) in last else 1 if (i,j) in mixed else 0 for j in range(DEEP) for i in range(WIDE)]
    text='';k=0
    while k<len(cells):
        n=1
        # Empty ground: its letter and two for how much of it follows. All other: its letter and one.
        while k+n<len(cells) and cells[k+n]==cells[k] and n<(4096 if cells[k]==0 else 64):n+=1
        text+=LETTERS[cells[k]]+letters(n-1,2 if cells[k]==0 else 1);k+=n
    return ''.join(letters(int(t)-BEGIN,3) for t in seconds),text,len(last)*SIDE**2,len([c for c in cells if c==1])*SIDE**2,gap
def main():
    source=json.load(open(SOURCE));names=source['columns'];rows=[dict(zip(names,r)) for r in source['prints']];prints=''
    for p in rows:
        many=len(p['photographs'].split());yaw=round(p['yaw']/360*128)%128
        prints+=three((round((p['x']-WEST)*100),14),(p['sure'],2),(min(4,many)-1,2))+three((round((p['z']-NORTH)*100),13),(p['deep'],2),(p['boot']>0,1),(yaw>>5,2))+three((p['second']-BEGIN,13),(yaw&31,5))
    ways=''
    for w in source['ways']:
        ways+=three((w['who']=='aldrin',1),(w['to']-BEGIN,13),(len(w['via']),4))+''.join(letters(round(v*20)+2048,2) for c in w['via'] for v in c)
    seconds,text,shown,mixed,gap=ground(source['ground']);code=open(TARGET).read()
    for name,letters_ in dict(prints=prints,ways=ways,seconds=seconds,squares=text).items():
        code,n=re.subn(rf"(\b{name}=)'[^']*'",lambda m:m[1]+"'"+letters_+"'",code,count=1);assert n==1,name
    open(TARGET,'w').write(code)
    print(len(rows),'prints',len(prints),'letters;',len(source['ways']),'ways',len(ways),'; ground',len(seconds)+len(text),f'letters, {shown:.0f} square metres shown, {mixed:.0f} trodden, seconds within {gap} are one;',len(code.encode()),'bytes in all')
if __name__=='__main__':main()
