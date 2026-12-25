import {
  catalog, combatStats, freshProfile, levelOf, levelThresholds, paths, training,
  type Profile, type Slot
} from '../game/progress.ts'

export type Loadout = Profile['gear'] & { level: number, path: string, rank: number }

export function loadout(profile: Profile): Loadout {
  return { ...profile.gear, level: levelOf(profile.xp), path: profile.path, rank: profile.ranks[profile.path] }
}

export function isLoadout(value: unknown): value is Loadout {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const kit = value as Loadout
  const owns = (slot: Slot) => catalog.some(item => item.kind === slot && item.id === kit[slot])
  return Object.keys(kit).length === 6 && Number.isInteger(kit.level) && kit.level >= 1 && kit.level <= levelThresholds.length &&
    paths.some(path => path.id === kit.path) && Number.isInteger(kit.rank) && kit.rank >= 0 && kit.rank <= training.length &&
    (!kit.rank || training[kit.rank - 1].level <= kit.level) && owns('weapon') && owns('armor') && owns('charm')
}

export function statsOf(kit: Loadout) {
  const profile = freshProfile()
  profile.xp = levelThresholds[kit.level - 1]
  profile.path = kit.path
  profile.ranks[kit.path] = kit.rank
  profile.gear = { weapon: kit.weapon, armor: kit.armor, charm: kit.charm }
  for (const id of Object.values(profile.gear)) profile.items[id] = 1
  return combatStats(profile)
}

export const talents: Record<string, string> = {
  surya: 'Penutup Z keempat, Sapu Arus dan Gerhana Fajar lebih kuat 18%.',
  arus: 'Satu tebasan udara tambahan sebelum bantingan. Sambung ke Tukik Ombak.',
  astral: 'Terima 12% lebih sedikit kerusakan. Balas Fajar memulihkan 5% HP.'
}
