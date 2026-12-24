const B=window.BABYLON
export async function boot(canvas,antialias=true){
  const diagnostics=[]
  let engine
  const webgl=location.href==='about:srcdoc'||new URLSearchParams(location.search).has('webgl')
  if(!webgl&&await B.WebGPUEngine.IsSupportedAsync){
    try{
      engine=new B.WebGPUEngine(canvas,{antialias,powerPreference:'high-performance',adaptToDeviceRatio:false,enableAllFeatures:false})
      await engine.initAsync()
      if(!engine.isWebGPU)throw Error('WebGPU tidak aktif')
    }catch(e){
      diagnostics.push('WebGPU: '+String(e))
      try{engine?.dispose()}catch{}
      const fresh=canvas.cloneNode()
      canvas.replaceWith(fresh)
      canvas=fresh;engine=null
    }
  }else diagnostics.push('WebGPU tidak tersedia atau WebGL2 dipilih')
  if(!engine){
    try{
      engine=new B.Engine(canvas,antialias,{stencil:true,disableWebGL2Support:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
      if(engine.webGLVersion!==2)throw Error('WebGL 2 tidak aktif')
    }catch(e){throw Error([...diagnostics,'WebGL 2: '+String(e)].join('\n'))}
  }
  const scene=new B.Scene(engine)
  scene.useRightHandedSystem=true
  scene.skipPointerMovePicking=true
  scene.clearColor=new B.Color4(.16,.28,.38,1)
  const camera=new B.FreeCamera('Tracking lens',new B.Vector3(0,2.18,7.7),scene)
  camera.setTarget(new B.Vector3(0,1.38,0))
  camera.fov=.69;camera.minZ=.075;camera.maxZ=140
  B.SceneLoader.OnPluginActivatedObservable.add(loader=>{
    if(loader.name==='gltf')loader.animationStartMode=0
  })
  const gpuName=engine.isWebGPU?[engine.getInfo().vendor,engine.getInfo().renderer].join(' '):engine.getGlInfo().renderer
  return {engine,scene,camera,canvas,diagnostics,gpuName,api:engine.isWebGPU?'WebGPU':'WebGL 2'}
}
export function postprocess(scene,camera){
  const renderer=scene.getEngine()
  const hdr=renderer.getCaps().textureHalfFloatRender
  const pipeline=new B.DefaultRenderingPipeline('Atmosphere',!!hdr,scene,[camera],false)
  pipeline.imageProcessingEnabled=false
  pipeline.bloomThreshold=.89
  pipeline.bloomWeight=.16
  pipeline.bloomKernel=42
  pipeline.bloomScale=.5
  return quality=>{
    pipeline.bloomEnabled=quality!=='low'
    pipeline.fxaaEnabled=quality!=='low'
    pipeline.samples=quality==='ultra'?4:1
    pipeline.prepare()
  }
}
const toonVertex=`
precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute vec2 uv;
uniform mat4 world;
uniform mat4 viewProjection;
varying vec3 vN;
varying vec3 vP;
varying vec2 vUV;
#include<bonesDeclaration>
void main(void) {
  mat4 finalWorld=world;
  #include<bonesVertex>
  vec4 p=finalWorld * vec4(position,1.);
  vP=p.xyz;
  vN=normalize(mat3(finalWorld)*normal);
  vUV=uv;
  gl_Position=viewProjection*p;
}`
const toonWGSL=`
attribute position: vec3f;
attribute normal: vec3f;
attribute uv: vec2f;
uniform world: mat4x4f;
uniform viewProjection: mat4x4f;
varying vN: vec3f;
varying vP: vec3f;
varying vUV: vec2f;
#include<bonesDeclaration>
@vertex
fn main(input: VertexInputs)->FragmentInputs {
  var finalWorld=uniforms.world;
  #include<bonesVertex>
  let p=finalWorld*vec4f(input.position,1.0);
  vertexOutputs.vP=p.xyz;
  vertexOutputs.vN=normalize((finalWorld*vec4f(input.normal,0.0)).xyz);
  vertexOutputs.vUV=input.uv;
  vertexOutputs.position=uniforms.viewProjection*p;
}`
const toonPixel=`
precision highp float;
varying vec3 vN;
varying vec3 vP;
varying vec2 vUV;
uniform sampler2D pigment;
uniform vec3 lens;
uniform vec3 energy;
uniform vec3 daylight;
uniform vec4 style;
void main(){
  vec3 n=normalize(vN);
  vec3 l=normalize(vec3(-.36,.65,.62));
  vec3 v=normalize(lens-vP);
  float d=dot(n,l);
  float rim=pow(1.-abs(clamp(dot(n,v),-1.,1.)),3.);
  float light=smoothstep(-.1,.035,d)*.66+smoothstep(.54,.67,d)*.34;
  vec3 base=texture2D(pigment,vUV).rgb;
  vec3 shade=mix(vec3(.59,.64,.83),vec3(1.19,1.13,1.06),light);
  vec3 skin=mix(vec3(.87,.78,.81),vec3(1.09,1.04,1.02),smoothstep(-.54,.13,d));
  vec3 c=base*mix(shade,skin,style.x);
  vec3 rimColor=mix(vec3(.35,.84,1.),vec3(1.,.92,.67),smoothstep(.08,.42,d));
  c+=rim*rimColor*(.30+.32*smoothstep(.03,.5,n.y))*(1.-style.x*.89);
  if(daylight.x>0.){
    float metal=(1.-style.x)*(1.-style.y)*smoothstep(.43,.84,max(base.r,base.b));
    float gloss=smoothstep(.85,.98,dot(n,normalize(l+v)));
    vec3 sun=mix(vec3(1.,.96,.82),vec3(1.,.64,.31),daylight.y);
    float key=smoothstep(-.16,.19,d)*.67+smoothstep(.12,.82,d)*.33;
    vec3 face=mix(base,sqrt(base),.82)*mix(vec3(.96,.72,.73),vec3(1.045,1.03,.986),key);
    c=mix(c,face,style.x);
    c*=mix(vec3(.94,.96,1.),vec3(1.02,.93,.96),daylight.y);
    c*=.82+.18*smoothstep(.03,.79,vP.y-daylight.z);
    c+=sun*metal*(.094*gloss+.21*gloss*gloss*gloss);
    c+=mix(vec3(.27,.69,1.),sun,smoothstep(-.5,.4,n.y))*rim*.22;
  }
  c+=base*style.y*(.76+style.z*.55);
  c+=style.z*energy*(.35+rim);
  c=mix(c,vec3(1.,.76,.56),style.w*.67);
  gl_FragColor=vec4(c,1.);
}`
const toonPixelWGSL=`
varying vN: vec3f;
varying vP: vec3f;
varying vUV: vec2f;
var pigmentSampler: sampler;
var pigment: texture_2d<f32>;
uniform lens: vec3f;
uniform energy: vec3f;
uniform daylight: vec3f;
uniform style: vec4f;
@fragment
fn main(input: FragmentInputs)->FragmentOutputs {
  let n=normalize(input.vN);
  let l=normalize(vec3f(-.36,.65,.62));
  let v=normalize(uniforms.lens-input.vP);
  let d=dot(n,l);
  let rim=pow(1.-abs(clamp(dot(n,v),-1.,1.)),3.);
  let light=smoothstep(-.1,.035,d)*.66+smoothstep(.54,.67,d)*.34;
  let base=textureSample(pigment,pigmentSampler,input.vUV).rgb;
  let shade=mix(vec3f(.59,.64,.83),vec3f(1.19,1.13,1.06),light);
  let skin=mix(vec3f(.87,.78,.81),vec3f(1.09,1.04,1.02),smoothstep(-.54,.13,d));
  var c=base*mix(shade,skin,uniforms.style.x);
  let rimColor=mix(vec3f(.35,.84,1.),vec3f(1.,.92,.67),smoothstep(.08,.42,d));
  c+=rim*rimColor*(.30+.32*smoothstep(.03,.5,n.y))*(1.-uniforms.style.x*.89);
  if(uniforms.daylight.x>0.){
    let metal=(1.-uniforms.style.x)*(1.-uniforms.style.y)*smoothstep(.43,.84,max(base.r,base.b));
    let gloss=smoothstep(.85,.98,dot(n,normalize(l+v)));
    let sun=mix(vec3f(1.,.96,.82),vec3f(1.,.64,.31),uniforms.daylight.y);
    let key=smoothstep(-.16,.19,d)*.67+smoothstep(.12,.82,d)*.33;
    let face=mix(base,sqrt(base),.82)*mix(vec3f(.96,.72,.73),vec3f(1.045,1.03,.986),key);
    c=mix(c,face,uniforms.style.x);
    c*=mix(vec3f(.94,.96,1.),vec3f(1.02,.93,.96),uniforms.daylight.y);
    c*=.82+.18*smoothstep(.03,.79,input.vP.y-uniforms.daylight.z);
    c+=sun*metal*(.094*gloss+.21*gloss*gloss*gloss);
    c+=mix(vec3f(.27,.69,1.),sun,smoothstep(-.5,.4,n.y))*rim*.22;
  }
  c+=base*uniforms.style.y*(.76+uniforms.style.z*.55);
  c+=uniforms.style.z*uniforms.energy*(.35+rim);
  c=mix(c,vec3f(1.,.76,.56),uniforms.style.w*.67);
  fragmentOutputs.color=vec4f(c,1.);
}`
export function garment(scene,mat,hero,asset){
  const wgpu=scene.getEngine().isWebGPU
  const material=new B.ShaderMaterial('Cel • '+mat.name,scene,{
    vertexSource:wgpu?toonWGSL:toonVertex,fragmentSource:wgpu?toonPixelWGSL:toonPixel
  },{
    shaderLanguage:wgpu?B.ShaderLanguage.WGSL:B.ShaderLanguage.GLSL,
    attributes:['position','normal','uv'],uniforms:['world','viewProjection','lens','style','energy','daylight'],samplers:['pigment']
  })
  material.backFaceCulling=false
  const face=Number(mat.name.startsWith('Face')),glow=Number(/^(Flux|Heliostone)/.test(mat.name))
  material.setTexture('pigment',mat.albedoTexture)
  material.setVector3('energy',hero||asset==='mistfang'?new B.Vector3(.04,.29,.36):new B.Vector3(.64,.13,.035))
  const style=new B.Vector4(face,glow,0,0)
  const daylight=new B.Vector3()
  material.updateTint=(a,h,dusk,floor=0)=>{
    material.setVector3('lens',scene.activeCamera.position)
    material.setVector3('daylight',daylight.set(Number(dusk!==undefined),dusk||0,floor))
    style.z=a;style.w=h
    material.setVector4('style',style)
  }
  material.updateTint(0,0)
  return material
}
