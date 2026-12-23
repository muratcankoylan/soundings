// The sky over Tranquility Base at any second from the landing to the year 2100:
// short series after Jean Meeus, Astronomical Algorithms, and Cassini's laws for the
// way in which the Moon turns. They stay within a twentieth of a degree of a full
// calculation, see tests/moon-today.test.js.
import {SITE,SKYLINE} from './frame.js'

const LAUNCH=Date.UTC(1969,6,16,13,32),AU=149597871,DEG=Math.PI/180
const sin=a=>Math.sin(a*DEG),cos=a=>Math.cos(a*DEG),bearing=(y,x)=>Math.atan2(y,x)/DEG,asin=x=>Math.asin(x)/DEG
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],long=v=>Math.sqrt(dot(v,v)),minus=(a,b)=>a.map((x,i)=>x-b[i])

// The clock counts every second. The calendar has left out 29 since the launch, nearly
// all as leap seconds. These are the half years since 1972 that began after one.
const leaps=[1,2,4,6,8,10,12,14,16,19,21,23,27,32,36,38,41,43,45,48,51,54,68,74,81,87,90]
function skipped(ms){
  const d=new Date(ms),half=d.getUTCFullYear()*2-3944+(d.getUTCMonth()>5)
  return half<0?0:2.438+leaps.filter(l=>l<=half).length
}
export const clockOf=ms=>(ms-LAUNCH)/1000+skipped(ms)
export const dateOf=seconds=>new Date(LAUNCH+(seconds-skipped(LAUNCH+seconds*1000))*1000)

// How often each of four angles counts, then degrees along the ecliptic and kilometres.
const along=[0,0,1,0,6.2888,-20907, 2,0,-1,0,1.274,-3701, 2,0,0,0,.6583,-2956, 0,0,2,0,.2136,-570, 0,1,0,0,-.185,0, 0,0,0,2,-.1143,0,
  2,0,-2,0,.0588,244, 2,-1,-1,0,.057,-151, 2,0,1,0,.0533,-173, 2,-1,0,0,.0458,-203, 0,1,-1,0,-.0409,-129, 1,0,0,0,-.0347,109, 0,1,1,0,-.0304,105,
  2,0,0,-2,.0153,10, 0,0,1,2,-.0125,0, 0,0,1,-2,.0111,80, 4,0,-1,0,.0107,-35, 0,0,3,0,.0101,-23, 4,0,-2,0,.0086,-22, 2,1,-1,0,-.0079,24, 2,1,0,0,-.0068,30]
// The same, and degrees above it.
const above=[0,0,0,1,5.1283, 0,0,1,1,.2806, 0,0,1,-1,.2777, 2,0,0,-1,.1732, 2,0,-1,1,.0554, 2,0,-1,-1,.0463, 2,0,0,1,.0325, 0,0,2,1,.0172,
  2,0,1,-1,.0093, 0,0,2,-1,.0088, 2,-1,0,-1,.0082]
const point=(lon,lat,r)=>[r*cos(lat)*cos(lon),r*cos(lat)*sin(lon),r*sin(lat)]
// The same direction in axes that are turned by so many degrees about the first, second or third of them.
const turn=(v,i,a)=>{const j=(i+1)%3,k=(i+2)%3,o=[...v];o[j]=v[j]*cos(a)+v[k]*sin(a);o[k]=v[k]*cos(a)-v[j]*sin(a);return o}
const axes=[[1,0,0],[0,1,0],[0,0,1]]

