/*
 * tools/uji-bd-tag.mjs — guard for the tag filter of Task Management › Projects
 * (`opsiTag`, `cocokTag` in app/utils/bd-rumus.ts; `tampil` in bd-gantt.ts).
 * node tools/uji-bd-tag.mjs (Node 24: imports .ts directly)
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

const { berulang, cocokPrio, cocokTag, opsiTag, urutTask } = await import('../app/utils/bd-rumus.ts')
const { ganttModel } = await import('../app/utils/bd-gantt.ts')

let ok = 0
let gagal = 0
const cek = (nama, dapat, harap) => {
  if (JSON.stringify(dapat) === JSON.stringify(harap)) ok++
  else {
    gagal++
    console.log(`GAGAL ${nama}\n  dapat ${JSON.stringify(dapat)}\n  harap ${JSON.stringify(harap)}`)
  }
}

const andi = { id: 'a', project: 'P', name: 'A', status: 'Done', progress: 100, deadline: '2026-12-20', tags: ['Andi'] }
const budi = { id: 'b', project: 'P', name: 'B', status: 'To Do', progress: 0, deadline: '2026-12-28', tags: ['budi ', 'andi'] }
const polos = { id: 'c', project: 'P', name: 'C', status: 'To Do', progress: 0, deadline: '2026-12-29' }
const semua = [andi, budi, polos]

const prio = ['Low', 'Urgent', undefined, 'High', 'Medium'].map((priority, i) => ({ id: String(i), priority, status: 'To Do', deadline: '' }))
cek('priority: nothing picked shows everything', prio.filter(t => cocokPrio(t, [])).length, 5)
cek('priority: a row without one counts as Medium', prio.filter(t => cocokPrio(t, ['Medium'])).map(t => t.id), ['2', '4'])
cek('priority: more than one', prio.filter(t => cocokPrio(t, ['Urgent', 'High'])).map(t => t.id), ['1', '3'])
cek('priority order: Urgent first, Low last', prio.slice().sort(urutTask('prioritas')).map(t => t.priority ?? 'Medium'), ['Urgent', 'High', 'Medium', 'Medium', 'Low'])
cek('recurring: head, past occurrence, stopped, plain', [{ ulang: 'harian' }, { ulangDari: 'x' }, { ulangBerhenti: { u: 'harian' } }, { ulang: '' }].map(berulang), [true, true, true, false])

cek('one choice per tag, whatever the capitals', opsiTag(semua), [{ value: 'andi', label: '#Andi' }, { value: 'budi', label: '#budi' }])
cek('nothing picked shows everything', semua.map(t => cocokTag(t, [])), [true, true, true])
cek('capitals and spaces do not matter', semua.map(t => cocokTag(t, ['andi'])), [true, true, false])
cek('any picked tag is enough', semua.map(t => cocokTag(t, ['budi', 'lain'])), [false, true, false])

const proyek = { id: 'P', name: 'P', stage: 'Doing', start: '2026-12-01', end: '2026-12-31' }
const model = tampil => ganttModel({ projects: [proyek], tasks: semua, tampil, bukaProj: { P: true }, tutupSub: {}, zoom: 'week', hariIni: '2026-12-28' })
const persen = m => m.baris.find(r => r.k === 'p').persen
const penuh = model()
const saring = model(t => cocokTag(t, ['budi']))
cek('timeline draws only the tagged rows', saring.baris.filter(r => r.k === 't').map(r => r.t.id), ['b'])
cek('timeline keeps the whole project percentage', persen(saring), persen(penuh))

console.log(`${ok} lolos, ${gagal} gagal`)
if (gagal) process.exit(1)
