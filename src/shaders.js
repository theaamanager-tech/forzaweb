const head = `#version 300 es
precision highp float;
precision highp sampler2DArray;
precision highp int;
`

export const fullVertex = head+`
out vec2 uv;
void main() {
  uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  gl_Position=vec4(uv*2.-1.,0.,1.);
}
`

const attrs = `
layout(location=0) in vec3 aPos;
layout(location=1) in vec2 aUv;
layout(location=2) in float aMat;
layout(location=3) in vec3 aColor;
layout(location=4) in float aHeight;
uniform vec3 uEye;
uniform vec2 uAxis;
out vec2 vUV;
flat out int mat;
`

export const worldVertex = head+attrs+`
uniform vec4 uCam;
uniform vec2 uRot;
uniform vec3 uWeather;
out vec3 color;
out vec3 rel;
out vec2 shadowUV;
out vec2 view;
out float height;
void main(){
  vec3 pos = aPos-uEye;
  vec2 right=vec2(uAxis.y,-uAxis.x);
  float depth = dot(pos.xz,uAxis);
  float pitch=uCam.z;
  vec2 screen = vec2(dot(pos.xz,right),pos.y-depth*pitch);
  depth+=pitch*pos.y;
  view=vec2(screen.x,depth);
  vec2 centered=mat2(uRot.x,-uRot.y,uRot.y,uRot.x)*screen;
  gl_Position=vec4(centered*uCam.xy+vec2(0.,uCam.w*depth),1.00068*depth-.54,depth);
  color=aColor;
  vUV=aUv;
  mat=int(aMat+.5);
  shadowUV=pos.xz/150.+vec2(.5);
  rel=pos;
  height=aHeight;
}
`

export const shadowVertex = head+attrs+`
void main(){
  vec2 right=vec2(uAxis.y,-uAxis.x);
  vec2 pos=(aPos-uEye).xz+(right*1.42+uAxis*.55)*aHeight;
  gl_Position=vec4(pos/75.,0.,1.);
  vUV=aUv;
  mat=int(aMat+.5);
}
`
export const shadowFragment = head+`
uniform sampler2D objects;
in vec2 vUV;
flat in int mat;
out vec4 outputColor;
void main(){
  if (mat==25) discard;
  if ((mat==13||mat==16)&&texture(objects,vUV).a<.36) discard;
  outputColor=vec4(vec3(mat==26?.05:.36),1.);
}
`

const palette = `
uniform vec3 uWeather;
uniform vec3 uSky;
uniform float uTime;
uniform float uTunnel;
uniform float uFar;
vec3 fogColor() {
  vec3 sky = mix(vec3(.83,.85,.84),vec3(1.,.66,.43),uWeather.x);
  sky=mix(sky,vec3(.55,.65,.71),uWeather.y);
  return mix(sky,vec3(.055,.086,.16),uWeather.z);
}
float hash(vec2 p) {
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float gray(vec3 rgb) {
  return dot(rgb,vec3(.269,.645,.086));
}
`

