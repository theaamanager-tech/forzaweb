import {clamp,isTunnel} from './roads.js'
import {stride,skyState} from './scene.js'
import * as source from './shaders.js'

function shader(gl, type, text) {
  const s = gl.createShader(type)
  gl.shaderSource(s,text)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
  return s
}

function link(gl,vert,frag) {
  const p = gl.createProgram()
  gl.attachShader(p,shader(gl,gl.VERTEX_SHADER,vert))
  gl.attachShader(p,shader(gl,gl.FRAGMENT_SHADER,frag))
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
  gl.useProgram(p)
  const locations={}
  for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++) {
    const key=gl.getActiveUniform(p,i).name
    locations[key]=gl.getUniformLocation(p,key)
  }
  return uniforms=>{
    gl.useProgram(p)
    for(const key in locations) {
      const val=uniforms[key]
      const loc=locations[key]
      if(key[0]!=='u') gl.uniform1i(loc,val)
      else if(typeof val==='number') gl.uniform1f(loc,val)
      else if(val.length===2) gl.uniform2fv(loc,val)
      else if(val.length===3) gl.uniform3fv(loc,val)
      else gl.uniform4fv(loc,val)
    }
  }
}

function makeTarget(gl,slot,depth) {
  const color=gl.createTexture(),frame=gl.createFramebuffer(),z=depth && gl.createRenderbuffer()
  gl.activeTexture(gl.TEXTURE0+slot)
  gl.bindTexture(gl.TEXTURE_2D,color)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,depth?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  let width=0,height=0
  return {
    bind(w,h) {
      gl.bindFramebuffer(gl.FRAMEBUFFER,frame)
      if(w!==width || h!==height) {
        width=w;height=h
        gl.activeTexture(gl.TEXTURE0+slot)
        gl.bindTexture(gl.TEXTURE_2D,color)
        gl.texImage2D(gl.TEXTURE_2D,0,depth?gl.RGBA8:gl.R8,w,h,0,depth?gl.RGBA:gl.RED,gl.UNSIGNED_BYTE,null)
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0)
        if (z) {
          gl.bindRenderbuffer(gl.RENDERBUFFER,z)
          gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h)
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z)
        }
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Render target tidak tersedia')
      }
      gl.viewport(0,0,width,height)
    },
    mip() {
      gl.activeTexture(gl.TEXTURE0+slot)
      gl.bindTexture(gl.TEXTURE_2D,color)
      gl.generateMipmap(gl.TEXTURE_2D)
    }
  }
}

function useImage(gl,unit,image,repeat=false,array=false,filter=1) {
  const target=array?gl.TEXTURE_2D_ARRAY:gl.TEXTURE_2D
  gl.activeTexture(gl.TEXTURE0+unit)
  const tex = gl.createTexture()
  gl.bindTexture(target,tex)
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(target,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE)
  gl.texParameteri(target,gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE)
  if(filter>1) {
    const ext = gl.getExtension('EXT_texture_filter_anisotropic')
    if(ext) gl.texParameterf(target,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(filter, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  }
  if(array) {
    const size=image.width/2, canvas=document.createElement('canvas')
    canvas.width=canvas.height=size
    const ctx=canvas.getContext('2d')
    gl.texImage3D(target,0,gl.RGBA8,size,size,8,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    for(let i=0;i<8;i++) {
      ctx.drawImage(image,(i%2)*size,(i>>1)*size,size,size,0,0,size,size)
      gl.texSubImage3D(target,0,0,0,i,size,size,1,gl.RGBA,gl.UNSIGNED_BYTE,canvas)
    }
  } else gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
  gl.generateMipmap(target)
}

function buffers(gl,group,indices) {
  const buffer=gl.createBuffer()
  const vao=gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices)
  let offset=0
  for (const [i,n] of [3,2,1,3,1].entries()) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,offset*4)
    offset+=n
  }
  let max=0
  return {
    upload(){
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
      if(max<group.data.byteLength) {
        max=group.data.byteLength
        gl.bufferData(gl.ARRAY_BUFFER,max,gl.DYNAMIC_DRAW)
      }
      if(group.count)gl.bufferSubData(gl.ARRAY_BUFFER,0,group.data,0,group.count*stride)
    },
    draw(){
      if(!group.count)return
      gl.bindVertexArray(vao)
      gl.drawElements(gl.TRIANGLES,group.count*1.5,gl.UNSIGNED_SHORT,0)
    }
  }
}

