/*
 * tools/help-basi.mjs — which Help chapters have fallen behind their code.
 *
 *   node tools/help-basi.mjs            report (exit 0)
 *   node tools/help-basi.mjs --ketat    exit 1 when any chapter is behind (CI / hook)
 *   node tools/help-basi.mjs --md       markdown (used for PR comments)
 *
 * A chapter (app/utils/help/panduan/<key>.ts) is "behind" when the module it
 * documents has a commit newer than the chapter's own last commit. Because the
 * app is squash-merged, a PR that changes a feature AND its chapter in the same
 * commit leaves the chapter fresh; a PR that changes the feature alone makes it
 * stale until someone updates the chapter. Prose cannot be generated from code,
 * so this is the guard that keeps Help from silently drifting.
 *
 * A chapter that was re-read against the screens and needs no change is marked
 * with a line `help-ok: YYYY-MM-DD` in its header comment.
 *
 * Extend PETA when a module gets a new page folder or shared component prefix.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'

/** A commit touching more files than this is a global sweep, not a feature change. */
const SAPU = 40
const ketat = process.argv.includes('--ketat')
const md = process.argv.includes('--md')

/** chapter key -> code it documents (git pathspecs, relative to the repo root). */
const PETA = {
  portal: ['app/pages/index.vue', 'app/pages/modul.vue', 'app/pages/profil.vue', 'app/pages/akses.vue'],
  reservasi: ['app/pages/reservasi', 'app/components/Reservasi*', 'app/components/reservasi', 'app/components/Denah*', 'app/utils/reservasi*', 'app/utils/denah-pilih.ts', 'app/utils/event-3d/denah-reservasi.ts'],
  pos: ['app/pages/pos', 'app/composables/usePos.ts', 'app/utils/pos*', 'app/utils/layar/pos.ts'],
  cashier: ['app/pages/cashier', 'app/components/Cashier*', 'app/utils/cashier*'],
  service_excellent: ['app/pages/service_excellent', 'app/components/Se*', 'app/utils/service-excellent*'],
  radar: ['app/pages/radar', 'app/components/Radar*', 'app/utils/radar*'],
  ordering: ['app/pages/stock/ordering', 'app/components/StockOrdering*', 'app/utils/batch-stock.ts', 'app/utils/wa-vendor.ts'],
  purchasing: ['app/pages/stock/purchasing', 'app/utils/pack-stock.ts', 'app/utils/stock-impor.ts', 'app/components/StockSnackEvent.vue'],
  usage: ['app/pages/stock/usage', 'app/utils/stock-catat.ts'],
  hpp: ['app/pages/stock/hpp', 'app/utils/stock-hpp.ts', 'app/components/StockCetakResep*', 'app/utils/cetak-resep.ts'],
  breakloss: ['app/pages/stock/breakloss.vue'],
  tree: ['app/pages/stock/resep.vue'],
  jadwal: ['app/pages/jadwal', 'app/components/Jadwal*', 'app/utils/jadwal*'],
  dw: ['app/pages/dw', 'app/components/Dw*', 'app/utils/dw.ts'],
  absensi: ['app/pages/absensi', 'app/components/Absensi*', 'app/utils/absensi*'],
  akademi: ['app/pages/akademi', 'app/components/Akademi*', 'app/utils/akademi*'],
  hr: ['app/pages/hr', 'app/components/Hr*', 'app/utils/hr*'],
  marketing: ['app/pages/marketing', 'app/components/Marketing*', 'app/utils/marketing*', 'app/components/Katalog*', 'app/utils/katalog-kanvas.ts', 'app/components/UlangTahun*', 'app/utils/ulang-tahun.ts', 'app/composables/useUlangTahun.ts'],
  klien: ['app/pages/klien', 'app/utils/layar/klien.ts', 'app/utils/shell/klien.ts'],
  promo: ['app/pages/promo', 'app/components/Promo*', 'app/utils/promo-voucher.ts', 'app/utils/promo-lembar.ts', 'app/composables/usePromo.ts', 'app/utils/layar/promo.ts'],
  event: ['app/pages/event', 'app/components/Event*', 'app/utils/event*', 'app/utils/layar/event.ts'],
  konten: ['app/pages/konten', 'app/components/Konten*', 'app/utils/konten*'],
  kompas: ['app/components/Kompas*', 'app/utils/kompas*'],
  finance: ['app/pages/finance', 'app/components/Finance*', 'app/components/DanaMasuk*', 'app/utils/finance*'],
  brankas: ['app/pages/finance/brankas', 'app/components/Brankas*'],
  analytics: ['app/pages/analytics', 'app/components/Analytics*', 'app/utils/analytics*'],
  bd: ['app/pages/bd', 'app/widgets/bd', 'app/components/Bd*', 'app/utils/bd*'],
  investor: ['app/pages/investor', 'app/components/Investor*', 'app/utils/investor*'],
  howandi_life: ['app/pages/hlife', 'app/pages/hlife.vue', 'app/components/Hlife*'],
}

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim()
const panduan = readdirSync('app/utils/help/panduan').filter(f => f.endsWith('.ts')).map(f => f.slice(0, -3))

