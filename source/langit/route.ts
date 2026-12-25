export const islands = [
  { left: -9, right: 12.4, top: 0 },
  { left: 13.6, right: 17.2, top: .84 },
  { left: 18.4, right: 22.4, top: 1.56 },
  { left: 23.6, right: 27, top: .78 },
  { left: 28.2, right: 50, top: 0 }
]

export const skyway = [
  { left: 15.15, right: 17.86, top: 2.95 },
  { left: 19.12, right: 22.66, top: 3.92 },
  { left: 24.14, right: 26.68, top: 3.12 }
]

export const highRoad = [...islands, ...skyway]
export const chestIsland = islands.length + 1

export const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))
export const smooth = (x: number) => {
  const t = clamp(x, 0, 1)
  return t * t * (3 - 2 * t)
}

export function lane(x: number) {
  const t = clamp((x - 10) / 19, 0, 1)
  return 1.12 * (Math.cos(Math.PI * 2 * t) - 1)
}

export function groundAt(x: number) {
  return islands.findIndex(p => x >= p.left - .12 && x <= p.right + .12)
}

export const chapters = [
  { name: 'Kebun Embun', goal: 'Kalahkan Serigala Embun' },
  { name: 'Titian Awan', goal: 'Seberangi pulau terapung' },
  { name: 'Takhta Surya', goal: 'Kalahkan Sunwarden' }
]
