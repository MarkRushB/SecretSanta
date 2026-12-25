import { T, mesh } from './shapes.js'
// Colour separations, fine diagonal cuts and paper tooth are evaluated in
// screen space to hold a consistent print scale through all camera cuts.
export function impression(target) {
  const lens = new T.Scene()
  const fish = {
    photo: { value: target.texture },
    power: { value: 0 },
    resolution: { value: new T.Vector2() },
  }
  mesh(
    lens,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: fish,
      depthWrite: false,
      depthTest: false,
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
  uniform sampler2D photo;uniform float power;uniform vec2 resolution;varying vec2 v;
  float noise(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float grain(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(noise(i),noise(i+vec2(1.,0.)),f.x),mix(noise(i+vec2(0.,1.)),noise(i+1.),f.x),f.y);
  }
  vec3 readPlate(vec2 p){return pow(texture2D(photo,p).rgb,vec3(.45455));}
  float value(vec3 c){return dot(c,vec3(.28,.58,.14));}
  void main(){
    vec2 px=gl_FragCoord.xy;
    float dust=noise(floor(px))-.5;
    float fibre=grain(px*vec2(.35,.83))-.5;
    float burl=grain(px*.059)-.5;
    vec2 p=v-.5;
    float d=dot(p,p);
    vec2 uv=.5+p*(1.+power*(d-.5));
    vec2 e=1./resolution;
    uv+=e*vec2(fibre+.42*dust,burl+dust)*.87;
    vec3 c=readPlate(uv);
    float y=value(c);
    float line=sin(px.x*1.17+px.y*1.54+3.*burl+fibre);
    float hatch=smoothstep(.45,.94,line);
    float edge=max(0.,value(readPlate(uv+e*vec2(1.4,1.15)))-y);
    vec3 dark=vec3(.029,.092,.132),milk=vec3(1.,.944,.811);
    float chroma=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
    float t=smoothstep(.024,.973,y);
    float halfTone=(floor(t*6.+.45+dust*.14+fibre*.175-hatch*.27))/6.;
    t=mix(t,halfTone,.43);
    float ocean=smoothstep(.02,.17,c.b-c.r);
    float crimson=smoothstep(.04,.34,c.r-c.b);
    vec3 printed=mix(dark,milk,t);
    printed+= (c-y)*vec3(.76,.79,.7);
    printed=mix(printed,mix(vec3(.033,.114,.172),vec3(.51,.737,.73),y),ocean*.55);
    printed=mix(printed,c*vec3(.92,.833,.71)+vec3(.019,.036,.055),crimson*.83);
    printed+=vec3(.02,-.024,-.04)*crimson;
    printed=mix(printed,dark,smoothstep(.08,.54,edge)*.88);
    printed-=hatch*.12*(.14+.86*smoothstep(.14,.45,y))*(1.-smoothstep(.76,.99,y));
    printed*=1.-.33*power*d-.20*d;
    printed+=.079*dust+.061*fibre+.046*burl;
    if(dust>.49 && fibre>.19)printed+=.14;
    gl_FragColor=vec4(max(dark*.47,printed),1.);
  }`,
    }),
  )
  return { lens, fish }
}
