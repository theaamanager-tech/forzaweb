import {roads} from './roads.js'

export function makeBoards(lookup) {
  const atlas = document.createElement('canvas')
  atlas.width=atlas.height=2048
  const c=atlas.getContext('2d')
  let index=0
  function tile(key,width,height,paint) {
    const x=index%4*512+6,y=Math.floor(index/4)*256+6
    index++
    lookup[key]=[x/2048,y/2048,(x+width)/2048,(y+height)/2048]
    c.save()
    c.translate(x,y)
    c.textAlign='center'
    c.textBaseline='middle'
    c.lineJoin='round'
    paint(width,height)
    c.restore()
  }
  function rect(bg,w,h,r=0,stroke='') {
    c.fillStyle=bg
    c.beginPath();c.roundRect(0,0,w,h,r);c.fill()
    if(stroke) {c.lineWidth=5;c.strokeStyle=stroke;c.stroke()}
  }
  function label(str,x,y,size,color='#fff',font='Condensed',mw=480) {
    c.font=`800 ${size}px ${font}, Arial`
    c.fillStyle=color
    c.fillText(str,x,y,mw)
  }
  for (const road of roads) {
    tile('area'+road.id,500,176,(w,h)=>{
      rect('#25473a',w,h,15)
      c.translate(7,7)
      rect(road.id===8?'#21609e':'#137052',w-14,h-14,11,'#fcf9e9')
      c.textAlign='left'
      label(road.name,17,54,59,'#fff','Condensed',363)
      label(road.title.toUpperCase(),19,120,32,'#f2f7de','Barlow',370)
      c.translate(428,80)
      if (road.id>=8)c.rotate(.61)
      else if ([0,1,5].includes(road.id)) c.rotate(-.45)
      c.lineWidth=11;c.strokeStyle='white';c.lineCap='round'
      c.beginPath();c.moveTo(0,36);c.lineTo(0,-36);c.moveTo(-24,-11);c.lineTo(0,-36);c.lineTo(24,-11);c.stroke()
    })
  }
  for (const [key,body,bg,fg] of [
    ['finish','FINIS','#d8ff49','#101419'],['checkpoint','POS WAKTU','#141a22','#d2faff'],
    ['destination','TUJUAN','#141a22','#d8ff49'],['brand','LINTAS NUSA','#171d29','#d4fa45'],
    ['rival','RIVAL','#ffb232','#19170d'],['store0','S U R Y A','#161d28','#eefaff'],
    ['store1','KOPI  PAGI','#751a18','#ffdf98'],['store2','BAYU  MOTORS','#163e42','#abffc8']
  ]) {
    const height = key==='rival'?157:key==='brand'?222:key.startsWith('store')?148:76
    tile(key,500,height,(w,h)=>{
      rect(bg,w,h,7)
      label(body,w*.5,h*.47,h*.74,fg,'Condensed',447)
      if(h===76){
        for(const i of [0,1,2,3,4,5,6,7]) {
          c.fillStyle=i%2?fg:bg
          c.fillRect(i%2*16,i*10,16,10);c.fillRect(468+i%2*16,i*10,16,10)
        }
      }
    })
  }
  tile('radar',240,236,(w,h)=>{
    rect('#0e1920',w,h,20,'#e2ff62')
    label('RADAR',120,180,57,'#e2ff62')
    c.translate(60,45);rect('white',120,82,11)
    c.fillStyle='#18212c';c.beginPath();c.arc(60,41,30,0,Math.PI*2);c.fill()
    c.fillStyle='white';c.beginPath();c.arc(60,41,19,0,Math.PI*2);c.fill()
  })
  tile('plate',480,112,(w,h)=>{
    rect('#0d1117',w,h,9,'#dce3e1')
    label('N  2076  SA',w/2,54,95,'#f5f6ef')
  })
  tile('senja',500,76,(w,h)=>{
    rect('#111d29',w,h,3)
    c.transform(1,0,-.23,1,9,0)
    label('ARENA  SENJA',250,37,68,'#f8f6ed','Condensed',350)
    for(const x of [8,434]){
      for(let i=0;i<3;i++){
        c.fillStyle=['#00dfed','#d7ff3c','#ff684d'][i]
        c.fillRect(x+i*18,0,13,h)
      }
    }
  })
  for(const [key,bg,ink] of [['heat','#ff6242','#160e27'],['speed','#d8ff42','#112627'],['ocean','#0cdfea','#0a1e37']]){
    tile(key,70,238,(w,h)=>{
      rect(bg,w,h,0)
      c.translate(35,119)
      c.rotate(-Math.PI/2)
      c.transform(1,0,-.194,1,0,0)
      label('NUSA',-14,0,51,ink,'Condensed',115)
      c.fillStyle=ink
      for(const x of [57,72,87])c.fillRect(x,-21,10,42)
    })
  }
  for(const dir of ['left','right'])tile(dir,232,232,(w,h)=>{
    rect('#ffb91d',w,h,9,'#161719')
    if(dir==='left'){c.translate(w,0);c.scale(-1,1)}
    c.fillStyle='#12161a'
    c.beginPath();c.moveTo(37,12);c.lineTo(116,12);c.lineTo(202,116);c.lineTo(116,220);c.lineTo(37,220);c.lineTo(123,116);c.fill()
  })
  return atlas
}
