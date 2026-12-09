// Module chrome of `event` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Event',
  layar: LAYAR_EVENT,
  lonceng: { label: 'Antrean approval', to: '/event/approval' },
  peran: me => PERAN_LABEL_EVENT[peranEvent(me)],
  lencana: () => useLencanaEvent(),
}

export default shell
