import * as T from '../demo/vendor/three.module.min.js'

// The boat samples the same waves as the ocean surface.
export function swell(x,z,t) {
  return .027*Math.sin(2.6*x+1.3*z+t*1.6)+.018*Math.cos(3.8*z-x-t*2)
}
export function ocean(centres = []) {
  const geo = new T.PlaneGeometry(100,100,240,240).rotateX(-Math.PI/2)
  const material = new T.ShaderMaterial({
    uniforms: {
      clock: { value:0 },
      coast: { value: Array.from({length:10}, (_,i)=>new T.Vector2(...(centres[i] || [200,200]))) },
    },
    vertexShader: `
      varying vec2 p;
      uniform float clock;
      void main(){
        p = position.xz;
        float y = .027*sin(2.6*p.x+1.3*p.y+clock*1.6)+.018*cos(3.8*p.y-p.x-clock*2.);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x,y,p.y,1.);
      }`,
    fragmentShader: `
      uniform vec2 coast[10];
      uniform float clock;
      varying vec2 p;
      float hash(vec2 q){
        vec3 a = fract(q.xyx * .1031);
        a += dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 q){
        vec2 i=floor(q), f=fract(q);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        float t=clock;
        float d=100.;
        for(int i=0;i<10;i++) d=min(d,length(p-coast[i]));
        float n=noise(p*1.5+vec2(.13*t,-.21*t));
        // Filter fine ripples at map scale so the raft stands out on phones.
        float detail=1.-smoothstep(.022,.11,max(length(dFdx(p)),length(dFdy(p))));
        float a=noise(p*vec2(3.,7.)+n-vec2(t*.3,t*.7));
        float b=noise(p*vec2(5.,12.)+a+vec2(-.32*t,.65*t));
        a=mix(.5,a,.5+.5*detail);
        b=mix(.5,b,.25+.75*detail);
        float r=d+.18*n+.09*b;
        float coral=noise(p*.73)+.21*noise(p*6.);
        float shallow=1.-smoothstep(1.45,3.8,r-.65*coral);
        vec3 sea=mix(vec3(.015,.205,.356),vec3(.01,.48,.61),.3+.64*coral);
        sea=mix(sea,vec3(.018,.83,.76),shallow*.92);
        sea+=vec3(.1,.13,.09)*(n+a*.65+b*.42-.95);
        float crest=sin(r*18.-t*2.7+n*2.);
        float foam=(1.-smoothstep(1.83,2.52,r))*smoothstep(.68,1.,crest+.38*b);
        float sun=smoothstep(.72,.91,(a+b)*.5)*(.35+.65*n);
        sea+=vec3(.05,.085,.09)*smoothstep(.47,.52,a*.7+b*.3);
        gl_FragColor=vec4(mix(sea,vec3(.88,1.,.98),min(1.,foam+sun)),1.);
      }`,
  })
  const mesh = new T.Mesh(geo,material)
  mesh.userData.time=t=>material.uniforms.clock.value=t
  return mesh
}
