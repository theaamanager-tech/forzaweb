export const tau = Math.PI * 2
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = t => (t = clamp(t), t * t * (3 - 2 * t))
export const wrap = (v, length) => ((v % length) + length) % length
export const km = meters => (meters / 1000).toFixed(1).replace('.', ',') + ' km'
export const distanceText = meters => meters >= 1000 ? km(meters) : Math.ceil(meters) + ' m'
export const formatTime = seconds => {
  const cs = Math.round(seconds * 100)
  return `${Math.floor(cs / 6000)}:${String(Math.floor(cs / 100) % 60).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`
}
export function rand(i) {
  let n = Math.imul(i | 0, 0x45d9f3b)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

const nodes = [
  [1250, 3400, 55, -.18],
  [3150, 6350, 168, .86],
  [6250, 7280, 326, 1.5],
  [9560, 6270, 108, 2.35],
  [10550, 3480, 14, 3.28],
  [8340, 1260, 9, 4.2],
  [5080, 810, 12, 4.81],
  [2100, 1510, 24, 5.52]
]

const layouts = [
  [0,1,'Desa Aruna','Jalur Merapi','Perkampungan di kaki gunung, pasar buah dan pepohonan tropis.', '#d8fc55', .186,
    [[1110,3780],[1155,4210],[1390,4530],[1390,4940],[1780,5350],[2220,5430],[2530,5830],[2820,5930]]],
  [1,2,'Hutan Pinus','Lintas Rimba','Jalur menanjak di bawah kanopi pinus dengan tikungan beruntun.', '#69e4a3', .43,
    [[3430,6690],[3580,7140],[3930,7310],[4270,7200],[4610,7470],[4930,7560],[5160,7270],[5570,7120],[5920,7260]]],
  [2,3,'Puncak Bara','Punggung Kaldera','Turunan berkelok di antara tebing vulkanik dan lembah terbuka.', '#ffac68', .23,
    [[6690,7290],[7040,7570],[7360,7600],[7590,7390],[7460,7110],[7590,6910],[8000,7020],[8380,6860],[8700,6660],[9160,6630]]],
  [3,4,'Telaga Biru','Jalan Tepian','Telaga di kaki bukit dengan vila, dermaga dan pemandangan kota.', '#65c9ff', .35,
    [[9870,5920],[9930,5540],[10270,5260],[10670,5070],[10820,4750],[10630,4360],[10740,3900]]],
  [4,5,'Kota Surya','Bulevar Sentral','Gedung kaca, pertokoan dan deretan lampu bulevar di pusat kota.', '#ff83bb', .46,
    [[10430,2980],[10400,2600],[10010,2210],[9420,2080],[9150,1660],[8740,1480]]],
  [5,6,'Jembatan Nusa','Lintas Selat','Bentang kabel baja di atas selat dan jalur cepat ke pulau seberang.', '#8fbcff', .33,
    [[7930,1060],[7520,925],[7020,890],[6590,860],[6160,830],[5660,795]]],
  [6,7,'Pantai Senja','Pesisir Selatan','Kelapa, mercusuar dan pantai berpasir di sepanjang Samudra Hindia.', '#ffcb6b', .4,
    [[4610,885],[4210,770],[3810,830],[3520,1090],[3080,1080],[2600,1220]]],
  [7,0,'Sawah Tirta','Lintas Padi','Sawah berundak, gubuk bambu dan jalan desa di antara perbukitan.', '#aadc77', .46,
    [[1810,1880],[1630,2250],[1320,2410],[1130,2700],[1270,3070]]],
  [0,4,'Tol Cakra','Koridor Timur','Lintasan ekspres dengan terowongan, jembatan dan ruas lurus panjang.', '#d8dbe1', .42,
    [[1320,3720],[1720,4010],[2380,4080],[3250,4180],[4050,4030],[5100,3950],[6600,4010],[7820,4220],[8860,4290],[9800,4200],[10330,3980]]],
  [1,3,'Lembah Candi','Jalur Pusaka','Candi, gerbang batu dan pohon berbunga di lembah yang sejuk.', '#f0a0de', .48,
    [[3530,6460],[3990,6320],[4250,5990],[4690,5980],[5090,5560],[5740,5470],[6290,5660],[6770,5560],[7240,5850],[7850,5940],[8220,6200],[8690,6330],[9210,6380]]],
  [5,7,'Kebun Raya','Jalan Puspa','Taman tropis, rumpun bambu dan lorong pohon yang sedang berbunga.', '#7fe2c7', .45,
    [[7940,1250],[7570,1510],[7440,1870],[6990,2020],[6730,2360],[6210,2470],[5620,2250],[4940,2030],[4530,2140],[4130,1890],[3660,1930],[3170,1650],[2710,1470],[2380,1420]]]
]

const separation = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
function tangent(points, i) {
  const p = points[i]
  if (p.length > 2) return [Math.sin(p[3]), Math.cos(p[3])]
  const a = points[i - 1], b = points[i + 1]
  const x = (p[0] - a[0]) / separation(p,a) + (b[0] - p[0]) / separation(p,b)
  const z = (p[1] - a[1]) / separation(p,a) + (b[1] - p[1]) / separation(p,b)
  return [x / Math.hypot(x,z), z / Math.hypot(x,z)]
}

const spacing = 4
function buildRoad([from,to,name,title,about,color,spawn,points], id) {
  const a = nodes[from], b = nodes[to]
  const path = [a, ...points, b]
  const tangents = path.map((_,i) => tangent(path,i))
  const samples = []
  let previous = a, d = 0
  for (let i = 0; i < path.length - 1; i++) {
    const l = separation(path[i], path[i+1])
    const len = Math.ceil(l * .65)
    for (let j = 1; j <= len; j++) {
      const t = j / len
      const point = [0,1].map(k => lerp(path[i][k], path[i+1][k], smooth(t)) +
        l * t * (1 - t) * ((1-t) * tangents[i][k] - t * tangents[i+1][k]))
      const step = separation(previous, point)
      while (samples.length * spacing <= d + step) {
        const f = (samples.length * spacing - d) / step
        samples.push({x:lerp(previous[0],point[0],f),z:lerp(previous[1],point[1],f)})
      }
      d += step
      previous = point
    }
  }
  const length = Math.round(d / spacing) * spacing
  if (samples.length * spacing <= length) samples.push({x:b[0], z:b[1]})
  else samples[samples.length-1] = {x:b[0],z:b[1]}
  const elevation = [1.25,2.35,2.8,1.1,.22,.05,.68,1.6,.45,1.9,1.05][id]
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i], s = spacing * i
    const prev = samples[i-1] || p, next = samples[i+1] || p
    const angle = i === 0 ? a[3] : i === samples.length-1 ? b[3] : Math.atan2(next.x-prev.x, next.z-prev.z)
    p.dx = Math.sin(angle)
    p.dz = Math.cos(angle)
    const k = smooth((Math.min(s, length-s)-140)/220)
    const hill = Math.sin(s*.007+id) * 2.8 + Math.sin(s*.019+id*2) * .63
    p.y = lerp(a[2],b[2],smooth((s-155)/(length-310))) + k * elevation * hill
    if (id === 5) p.y += 6*smooth(Math.min(s,length-s)/1150)
    if (id === 9) p.y -= 72*Math.sin(Math.PI*s/length)**2
  }
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i], prev = samples[i-1] || p, next = samples[i+1] || p
    p.bend = (prev.dz*next.dx-prev.dx*next.dz)/(spacing*2)
    p.pitch = (next.y-prev.y)/(spacing*2)
  }
  return {from,to,id,name,title,about,color,samples,length,spawn:Math.round(length*spawn/spacing)*spacing}
}
export const roads = layouts.map(buildRoad)
export const outer = [0,1,2,3,4,5,6,7]
export const forks = {0:8,1:9,5:10}
export const routeLength = ids => ids.reduce((s,id) => s + roads[id].length,0)
export const totalLength = routeLength(roads.map(r => r.id))
export const loopLength = routeLength(outer)
export const junction = id => forks[roads[id].to]
export const isTunnel = (id,s) => id === 8 && ((s > 1700 && s < 2470) || (s > 6800 && s < 7950))
export const isBridge = (id,s) => id === 5 && s > 720 && s < 2780

