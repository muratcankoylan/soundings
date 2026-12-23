// The sky over Tranquility Base outside the hours of the mission, against a full
// calculation: astropy's ephemeris with the Moon's librations after the IAU. The same
// calculation with JPL's DE421 differs from it by less than a hundredth of a degree.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {FIRST,LAST,sky} from '../walk/moon/ephemeris.js'
import {sky as later,clockOf,dateOf,tonight,heavens} from '../walk/moon/today.js'
import {starList} from '../walk/moon/stars.js'
import {createSun} from '../walk/moon/sun.js'
import {createSky} from '../walk/moon/sky.js'
import {createRegolith} from '../walk/moon/regolith.js'
import {CELLS,WIDECELLS,FARCELLS,SPAN,groundFrom} from '../walk/moon/ground.js'
import {pieces,collect} from '../walk/moon/make.js'
import {SKYLINE,RADIUS,toward} from '../walk/moon/frame.js'

const DEG=Math.PI/180
const way=(azimuth,elevation)=>[Math.cos(elevation*DEG)*Math.sin(azimuth*DEG),Math.sin(elevation*DEG),-Math.cos(elevation*DEG)*Math.cos(azimuth*DEG)]
const apart=(a,b)=>2*Math.asin(Math.min(1,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])/2))/DEG
const round=(a,b)=>Math.abs(((a-b+180)%360+360)%360-180)

