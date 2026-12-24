export const levelThresholds = [0, 100, 260, 480, 760, 1100, 1500, 1960, 2480, 3060];
export const training = [{ level: 1, coins: 45 }, { level: 2, coins: 95 }, { level: 4, coins: 160 }];
export const paths = [
    { id: 'surya', name: 'Wira Surya', focus: 'Serangan', nodes: [
            { name: 'Matahari Terbit', bonus: { power: 5 } },
            { name: 'Bilah Tengah Hari', bonus: { power: 4, crit: 4 } },
            { name: 'Gerhana Emas', bonus: { power: 7, crit: 3 } }
        ] },
    { id: 'arus', name: 'Penari Arus', focus: 'Pemulihan MP', nodes: [
            { name: 'Riak Pertama', bonus: { regen: 16 } },
            { name: 'Tarian Pasang', bonus: { regen: 14, crit: 5 } },
            { name: 'Ombak Tanpa Akhir', bonus: { regen: 20, crit: 6 } }
        ] },
    { id: 'astral', name: 'Benteng Astral', focus: 'Daya tahan', nodes: [
            { name: 'Debu Bintang', bonus: { hp: 160 } },
            { name: 'Perisai Purnama', bonus: { hp: 180, regen: 8 } },
            { name: 'Langit Abadi', bonus: { hp: 240, power: 5 } }
        ] }
];
export const catalog = [
    { id: 'pagi', name: 'Bilah Pagi', kind: 'weapon', rarity: 'Biasa', bonus: {},
        lore: 'Pedang pertama Arka. Pada pangkal bilahnya terukir nama sang guru.' },
    { id: 'badai', name: 'Lidah Badai', kind: 'weapon', rarity: 'Langka', bonus: { power: 4, crit: 5, hp: -100 },
        lore: 'Langit bergemuruh tiap kali bilah kembar ini terhunus.' },
    { id: 'cakar', name: 'Cakar Senja', kind: 'weapon', rarity: 'Epik', bonus: { power: 9, regen: 8 },
        lore: 'Bekas tebasannya berpijar lama setelah matahari terbenam.' },
    { id: 'fajar', name: 'Pemecah Fajar', kind: 'weapon', rarity: 'Legenda', bonus: { power: 13, crit: 4 },
        lore: 'Sekali ayun, langit malam terbelah dan cahaya pun kembali.',
        recipe: { coins: 235, materials: { serpih: 7, taring: 3, inti: 1 } } },
    { id: 'zirah', name: 'Zirah Arka', kind: 'armor', rarity: 'Biasa', bonus: {},
        lore: 'Pelat gading yang dikenakan para penjaga gerbang saat berjaga.' },
    { id: 'awan', name: 'Mantel Awan', kind: 'armor', rarity: 'Langka', bonus: { regen: 16, hp: -80 },
        lore: 'Jahitannya begitu halus hingga angin pun tak sanggup mengoyaknya.' },
    { id: 'senja', name: 'Zirah Senja', kind: 'armor', rarity: 'Epik', bonus: { hp: 270, power: 3 },
        lore: 'Baja berlapis sisik merah. Hangatnya menjaga nyala hidup pemakai.' },
    { id: 'langit', name: 'Jubah Langit', kind: 'armor', rarity: 'Legenda', bonus: { hp: 210, regen: 20 },
        lore: 'Benang perak jubah ini memantulkan rasi bintang di balik awan.',
        recipe: { coins: 180, materials: { serpih: 6, inti: 1 } } },
    { id: 'mata', name: 'Mata Air', kind: 'charm', rarity: 'Biasa', bonus: {},
        lore: 'Kenang-kenangan dari mata air di kaki Gerbang Fajar.' },
    { id: 'bara', name: 'Anting Bara', kind: 'charm', rarity: 'Langka', bonus: { power: 5, regen: -10 },
        lore: 'Mengubah aliran mana menjadi panas yang menyelimuti pedang.' },
    { id: 'nara', name: 'Segel Nara', kind: 'charm', rarity: 'Epik', bonus: { hp: 120, regen: 12 },
        lore: 'Janji seorang penjaga. Cahaya di dalamnya tak pernah redup.' },
    { id: 'bintang', name: 'Bintang Jatuh', kind: 'charm', rarity: 'Legenda', bonus: { crit: 12, power: 3 },
        lore: 'Hanya muncul saat Sunwarden takluk dalam ujian tertinggi.' },
    { id: 'bulan', name: 'Sabit Bulan', kind: 'charm', rarity: 'Langka', bonus: { crit: 7, hp: 65 },
        lore: 'Taring yang diasah semalaman, setajam lengkung bulan muda.',
        recipe: { coins: 90, materials: { serpih: 3, taring: 1 } } },
    { id: 'serpih', name: 'Serpih Fajar', kind: 'material', rarity: 'Biasa', bonus: {},
        lore: 'Kristal dari lantai gerbang. Diperoleh setiap kali Sunwarden tumbang.' },
    { id: 'taring', name: 'Taring Surya', kind: 'material', rarity: 'Langka', bonus: {},
        lore: 'Sisa tenaga Sunwarden yang mengeras. Diperoleh dari setiap kemenangan.' },
    { id: 'inti', name: 'Inti Pijar', kind: 'material', rarity: 'Epik', bonus: {},
        lore: 'Bara murni dari tingkat sulit dan tantangan. Duplikat rampasan juga menjadi inti.' }
];
export const segelReward = { xp: 75, coins: 100, items: { nara: 1 } };
const spoils = {
    normal: { xp: 100, coins: 75, gear: 'cakar', materials: { serpih: 3, taring: 1 }, par: 120000 },
    hard: { xp: 155, coins: 110, gear: 'senja', materials: { serpih: 4, taring: 2, inti: 1 }, par: 150000 },
    challenge: { xp: 220, coins: 160, gear: 'bintang', materials: { serpih: 6, taring: 3, inti: 2 }, par: 180000 }
};
export function itemName(id) {
    return catalog.find(item => item.id === id)?.name ?? 'Benda asing';
}
export function pathName(id) {
    return paths.find(path => path.id === id)?.name ?? 'Tanpa jalur';
}
export function freshProfile() {
    return {
        xp: 0, coins: 140, clears: 0, bestMs: 0,
        items: { pagi: 1, badai: 1, zirah: 1, awan: 1, mata: 1, bara: 1, serpih: 3, taring: 1 },
        gear: { weapon: 'pagi', armor: 'zirah', charm: 'mata' },
        path: 'surya', ranks: { surya: 0, arus: 0, astral: 0 }, quest: 0
    };
}
export function levelOf(xp) {
    return Math.max(1, levelThresholds.filter(min => xp >= min).length);
}
function copy(profile) {
    return { ...profile, gear: { ...profile.gear }, items: { ...profile.items }, ranks: { ...profile.ranks } };
}
function receive(profile, reward) {
    profile.xp += reward.xp;
    profile.coins += reward.coins;
    for (const [id, count] of Object.entries(reward.items)) {
        profile.items[id] = (profile.items[id] ?? 0) + count;
    }
}
export function changeProfile(profile, change) {
    if (typeof change?.id !== 'string')
        throw Error('Pilihan tidak sah.');
    const { action, id } = change;
    const next = copy(profile);
    switch (action) {
        case 'equip': {
            const item = catalog.find(entry => entry.id === id);
            if (!item || item.kind === 'material')
                throw Error('Benda ini tidak bisa dipakai.');
            if (!(next.items[id] > 0))
                throw Error('Perlengkapan ini belum dimiliki.');
            if (next.gear[item.kind] === id)
                throw Error('Perlengkapan ini sudah dipakai.');
            next.gear[item.kind] = id;
            break;
        }
        case 'forge': {
            const recipe = catalog.find(entry => entry.id === id)?.recipe;
            if (!recipe)
                throw Error('Resep tidak dikenal.');
            if (next.items[id])
                throw Error('Perlengkapan ini sudah dimiliki.');
            if (!(next.coins >= recipe.coins))
                throw Error('Koin untuk menempa tidak cukup.');
            for (const [material, cost] of Object.entries(recipe.materials)) {
                if (!(next.items[material] >= cost))
                    throw Error(`${itemName(material)} tidak cukup.`);
                next.items[material] -= cost;
                if (!next.items[material])
                    delete next.items[material];
            }
            next.coins -= recipe.coins;
            next.items[id] = 1;
            break;
        }
        case 'path': {
            if (!paths.some(path => path.id === id))
                throw Error('Jalur tidak dikenal.');
            if (next.path === id)
                throw Error('Jalur ini sudah aktif.');
            next.path = id;
            break;
        }
        case 'rank': {
            const path = paths.find(entry => entry.id === id);
            if (!path || id !== next.path)
                throw Error('Aktifkan jalur ini lebih dahulu.');
            const rank = next.ranks[id] ?? 0;
            const cost = training[rank];
            if (!cost)
                throw Error('Semua keahlian di jalur ini sudah dikuasai.');
            if (levelOf(next.xp) < cost.level)
                throw Error(`Capai level ${cost.level} lebih dahulu.`);
            if (!(next.coins >= cost.coins))
                throw Error('Koin untuk berlatih tidak cukup.');
            next.coins -= cost.coins;
            next.ranks[id] = rank + 1;
            break;
        }
        case 'quest': {
            if (id !== 'segel')
                throw Error('Misi tidak dikenal.');
            if (next.quest === 0)
                next.quest = 1;
            else if (next.quest === 2) {
                receive(next, segelReward);
                next.quest = 3;
            }
            else if (next.quest === 1)
                throw Error('Kalahkan Sunwarden lebih dahulu.');
            else
                throw Error('Hadiah misi sudah diambil.');
            break;
        }
        default: throw Error('Tindakan tidak dikenal.');
    }
    return next;
}
export function awardRun(profile, difficulty, ms, bestCombo) {
    if (typeof difficulty !== 'string' || !Object.hasOwn(spoils, difficulty))
        throw Error('Tingkat kesulitan tidak dikenal.');
    const elapsed = Math.round(ms);
    if (!Number.isFinite(ms) || !Number.isSafeInteger(elapsed) || elapsed < 1)
        throw Error('Waktu penyelesaian tidak sah.');
    if (!Number.isSafeInteger(bestCombo) || bestCombo < 0)
        throw Error('Jumlah kombo tidak sah.');
    const run = spoils[difficulty];
    const speed = elapsed <= run.par ? 2 : elapsed <= run.par * 1.5 ? 1 : 0;
    const chain = bestCombo >= 16 ? 2 : bestCombo >= 8 ? 1 : 0;
    const score = speed + chain;
    const reward = {
        rank: ['C', 'B', 'B', 'A', 'S'][score],
        xp: run.xp + score * 10,
        coins: run.coins + score * 5,
        items: { ...run.materials }
    };
    if (profile.items[run.gear])
        reward.items.inti = (reward.items.inti ?? 0) + 1;
    else
        reward.items[run.gear] = 1;
    const next = copy(profile);
    receive(next, reward);
    next.clears++;
    next.bestMs = next.bestMs ? Math.min(next.bestMs, elapsed) : elapsed;
    if (next.quest === 1)
        next.quest = 2;
    return { profile: next, reward };
}
export function combatStats(profile) {
    const growth = levelOf(profile.xp) - 1;
    let maxHp = 2450 + growth * 30;
    let power = 100 + growth;
    let regen = 100;
    let crit = 0;
    const apply = (bonus) => {
        maxHp += bonus.hp ?? 0;
        power += bonus.power ?? 0;
        regen += bonus.regen ?? 0;
        crit += bonus.crit ?? 0;
    };
    for (const item of catalog) {
        if (item.kind !== 'material' && profile.gear[item.kind] === item.id && profile.items[item.id] > 0)
            apply(item.bonus);
    }
    const path = paths.find(entry => entry.id === profile.path);
    if (path) {
        const rank = profile.ranks[path.id] ?? 0;
        path.nodes.forEach((node, index) => {
            if (index < rank)
                apply(node.bonus);
        });
    }
    return { maxHp, power: power / 100, regen: regen / 100, crit: Math.min(25, crit) / 100 };
}
