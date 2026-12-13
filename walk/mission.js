// The catalogue dates events, never shutter releases. All times below are
// mission elapsed seconds. Frame identifiers survive changes to the hanging.
const ranges = [
  [0,32,'photo-s69-39959:39961'],
  [0,193,'photo-s69-39957'],
  [0,710,'photo-s69-39370 photo-s69-40595'],
  [0,12244,'photo-as11-36-5293:5309'],
  [0,273348,'photo-as11-36-5291:5292'],
  [162,193,'photo-s69-39958'],
  [10213,273348,'photo-as11-36-5310:5404'],
  [10213,360721,'photo-as11-36-5405:5432'],
  [272990,360721,'photo-as11-44-6540:6564'],
  [272990,369940,'photo-as11-37-5433:5437 photo-as11-37-5439:5448 photo-as11-40-5844:5846'],
  [272990,487574,'photo-as11-38-5556:5609 photo-as11-41-5971:6101 photo-as11-41-6109:6133 photo-as11-41-6136:6159 photo-as11-42-6167:6168 photo-as11-42-6179 photo-as11-42-6195 photo-as11-42-6201:6202 photo-as11-42-6204:6326 photo-as11-42-6329:6348 photo-as11-43-6349:6539 photo-as11-44-6601:6620'],
  [360720,369940,'photo-as11-44-6565:6600'],
  [369185,369940,'photo-s69-39600:39601'],
  [369939,447721,'photo-as11-37-5459:5555 photo-as11-39-5737:5843'],
  [369940,392400,'photo-as11-37-5449:5458'],
  [392853,401953,'photo-as11-40-5847:5882 photo-as11-40-5882a photo-as11-40-5883:5970 witness-as11-45-6704 witness-as11-45-6706 witness-as11-45-6709 witness-as11-45-6712 witness-s69-39590 witness-s69-39593 witness-s69-39815 witness-s69-39817'],
  [447720,460981,'photo-as11-44-6621:6643'],
  [460980,702186,'photo-as11-44-6644:6652'],
  [487422,702186,'photo-as11-38-5613:5691 photo-as11-38-5693:5703 photo-as11-38-5705:5712 photo-as11-38-5719:5732 photo-as11-44-6653:6696'],
  [703115,703575,'photo-s69-41567 photo-usn-a11-splash'],
]

function* photos(spec){
  for(const token of spec.split(' ')){
    const [name,last]=token.split(':')
    const id='record-'+name
    yield id
    if(last){
      const stem=id.slice(0,id.lastIndexOf('-')+1)
      for(let n=Number(id.slice(stem.length))+1;n<=Number(last);n++)yield stem+n
    }
  }
}

const events=new Map()
for(const [lo,hi,spec] of ranges)for(const id of photos(spec)){
  if(events.has(id))throw Error('Ambiguous event for '+id)
  events.set(id,[lo,hi])
}

export function clockOrder(v,bounds){
  if(!bounds)return 'unknown'
  const [lo,hi]=bounds,first=v.start-v.uncertainty,last=v.end+v.uncertainty
  if(last<lo)return 'before'
  if(first>hi)return 'after'
  if(first>=lo&&last<=hi)return 'within'
  return 'uncertain'
}

// An onset in the technical air-to-ground transcript has one second
// uncertainty. The upper bound is the next turn or a conservative display
// cutoff. The words can occur many seconds after the start of the turn.
const rackTurns=new Map([
  ['radio-2-13-395700-4668928', [395992, 395997, 389, 'got a picture']],
  ['radio-1-15-412020-7218176', [412471, 412476, 428, 'left of the shadow']],
  ['radio-1-15-393360-7317504', [393818, 393824, 379, 'foot of the ladder']],
  ['radio-1-15-370200-8459264', [370728, 370735, 322, 'orbiting base']],
  ['radio-1-15-370200-5246464', [370516, 370536, 321, 'football field']],
  ['radio-1-15-702600-4910592', [702907, 702912, 625, 'apollo 11']],
  ['radio-1-14-367800-5487616', [368141, 368143, 308, 'houston columbia']],
  ['radio-1-14-370200-6059520', [370562, 370582, 321, 'every variety of rock']],
  ['radio-1-15-368400-7819776', [368888, 368894, 310, 'powered descent']],
  ['radio-1-15-0-3442176', [216, 222, 4, 'gave me a window']],
  ['radio-1-15-369000-7982592', [369500, 369503, 313, 'earth right out our front window']],
])