// Seconds since 1970 and since the launch; bearing and height of the Sun, of the Earth;
// share of the Earth that is lit; its bright edge and its north, clockwise from up; the
// place below the Moon, the place below the Sun; widths of Sun and Earth; kilometres.
// Ten moments up to 1972, forty-four from 2026 to 2060, four up to 2100.
const truth=[
  [-13409285,1143595.03,271.05,60.05,279.43,69.45,.008,204.7,115,84.24,-18.9,-106.38,18.66,.524,2.04,358214],
  [-9688450,4864430.15,87.22,-74.07,264.9,62.81,.99,183.2,64.8,-142.17,10.25,-132.24,4.76,.531,1.848,395539],
  [-5366881,9185999.28,268.75,4.45,252.09,67,.279,161.4,68.9,105.33,27.8,-142.07,-13.95,.536,1.819,401738],
  [-3861127,10691753.32,91.95,27.91,273.3,70.59,.427,1.2,112.7,167.44,-11.63,64.28,-18.97,.539,1.966,371779],
  [9783940,24336820.73,271.05,30.14,282.59,61.16,.076,199.1,90.2,-55.91,-26.21,93.14,12.73,.529,1.94,376700],
  [12499960,27052840.81,271.46,6.41,277.47,66.09,.25,186.9,109.2,-179.02,-21.98,-63.96,20.96,.525,1.994,366493],
  [21190438,35743319.07,89.73,-37.21,276.84,62.49,.951,13.2,73.7,108.68,-4.96,86.39,7.69,.53,1.821,401488],
  [37463261,52016142.56,270.53,84.55,271.47,68.21,.02,359.7,71.6,130.11,9.59,-34.3,-4.21,.535,1.809,403957],
  [75425596,89978478.44,88.71,52.38,286.27,69.91,.229,12.7,82.2,-51.38,-6.27,-174.15,20.56,.526,1.821,401317],
  [93574481,108127364.44,255.76,85.06,258.12,65.39,.029,359.4,89.6,-35.99,24.9,165.59,-23.41,.54,2.049,356683],
  [1768967877,1783520786.44,90.77,-33.89,271.59,61.19,.945,1.5,109.9,150.82,-12.97,123.32,-19.91,.543,1.893,386118],
  [1778315133,1792868042.44,271.92,-23.77,274.09,59.87,.446,182,108.3,-37.95,-18.96,52.73,17.4,.528,1.853,394477],
  [1811015183,1825568092.44,271.43,42,281.36,68.56,.055,196.4,98.6,91.44,-27.05,-117.41,20.46,.525,1.83,399387],
  [1875682797,1890235706.44,279.07,-82.77,256.78,63.89,.92,175,95.9,39.52,20.45,74.84,22.96,.526,1.824,400710],
  [1892700492,1907253401.44,269.72,34.8,276.37,60.91,.053,192.3,85.2,-64.55,17.73,87.73,-23.42,.541,1.877,389495],
  [1945528214,1960081123.44,92.53,40.23,263.56,61.27,.399,353,76.3,31.56,-20.64,-67.09,10.31,.527,1.979,369327],
  [1968504390,1983057299.44,91.18,39.34,281.78,63.57,.387,8.4,77.3,62.65,3.15,-42.49,19.76,.526,1.823,400854],
  [2034962203,2049515112.44,93.94,57.29,256.85,67.02,.214,348.8,58.4,14.71,-11.63,-108.42,23.33,.523,1.812,403474],
  [2076687876,2091240785.44,271.37,-6.55,281.83,67.96,.371,190.8,93.8,167.77,18.79,-90.03,-11.17,.535,1.99,367380],
  [2120434219,2134987128.44,268.97,-55.48,265.06,70.99,.798,177.2,98.3,107.76,-19.69,159.86,-3.25,.537,1.822,401081],
  [2120587239,2135140148.44,267.71,-77.08,272.36,68.61,.914,181.8,111.8,-149.78,-16.04,-117.84,-2.55,.537,1.808,404262],
  [2139104499,2153657408.44,88.39,-6.33,257.35,74.01,.688,348.2,78.6,-169.53,-21.25,121.1,-8.25,.535,1.926,379551],
  [2155610544,2170163453.44,268.2,21.27,260.84,73,.192,171.3,80.4,-17.17,-21.79,109,12.56,.529,1.98,369133],
  [2170699661,2185252570.44,271.54,48.56,281.88,66.14,.026,202.1,117.9,73.11,10.79,-125.43,-8.41,.533,1.806,404627],
  [2178873207,2193426116.44,269.51,-22.33,255.07,62.22,.461,166.6,55.4,-72.33,-4.25,24.14,-20.72,.542,1.97,370940],
  [2238143051,2252695960.44,89.32,-73.38,270.12,61.5,.989,178.9,79,8.82,-20.65,21.46,-22.21,.542,1.982,368834],
  [2262550447,2277103356.44,270.96,48.87,276.85,70.43,.036,190.5,117.9,46.38,2.38,-154.43,4.14,.528,2.038,358623],
  [2279331145,2293884054.44,90.35,-24.61,258.52,71.87,.837,345.4,92.6,173.33,20.51,128.41,1.84,.535,1.999,365676],
  [2289505674,2304058583.44,87.93,-26.64,256.07,69.11,.866,344.4,55.4,-101.9,10.41,-145.35,20.49,.525,1.837,397805],
  [2302515708,2317068617.44,91.57,9.09,277.2,61.34,.668,5.9,116.8,77.29,-11.79,3.71,-23.39,.542,1.943,376209],
  [2303566620,2318119529.44,268.02,23.24,252.77,71.81,.175,161.4,53.9,178.41,15.38,-53.59,-23.13,.541,1.889,387014],
  [2304891557,2319444466.44,91.36,-16.63,276.18,62.7,.847,6.4,116.3,-125.94,-9.95,-172.52,-21.18,.543,1.955,373789],
  [2354045200,2368598109.44,89.35,80.11,283.38,66.39,.082,4.4,106.2,5.65,-27.51,-140.17,16.6,.524,1.81,403829],
  [2436845819,2451398728.44,274.08,-59.93,259.97,71.96,.837,170.5,95.4,51.92,-14.89,97.5,.61,.536,1.861,392747],
  [2487055975,2501608884.44,267.21,51.79,258.19,69.71,.026,162.1,96.1,-119.99,19.96,42.84,-11.69,.534,1.841,396970],
  [2508607469,2523160378.44,90.56,-72.91,276.24,68.35,.998,160.2,95.2,-115.04,21.15,-110.18,23.16,.526,1.813,403053],
  [2512805719,2527358628.44,268.16,19.21,251.22,73.12,.212,160.3,95.3,-93.22,11.09,37.19,13.2,.526,1.955,373855],
  [2520762341,2535315250.44,270.17,-23.52,284.49,64.25,.488,193.1,84,-88.66,8.46,-.16,-19.15,.539,1.816,402476],
  [2537219029,2551771938.44,90.45,3.24,286.31,67.29,.661,16.7,87.7,-92.75,10.67,-166.65,21.28,.526,1.822,401238],
  [2545600880,2560153789.44,263.61,71.4,253.89,64.46,.005,23.3,96.4,2.13,-6.05,-170.29,8.28,.527,2.055,355703],
  [2546536581,2561089490.44,268.63,-60.55,288.14,70.7,.835,192.8,94.9,-157.47,14.92,-109.96,4.25,.53,1.827,400108],
  [2553142674,2567695583.44,269.67,87.74,270.22,69.71,.025,359.9,107.9,-116.02,16.46,82.42,-21.16,.539,1.989,367454],
  [2553539679,2568092588.44,270.53,31.99,287.94,71.14,.119,203.1,99.2,91.31,17.11,-131.36,-21.92,.539,1.889,386852],
  [2614818719,2629371628.44,270.9,25.24,287.62,69.63,.15,201.4,104.8,5.98,18.21,138,-17.3,.537,2.024,361102],
  [2618684147,2633237056.44,88.09,-20.82,258.99,60.79,.881,346.8,97.6,-82.63,-13.17,-123.93,-23.38,.543,1.838,397701],
  [2637814091,2652367000.44,268.71,21.3,269.63,60.8,.115,181.3,114.1,-52.45,-3.91,89.52,17.35,.524,1.859,393275],
  [2653459534,2668012443.44,271.04,-24.37,246.04,72.16,.571,157.1,51.2,-23.34,-12.86,61.96,-17.28,.541,1.874,390044],
  [2658340722,2672893631.44,269.03,7.85,246.88,70.82,.286,155.6,61,126.01,-17.15,-118.45,3.32,.533,1.872,390537],
  [2659789149,2674342058.44,91.4,16.78,280.21,63.11,.586,8.6,91.7,47.93,18.59,-34.72,9.63,.532,1.973,370420],
  [2696445668,2710998577.44,268.24,30.19,265.08,71.43,.125,175.9,100,93.95,-18.74,-130.26,23.18,.524,1.874,390021],
  [2708509465,2723062374.44,88.24,54.62,280.01,70.39,.212,8.3,123.1,129.93,-9.75,-.18,-13.86,.536,1.819,401896],
  [2712439148,2726992057.44,274.15,-67.74,252.18,65.47,.849,168.6,54.9,143.34,-9.07,-171.08,-23.24,.542,2.007,364189],
  [2816626053,2831178962.44,268.97,-5.65,273.82,59.72,.294,185.3,89.9,124.56,-25.02,-121.09,5.55,.532,1.915,381703],
  [2830358187,2844911096.44,87.88,-32.98,260.75,63.33,.93,348.2,60.4,-70.68,-4.44,-99.79,5.09,.53,1.812,403465],
  [2929054218,2943607127.44,269.19,-32.55,257.54,67.58,.592,170,62.5,69.74,19.8,143.42,-12.49,.536,1.981,369027],
  [3224534746,3239087655.44,269.46,39.54,256.63,71.45,.079,161.5,53.7,32.33,-5.17,-178.72,-5.02,.536,1.999,365715],
  [3850593623,3865146532.44,77.1,-82.97,253.92,68.7,.985,181.6,77.4,146.54,-19.39,161.5,-22.25,.543,2.005,364486],
  [3866596494,3881149403.44,90.89,15.26,258.38,59.59,.626,347.5,55.3,157.65,1.65,82.74,21.94,.525,1.936,377560]
]
test('Sun and Earth stand within a tenth of a degree of the full calculation',()=>{
  const most={sun:0,earth:0,face:0,noon:0,limb:0,north:0}
  for(const [,s,sa,se,ea,ee,lit,limb,north,lon,lat,noon,season,sw,ew,km] of truth){
    const {time,sun,earth}=sky(s),see=(k,v)=>{most[k]=Math.max(most[k],v)}
    assert.equal(time,s)
    see('sun',apart(way(sun.azimuth,sun.elevation),way(sa,se)));see('earth',apart(way(earth.azimuth,earth.elevation),way(ea,ee)))
    see('face',apart(way(earth.longitude,earth.latitude),way(lon,lat)));see('noon',apart(way(earth.noon,earth.season),way(noon,season)))
    see('north',round(earth.north,north))
    // A full or a new Earth has no bright edge to speak of.
    if(lit>.01&&lit<.99)see('limb',round(earth.limb,limb))
    assert.ok(Math.abs(earth.lit-lit)<.002,`lit ${earth.lit} and not ${lit}`)
    assert.ok(Math.abs(sun.width-sw)<.002&&Math.abs(earth.width-ew)<.003);assert.ok(Math.abs(earth.km-km)<300)
  }
  assert.ok(most.sun<.05,`Sun ${most.sun}`);assert.ok(most.earth<.08,`Earth ${most.earth}`)
  assert.ok(most.face<.1&&most.noon<.1,`face ${most.face}, noon ${most.noon}`);assert.ok(most.limb<.4&&most.north<.2,`limb ${most.limb}, north ${most.north}`)
})
test('the clock counts every second, also those that the calendar left out',()=>{
  assert.equal(clockOf(Date.UTC(1969,6,16,13,32)),0)
  assert.equal(clockOf(Date.UTC(1969,6,20,20,17,40)),102*3600+45*60+40)
  for(const [unix,s] of truth){
    // Before 1972 UTC ran a little slower than the second.
    const loose=unix<63072000?2.6:.02
    assert.ok(Math.abs(clockOf(unix*1000)-s)<loose,`${unix}: ${clockOf(unix*1000)} and not ${s}`)
    assert.ok(Math.abs(dateOf(s)/1000-unix)<loose);assert.ok(Math.abs(dateOf(clockOf(unix*1000))-unix*1000)<2)
  }
  // The last minute of 2016 had sixty-one seconds.
  assert.equal(clockOf(Date.UTC(2017,0,1))-clockOf(Date.UTC(2016,11,31,23,59)),61)
  assert.ok(Math.abs(clockOf(Date.UTC(2026,11,22))-(Date.UTC(2026,11,22)-Date.UTC(1969,6,16,13,32))/1000-29.44)<.01)
})
test('the mission keeps its own curves, and there is no jump where they end',()=>{
  // Two lines of the table in the notes on which the curves were built.
  for(const look of [sky,later])for(const [t,sa,se,ea,ee] of [[102.5,88.80,10.57,272.17,59.23],[124.5,88.89,21.77,274.65,58.87]]){
    const {sun,earth}=look(t*3600)
    assert.ok(apart(way(sun.azimuth,sun.elevation),way(sa,se))<.03);assert.ok(apart(way(earth.azimuth,earth.elevation),way(ea,ee))<.03)
  }
  for(const [a,b] of [[FIRST-1,FIRST],[LAST,LAST+1]]){
    const p=sky(a),q=sky(b)
    assert.ok(apart(way(p.sun.azimuth,p.sun.elevation),way(q.sun.azimuth,q.sun.elevation))<.02)
    assert.ok(apart(way(p.earth.azimuth,p.earth.elevation),way(q.earth.azimuth,q.earth.elevation))<.03)
    for(const k of ['limb','north','longitude','latitude','noon','season'])assert.ok(round(p.earth[k],q.earth[k])<.03,k)
    assert.ok(Math.abs(p.earth.lit-q.earth.lit)<.001)
  }
  for(const s of [FIRST-1,LAST+1]){const a=sky(s),b=sky(110*3600);assert.deepEqual(Object.keys(a),Object.keys(b));assert.deepEqual(Object.keys(a.sun),Object.keys(b.sun));assert.deepEqual(Object.keys(a.earth).sort(),Object.keys(b.earth).sort())}
})
test('the Sun rose there while Eagle was still on its way, and sets as calculated',()=>{
  // The upper edge of the Sun at a level horizon: 19 July 1969 at 22:46:31 UTC, a good
  // twenty-one hours before the landing, and 3 August at 17:54:27. For the hundredth
  // of a degree that the short series may be off, the Sun needs a minute or two there.
  const level={east:0,west:0},mission=tonight(110*3600,level)
  assert.equal(mission.day,true);assert.equal(mission.last.kind,'sunrise');assert.equal(mission.next.kind,'sunset')
  assert.ok(Math.abs(mission.last.seconds-292470.9)<150,`sunrise ${mission.last.seconds}`);assert.ok(Math.abs(mission.next.seconds-1570947.2)<150,`sunset ${mission.next.seconds}`)
  const now=tonight(clockOf(Date.UTC(2026,11,22,20,15)),level)
  assert.ok(now.day);assert.ok(Math.abs(now.last.seconds-1811815799)<150);assert.ok(Math.abs(now.next.seconds-1813100541.9)<150)
  // Full moon came a day and a half later.
  assert.ok(Math.abs(now.moon-.9757)<.002);assert.ok(Math.abs(now.earth-.0247)<.002)
  const dark=tonight(clockOf(Date.UTC(2027,0,8,8)),level)
  assert.equal(dark.day,false);assert.equal(dark.last.kind,'sunset');assert.equal(dark.next.kind,'sunrise');assert.ok(dark.sun<-50);assert.ok(dark.earth>.98);assert.ok(dark.moon<.01)
  // The same sunset, whenever somebody asks for it.
  assert.ok(Math.abs(dark.last.seconds-now.next.seconds)<1);assert.ok(dark.next.seconds-dark.last.seconds>13*86400&&dark.next.seconds-dark.last.seconds<16*86400)
})

