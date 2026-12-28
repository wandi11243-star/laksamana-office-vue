/*
 * tools/uji-bd-tanda.mjs — guard for "changed by somebody else" on the Task
 * Management board (app/utils/bd-tanda.ts).
 * node tools/uji-bd-tanda.mjs (Node 24: imports .ts directly)
 */
import { kalimatPerubahan, perubahanOrangLain } from '../app/utils/bd-tanda.ts'

let ok = 0
let gagal = 0
const cek = (nama, dapat, harap) => {
  if (JSON.stringify(dapat) === JSON.stringify(harap)) ok++
  else {
    gagal++
    console.log(`GAGAL ${nama}\n  dapat ${JSON.stringify(dapat)}\n  harap ${JSON.stringify(harap)}`)
  }
}
const t = (id, at, by, f = ['status'], aksi = 'ubah') => ({ id, name: `Task ${id}`, updatedAt: at, log: [{ at, by, aksi, f }] })
const lama = [t('a', 10, 'Nico'), t('b', 10, 'Wandi')]
const id = baru => perubahanOrangLain(lama, baru, 'Wandi').map(x => x.id + (x.baru ? '+' : ''))

cek('nothing new', id(lama), [])
cek('changed by somebody else', id([t('a', 20, 'Nico'), lama[1]]), ['a'])
cek('my own change is not news', id([t('a', 20, 'Wandi'), lama[1]]), [])
cek('a new task from somebody else', id([...lama, t('c', 20, 'Ayu', [], 'buat')]), ['c+'])
cek('a row the system made has no name', id([...lama, t('c', 20, null, [], 'ulang')]), [])
cek('only the order changed', id([t('a', 20, 'Nico', ['urutan']), lama[1]]), [])
cek('stamp moved but the log did not', id([{ ...lama[0], updatedAt: 20 }, lama[1]]), [])
cek('a row without a log', id([{ id: 'a', name: 'x', updatedAt: 20 }, lama[1]]), [])
cek('the first read is never news', perubahanOrangLain([], lama, 'Wandi'), [])

const p = (oleh, baru = false) => ({ id: 'a', nama: 'Bunga', oleh, baru })
cek('one change names the task', kalimatPerubahan([p('Nico Sadri')]), 'Nico mengubah “Bunga”')
cek('one new task', kalimatPerubahan([p('Nico', true)]), 'Nico menambah “Bunga”')
cek('several by two people', kalimatPerubahan([p('Nico'), p('Ayu'), p('Ayu')]), 'Nico & Ayu mengubah 3 task kamu')

console.log(`${ok} lolos, ${gagal} gagal`)
process.exit(gagal ? 1 : 0)
