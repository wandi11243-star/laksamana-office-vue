/*
 * tools/uji-bd-cari.mjs — guard for the task search of Task Management
 * (`cariTask`, `cocokKata` in app/utils/bd-rumus.ts).
 * node tools/uji-bd-cari.mjs (Node 24: imports .ts directly)
 */
import { register } from 'node:module'

register('data:text/javascript,' + encodeURIComponent(`
  import { pathToFileURL } from 'node:url'
  import path from 'node:path'
  export async function resolve(spec, ctx, next) {
    if (spec.startsWith('~/')) return next(pathToFileURL(path.resolve('app', spec.slice(2) + '.ts')).href, ctx)
    if ((spec.startsWith('./') || spec.startsWith('../')) && !path.extname(spec) && ctx.parentURL?.endsWith('.ts')) return next(spec + '.ts', ctx)
    return next(spec, ctx)
  }
`))

const { cariTask, cocokKata } = await import('../app/utils/bd-rumus.ts')

let ok = 0
let gagal = 0
const cek = (nama, dapat, harap) => {
  if (JSON.stringify(dapat) === JSON.stringify(harap)) ok++
  else {
    gagal++
    console.log(`GAGAL ${nama}\n  dapat ${JSON.stringify(dapat)}\n  harap ${JSON.stringify(harap)}`)
  }
}

const orang = [{ id: 'u1', name: 'Budi Santoso' }, { id: 'u2', name: 'Sari' }]
const t = { name: 'Desain Poster', desc: 'Ukuran A3', pics: ['u1'], tags: ['Promo'], subtasks: [{ t: 'Cetak banner', p: 'u2' }] }
const cari = q => cariTask(t, q, orang)

cek('empty or blank search shows everything', ['', '   '].map(cari), [true, true])
cek('name, whatever the capitals', cari('poSTER'), true)
cek('words in any order', cari('poster desain'), true)
cek('words may come from different fields', cari('poster budi'), true)
cek('every word must be found', cari('poster video'), false)
cek('description, sub-task, tag', ['a3', 'banner', '#promo', 'promo'].map(cari), [true, true, true, true])
cek('assignee of the task and of a sub-task', ['santoso', 'sari'].map(cari), [true, true])
cek('a bare task does not break', cariTask({}, 'x', orang), false)
cek('project name', [cocokKata('Grand Opening', 'opening'), cocokKata('Grand Opening', 'tutup'), cocokKata('Grand Opening', '')], [true, false, true])

console.log(`${ok} lolos, ${gagal} gagal`)
if (gagal) process.exit(1)
