import { awardRun, changeProfile, freshProfile, levelOf, type Change, type Profile, type Reward } from '../game/progress.ts'
import { readProfile } from '../src/game/journey.js'
import { isLoadout, loadout } from './equipment.ts'
import type { Session } from './session.ts'

export const profileKey = 'silvershard.langit.profile.v1'
const classicKey = 'silvershard.profile.v1'
type Store = Pick<Storage, 'getItem' | 'setItem'>
export type Loot = Reward & { before: number, after: number, chest: boolean }

export function parseCharacter(json: string): Profile {
  const profile: Profile = readProfile(json)
  if (!isLoadout(loadout(profile))) throw Error('Level atau peringkat jalur tidak cocok.')
  return profile
}

export class Progress {
  profile = freshProfile()
  warning = ''
  private storage?: Store
  private raw: string | null = null
  private receipts: string[] = []
  private claimed = new WeakSet<Session>()

  constructor(storage?: Store) {
    try {
      this.storage = storage ?? localStorage
      this.refresh()
    } catch {
      this.warning = 'Penyimpanan tidak tersedia. Ekspor karakter sebelum menutup game.'
    }
  }

  refresh() {
    if (this.warning || !this.storage) return
    try {
      const raw = this.storage.getItem(profileKey)
      if (raw === this.raw) return
      if (!raw) throw Error()
      const { profile, receipts } = JSON.parse(raw)
      if (!Array.isArray(receipts) || !receipts.every(id => typeof id === 'string')) throw Error()
      this.profile = parseCharacter(JSON.stringify(profile))
      this.receipts = receipts
      this.raw = raw
    } catch {
      this.warning = 'Profil tersimpan tidak terbaca dan tidak akan ditimpa. Ekspor sesi ini atau pulihkan dari salinan.'
    }
  }

  classic() {
    const raw = this.storage?.getItem(classicKey)
    if (!raw) throw Error('Belum ada karakter Jejak Fajar di alamat ini. Coba impor berkas karakter.')
    return parseCharacter(raw)
  }

  private save(profile: Profile) {
    this.profile = profile
    if (this.warning) return
    try {
      const raw = JSON.stringify({ profile, receipts: this.receipts })
      if (!this.storage) throw Error()
      this.storage.setItem(profileKey, raw)
      this.raw = raw
    } catch {
      this.warning = 'Progres hanya tersimpan di tab ini. Ekspor karakter sebelum keluar.'
    }
  }

  replace(character: Profile) {
    const checked = parseCharacter(JSON.stringify(character))
    this.warning = ''
    this.save(checked)
  }

  change(action: Change['action'], id: string) {
    this.refresh()
    this.save(changeProfile(this.profile, { action, id }))
  }

  claim(run: Session, partyId?: string): Loot | undefined {
    const g = run.game
    if (!g.adventure || run.replay || g.winner !== 'hero' || this.claimed.has(run)) return
    this.refresh()
    if (g.players.length > 1 && !partyId || partyId && this.receipts.includes(partyId)) return
    const before = levelOf(this.profile.xp)
    const { profile, reward } = awardRun(this.profile, g.trial ? 'hard' : 'normal', g.elapsed * 1000, g.best)
    if (g.chest) {
      profile.items.serpih++
      reward.items.serpih++
    }
    if (g.trial && g.rank === 'S' && !profile.items.bintang) {
      profile.items.bintang = reward.items.bintang = 1
    }
    if (partyId) this.receipts = [...this.receipts.slice(-63), partyId]
    this.claimed.add(run)
    this.save(profile)
    return { ...reward, rank: g.rank, before, after: levelOf(profile.xp), chest: g.chest }
  }
}