const hasil = []
for (const key of panduan) {
  const berkas = `app/utils/help/panduan/${key}.ts`
  const peta = PETA[key]
  if (!peta) {
    hasil.push({ key, tanpaPeta: true, baru: [] })
    continue
  }
  // A chapter edited in the working tree (not yet committed) counts as fresh.
  if (git('status', '--porcelain', '--', berkas)) {
    hasil.push({ key, tgl: 'sekarang', baru: [] })
    continue
  }
  const sejak = git('log', '-1', '--format=%H %cs', '--', berkas)
  const [hash, tgl] = sejak.split(' ')
  // `help-ok: YYYY-MM-DD` in the chapter header = reviewed on that date, still accurate.
  const ok = /help-ok:s*(d{4}-d{2}-d{2})/.exec(readFileSync(berkas, 'utf8'))?.[1]
  const baru = git('log', `${hash}..HEAD`, '--no-merges', '--format=%H\t%cs\t%s', '--', ...peta)
    .split('\n').filter(Boolean).map(l => l.split('\t'))
    // Sweeping commits (a search-bar restyle over 60+ files) say nothing about one chapter.
    .filter(([, tg]) => !ok || tg > ok)
    .filter(([h]) => git('diff-tree', '--no-commit-id', '--name-only', '-r', h).split('\n').length <= SAPU)
    .map(([, t, s]) => [t, s])
  hasil.push({ key, tgl, baru })
}

const basi = hasil.filter(h => h.baru.length || h.tanpaPeta)
if (md) {
  console.log(basi.length ? '### Panduan Help yang tertinggal dari kodenya\n' : '### Semua panduan Help up to date\n')
  for (const h of basi) {
    console.log(h.tanpaPeta ? `- **${h.key}**: belum ada di PETA (tools/help-basi.mjs)` : `- **${h.key}** (panduan terakhir ${h.tgl}): ${h.baru.length} perubahan kode sesudahnya`)
  }
}
else {
  console.log(`Panduan Help: ${panduan.length - basi.length} up to date, ${basi.length} tertinggal.\n`)
  for (const h of basi.sort((a, b) => b.baru.length - a.baru.length)) {
    if (h.tanpaPeta) {
      console.log(`  ${h.key}: belum dipetakan di PETA`)
      continue
    }
    console.log(`  ${h.key.padEnd(18)} panduan ${h.tgl} · ${String(h.baru.length).padStart(3)} perubahan kode sesudahnya`)
    for (const [t, s] of h.baru.slice(0, 3)) console.log(`      ${t}  ${s.slice(0, 90)}`)
  }
}
if (ketat && basi.length) process.exit(1)
