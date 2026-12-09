// Module chrome of `jadwal` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'
import { terjawab } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Jadwal Shift',
  layar: LAYAR_JADWAL,
  tambah: { label: 'Ajukan off / izin', to: '/jadwal/saya?ajukan=1' },
  peran: me => peranJadwalLabel(me),
  lencana: () => useLencanaJadwal(),
  siapkan: () => {
    muatPeranJadwal()
    return terjawab(useJadwalSettings(), useJadwalRoster())
  },
}

export default shell
