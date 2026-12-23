// The stars of the Moon's night: all 962 down to magnitude 4.5, where they stood in
// 2000, and five planets. Nothing twinkles, because there is no air. From the Extended
// Hipparcos Compilation (Anderson and Francis 2012, VizieR V/137D), by way of
// d3-celestial, Copyright (c) 2015 Olaf Frohn, BSD-3-Clause: museum/licences/d3-celestial.txt.
import {heavens} from './today.js'

// Five letters a star, 30 bits: 14 for its longitude along the ecliptic, 13 for its latitude,
// 3 for its colour. The brightest come first. COUNTS says how many there are for each tenth
// of a magnitude, from -1.4 on.
const COUNTS=[1,0,0,0,0,0,0,0,1,0,0,0,0,0,3,1,1,0,1,2,1,0,2,1,1,1,2,2,2,1,4,5,6,8,6,11,10,8,7,7,10,17,21,21,20,16,20,24,26,31,38,40,54,57,53,66,58,96,90,109]
const STARS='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'+
  '/ZYTh/qZUE'
const LETTERS='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

// Each as x, y and z along the ecliptic of 2000, then its magnitude, and its colour from
// 0 for the hot blue ones to 1 for the red.
export function starList(){
  const list=[]
  COUNTS.forEach((count,step)=>{
    while(count--){
      let n=0;for(let k=list.length*5,end=k+5;k<end;k++)n=n*64+LETTERS.indexOf(STARS[k])
      const lon=(n>>>16)*Math.PI/8192,lat=(n>>>3&8191)*Math.PI/8192-Math.PI/2
      list.push([Math.cos(lat)*Math.cos(lon),Math.cos(lat)*Math.sin(lon),Math.sin(lat),step/10-1.4,(n&7)/7])
    }
  })
  return list
}
const PLANETS=[.45,.35,1,.5,.6] // the colours of Mercury, Venus, Mars, Jupiter and Saturn

export function createStars({T,earth,size}){
  const list=[...starList(),...PLANETS.map(c=>[0,0,1,9,c])],first=list.length-PLANETS.length
  const way=new T.BufferAttribute(new Float32Array(list.flatMap(s=>s.slice(0,3))),3),look=new T.BufferAttribute(new Float32Array(list.flatMap(s=>s.slice(3))),2)
  const shape=new T.BufferGeometry();shape.setAttribute('position',way);shape.setAttribute('look',look)
  const uniforms={turn:{value:new T.Matrix3()},shine:{value:0},tall:{value:1},earth,size}
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    vertexShader:`attribute vec2 look;uniform mat3 turn;uniform vec3 earth;uniform float size,shine,tall;varying vec3 light;
      void main(){
        vec3 d=turn*position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*d,1.)).xyww;
        if(dot(d,earth)>cos(size))gl_Position=vec4(0.,0.,2.,1.); // behind the Earth
        // The true range, two hundred to one, is more than a screen can show. Bright
        // stars are a little larger instead, and only they have a colour, as for the eye.
        gl_PointSize=5.*tall*(1.+.2*max(0.,2.5-look.x));
        vec3 hue=mix(mix(vec3(.66,.80,1.),vec3(1.,.98,.95),smoothstep(0.,.4,look.y)),vec3(1.,.70,.42),smoothstep(.4,1.,look.y));
        light=mix(vec3(1.),hue,clamp(1.1-.22*look.x,.25,1.))*shine*.2*pow(10.,-.25*look.x);
      }`,
    fragmentShader:'varying vec3 light;void main(){vec2 p=gl_PointCoord-.5;gl_FragColor=vec4(light*exp(-dot(p,p)*22.),0.);}'
  })
  const points=new T.Points(shape,material)
  points.frustumCulled=false;points.renderOrder=10;points.visible=false;points.name='stars'
  points.onBeforeRender=r=>{uniforms.tall.value=Math.max(.8,(r.getRenderTarget()?.height??900)/900)}
  return {
    points,uniforms,
    // 'dusk' is 0 in daylight, when nobody can see them, and 1 at night.
    set(seconds,dusk){
      points.visible=dusk>0;uniforms.shine.value=dusk*dusk
      if(!dusk)return
      const {axes:[a,b,c],planets}=heavens(seconds)
      uniforms.turn.value.set(a[0],b[0],c[0],a[1],b[1],c[1],a[2],b[2],c[2])
      planets.forEach(([x,y,z,bright],i)=>{way.setXYZ(first+i,x,y,z);look.setX(first+i,bright)})
      way.needsUpdate=look.needsUpdate=true
    },
    dispose(){shape.dispose();material.dispose()}
  }
}
