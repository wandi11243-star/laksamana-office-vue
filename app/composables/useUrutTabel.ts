// Column sorting for a PAGED table (see plugins/urut-tabel.client.ts). The
// plugin sorts rendered rows, which on a sliced list would sort one page only;
// a paged table catches the plugin's `urut-kolom` event instead and sorts the
// whole list before slicing:
//
//   const urut = useUrutTabel(kolom)                    // UTable columns
//   const halaman = computed(() => urut.terapkan(list.value).slice(...))
//   <UTable :columns="kolom" :data="halaman" @urut-kolom="urut.tangkap" />
//
// Each clicked column resolves to a value: `nilai[id | accessorKey | label]`
// when given, else the column's accessorFn / accessorKey / id read from the
// row. A hand-made `<table>` passes an array instead, one entry per column
// (a field name, a function, or null = not sortable):
//
//   const urut = useUrutTabel(['nama', 'tanggal', r => r.total, null])
//   <table @urut-kolom="urut.tangkap">
//
// A column with no value leaves the list as it is and does not cancel the
// event, so the plugin still sorts the visible rows by their text.
import { urutkanNilai, type ArahUrut, type UrutKolom } from '~/utils/urut-tabel'

type Pembaca<T> = (r: T) => unknown
type KolomLepas = { id?: string, accessorKey?: string, accessorFn?: (r: never, i: number) => unknown, header?: unknown }

function baca(r: unknown, jalur: string): unknown {
  let v: unknown = r
  for (const k of jalur.split('.')) v = v == null ? undefined : (v as Record<string, unknown>)[k]
  return v
}

export function useUrutTabel<T = object>(
  kolom: MaybeRefOrGetter<readonly (string | Pembaca<T> | null | object)[]>,
  nilai: Record<string, Pembaca<T>> = {},
) {
  const urut = ref<{ baca: Pembaca<T>, arah: ArahUrut } | null>(null)
  /** Bumped on every sort change so a page can reset to page 1. */
  const versi = ref(0)
  // The last list given to terapkan: a column whose value is empty on every row
  // (an id-only column drawn by a slot) is left to the plugin's text sort.
  let terakhir: readonly T[] = []

  function pembaca(d: UrutKolom): Pembaca<T> | null {
    if (nilai[d.label]) return nilai[d.label]!
    const daftar = toValue(kolom)
    const byLabel = daftar.findIndex(k => k && typeof k === 'object' && typeof (k as KolomLepas).header === 'string' && ((k as KolomLepas).header as string).trim() === d.label)
    const k = daftar[byLabel >= 0 ? byLabel : d.indeks]
    if (k == null) return null
    if (typeof k === 'function') return k as Pembaca<T>
    if (typeof k === 'string') return r => baca(r, k)
    const kol = k as KolomLepas
    const kunci = kol.id ?? kol.accessorKey
    if (kunci && nilai[kunci]) return nilai[kunci]!
    if (kol.accessorKey && nilai[kol.accessorKey]) return nilai[kol.accessorKey]!
    if (kol.accessorFn) {
      const fn = kol.accessorFn as (r: T, i: number) => unknown
      return r => fn(r, 0)
    }
    if (kol.accessorKey) return r => baca(r, kol.accessorKey!)
    if (kol.id) return r => (r as Record<string, unknown>)[kol.id!]
    return null
  }

  /** `@urut-kolom` handler: take over the sort when this column has a value. */
  function tangkap(e: Event) {
    const d = (e as CustomEvent<UrutKolom>).detail
    if (!d) return
    if (!d.arah) {
      if (urut.value) {
        urut.value = null
        versi.value++
        e.preventDefault()
      }
      return
    }
    const fn = pembaca(d)
    if (!fn || (terakhir.length && terakhir.every(r => fn(r) == null || fn(r) === ''))) {
      urut.value = null
      return
    }
    e.preventDefault()
    urut.value = { baca: fn, arah: d.arah }
    versi.value++
  }

  /** The list in the chosen order (unchanged when nothing is sorted). */
  function terapkan<R extends T>(list: readonly R[]): R[] {
    terakhir = list
    const u = urut.value
    return u ? urutkanNilai(list, u.baca as Pembaca<R>, u.arah) : [...list]
  }

  return { urut, versi, tangkap, terapkan }
}
