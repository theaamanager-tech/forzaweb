import {clamp,isTunnel} from './roads.js'
import {stride,skyState} from './scene.js'

export class CpuRenderer {
  constructor(canvas,scene,images,module) {
    const lib = this.lib = new WebAssembly.Instance(module).exports
    this.canvas=canvas
    this.ctx=canvas.getContext('2d',{alpha:false})
    this.software=true
    this.frame=0
    this.scene=scene
    const transfer = document.createElement('canvas')
    const ctx = transfer.getContext('2d',{willReadFrequently:true})
    const texture = (index,img,w,h=w,x=0,y=0,width=img.width,height=img.height) => {
      transfer.width=w;transfer.height=h
      ctx.imageSmoothingQuality='high'
      ctx.drawImage(img,x,y,width,height,0,0,w,h)
      const ptr=lib.allocImage(index,w,h)
      if(!ptr)throw new Error('Memori tekstur penuh')
      new Uint8Array(lib.memory.buffer,ptr,w*h*4).set(ctx.getImageData(0,0,w,h).data)
      lib.downsample(index)
    }
    for(let i=0;i<8;i++)texture(i,images.materials,512,512,(i%2)*768,(i>>1)*768,768,768)
    texture(8,images.objects,2048)
    texture(9,images.horizon,3072,2304)
    texture(10,images.rain,1024)
    texture(11,images.road,1024)
    texture(12,images.boards,1024)
    transfer.width=1;transfer.height=1
  }
  render(drive,cam,fx,detail,dirty) {
    const {width:w,height:h}=this.canvas
    const lib=this.lib
    if(w*h>3500000)throw Error('Resolusi terlalu besar')
    if(this.image?.width!==w||this.image?.height!==h) {
      this.image=new ImageData(new Uint8ClampedArray(lib.memory.buffer,lib.output(),w*h*4),w,h)
    }
    if(dirty)for(const [i,mesh] of this.scene.groups.entries()) {
      const len=Math.min(mesh.count,40960)*stride
      const ptr=lib.vertices(i,mesh.count)
      new Float32Array(lib.memory.buffer,ptr,len).set(mesh.data.subarray(0,len))
    }
    const {pitch,dx,dz,zoom,roll}=cam
    const heading=skyState(drive,cam)
    const [dusk,rain,night]=drive.weather
    const tunnel=+isTunnel(drive.id,drive.s)
    const head=clamp(.54*rain+1.34*night+.25*dusk+tunnel,0,1.35)
    const plane=cam.horizon/.8
    const sunX=heading.sun??.262-Math.sin(cam.angle-.25)*.178
    const sunY=plane+pitch*zoom*w/h-(.278-.138*dusk)
    lib.lighting(...cam.eye,dx,dz,dusk,rain,night,head,heading.x,heading.sea,heading.city,drive.elapsed,fx.lightning,tunnel,this.scene.far,+detail)
    if(dirty)lib.shadowMap(+!!drive.arena)
    if(this.frame%3===0 || drive.v===0 || this.rearId!==drive.id) {
      this.rearId=drive.id
      lib.rearView(pitch)
    }
    lib.render(w,h,zoom,pitch,roll,plane,sunX,sunY)
    const speed=drive.prefs.motion ? clamp((Math.abs(drive.v)-28)/52)+drive.boosting*.48 : 0
    lib.finish(...fx.mirror,drive.boosting,drive.hit,speed,Math.sin(fx.sweep),Math.cos(fx.sweep))
    this.ctx.putImageData(this.image,0,0)
    this.frame++
  }
}
