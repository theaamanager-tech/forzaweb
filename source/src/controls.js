const keys={
  KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyC:'walk',
  Space:'jump',KeyW:'jump',ArrowUp:'jump',ShiftLeft:'dodge',ShiftRight:'dodge',
  KeyE:'step',KeyZ:'z',KeyX:'heavy',Digit1:'dash',Digit2:'rise',Digit3:'ultimate',
  Numpad1:'dash',Numpad2:'rise',Numpad3:'ultimate'
}

export function controls({getDuel,active,shortcut}){
  const held=new Map()
  const buttons=Array.from(document.querySelectorAll('[data-input]'))
  function refresh(){
    const actions=new Set(held.values())
    for(const button of buttons)button.classList.toggle('pressed',actions.has(button.dataset.input))
    const duel=getDuel()
    duel.move=Number(actions.has('right'))-Number(actions.has('left'))
    duel.walk=actions.has('walk')
    duel.zHeld=actions.has('z')
  }
  function down(code,action){
    if(!active()||held.has(code)||getDuel().ko)return
    held.set(code,action)
    refresh()
    if(!['left','right','walk'].includes(action))getDuel().input(action)
  }
  function up(code){
    if(held.delete(code))refresh()
  }
  function reset(){
    held.clear()
    for(const button of buttons)button.classList.remove('pointing')
    getDuel().queue=null
    refresh()
  }
  window.addEventListener('keydown',event=>{
    const code=event.code
    if(event.ctrlKey||event.altKey||event.metaKey||event.isComposing)return
    if(!event.repeat&&shortcut(code,event.target)){
      event.preventDefault()
      return
    }
    if(!(code in keys)||!active())return
    if(code==='Space'&&event.target.matches('button:focus-visible'))return
    event.preventDefault()
    if(!event.repeat)down(code,keys[code])
  })
  window.addEventListener('keyup',event=>up(event.code))
  for(const button of buttons){
    const id=button.dataset.input
    button.addEventListener('pointermove',event=>{
      if(event.pointerType==='mouse'&&!event.buttons)button.classList.add('pointing')
    })
    button.addEventListener('pointerleave',()=>button.classList.remove('pointing'))
    button.addEventListener('pointerdown',event=>{
      if(event.button!==0)return
      button.classList.remove('pointing')
      event.preventDefault()
      button.setPointerCapture(event.pointerId)
      down(event.pointerId,id)
    })
    for(const type of ['pointerup','pointercancel','lostpointercapture']){
      button.addEventListener(type,event=>up(event.pointerId))
    }
    button.addEventListener('contextmenu',event=>event.preventDefault())
    button.addEventListener('click',event=>{
      if(event.detail||!active())return
      down(button,id)
      setTimeout(()=>up(button),140)
    })
  }
  return {reset}
}
