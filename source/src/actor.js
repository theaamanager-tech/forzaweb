import {garment} from './visual.js'
import {loadModel} from './resources.js'
const B=window.BABYLON
export async function actor(scene,asset,hero=false){
  const loaded=await loadModel(scene,asset)
  const root=new B.TransformNode(asset+' origin',scene)
  loaded.meshes[0].parent=root
  const meshes=loaded.meshes.filter(m=>m.getTotalVertices())
  const materials=new Map()
  const skeleton=loaded.skeletons[0]
  if(!skeleton||!loaded.animationGroups.length)throw Error('GLB tanpa armature atau klip: '+asset)
  for(const m of meshes){
    m.isPickable=false
    m.alwaysSelectAsActiveMesh=true
    const original=m.material
    if(!materials.has(original))materials.set(original,garment(scene,original,hero,asset))
    m.material=materials.get(original)
    if(!/^(Face|Flux|Heliostone)/.test(original.name)){
      m.renderOutline=true
      m.outlineWidth=hero?.0031:.005
      m.outlineColor=B.Color3.FromHexString(hero?'#09132b':'#2a1323')
      if(!scene.getEngine().isWebGPU)m.onBeforeBindObservable.add(()=>scene.resetCachedMaterial())
    }
  }
  const clips={}
  for(const group of loaded.animationGroups){
    group.stop()
    const tracks=[]
    for(const {target,animation} of group.targetedAnimations){
      const property=animation.targetProperty
      const ref=target[property]
      if(ref?.clone)tracks.push({animation,target,property})
    }
    clips[group.name]={tracks,from:group.from,to:group.to,fps:tracks[0]?.animation.framePerSecond||60}
  }
  const nodes=Object.fromEntries(loaded.transformNodes.map(n=>[n.name,n]))
  const feet=Object.keys(nodes).filter(name=>/^(Foot|Hand|Pad|Paw|CakarDepan|CakarTengah|CakarBelakang)\.[LR]$/.test(name)&&(!hero||name.startsWith('Foot')))
  let label='',progress=0,before=[],blend=.09
  function sample(clip,seconds,dt=0,fade=.09,repeat=false,force=false){
    const data=clips[clip]
    if(!data)throw Error('Klip '+clip+' tidak ada di '+asset)
    if(label!==clip||force){
      before=data.tracks.map(t=>t.target[t.property].clone())
      blend=label?fade:0;label=clip;progress=0
    }
    progress+=dt
    const p=blend?Math.min(1,progress/blend):1
    const alpha=p*p*(3-2*p)
    const length=data.to-data.from
    const frame=data.from+(repeat?seconds*data.fps%length:Math.min(seconds*data.fps,length))
    for(let i=0;i<data.tracks.length;i++){
      const {target,property,animation}=data.tracks[i]
      const value=animation.evaluate(frame),out=target[property]
      if(alpha===1)out.copyFrom(value)
      else if(property==='rotationQuaternion')B.Quaternion.SlerpToRef(before[i],value,alpha,out)
      else B.Vector3.LerpToRef(before[i],value,alpha,out)
      target.markAsDirty(property)
    }
  }
  function socket(name){
    const node=nodes[name]
    if(!node)return null
    node.computeWorldMatrix(true)
    return node.getAbsolutePosition().clone()
  }
  let lastSerial
  function pose(body,dt){
    const passing=body.action?.id==='dash'||body.clip==='Dash'
    const depth=passing?Math.sin(Math.PI*Math.min(1,body.phase/.36))*.95:0
    root.position.set(body.x,body.y+.008,depth)
    root.rotation.y=hero?body.face*1.13:0
    root.scaling.x=hero?body.face:-body.face
    let t=body.phase,clip=body.clip
    if(hero&&clips.Peace){
      if(clip==='Run'&&t<.29)clip='Accelerate'
      else if(clip==='Run'&&asset==='arka-langit')t-=.29
      if(clip==='Dash'&&!body.grounded)clip='AirDash'
      if(clip==='Dodge'&&body.grounded)clip='Backdash'
      if(clip==='Fall'&&body.vy> -1.85)clip='Apex'
      if(clip==='Idle'&&body.immune>0)clip='Recovery'
    }
    if(body.clip==='Strike')t=body.attack>.5?.5*body.phase/body.windup:1-body.attack
    if(body.clip==='Walk'&&!hero)t*=body.pace||1.81
    const fade=body.hit>0?.036:body.action?.06:.095
    sample(clip,t,dt,fade,body.loop,lastSerial!==body.serial)
    lastSerial=body.serial
  }
  function tint(a,h,dusk,floor){for(const mat of materials.values())mat.updateTint(a,h,dusk,floor)}
  const triangles=meshes.reduce((n,m)=>n+m.getTotalIndices()/3,0)
  return {root,meshes,nodes,skeleton,clips,sample,pose,socket,tint,triangles,feet,asset,current:()=>label}
}
