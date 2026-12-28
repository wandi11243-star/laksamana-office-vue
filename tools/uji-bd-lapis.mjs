/*
 * tools/uji-bd-lapis.mjs — guard for the instant writes of Task Management
 * (app/utils/bd-lapis.ts): a read never undoes a change made from this tab.
 * node tools/uji-bd-lapis.mjs (Node 24: imports .ts directly)
 */
import { TUNDA, buatLapisan, gantiBaris } from '../app/utils/bd-lapis.ts'

let ok = 0
let gagal = 0
const cek = (nama, dapat, harap) => {
  if (JSON.stringify(dapat) === JSON.stringify(harap)) ok++
  else {
    gagal++
    console.log(`GAGAL ${nama}\n  dapat ${JSON.stringify(dapat)}\n  harap ${JSON.stringify(harap)}`)
  }
}
const a = (s, v = 1) => ({ id: 'a', s, updatedAt: v })
const lihat = rows => rows.map(x => x.s).join()

{
  const l = buatLapisan()
  const lama = l.tanda()
  const t = l.pasang('tasks', a('todo'), a('done'))
  cek('a read during the write keeps the change', lihat(l.tindih('tasks', [a('todo')], lama)), 'done')
  const saat = l.tanda()
  l.berhasil('tasks', t, a('done', 2))
  cek('a read that left before the answer keeps it too', lihat(l.tindih('tasks', [a('todo')], saat)), 'done')
  cek('nothing travels any more', l.jumlah(), 0)
  cek('a later read is the truth', lihat(l.tindih('tasks', [a('orang lain', 3)], l.tanda())), 'orang lain')
  cek('and stays the truth', lihat(l.tindih('tasks', [a('todo')], lama)), 'todo')
}
{
  const l = buatLapisan()
  const t1 = l.pasang('tasks', a('todo'), a('doing'))
  const t2 = l.pasang('tasks', a('doing'), a('done'))
  cek('first answer does not undo the second change', l.berhasil('tasks', t1, a('doing', 2)).s, 'done')
  cek('second refused: back to what the server holds', l.gagal('tasks', 'a').s, 'doing')
  cek('refused write leaves nothing behind', [l.jumlah(), t2 > t1], [0, true])
}
{
  const l = buatLapisan()
  l.pasang('tasks', a('todo'), a('doing'))
  l.pasang('tasks', a('doing'), a('done'))
  cek('first refused: back to the start', l.gagal('tasks', 'a').s, 'todo')
}
{
  const l = buatLapisan()
  l.pasang('tasks', undefined, { id: 'b', s: 'baru' })
  cek('a new row survives a read without it', lihat(l.tindih('tasks', [a('todo')], l.tanda())), 'todo,baru')
  cek('projects are separate', lihat(l.tindih('projects', [a('p')], l.tanda())), 'p')
  cek('new row refused: nothing to put back', l.gagal('tasks', 'b') === undefined, true)
}
cek('replace, add, remove', [gantiBaris([a('x')], 'a', a('y')), gantiBaris([], 'a', a('y')), gantiBaris([a('x')], 'a')].map(lihat), ['y', 'y', ''])
cek('the marker survives a copy and never enters the JSON', [TUNDA in { ...{ id: 'a', [TUNDA]: 1 } }, JSON.stringify({ id: 'a', [TUNDA]: 1 })], [true, '{"id":"a"}'])

console.log(`${ok} lolos, ${gagal} gagal`)
if (gagal) process.exit(1)