test('for a visitor the Sun goes behind the ridge in the west and comes over the plain in the east',()=>{
  const site=collect([...pieces()]),{height}=groundFrom(site.ground),eye=height(0,0)+1.64
  const rim=azimuth=>{
    const [x,z]=toward(azimuth);let most=-90
    for(let d=2;d<9000;d*=1.004)most=Math.max(most,Math.atan((height(x*d,z*d)-d*d/2/RADIUS-eye)/d)/DEG)
    return most
  }
  // The Sun never goes down or comes up farther than two degrees from west or east.
  for(const a of [268,269,270,271,272]){
    assert.ok(Math.abs(rim(a)-SKYLINE.west)<.15,`west ${a}: ${rim(a)}`);assert.ok(Math.abs(rim(a-180)-SKYLINE.east)<.15,`east ${a-180}: ${rim(a-180)}`)
  }
  const almanac=tonight(clockOf(Date.UTC(2026,11,23)),{east:0,west:0}),{next}=tonight(clockOf(Date.UTC(2026,11,23))),dawn=tonight(next.seconds+3600).next
  assert.equal(next.kind,'sunset');assert.equal(dawn.kind,'sunrise')
  assert.ok(Math.abs((almanac.next.seconds-next.seconds)/3600-4)<.4,`${(almanac.next.seconds-next.seconds)/3600} hours`)
  assert.equal(dateOf(next.seconds).toISOString().slice(0,13),'2026-12-29T08');assert.equal(dateOf(dawn.seconds).toISOString().slice(0,13),'2027-01-13T05')
})