export function checkTurn(v){
  const match=/^radio-([12])-(\d\d)-(\d+)-(\d+)$/.exec(v.id)
  if(!match||!v.channel?.startsWith('HR'+match[1]+'.'+match[2]+' ')||
     !/^[a-f0-9]{64}$/.test(v.sha)||!v.printed?.trim()||!v.role?.trim()||
     !Number.isInteger(v.page)||v.page<1||v.uncertainty!==2.5||
     ![v.start,v.end,v.met,v.bound].every(Number.isFinite)||
     v.end<=v.start||v.bound<=v.met||v.end<=v.met||v.start>=v.bound||
     Math.abs(v.start-Number(match[3])-Number(match[4])/16000)>.00051)
    throw Error('Unverified tape or transcript interval for '+v.id)
}

// A duplicate channel can carry exactly the same words. Suppress these
// reviewed equivalents without losing the channel actually played.
const parallels=[
  ['radio-1-15-370200-8459264','radio-2-17-370200-8459264'],
  ['radio-1-15-370200-5246464','radio-2-17-370200-5246976'],
  ['radio-1-14-370200-6059520','radio-2-16-370200-6060032']
]
export function heardOnAnyChannel(id,has){
  return (parallels.find(pair=>pair.includes(id))??[id]).some(has)
}

const words=text=>text?.toLowerCase().replace(/[^a-z0-9]+/g,' ')

export function missionIndex(voices,point){
  const probes=new Map()
  function add(photo,v,kind,preferred=false){
    if(!events.has(photo))throw Error('Unknown photographic record '+photo)
    const list=probes.get(photo)??[]
    list.push({v,kind,preferred,order:clockOrder(v,events.get(photo))})
    probes.set(photo,list)
  }
  for(const v of voices){
    const turn=rackTurns.get(v.id)
    if(!turn||turn[0]!==v.met||turn[2]!==v.page||!words(v.heard)?.includes(turn[3])||
       !words(v.printed)?.includes(turn[3])||
       v.relation!=='thematic'||!v.photos.includes(v.anchor)||
       v.preference?.some(i=>!v.photos.includes(i)))
      throw Error('Unverified image association')
    checkTurn({...v,bound:turn[1]})
    for(const i of v.photos)add(point(i).id,v,i===v.anchor?'anchor':'subject',v.preference?.includes(i))
  }
  for(const v of comparisons){
    checkTurn(v)
    if(v.frame)add('record-'+v.frame,v,'frame')
    else for(const photo of photos(v.frames))add(photo,v,'fallback')
  }
  function choose(pair,heard){
    if(!pair)return
    const primary=probes.get(pair[0]),other=probes.get(pair[1])
    if(!primary)return
    // The inscriptions belong to the rack. For an unmarked print prefer
    // an unheard, individually reviewed comparison. Among subject matches
    // use the event window, then the facing print, then SigLIP 2.
    const fixed=primary.find(e=>e.kind==='anchor')
    if(fixed)return fixed.v
    const shared=e=>other?.some(o=>o.v.id===e.v.id)??false
    const score=e=>[!heard(e.v),e.kind==='frame',e.kind!=='fallback',
      e.order==='within',shared(e),e.preferred]
    const choices=primary.map(e=>({v:e.v,rank:score(e)}))
    choices.sort((a,b)=>{
      for(let i=0;i<a.rank.length;i++)if(a.rank[i]!==b.rank[i])return a.rank[i]?-1:1
      return 0
    })
    return choices[0].v
  }
  return {choose,probes}
}

