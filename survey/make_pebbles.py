#!/usr/bin/env python3
# Writes walk/moon/pebbles.js from pebbles.json, the list of the small stones round Eagle with the photographs that show each of them.
#   python3 survey/make_pebbles.py [list.json] [pebbles.js]
# The list has for each stone: x and z in metres east and south of Eagle's middle, the width d in metres, how high it is for that (share),
# how pale it is against others (tone, 0 to 3), and the frames.
import json,math,os,sys
HERE=os.path.dirname(os.path.abspath(__file__))
SOURCE=sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'pebbles.json')
TARGET=sys.argv[2] if len(sys.argv)>2 else os.path.join(HERE,'..','walk','moon','pebbles.js')
# See 'words' in walk/moon/ground.js.
LETTERS='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
# Two fields of square metres: round Eagle, and what the photographs from the rim of Little West show. West and north edge, and how many metres wide.
FIELDS=[(-26,-26,52),(46,-4,26)]
def clip(v,low,high):return max(low,min(high,v))
def four(s,x0,z0):
    size=clip(round(math.log(s['d']/.018)/math.log(1.2)),0,15);high=clip(round((s['share']-.1)/.012),0,63)
    return [clip(int((s['x']-x0)*64),0,63),clip(int((s['z']-z0)*64),0,63),size+16*clip(int(s['tone']),0,3),high]
def field(stones,x0,z0,wide):
    cells={}
    for s in stones:
        i,j=math.floor(s['x'])-x0,math.floor(s['z'])-z0
        if 0<=i<wide and 0<=j<wide:cells.setdefault(j*wide+i,[]).append(s)
    out=[];last=-1
    for k in sorted(cells):
        empty=k-last-1
        while empty>0:out.append(47+min(16,empty));empty-=min(16,empty)
        # Large ones first, so that a list cut short loses the least.
        here=sorted(cells[k],key=lambda s:-s['d'])[:47];out.append(len(here))
        for s in here:out+=four(s,x0+k%wide,z0+k//wide)
        last=k
    return ''.join(LETTERS[v] for v in out),sum(min(47,len(c)) for c in cells.values())
def main():
    source=json.load(open(SOURCE));stones=[dict(zip(source['columns'],s)) for s in source['stones']];texts=[];many=0
    for (x0,z0,wide),fine in zip(FIELDS,source['fine']):
        # How wide a stone is that measures five points in the best photograph of each square of two metres. The last letter: nobody photographed it.
        sizes=''.join(LETTERS[63 if d is None else clip(round(math.log(max(d,.02)/.02)/math.log(1.05)),0,62)] for d in fine)
        text,n=field(stones,x0,z0,wide);texts.append(f"  {{x:{x0},z:{z0},wide:{wide},fine:'{sizes}',text:'{text}'}}");many+=n
    code=f"""// The small stones round Eagle as the crew’s photographs show them, {many} of them. survey/make_pebbles.py writes
// this file from the list of what was seen in which photograph: change that, not this. stones.js says how the letters are read.
export const pebbles=[
{(','+chr(10)).join(texts)}
]
"""
    open(TARGET,'w').write(code);print(many,'stones,',len(code.encode()),'bytes')
if __name__=='__main__':main()