export const skyFragment = head+palette+`
uniform sampler2D horizon;
uniform vec4 uScreen;
uniform vec2 uSun;
in vec2 uv;
out vec4 outputColor;
void main(){
  vec2 p=vec2(uv.x,1.-uv.y);
  float plane=uScreen.x+uScreen.z*(p.x-.5)*uScreen.y;
  float a=(p.x-.5)*.41/uScreen.w;
  vec2 q=vec2(uSky.x+a,.865+(p.y-plane)*1.67/uScreen.y/uScreen.w);
  q.x=1.-abs(fract(q.x*.5)*2.-1.);
  q=clamp(q,vec2(.001),vec2(.999));
  q.y/=3.;
  vec3 col=texture(horizon,q).rgb;
  if(uSky.y>0.) col=mix(col,texture(horizon,q+vec2(0.,.3333333)).rgb,uSky.y);
  if(uSky.z>0.) col=mix(col,texture(horizon,q+vec2(0.,.6666667)).rgb,uSky.z);
  float l=gray(col);
  float lit=smoothstep(.37,.93,l);
  vec3 dusk=mix(vec3(.09,.12,.28),vec3(1.,.39,.19),l)*(.9+.29*lit);
  dusk=mix(dusk,vec3(1.,.79,.52),smoothstep(.65,.92,l))+.4*(col-vec3(l));
  col=mix(col,dusk,uWeather.x);
  col=mix(col,(vec3(l)*.81+.08)*vec3(.75,.86,.96),uWeather.y);
  vec2 dir=(p-uSun)*vec2(uScreen.y,1.);
  float radius=length(dir);
  float glow=exp(-radius*6.)*.30+exp(-radius*1.47)*.18;
  vec3 flare=vec3(1.,.68,.27);
  col+=flare*glow*(1.-uWeather.y);
  col+=vec3(1.,.93,.65)*(1.-smoothstep(.013,.021,radius))*(1.-uWeather.y);
  if(uWeather.z>.001) {
    vec3 night=vec3(.021,.032,.084)+pow(max(.0,l),1.75)*vec3(.117,.197,.32);
    vec2 stars=(q*vec2(4300.,3200.));
    night+=smoothstep(.996,1.,hash(floor(stars)))*(.48-abs(fract(stars.x)-.5))*(1.-smoothstep(.22,.62,q.y*3.));
    night+=vec3(.68,.79,1.)*(.15*exp(-radius*9.)+(1.-smoothstep(.013,.016,radius))*.8);
    col=mix(col,night,uWeather.z);
  }
  if (p.y>plane+.075) col=mix(col,fogColor()*.72,smoothstep(.075,.16,p.y-plane));
  outputColor=vec4(col,0.);
}
`

