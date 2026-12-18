// Which sidebar screens a Help chapter talks about, so a section tagged with
// `layar` (screen keys from app/utils/layar/<modul>.ts) is shown only to a
// reader who can open one of those screens in the sidebar. An untagged section
// is for everyone who may read the chapter. A chapter with no entry here (or a
// tag that matches no screen) is never filtered: the section stays visible
// rather than silently vanishing.
import type { Me } from '~/composables/useMe'
import type { Layar } from '~/utils/layar'
import { LAYAR_JADWAL } from '~/utils/layar/jadwal'
import { LAYAR_STOCK } from '~/utils/layar/stock'
import type { BagianPanduan } from '~/utils/help/tipe'

/** Chapter key → the screens of its module. Stock's six chapters share one list. */
const LAYAR_BAB: Record<string, Layar[]> = {
  ordering: LAYAR_STOCK,
  purchasing: LAYAR_STOCK,
  usage: LAYAR_STOCK,
  hpp: LAYAR_STOCK,
  breakloss: LAYAR_STOCK,
  tree: LAYAR_STOCK,
  jadwal: LAYAR_JADWAL,
}

/** True when the reader may see this section of the chapter. */
export function bagianBoleh(kunci: string, bagian: BagianPanduan, me: Me | null | undefined): boolean {
  if (!bagian.layar?.length) return true
  const daftar = LAYAR_BAB[kunci]
  if (!daftar || !me) return true
  const dikenal = bagian.layar.map(k => daftar.find(l => l.key === k)).filter((l): l is Layar => !!l)
  if (!dikenal.length) return true
  return dikenal.some(l => !l.boleh || l.boleh(me))
}

/** The sections of a chapter this reader may see. */
export function bagianUntuk(kunci: string, bagian: BagianPanduan[], me: Me | null | undefined): BagianPanduan[] {
  return bagian.filter(b => bagianBoleh(kunci, b, me))
}