export function sample(id, distance, offset = 0) {
  const road = roads[id]
  const n = clamp(distance,0,road.length) / spacing
  const i = Math.min(n|0, road.samples.length-2)
  const a = road.samples[i], b = road.samples[i+1], t = n-i
  const dx = lerp(a.dx,b.dx,t), dz = lerp(a.dz,b.dz,t)
  return {x:lerp(a.x,b.x,t)+dz*offset, y:lerp(a.y,b.y,t), z:lerp(a.z,b.z,t)-dx*offset,
    dx,dz,bend:lerp(a.bend,b.bend,t),pitch:lerp(a.pitch,b.pitch,t)}
}

export function pathTo(id, position, target) {
  const destination = roads[target]
  if (target === id && position <= destination.spawn) return {edges:[id], distance:destination.spawn - position}
  const choices = [{edges:[id],node:roads[id].to,distance:roads[id].length-position}]
  const seen = new Set()
  while (choices.length) {
    choices.sort((a,b) => a.distance-b.distance)
    const next = choices.shift()
    if (next.node === destination.from) return {edges:[...next.edges,target],distance:next.distance + destination.spawn}
    if (seen.has(next.node)) continue
    seen.add(next.node)
    for (const r of roads) {
      if (r.from !== next.node) continue
      choices.push({edges:[...next.edges,r.id],node:r.to,distance:next.distance+r.length})
    }
  }
}