export const worldFragment = head+palette+`
uniform sampler2DArray materials;
uniform sampler2D objects;
uniform sampler2D boards;
uniform sampler2D road;
uniform sampler2D horizon;
uniform sampler2D shadows;
uniform float uHead;
uniform float uShadows;
uniform float uLightning;
in vec3 color;
in vec2 vUV;
in vec3 rel;
in vec2 shadowUV;
in vec2 view;
in float height;
flat in int mat;
out vec4 outputColor;

float stripe(float x,float width) {
  float edge=clamp(fwidth(x)*.6,.001,.11);
  return 1.-smoothstep(width-edge,width+edge,abs(x));
}
void main() {
  float dist=length(rel);
  if(dist>uFar || mat==26) discard;
  if(mat==15) {
    vec2 d=(vUV-.5)*2.;
    float mag=dot(d,d);
    float a=exp(-mag*6.)*.3+exp(-mag*39.)*.72+exp(-abs(d.y)*55.-abs(d.x)*2.)*.36;
    outputColor=vec4(color*a*(1.-smoothstep(70.,uFar*.78,dist)),0.);
    return;
  }
  vec3 albedo=color;
  vec3 light=vec3(0.);
  float mirror=1.;
  float day=uWeather.x;
  float rain=uWeather.y;
  float night=uWeather.z;
  float wet=clamp(.12*day+rain+.37*night,0.,1.);
  float lamp=clamp(.47*day+.3*rain+night,0.,1.);
  float dark=0.;
  float shadow=1.;
  float roadLight=0.;
  bool pavement=mat==8||mat==18||mat==19||mat==20||mat==27;
  if (mat<4||pavement) {
    float mask=(1.-smoothstep(.382,.49,max(abs(shadowUV.x-.5),abs(shadowUV.y-.5))))*uShadows;
    if(mask>.001) shadow=mix(1.,textureLod(shadows,shadowUV,1.25).r,mask);
  }
  if (mat<8) {
    albedo*=texture(materials,vec3(vUV,float(mat))).rgb;
    if (mat==0) {
      albedo*=.88+texture(road,vUV*.16).g*.32;
    } else if (mat>=4) {
      vec2 cell=vUV*vec2(mat==4?8.:4.,mat==4||mat==5?5.:3.);
      vec2 f=fract(cell);
      float windowLit=step(.47,hash(floor(cell)+float(mat)*3.));
      float frame=smoothstep(.03,.09,f.x)*smoothstep(.03,.09,1.-f.x);
      frame*=smoothstep(.23,.27,f.y)*smoothstep(.07,.1,1.-f.y);
      vec3 inside=mix(vec3(.28,.69,.94),vec3(1.,.71,.32),step(.34,hash(floor(cell)*1.23)));
      light+=lamp*windowLit*frame*inside*min(1.,gray(albedo)*1.64)*.96;
      if(mat==4) albedo+=vec3(.15,.12,.085)*smoothstep(.34,.98,abs(normalize(rel).y));
      if(mat==7) light+=albedo*lamp*.43;
    }
  } else if (pavement) {
    float x=mat==27?0.:abs(vUV.x);
    float s=vUV.y;
    vec3 surface=texture(road,vUV/8.).rgb;
    vec3 variation=texture(road,vUV*vec2(.23,.029)).rgb;
    float grit=surface.r;
    float track=1.-smoothstep(.06,.51,abs(abs(x-2.06)-.82));
    float value=grit*.69+variation.g*.076+.012;
    value*=1.-track*(.12+variation.b*.07);
    value*=1.-smoothstep(3.96,4.75,x)*.26;
    albedo*=vec3(.98,.963,.956)*value;
    float border=stripe(x-4.14,.076);
    float dashed=step(4.5,mod(s,10.));
    float center=stripe(x,.076)*dashed;
    vec3 paint=vec3(.955,.93,.835);
    if (mat==19 || mat==18) {
      center=stripe(x-.112,.054);
      paint=vec3(1.,.716,.19);
      float cycle=abs(mod(s+16.,32.)-16.);
      roadLight=exp(-.054*cycle*cycle)*lamp;
      if(mat==18 && mod(s,240.)<3.6) center=max(center,step(.49,fract(x*1.13))*step(x,3.86));
    }
    if(mat==20||mat==27) {center=0.;border=0.;}
    float wear=clamp(grit*1.4+.29,.27,1.);
    albedo=mix(albedo,paint,center*wear);
    albedo=mix(albedo,vec3(.965,.955,.89),border*wear);
    float stud=stripe(x-.02,.066)*stripe(mod(s+2.,10.)-5.,.11);
    if (mat!=20 && mat!=27) light+=vec3(1.,.7,.13)*stud*.85;
    dark=1.-color.b;
    float slick=smoothstep(.37,.69,variation.g+surface.b*.18);
    float puddle=wet*(.16+.81*slick);
    albedo*=1.-wet*.3;
    mirror=.20+.49*clamp(puddle+.06*(grit-.4),0.,1.);
    float edge=abs(view.x/max(1.,view.y)+.27);
    float glint=exp(-edge*4.)*(.05+day*.198)*(1.-rain)*(1.-night);
    albedo+=glint*vec3(1.,.79,.52)*(.23+surface.b*1.32);
    light+=vec3(.88,.77,.58)*roadLight*(.17+rain*.08);
    if (dark>.13) light+=vec3(.12,.116,.115)*(.5+.5*cos(s*.52));
  } else if (mat==9) {
    float ripples=texture(road,vUV*vec2(.16,.75)+uTime*.014).g;
    albedo*=.54+vec3(.52,.61,.72)*ripples;
    mirror=.41+.14*ripples;
  } else if (mat==10) {
    albedo*=mix(.12,.95,step(.5,fract(vUV.x)));
  } else if (mat==12) {
    light=color*(.82+lamp*.18);
    albedo*=.18;
  } else if(mat==13 || mat==16) {
    vec4 obj=texture(objects,vUV);
    if (obj.a<.39) discard;
    albedo*=obj.rgb;
    albedo*=mix(.67,1.,smoothstep(.01,1.5,height));
    if(mat==16) {
      light+=vec3(1.,.047,.015)*smoothstep(.69,.91,obj.r-obj.g*.82)*lamp*.7;
    }
  } else if(mat==14) {
    vec4 board=texture(boards,vUV);
    if(board.a<.39) discard;
    albedo=board.rgb*color;
    light+=albedo*lamp*.57;
  } else if(mat>=21) {
    float face=sqrt(max(.0,1.-dot(vUV,vUV)));
    vec2 reflected=2.*face*vUV;
    float up=reflected.y;
    float diffuse=clamp(dot(vec3(vUV,face),vec3(-.64,.733,.23)),0.,1.);
    float rim=pow(1.-face,3.);
    float highlight=pow(clamp(dot(vec3(vUV,face),vec3(-.35,.404,.845)),0.,1.),95.);
    albedo*=.51+.29*vUV.y+.49*diffuse+.19*face;
    if(mat==23) {
      albedo+=.063*rim+.091*highlight;
    } else if(mat!=25) {
      vec2 q=vec2(1.-abs(fract((uSky.x+.42*reflected.x)*.5)*2.-1.),clamp(.911-up*.827,.005,.994)/3.);
      vec3 reflection=textureLod(horizon,q+vec2(0.,uSky.z*.666666+uSky.y*.333333),mat==24?1.:2.).rgb;
      reflection=mix(vec3(.105,.107,.118),reflection,smoothstep(-.051,.16,up));
      float fresnel=mat==21?.145+rim*.46:mat==22?.435+rim*.46:.82;
      if(mat==24) albedo*=.36;
      albedo+=reflection*fresnel+vec3(1.,.92,.75)*highlight*(1.-rain)*1.37;
      light+=lamp*reflection*vec3(.09,.149,.22)*fresnel;
    }
  }
  vec3 tint=mix(vec3(1.08,1.044,.99),vec3(1.17,.759,.55),day);
  tint=mix(tint,vec3(.67,.76,.83),rain);
  tint=mix(tint,vec3(.166,.225,.367),night);
  float intensity=1.-(1.-shadow)*(.77-.62*max(night,rain));
  vec3 lit=albedo*tint*intensity;
  lit+=albedo*(1.-intensity)*vec3(.12,.19,.32);
  float spread=abs(view.x)/max(1.,view.y);
  float headlights=(1.-smoothstep(.13,.67,spread))*(1.-smoothstep(13.,74.,dist))*(1.-smoothstep(1.65,4.,rel.y));
  lit+=albedo*vec3(.88,.948,1.)*headlights*uHead;
  lit+=light+albedo*uLightning*.5;
  float fog=1.-exp(-dist*(.00215+rain*.004+night*.0014));
  fog=mix(fog,1.,smoothstep(uFar*.63,uFar,dist));
  lit=mix(lit,fogColor()*(1.-.79*uTunnel),fog);
  outputColor=vec4(lit,mirror);
}
`