export class Renderer {
  constructor(canvas,scene,images) {
    const gl = canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
    if (!gl) throw new Error('WebGL 2 tidak aktif')
    this.gl=gl
    this.canvas=canvas
    this.images=images
    this.scene=scene
    this.frame=0
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    this.software=!!ext && /swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
    this.init()
  }
  init(){
    const {gl,scene,images}=this
    this.sky=link(gl,source.fullVertex,source.skyFragment)
    this.world=link(gl,source.worldVertex,source.worldFragment)
    this.project=link(gl,source.shadowVertex,source.shadowFragment)
    this.post=link(gl,source.fullVertex,source.postFragment)
    this.uniforms = {materials:0,objects:1,horizon:2,road:3,boards:4,drops:5,shadows:6,mainView:7,mirror:8}
    useImage(gl,0,images.materials,true,true,this.software?1:4)
    useImage(gl,1,images.objects)
    useImage(gl,2,images.horizon)
    useImage(gl,3,images.road,true,false,this.software?1:8)
    useImage(gl,4,images.boards)
    useImage(gl,5,images.rain,true)
    this.shadow=makeTarget(gl,6,false)
    this.main=makeTarget(gl,7,true)
    this.rear=makeTarget(gl,8,true)
    const indices=gl.createBuffer()
    const faces=new Uint16Array(16384*6)
    for(let i=0;i<16384;i++) {
      const n=i*4
      faces.set([n,n+1,n+2,n,n+2,n+3],i*6)
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,faces,gl.STATIC_DRAW)
    this.meshes=scene.groups.map(g=>buffers(gl,g,indices))
    gl.bindVertexArray(null)
    gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE)
    gl.depthFunc(gl.LEQUAL)
  }
  drawView(rear) {
    const gl=this.gl
    gl.depthMask(true)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.disable(gl.DEPTH_TEST)
    gl.bindVertexArray(null)
    this.sky(this.uniforms)
    gl.drawArrays(gl.TRIANGLES,0,3)
    gl.enable(gl.DEPTH_TEST)
    this.world(this.uniforms)
    for(let i=0;i<3;i++) this.meshes[i].draw()
    if(!rear || !this.software) {
      gl.enable(gl.BLEND)
      gl.depthMask(false)
      this.meshes[3].draw()
      gl.disable(gl.BLEND)
    }
    gl.disable(gl.DEPTH_TEST)
  }
  render(drive,cam,fx,detail,dirty) {
    const {gl,canvas,uniforms:u}=this
    const {width:w,height:h}=canvas
    const heading=skyState(drive,cam)
    const {pitch,dx,dz,zoom,roll}=cam
    const aspect=w/h
    const plane=cam.horizon/.8
    const horizon=plane+pitch*zoom*aspect
    const [dusk,rain,night]=drive.weather
    const underground=+isTunnel(drive.id,drive.s)
    u.uHead=clamp(.54*rain+1.34*night+.25*dusk+underground,0,1.35)
    u.uEye=cam.eye
    u.uSky=[heading.x,heading.sea,heading.city]
    u.uFar=this.scene.far
    u.uShadows=1
    u.uTunnel=underground
    u.uTime=drive.elapsed
    u.uWeather=[dusk,rain,night]
    u.uLightning=fx.lightning
    u.uSun=[heading.sun??.262-Math.sin(cam.angle-.25)*.178,horizon-(.278-.138*dusk)]
    u.uAxis=drive.arena?[0,1]:[dx,dz]
    if (dirty) {
      for(const mesh of this.meshes)mesh.upload()
      const size=detail?1024:512
      this.shadow.bind(size,size)
      gl.clearColor(1,1,1,1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      this.project(u)
      this.meshes[1].draw()
      this.meshes[2].draw()
      this.shadow.mip()
    }
    if (this.frame%3===0 || drive.v===0 || this.rearId!==drive.id) {
      this.rearId=drive.id
      this.rear.bind(detail?448:256,detail?112:64)
      u.uAxis=[-dx,-dz]
      u.uCam=[1.14,4.56,-pitch,.12]
      u.uRot=[1,0]
      u.uScreen=[.44-pitch*2.28,4,0,1]
      u.uFar=detail?150:80
      u.uShadows=0
      this.drawView(true)
    }
    this.main.bind(w,h)
    u.uAxis=[dx,dz]
    u.uRot=[Math.cos(roll),Math.sin(roll)]
    u.uCam=[2*zoom,2*aspect*zoom,pitch,1-2*plane]
    u.uScreen=[horizon,aspect,roll,zoom/.6]
    u.uFar=this.scene.far
    u.uShadows=1
    this.drawView(false)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.bindVertexArray(null)
    gl.viewport(0,0,w,h)
    u.uRear=fx.mirror
    u.uSweep=fx.sweep
    u.uEffects=[drive.prefs.motion?clamp((Math.abs(drive.v)-28)/52)+drive.boosting*.48:0,heading.lighting*(1-rain)*(1-night)*(1-underground),drive.boosting,drive.hit]
    u.uHigh=+detail
    this.post(u)
    gl.drawArrays(gl.TRIANGLES,0,3)
    this.frame++
  }
}