// Moon and Sun as seen from the middle of the Earth, along the ecliptic of that day.
// 'here' turns such a direction into one at the site: up, east and north.
function stand(seconds){
  const t=-11125.935651+seconds/86400 // days since the first noon of the year 2000
  const a=[297.8502+12.19074912*t,357.5291+.98560028*t,134.9634+13.06499295*t,93.2721+13.22935024*t],[,M,A,F]=a
  const sum=(list,wide,use)=>{for(let i=0;i<list.length;i+=wide)use(list[i]*a[0]+list[i+1]*M+list[i+2]*A+list[i+3]*F,i+4)}
  let lon=218.3196+13.17639627*t,lat=0,km=384999
  sum(along,6,(x,i)=>{lon+=along[i]*sin(x);km+=along[i+1]*cos(x)});sum(above,5,(x,i)=>{lat+=above[i]*sin(x)})
  // The Moon's axis leans by a degree and a half, away from the node of its orbit. The
  // small terms are its own wobble. The rest of its libration is only how it looks from here.
  const here=v=>[[2,125.0445-.052953768*t],[0,-1.5427+.0278*cos(A)-.0068*cos(A-2*F)],[1,.0278*sin(A)+.0068*sin(A-2*F)],[2,F+180+.0252*sin(M)+SITE.lon],[1,-SITE.lat]]
    .reduce((v,[i,a])=>turn(v,i,a),v)
  return {t,here,moon:point(lon,lat,km),sun:point(280.4585+.98564735*t+1.9128*sin(M)+.0199*sin(2*M),0,AU*(1.00014-.01669*cos(M)-.00014*cos(2*M)))}
}
const compass=v=>({azimuth:(bearing(v[1],v[2])+360)%360,elevation:asin(v[0]/long(v))})
// The same numbers as in ephemeris.js.
export function sky(seconds){
  const {t,here,moon,sun}=stand(seconds)
  const e=here(moon.map(x=>-x)),s=here(minus(sun,moon));e[0]-=1735.47;s[0]-=1735.47 // from the middle of the Moon to the site
  const km=long(e),u=e.map(x=>x/km),day=minus(s,e)
  // The Earth's three axes: Greenwich at the equator, 90 degrees east of it, the pole.
  const globe=axes.map(v=>here(turn(turn(v,2,-280.4606-360.98564737*(dateOf(seconds)/864e5-10957.5)),0,23.4393-3.56e-7*t)))
  const place=v=>[bearing(dot(v,globe[1]),dot(v,globe[0])),asin(dot(v,globe[2])/long(v))],[longitude,latitude]=place(e.map(x=>-x)),[noon,season]=place(day)
  const leans=v=>bearing(v[1]*u[2]-v[2]*u[1],v[0]-dot(v,u)*u[0])
  return {
    time:seconds,sun:{...compass(s),width:2*asin(695700/long(s))},
    earth:{...compass(e),width:2*asin(6378.137/km),km,lit:(1-dot(day,u)/long(day))/2,limb:leans(day),north:leans(globe[2]),longitude,latitude,noon,season}
  }
}

// Five planets: size of the orbit, how far it is from a circle, its tilt, where the
// planet was in 2000, degrees a day, the point nearest to the Sun, the node; magnitude, and
// how much is lost for each degree of the phase. Saturn is without its rings.
const planets=[[.387095,.20565,7.0026,252.2533,4.0923387,77.522,48.277,-.42,.029],[.723336,.00676,3.3943,181.9798,1.60213050,131.52,76.57,-4.45,.017],
  [1.523765,.09341,1.8466,-4.548,.52403247,-23.752,49.436,-1.52,.016],[5.20185,.04825,1.3025,34.3948,.08308507,14.981,100.537,-9.4,.005],[9.54451,.05388,2.49,49.9615,.03347545,92.649,113.562,-8.9,.044]]
// For stars.js, whose stars lie along the ecliptic of 2000: where those three axes point
// at the site, as x, y and z, and the planets among the stars, with their magnitudes.
export function heavens(seconds){
  const {t,here,moon,sun}=stand(seconds),since=.0000382470*t,toSun=turn(minus(sun,moon),2,since).map(x=>x/AU)
  return {
    axes:axes.map(v=>{const [up,east,north]=here(turn(v,2,-since));return [east,up,-north]}),
    planets:planets.map(([a,e,tilt,at,speed,near,node,bright,dim])=>{
      const M=at+speed*t-near;let E=M
      for(let i=0;i<9;i++)E=M+e*sin(E)/DEG
      const p=turn(turn(turn([a*(cos(E)-e),a*Math.sqrt(1-e*e)*sin(E),0],2,node-near),0,-tilt),2,-node),v=p.map((x,i)=>x+toSun[i]),r=long(p),d=long(v)
      return [...v.map(x=>x/d),bright+5*Math.log10(r*d)+dim*Math.acos(dot(p,v)/r/d)/DEG]
    })
  }
}

// It is day as long as the upper edge of the Sun can be seen over the skyline.
export const skyline=({azimuth},rim=SKYLINE)=>azimuth<180?rim.east:rim.west
const edge=(seconds,rim)=>{const {sun}=sky(seconds);return sun.elevation+sun.width/2>skyline(sun,rim)}
function turning(seconds,step,rim){
  const day=edge(seconds,rim);let from=seconds,to=seconds
  do{from=to;to+=step}while(edge(to,rim)===day)
  // Found so closely that the answer does not change while the clock runs.
  while(Math.abs(to-from)>.1){const m=(from+to)/2;if(edge(m,rim)===day)from=m;else to=m}
  return {kind:day===step>0?'sunset':'sunrise',seconds:to}
}
// Day or night there, since when and for how long, how much of the Earth is lit for
// somebody there, and how much of the Moon for somebody here.
export function tonight(seconds,rim=SKYLINE){
  const {sun,earth}=sky(seconds),{moon,sun:s}=stand(seconds),out=minus(moon,s)
  return {day:edge(seconds,rim),sun:sun.elevation,next:turning(seconds,86400,rim),last:turning(seconds,-86400,rim),earth:earth.lit,moon:(1+dot(moon,out)/long(moon)/long(out))/2}
}
