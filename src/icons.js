const icons = {
  mark:'<path fill="currentColor" stroke="none" d="M1 22 16 2h5L6 22zm8 0L24 2h5L17 18h6l4-5h5l-7 9z"/>',
  map:'<path d="m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3zM8 3v15m8-12v15"/>',
  sun:'<circle cx="12" cy="12" r="4.2"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1m0-15.6-2.1 2.1M6.3 17.7l-2.1 2.1"/>',
  dusk:'<path d="M2 17h20M6 21h12M6 14a6 6 0 0112 0m-6-12v3M3 6l2 2m16-2-2 2M1 13h2m18 0h2"/>',
  rain:'<path d="M5 15a4 4 0 0 1 0-8 7 7 0 0 1 13 1 4 4 0 0 1 1 7M9 13l-2 5m6-4-3 8m7-7-2 5"/>',
  moon:'<path d="M20.9 13.6A9.3 9.3 0 0 1 10 3a9.3 9.3 0 1 0 10.9 10.6ZM17 3v5m-2.5-2.5h5"/>',
  dynamic:'<path d="M2.6 11A9.4 9.4 0 0 1 20 7l1 2m-4-1 4 1 1-4M21.5 13A9.4 9.4 0 0 1 4 17l-1-2m4 1-4-1-1 4"/><circle cx="12" cy="12" r="3"/>',
  flag:'<path d="M4 22V4c7-5 9 4 17 0v11c-8 4-10-5-17 0"/><path stroke="none" fill="currentColor" d="M5 5h5v4H5zm5 4h5v5h-5zm5-3h5v4h-5z"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
  mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
  gear:'<path d="m9.6 2-.7 2.6-2.3 1.3-2.5-.6-2.1 3.6 1.9 1.9v2.5L2 15.1l2.1 3.6 2.5-.6 2.3 1.3.7 2.6h4.8l.7-2.6 2.3-1.3 2.5.6 2.1-3.6-1.9-1.8v-2.5L22 8.9l-2.1-3.6-2.5.6-2.3-1.3-.7-2.6z"/><circle cx="12" cy="12" r="3.45"/>',
  full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  close:'<path d="M5 5l14 14M19 5 5 19"/>',
  left:'<path stroke-width="2.6" d="m15 5-7 7 7 7"/>',
  right:'<path stroke-width="2.6" d="m9 5 7 7-7 7"/>',
  back:'<path d="m9 5-6 6 6 6M3 11h12a6 6 0 0 1 6 6v2"/>',
  reset:'<path d="M3 4v6h6M3 10a9 9 0 1 1 1 7"/>',
  heading:'<path stroke="none" fill="currentColor" d="M12 1 21 22l-9-5-9 5z"/>',
  drift:'<path d="M4 21c-6-7 12-6 6-14M13 21c-6-7 12-6 6-14M8 4l-1-1m10 1-1-1"/>',
  bolt:'<path fill="currentColor" stroke="none" d="M14 1 3 14h7L8 23 21 9h-8z"/>',
  plus:'<path d="M12 4v16M4 12h16"/>',
  minus:'<path d="M4 12h16"/>',
  fast:'<path d="M3 5v14l9-7zM12 5v14l9-7z"/>',
  pin:'<path d="M12 22C7 16 4 13 4 9a8 8 0 0 1 16 0c0 4-3 7-8 13Z"/><circle cx="12" cy="9" r="2.8"/>',
  route:'<path d="M4.5 17V8.5A4.5 4.5 0 0 1 9 4h7m-3-3 3 3-3 3m7 0v8.5a4.5 4.5 0 0 1-4.5 4.5H9m3 3-3-3 3-3"/>',
  target:'<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  pedal:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 6v12m4-12v12"/>',
  brake:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M7 9v6m5-6v6m5-6v6"/>',
  car:'<path d="m2 12 3-7h14l3 7v8h-4v-2H6v2H2zM3 11h18M6 14h2m8 0h2"/>',
  trophy:'<path d="M7 3h10v7a5 5 0 1 1-10 0zM7 5H3a6 6 0 0 0 5 7m9-7h4a6 6 0 0 1-5 7m-4 3v5m-4 1h8"/>'
}

export const climateIcons=['sun','dusk','rain','moon','dynamic']
export const icon = name => `<svg viewBox="0 0 ${name==='mark'?33:24} 24" aria-hidden="true">${icons[name]}</svg>`
export function addIcons() {
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
}