// Pole star, Sirius, the three of Orion's belt, then Mercury, Venus, Mars, Jupiter and
// Saturn, as bearing and height at the site, at five moments.
const night=[
  [642480.0,[[3.43,22.81],[153.67,45.66],[170.74,65.21],[173.1,66.15],[175.37,67.21],[86.45,47.52],[226.87,87.85],[104.26,-72.85],[88.81,-11.18],[267.16,48.23]]], // 1969-07-24 00:00
  [1813303709.4,[[18.27,14.37],[131.77,19.37],[122.44,39.47],[122.02,40.79],[121.34,42.08],[267.23,-29.33],[280.08,-75.49],[86.33,-30.55],[88.94,-17.23],[266.28,59.12]]], // 2026-12-31 21:00
  [1813948109.4,[[343.15,16.06],[214.67,39.82],[240.45,33.22],[241.75,32.41],[243.17,31.73],[95.24,-64.33],[87.97,-13.32],[83.73,67.01],[88.54,81.56],[268.86,-38.76]]], // 2027-01-08 08:00
  [2171140109.4,[[353.43,-22.82],[215.09,-39.71],[208.78,-61.01],[207.59,-62.24],[206.65,-63.56],[95.15,-38.05],[93.01,-22],[273.92,-55.35],[271.83,-47.5],[273.35,-1.47]]], // 2038-05-04 12:00
  [2848397309.4,[[341.86,-13.53],[230.06,-16.08],[239.98,-35.86],[240.44,-37.16],[241.15,-38.43],[106.55,76.27],[93.06,78.22],[93.78,59.14],[269.38,-66.32],[267.17,-63.24]]], // 2059-10-20 03:00
]
test('the Pole star, Sirius, Orion’s belt and five planets stand where they should',()=>{
  const list=starList()
  assert.ok(list.length>900);assert.ok(list.every(s=>Math.abs(Math.hypot(s[0],s[1],s[2])-1)<1e-9))
  for(const [t,places] of night){
    const {axes,planets}=heavens(t),at=s=>[0,1,2].map(i=>axes[0][i]*s[0]+axes[1][i]*s[1]+axes[2][i]*s[2])
    const here=list.map(s=>[at(s),s])
    places.slice(0,5).forEach(([azimuth,elevation],i)=>{
      const v=way(azimuth,elevation),[best,star]=here.reduce((a,b)=>apart(a[0],v)<apart(b[0],v)?a:b)
      assert.ok(apart(best,v)<.03,`star ${i} at ${t}: ${apart(best,v)}`)
      assert.ok(Math.abs(star[3]-[2,-1.4,1.7,1.7,2.2][i])<.16,`star ${i} has magnitude ${star[3]}`)
    })
    places.slice(5).forEach(([azimuth,elevation],i)=>assert.ok(apart(at(planets[i]),way(azimuth,elevation))<.25,`planet ${i} at ${t}`))
  }
})

