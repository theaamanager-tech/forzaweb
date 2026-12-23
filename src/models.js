const materials = {
  Aruna:21, Bara:21, Rimba:21, Kaca:22, Karbon:23, Ban:23, Kisi:23,
  Kaliper:23, Krom:24, Velg:24, Sutra:25, Pita:25, Putih:25, Rem:12, LED:12
}

export function decodeModels(bytes) {
  const header=new DataView(bytes)
  if(header.getUint32(0,true)!==0x46546c67 || header.getUint32(4,true)!==2)throw Error('GLB tidak valid')
  const size=header.getUint32(12,true)
  const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,size)))
  function data(id) {
    const acc=gltf.accessors[id],view=gltf.bufferViews[acc.bufferView]
    const offset=28+size+(view.byteOffset||0)+(acc.byteOffset||0)
    if(acc.type==='VEC3' && acc.componentType===5126)return new Float32Array(bytes,offset,acc.count*3)
    if(acc.type==='SCALAR' && acc.componentType===5123)return new Uint16Array(bytes,offset,acc.count)
    throw Error('Format mesh tidak didukung')
  }
  const models={}
  for(const mesh of gltf.meshes) {
    models[mesh.name]=mesh.primitives.map(prim=>{
      const pos=data(prim.attributes.POSITION),norm=data(prim.attributes.NORMAL)
      const indices=data(prim.indices)
      const material=gltf.materials[prim.material]
      const color=material.pbrMetallicRoughness.baseColorFactor.slice(0,3).map(c=>c**(1/2.2))
      const mat=materials[material.name]
      return {mat,color,pos,norm,indices,dyed:material.name==='Sutra'||mat===21,work:new Float32Array(pos.length*2)}
    })
  }
  return models
}

export function drawModel(batch,model,p,cam,tint=null,size=1,mirror=1,rotation=0) {
  const cr=Math.cos(rotation),sr=Math.sin(rotation)
  const {dx,dz,pitch}=p
  for(const {pos,norm,work,indices,mat,color,dyed} of model) {
    for(let i=0;i<pos.length;i+=3) {
      const j=2*i
      const x=pos[i]*mirror, z=pos[i+1]*sr+pos[i+2]*cr
      const h=(pos[i+1]*cr-pos[i+2]*sr+pitch*z)*size
      const X=work[j]=p.x+(dz*x+dx*z)*size
      const Y=work[j+1]=p.y+h
      const Z=work[j+2]=p.z+(dz*z-dx*x)*size
      const a=norm[i]*mirror, b=norm[i+1]*cr-norm[i+2]*sr, c=norm[i+1]*sr+norm[i+2]*cr-pitch*b
      const nx=dz*a+dx*c, nz=dz*c-dx*a
      const rx=X-cam.x,ry=Y-cam.y,rz=Z-cam.z
      const dot=nx*rx+nz*rz
      const d2=rx*rx+rz*rz+.00001
      const inv=1/Math.sqrt(d2)
      work[j+3]=(nx*rz-nz*rx)*inv
      work[j+4]=(b*d2-ry*dot)*inv/Math.sqrt(d2+ry*ry)
      work[j+5]=dot+ry*b
    }
    const rgb=tint&&dyed?tint:color
    batch.reserve(indices.length/3*4)
    const out=batch.data
    let o=batch.count*batch.stride
    for(let k=0;k<indices.length;k+=3) {
      const a=indices[k]*6,b=indices[k+1]*6,c=indices[k+2]*6
      if(work[a+5]>.01 && work[b+5]>.01 && work[c+5]>.01)continue
      for(let corner=0;corner<4;corner++) {
        const j=corner===0?a:corner===1?b:c
        out[o++]=work[j];out[o++]=work[j+1];out[o++]=work[j+2]
        out[o++]=work[j+3];out[o++]=work[j+4];out[o++]=mat
        out[o++]=rgb[0];out[o++]=rgb[1];out[o++]=rgb[2];out[o++]=work[j+1]-p.ground
      }
    }
    batch.count=o/batch.stride
  }
}