export const postFragment = head+palette+`
uniform sampler2D mainView;
uniform sampler2D mirror;
uniform sampler2D drops;
uniform vec2 uSun;
uniform vec4 uScreen;
uniform vec4 uRear;
uniform vec4 uEffects;
uniform float uSweep;
uniform float uLightning;
uniform float uHigh;
in vec2 uv;
out vec4 outputColor;
void main() {
  vec2 t=vec2(uv.x,1.-uv.y);
  vec2 m=(t-uRear.xy)/uRear.zw;
  float corner=1.-clamp(m.y*1.44,0.,1.);
  if (min(m.x-.096*corner*corner,m.y)>0. && max(m.x,m.y)<1.) {
    vec3 rear=texture(mirror,vec2(1.-m.x,1.-m.y)).rgb;
    outputColor=vec4(rear*vec3(.76,.814,.86)+.043,1.);
    return;
  }
  float aspect=uScreen.y;
  vec2 center=vec2(.5,1.-uScreen.x);
  vec2 d=uv-center;
  float speed=uEffects.x;
  float rain=uWeather.y;
  float ripples=0.;
  vec2 dir=uv;
  float glisten=0.;
  if (rain>.01 && uTunnel<.95) {
    vec2 q=t*vec2(aspect,1.);
    float r=rain*(1.-uTunnel);
    float fresh=1.;
    for (int i=0;i<2;i++) {
      vec2 delta=(t-vec2(i==0?.445:.76,.78))*vec2(aspect,1.);
      float a=atan(-delta.x,-delta.y);
      if (length(delta)<.682 && a>-.72 && a<1.5) {
        float e=abs(a-uSweep);
        fresh=min(fresh,smoothstep(.035,1.12,e)*.67);
      }
    }
    vec2 scroll=vec2(.0006,-.016)*uTime;
    vec3 drop=texture(drops,q*.64+scroll).rgb;
    vec3 tiny=texture(drops,q*1.73+scroll*.28).rgb;
    vec2 normal=(drop.xy-.5)*drop.b+(tiny.xy-.5)*tiny.b*.36;
    float strength=r*(.1+fresh);
    dir+=normal*vec2(.022,.039)*strength;
    glisten=(normal.y*.52+length(normal)*.22)*strength;
    vec2 streak=vec2(q.x+q.y*.103,q.y-uTime*1.94);
    float seed=hash(floor(streak*vec2(600.,14.)));
    glisten+=smoothstep(.975,1.,seed)*.14*r;
    ripples=(hash(floor(q*540.))-.5)*.016;
  }
  vec4 sample0=texture(mainView,dir);
  vec3 col=sample0.rgb;
  float wet=clamp(.12*uWeather.x+rain+.37*uWeather.z,0.,1.);
  if (sample0.a>.12 && sample0.a<.79 && (wet>.01 || sample0.a>.39)) {
    float value=clamp((sample0.a-.19)*1.79,0.,.93);
    float line=center.y-uScreen.z*(t.x-.5)*aspect;
    vec2 reflected=vec2(dir.x+ripples*.42,line+(line-dir.y)*.79+ripples);
    vec3 refl=texture(mainView,reflected).rgb;
    if(uHigh>.5) {
      refl=(refl*2.+texture(mainView,reflected+vec2(.0015,.008)).rgb+texture(mainView,reflected-vec2(.0015,.011)).rgb)*.25;
    }
    col=mix(col,refl*vec3(.83,.88,.93),value*.76);
    col+=refl*refl*value*.14;
  }
  float falloff=dot(d,d);
  if (speed>.16 && uHigh>.5) {
    vec2 offset=d*falloff*speed*.056;
    vec3 trailing=texture(mainView,dir-offset).rgb+texture(mainView,dir-offset*2.).rgb;
    col=mix(col,trailing*.5,clamp(falloff*speed*2.,0.,.48));
  }
  float sunlight=uEffects.y;
  if(sunlight>.01 && uHigh>.5) {
    vec2 sun=vec2(uSun.x,1.-uSun.y);
    vec2 travel=sun-uv;
    float amount=0.;
    for(int i=1;i<=7;i++){
      float shade=texture(mainView,uv+travel*(float(i)*.112)).a;
      amount+=1.-smoothstep(.02,.11,shade);
    }
    col+=vec3(.021,.015,.007)*amount*sunlight*exp(-dot(travel,travel)*6.);
  }
  col+=glisten;
  col=pow(max(vec3(.0001),col),vec3(1.08));
  col=mix(vec3(gray(col)),col,1.11);
  col*=1.03-.26*falloff;
  col+=vec3(.72,.83,1.)*uLightning*.19;
  col+=vec3(.13,.26,.32)*uEffects.z*falloff;
  col+=vec3(.68,.064,.008)*uEffects.w*falloff;
  outputColor=vec4(col,1.);
}
`
