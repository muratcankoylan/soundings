// The museum's scans are teal where the film is black. Outside, that cast is taken
// out with one curve for each colour, which was measured on the black sky and on
// sunlit soil. The words beside every photograph say so.
export const scanCode=`
    vec3 coded(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
    vec3 plain(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
    vec3 scan(vec3 held){return plain(pow(clamp((coded(held)*255.-vec3(38.2,66.,65.1))/vec3(175.7,172.,178.4),0.,1.),vec3(1.045,.72,.772)));}`