const stage=()=>{const sun=createSun({T,renderer:null,quality:'low'});return {sun,sky:createSky({T,sun,map:{data:new Uint8Array(4),width:1,height:1}})}}
const along=(v,{azimuth,elevation})=>apart(v.toArray(),way(azimuth,elevation))
test('while the crew was there the light is the Sun, white, and no star is drawn',()=>{
  const {sun,sky:s}=stage()
  for(let t=FIRST;t<=LAST;t+=1800){
    const now=s.set(t)
    assert.ok(along(sun.direction,now.sun)<1e-6);assert.deepEqual(sun.light.toArray(),[1,1,1])
    assert.equal(s.dusk,0);assert.equal(s.dim,1);assert.equal(s.stars.visible,false);assert.equal(s.uniforms.halo.value,0);assert.deepEqual(s.fill.toArray(),[0,0,0])
  }
})
test('at night the Earth is the light, pale blue and four times as wide',()=>{
  const {sun,sky:s}=stage(),now=s.set(clockOf(Date.UTC(2027,0,8,8)))
  assert.ok(now.sun.elevation<-50);assert.ok(along(sun.direction,now.earth)<1e-6)
  assert.ok(sun.light.b>sun.light.r*1.2);assert.ok(sun.light.g>.25&&sun.light.g<.35)
  assert.ok(sun.uniforms.moonSunHalf.value/DEG>.9);assert.equal(s.dusk,1);assert.ok(s.stars.visible)
  // The Earth keeps the true Sun: its lit half faces the Sun below the ground.
  assert.ok(s.uniforms.light.value.z>.98)
  // With less of the Earth lit there is less light, and the eye makes up for some of it.
  const half=s.set(clockOf(Date.UTC(2026,11,30,8)));assert.ok(half.earth.lit>.3&&half.earth.lit<.5);assert.ok(sun.light.g>.1&&sun.light.g<.2)
})
test('from the last sunlight to the first there is no jump and no broken number',()=>{
  const {sun,sky:s}=stage(),{next}=tonight(clockOf(Date.UTC(2026,11,22))),dawn=tonight(next.seconds+3600).next.seconds
  for(const middle of [next.seconds,dawn]){
    let before=null
    for(let t=middle-4*3600;t<middle+4*3600;t+=60){
      s.set(t)
      const {direction:d,tangent,light}=sun,lit=light.g*Math.max(d.y,.004)
      assert.ok([...d.toArray(),tangent,...light.toArray(),s.dusk,s.dim].every(Number.isFinite))
      assert.ok(tangent>.004);assert.ok(Math.abs(Math.hypot(...d)-1)<1e-9)
      if(before)assert.ok(Math.abs(lit-before.lit)<.03&&Math.abs(light.g-before.light)<.12&&Math.abs(s.dusk-before.dusk)<.5,`a jump at ${t-middle}`)
      // When the light changes places it is dark.
      if(before&&before.d.distanceTo(d)>.1)assert.ok(light.g<.04&&before.light<.04,`${before.light} and ${light.g}`)
      before={lit,light:light.g,dusk:s.dusk,d:d.clone()}
    }
    // What glows round the Sun below the horizon comes and goes with the stars, not in one second.
    const glow=t=>{s.set(t);return s.uniforms.corona.value}
    for(let t=middle-300;t<middle+300;t++)assert.ok(Math.abs(glow(t+1)-glow(t))<.05,`the corona jumps at ${t-middle}`)
    assert.equal(glow(middle+(middle===dawn?600:-600)),0);assert.ok(glow(middle)>1)
  }
  // At noon the light still has a side from which it comes.
  for(let t=clockOf(Date.UTC(2026,11,21));t<clockOf(Date.UTC(2026,11,24));t+=3600){s.set(t);assert.ok(Math.hypot(sun.direction.x,sun.direction.z)>1e-3)}
})
test('in the shade of the evening one sees by the light of the Earth, and it is never dark',()=>{
  const {sun,sky:s}=stage(),{next}=tonight(clockOf(Date.UTC(2026,11,22))),dawn=tonight(next.seconds+3600).next.seconds
  for(const [middle,step] of [[next.seconds,60],[dawn,-60]]){
    let before=0,high=0
    // From the full light of the Sun into the night, and out of the next one backward.
    for(let t=middle-12*3600*Math.sign(step);(middle+3600*Math.sign(step)-t)*step>0;t+=step){
      s.set(t);const {fill}=s,all=fill.g+(sun.direction.x**2+sun.direction.z**2<.9?sun.light.g:0)
      assert.ok(fill.toArray().every(v=>Number.isFinite(v)&&v>=0))
      // It comes slowly and stays: the Sun still throws the shadows while it grows.
      assert.ok(Math.abs(all-before)<.012,`a jump of ${all-before} at ${t-middle}`);assert.ok(all>=before-.002,`darker by ${before-all} at ${t-middle}`)
      if(sun.light.g<1)assert.ok(all>.015,`dark at ${t-middle}: ${all}`)
      before=all;high=Math.max(high,fill.g)
    }
    assert.ok(high>.1&&high<.3);assert.equal(s.fill.g,0,'at night there is only the one light')
  }
})
test('when the Earth covers the Sun the ground is dim and red',()=>{
  // The Moon was wholly in the Earth's shadow, as it will be on 26 June 2029 at 3:22 UTC.
  for(const ms of [Date.UTC(1971,1,10,7,45),Date.UTC(2026,2,3,11,34),Date.UTC(2028,11,31,16,52),Date.UTC(2029,5,26,3,22)]){
    const {sun,sky:s}=stage(),now=s.set(clockOf(ms))
    assert.ok(now.sun.elevation>55);assert.ok(sun.light.r<.15&&sun.light.r>3*sun.light.g&&sun.light.g>2*sun.light.b);assert.ok(s.uniforms.ring.value>.3);assert.equal(s.uniforms.burn.value,0)
    s.set(clockOf(ms)+6*3600);assert.deepEqual(sun.light.toArray(),[1,1,1])
  }
})
test('in the evening the hills stand in the way on the other side',()=>{
  // A wall one metre high runs north to south, and a low one through the small tiles.
  const wall=600,flat=(n,k)=>new Uint16Array(n*n*k),near=flat(CELLS,4),half=T.DataUtils.toHalfFloat,f=T.DataUtils.fromHalfFloat
  for(let j=0;j<CELLS;j++)near[(j*CELLS+wall)*4]=half(1)
  const tiles=[0,1].map(()=>{const shape=flat(16,4);for(let j=0;j<16;j++)shape[(j*16+5)*4]=half(.1);return {size:16,span:1.6,shape,shade:flat(16,2)}}),{sun}=stage()
  const {face,textures}=createRegolith({T,maps:{near,wide:flat(WIDECELLS,4),far:flat(FARCELLS,4),tiles},sun,quality:'low'})
  const at=(t,i,k)=>f(t.image.data[i+k]),rise=i=>at(textures.near,(500*CELLS+i)*4,1),step=SPAN/CELLS,small=(i,k)=>at(textures.maps[0].shade,(3*16+i)*2,k)
  const all=[textures.near,textures.wide,textures.far,...textures.maps.map(m=>m.shade)],now=()=>all.map(t=>t.image.data),morning=now(),as=morning.map(d=>d.slice())
  assert.equal(face(false),false);assert.equal(face(true),true);assert.equal(face(true),false)
  // For the last sunlight from the west the shadow lies east of the wall. The near grid is
  // drawn through a soft lens, which leaves two thirds of a wall one sample wide.
  assert.ok(Math.abs(rise(wall+8)-2/3/(8*step))<.01);assert.equal(rise(wall-8),0);assert.equal(at(textures.near,(500*CELLS+wall)*4,0),1)
  assert.ok(Math.abs(small(7,0)-.5)<.01&&Math.abs(small(7,1)-.25)<.01,`${small(7,0)}`);assert.ok(small(3,0)<.1)
  // 1969 comes back to the last bit, and neither side is worked out a second time.
  const evening=now(),sent=all.map(t=>t.version)
  assert.equal(face(false),true);now().forEach((d,i)=>{assert.equal(d,morning[i]);assert.deepEqual(d,as[i])})
  assert.equal(face(true),true);now().forEach((d,i)=>assert.equal(d,evening[i]));all.forEach((t,i)=>assert.equal(t.version,sent[i]+2))
})