export function evidence(v,photo){
  const event=events.get(photo)
  const order=clockOrder(v,event)
  return {relation:'thematic',order,event,exposureMET:null,
    tape:{start:v.start,end:v.end,uncertainty:v.uncertainty,channel:v.channel},
    transcript:{met:v.met,uncertainty:1,page:v.page,role:v.role,excerpt:v.printed}}
}

// Reviewed comparisons keyed by catalogue ID. Printed excerpts were checked
// against transcript scans, including turns where OCR omitted words. For the
// call spanning PDF pages 393–394 the excerpt is on 394. The final four rows
// attach a subject to a set of photographs, without identifying a particular
// object, speaker in the image or exposure time.
export const comparisons=[
  {
    frame:"photo-as11-37-5451", motif:"Before the shadow settled",
    id:"radio-1-15-369600-3916800", channel:"HR1.15 CAPCOM R", start:369844.8, end:369846.592, uncertainty:2.5,
    sha:"3cd69d3bdbeefd06d1be7a17ba610ffb75c91240748c3c5e40c5a0f8e50363ba",
    met:369844, bound:369847, page:317, role:"LMP",
    printed:"Watch your shadow out there.",
    note:"Trace the outline at lower right up to the window edge. The warning came during descent. The window panorama came after landing."
  },
  {
    frame:"photo-as11-39-5789", motif:"Where the ground brightens",
    id:"radio-1-15-370200-6134272", channel:"HR1.15 CAPCOM R", start:370583.392, end:370589.088, uncertainty:2.5,
    sha:"69c2df12e7fd394c980be01a5fe1de517237ed96d63eb8043a284157e39efff7",
    met:370562, bound:370607, page:321, role:"LMP",
    printed:"it varies pretty much depending on how you're looking relative to the zero-phase point.",
    note:"Look for the pale patch just beyond the shadow. The pilot describes how the viewing angle changes surface colour. The angle of this black-and-white photograph is unknown."
  },
  {
    frame:"photo-as11-39-5783", motif:"Rocks beyond the window",
    id:"radio-2-16-370200-6060032", channel:"HR2.16 SPAN", start:370578.752, end:370581.504, uncertainty:2.5,
    sha:"c9718451c23d7cb9a44946be6396e3537b7f2251797c6ffc7d1039a2b2b10ada",
    met:370562, bound:370607, page:321, role:"LMP",
    printed:"every variety of rock you could find.",
    note:"Compare the bright isolated rocks at upper left with the cluster near the horizon. We cannot identify the individual rocks in the call."
  },
  {
    frame:"photo-as11-37-5449", motif:"Through the left window",
    id:"radio-2-28-370800-3789312", channel:"HR2.28 LM EECOM", start:371036.832, end:371045.6, uncertainty:2.5,
    sha:"cb87bdc95d3a90b47ee777104609f573a62d680388c923756fd04fbd3acff313",
    met:371035, bound:371094, page:323, role:"CDR",
    printed:"area out the left-hand window is a relatively level plain",
    note:"Follow the thruster out to the plain. The commander described this side of Eagle before the later window panorama."
  },
  {
    frame:"photo-as11-40-5912", motif:"Edges in the sunlight",
    id:"radio-1-15-370800-4395008", channel:"HR1.15 CAPCOM R", start:371074.688, end:371079.072, uncertainty:2.5,
    sha:"c3bd09f2ed5f73ac37a88e3fbe14bc255b6fe299218a3c3389fa62a3973c7dc4",
    met:371035, bound:371094, page:323, role:"CDR",
    printed:"and have angular edges.",
    note:"Inspect the sharply lit facets on the rocks in the foreground. The earlier report describes blocks seen from Eagle. Individual blocks cannot be matched."
  },
  {
    frame:"photo-as11-44-6633", motif:"Keep Columbia ready",
    id:"radio-2-17-370200-8459264", channel:"HR2.17 Booster L", start:370728.704, end:370732.832, uncertainty:2.5,
    sha:"dcb7138b1a772aa623574761ef96e3b346ddf35b624593212c99d5feed8f862a",
    met:370728, bound:370735, page:322, role:"CDR",
    printed:"Just keep that orbiting base ready for us up there now.",
    note:"Eagle returns over the curved horizon. Hear the request to Columbia while the two crews were still apart."
  },
  {
    frame:"photo-as11-44-6595", motif:"News reaches Columbia",
    id:"radio-1-15-369600-7965184", channel:"HR1.15 CAPCOM R", start:370097.824, end:370103.712, uncertainty:2.5,
    sha:"d73ad441abe99b63340c2d78bcba966d01734f333f6c3329d369f2b547d3f6a2",
    met:370099, bound:370106, page:320, role:"CC",
    printed:"He has landed, Tranquility Base. Eagle is at Tranquility.",
    note:"The landing legs are visible against dark space in this view from Columbia. Houston reported the landing to Columbia later."
  },
  {
    frame:"photo-as11-44-6622", motif:"A relay before reunion",
    id:"radio-1-13-370200-8135168", channel:"HR1.13 Surgeon R", start:370708.448, end:370713.024, uncertainty:2.5,
    sha:"bea5ae30a17889266805159adbfce0ef9a771bb6ed92b3a8e78ea44d524c7767",
    met:370708, bound:370720, page:322, role:"CC",
    printed:"They ought to be able to hear you. Over.",
    note:"Find the tiny ascent stage below centre. Before Eagle returned, Houston asked Columbia to try the radio relay to the crew on the surface."
  },
  {
    frame:"photo-as11-36-5292", motif:"One in the command module",
    id:"radio-2-13-370200-7001088", channel:"HR2.13 Comm controller", start:370637.568, end:370642.688, uncertainty:2.5,
    sha:"084b5a0a20a83c28beec3d1167ac9516f288ad284ff6e978e42e50357b168e07",
    met:370639, bound:370642, page:322, role:"CMP",
    printed:"And don't forget one in the command module.",
    note:"The photograph looks inside Columbia on the outward flight. The command module pilot spoke later, after the landing. The image does not identify the voice."
  },
  {
    frame:"photo-as11-40-5924", motif:"Above the roof of Eagle",
    id:"radio-1-13-372000-2524672", channel:"HR1.13 Surgeon R", start:372157.792, end:372163.456, uncertainty:2.5,
    sha:"24da80f87194bfe65bf7ecb3313327c4c32e55aa6ec093fdb05a37e4576e33a0",
    met:372150, bound:372174, page:328, role:"CDR",
    printed:"my overhead hatch, I'm looking at the Earth.",
    note:"Earth sits above the lunar module. The commander looked through the overhead hatch. The later view from outside reverses his vantage point."
  },
  {
    frame:"photo-as11-37-5468", motif:"Upside down in Houston",
    id:"radio-2-13-393360-5932544", channel:"HR2.13 Comm controller", start:393730.784, end:393738.432, uncertainty:2.5,
    sha:"f12ee78380bfdcd7741d8c70995ac80229c3764595eaace4425e929ef08eb3eb",
    met:393731, bound:393748, page:378, role:"CC",
    printed:"currently it's upside-down on our monitor, but we can make out a fair amount of detail.",
    note:"Find the television camera beyond the flag. Houston described the orientation of the incoming TV picture. This is a separate still photographed from Eagle."
  },
  {
    frame:"photo-as11-43-6442", motif:"How white is the surface?",
    id:"radio-1-15-371400-3037184", channel:"HR1.15 CAPCOM R", start:371589.824, end:371595.04, uncertainty:2.5,
    sha:"08fca7f1b898a8781445380f5a136ad357c0b8668b83c83448b53127117bb604",
    met:371564, bound:371642, page:326, role:"CDR",
    printed:"chalky gray, as you look into the zero-phase",
    note:"Compare the bright broken rims with the pale ground. The commander was describing the landing site. This monochrome orbital view can show brightness alone."
  },
  {
    frame:"photo-as11-43-6395", motif:"Looking down from orbit",
    id:"radio-2-17-371400-2721792", channel:"HR2.17 Booster L", start:371570.112, end:371577.056, uncertainty:2.5,
    sha:"5ac92ecd8f465742bc8a1f6597fee06d093d5af2dd0da36dee7089b89db70963",
    met:371564, bound:371642, page:326, role:"CDR",
    printed:"from orbit at this Sun angle",
    note:"Follow the dark crescents across the tilted surface. The commander compares his ground view with an orbital view. The Sun angle of this frame is unknown."
  },
  {
    frame:"photo-as11-43-6537", motif:"Two minutes to loss of signal",
    id:"radio-2-24-372000-4685312", channel:"HR2.24 MOCR dynamics", start:372292.832, end:372297.408, uncertainty:2.5,
    sha:"3273369d238c2754d53f42d00341e3f7a4a29f738a4c891896429942542c2dc1",
    met:372292, bound:372308, page:328, role:"CC",
    printed:"Two minutes to LOS. You're looking great going over the hill. Over.",
    note:"The Moon fills a thin strip at the right edge. Houston warns Columbia before the radio link goes behind the Moon. The orbit of this far-side frame is unknown."
  },
  {
    frame:"photo-as11-41-6016", motif:"A sliver over the limb",
    id:"radio-1-15-369000-7982592", channel:"HR1.15 CAPCOM R", start:369498.912, end:369501.856, uncertainty:2.5,
    sha:"8461824dbd7180ef137ed06d0d73b388f553db00561b592823f9579f07ace299",
    met:369500, bound:369503, page:313, role:"LMP",
    printed:"the Earth right out our front window.",
    note:"Look for the small bright disk touching the lunar edge. Compare the orbital photograph with the lunar module pilot’s separate view through Eagle’s front window during descent."
  },
  {
    frame:"photo-as11-41-6091", motif:"Target and touchdown",
    id:"radio-1-19-370800-6547968", channel:"HR1.19 RETRO", start:371209.248, end:371212.8, uncertainty:2.5,
    sha:"c6a16ec3490daf641dd181c751fe08e71f117e6b2b6184149407ea181a4ffc23",
    met:371189, bound:371218, page:324, role:"CC",
    printed:"This is based on a targeted landing site.",
    note:"The catalogue names Landing Site 2. The update to Columbia uses the intended site. Neither source locates the actual touchdown point within the frame."
  },
  {
    frame:"photo-as11-44-6618", motif:"The place named in the call",
    id:"radio-1-15-396600-6841344", channel:"HR1.15 CAPCOM R", start:397027.584, end:397031.36, uncertainty:2.5,
    sha:"2e88e3348450d8a11c7e2ebb5c51491b7ce2742cccb13de6e5ab31fa3fc8b6c5",
    met:396990, bound:397064, page:394, role:"PRESIDENT NIXON",
    printed:"And as you talk to us from the Sea of Tranquility,",
    note:"The pale strip is a view of the Sea of Tranquility from orbit. The President names the region during the surface call. The photograph does not resolve the crew."
  },
  {
    frame:"photo-as11-38-5556", motif:"Finding a reference",
    id:"radio-1-19-370800-2396160", channel:"HR1.19 RETRO", start:370949.76, end:370960.576, uncertainty:2.5,
    sha:"dc51d8a6f19b5857a844e66a501dcd4b206976e5594fd4a164680e5b4726fc6c",
    met:370923, bound:370961, page:323, role:"CDR",
    printed:"I haven't been able to pick out the things on the horizon as a reference as yet.",
    note:"Track the rough boundary at right. The commander describes the difficulty of finding a landmark from the surface. This telephoto view is from orbit."
  },
  {
    frame:"photo-as11-38-5593", motif:"What gives a crater scale?",
    id:"radio-2-17-370200-5246976", channel:"HR2.17 Booster L", start:370527.936, end:370530.944, uncertainty:2.5,
    sha:"b0116c347e4d38960f862a6618584d160692ee7de0e43db575d61a14514c200f",
    met:370516, bound:370549, page:321, role:"CDR",
    printed:"football-field sized crater",
    note:"The two sharply lit hollows fill the telephoto frame. The commander estimated a crater’s size during descent. These are different craters without a familiar scale."
  },
  {
    frame:"photo-as11-40-5881", motif:"Small crater at the landing site",
    id:"radio-1-17-370800-4191744", channel:"HR1.17 EECOM", start:371061.984, end:371066.08, uncertainty:2.5,
    sha:"0afc272cb633f053cebb5c34067cfce7345f0fb6e80c01ddddcc052fe858dc6a",
    met:371035, bound:371094, page:323, role:"CDR",
    printed:"craters around the area.",
    note:"Trace the shallow rim above the stones. Before the moonwalk the commander described many small craters. The dimensions of this one remain unknown."
  },
  {
    frame:"photo-as11-41-6141", motif:"Relief at a low Sun angle",
    id:"radio-1-13-370800-4815360", channel:"HR1.13 Surgeon R", start:371100.96, end:371106.944, uncertainty:2.5,
    sha:"b16fbeb7c25bf8b24a7045db5fdffc9f87383be37505ac92ffce7c79ef9ac343",
    met:371101, bound:371111, page:324, role:"CMP",
    printed:"at that very low Sun angle. It looked rough as a cob then.",
    note:"Compare the white rims with the long black shadows on the far side. The command module pilot was recalling the landing area. The exact illumination here is unknown."
  },
  {
    frame:"photo-as11-43-6510", motif:"Which orbit loses contact?",
    id:"radio-2-17-392760-3248640", channel:"HR2.17 Booster L", start:392963.04, end:392967.648, uncertainty:2.5,
    sha:"97c246b0d35230d1d250502d70ad67786d892071bdb4f2f35cdc3ed7eae87e7a",
    met:392963, bound:392975, page:374, role:"CC",
    printed:"Make that for the next orbit. You already have the AOS/LOS for this orbit.",
    note:"This view looks west across the far side. Houston corrects which orbit a loss-of-signal time belongs to. This frame cannot be assigned to either pass."
  },
  {
    frame:"photo-as11-44-6696", motif:"A wish for the return",
    id:"radio-1-15-396600-7278080", channel:"HR1.15 CAPCOM R", start:397054.88, end:397057.024, uncertainty:2.5,
    sha:"0c7b649db1bb40146889b8e133f9db44e7492d5099d213ecc62591b9afd080d0",
    met:396990, bound:397064, page:394, role:"PRESIDENT NIXON",
    printed:"you will return safely to Earth.",
    note:"Earth fills the lower right of this homeward view. During the earlier call the President spoke of prayers for a safe return. The clipped phrase ends that sentence."
  },
  {
    frame:"photo-as11-36-5319", motif:"What Houston could only imagine",
    id:"radio-2-17-372000-2786304", channel:"HR2.17 Booster L", start:372174.144, end:372178.944, uncertainty:2.5,
    sha:"1c43fd6b53a94294f53b9977a95d33eaae28e4c979ea9f5ecf905606e59fe69c",
    met:372174, bound:372292, page:328, role:"CC",
    printed:"Must be a beautiful sight. Over.",
    note:"The curved Earth nearly fills the lower half of this outward view. Later, Houston responded to the commander’s description of Earth seen from the lunar surface."
  },
  {
    frames:"photo-as11-37-5451 photo-as11-37-5453:5455 photo-as11-37-5458 photo-as11-37-5460:5466 photo-as11-37-5469 photo-as11-37-5474:5479 photo-as11-37-5484:5494 photo-as11-37-5496 photo-as11-37-5501:5502 photo-as11-37-5505 photo-as11-37-5510 photo-as11-37-5513:5515 photo-as11-37-5521:5527 photo-as11-37-5540:5543 photo-as11-39-5737:5741 photo-as11-39-5749:5751 photo-as11-39-5760:5765 photo-as11-39-5771:5783 photo-as11-39-5785:5792 photo-as11-39-5795 photo-as11-39-5798:5800 photo-as11-39-5802:5806 photo-as11-39-5811:5816 photo-as11-39-5819:5834 photo-as11-39-5836:5839 photo-as11-40-5882 photo-as11-40-5882a photo-as11-40-5903 photo-as11-40-5906 photo-as11-40-5930 photo-as11-40-5941 photo-as11-44-6668:6689",
    motif:"Watch your shadow",
    id:"radio-1-15-369600-3916800", channel:"HR1.15 CAPCOM R", start:369844.8, end:369846.592, uncertainty:2.5,
    sha:"3cd69d3bdbeefd06d1be7a17ba610ffb75c91240748c3c5e40c5a0f8e50363ba",
    met:369844, bound:369847, page:317, role:"LMP",
    printed:"Watch your shadow out there.",
    note:"The crew were descending. Only the word “shadow” is clear on the tape."
  },
  {
    frames:"photo-as11-37-5437 photo-as11-37-5486:5489 photo-as11-37-5500 photo-as11-37-5505 photo-as11-37-5528:5534 photo-as11-39-5737:5741 photo-as11-39-5745:5747 photo-as11-39-5749:5751 photo-as11-39-5753:5755 photo-as11-39-5759:5792 photo-as11-39-5794:5795 photo-as11-39-5797:5843 photo-as11-40-5847:5849 photo-as11-40-5905 photo-as11-40-5912:5913 photo-as11-40-5933:5934 photo-as11-40-5937:5938 photo-as11-40-5961:5962",
    motif:"The landing exchange",
    id:"radio-1-15-369600-5804544", channel:"HR1.15 CAPCOM R", start:369962.784, end:369973.184, uncertainty:2.5,
    sha:"c704599729c8f9af1f9ddeb2c41c08e0461a726716069553314d7f5f6e276ab1",
    met:369964, bound:369966, page:319, role:"CDR",
    printed:"THE EAGLE HAS LANDED.",
    note:"The call names Tranquility Base. The tape continues into Houston’s reply."
  },
  {
    frames:"photo-as11-37-5474:5479 photo-as11-40-5877:5879",
    motif:"Lunar dust",
    id:"radio-1-15-369600-5101568", channel:"HR1.15 CAPCOM R", start:369918.848, end:369920.192, uncertainty:2.5,
    sha:"6f06fa08209b14d232933f689b0894e0ba92d0def314d9d6e5de6ffccc2c2d43",
    met:369917, bound:369921, page:318, role:"LMP",
    printed:"40 feet, down 2 1/2. Kicking up some dust.",
    note:"The pilot described dust rising as Eagle descended. The print shows the surface."
  },
  {
    frames:"photo-s69-39600:39601",
    motif:"Reading on 1202",
    id:"radio-2-13-369000-8456192", channel:"HR2.13 Comm controller", start:369528.512, end:369531.072, uncertainty:2.5,
    sha:"e10ad035aab3a0e27d901956f8d95353840a82d031333865b4ec6b753ae0b8ea",
    met:369528, bound:369533, page:314, role:"CDR",
    printed:"Give us a reading on the 1202 PROGRAM ALARM.",
    note:"The crew asked Houston about the alarm. The photograph shows the control room."
  },
]
