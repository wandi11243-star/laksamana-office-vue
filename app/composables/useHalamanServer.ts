// One page of a list paged ON THE SERVER (owner, Dec 2026: "pemanggilan per
// page"): only the visible page is fetched. Column sorts become a server sort
// over the whole list (the `urut-kolom` event of plugins/urut-tabel), so a
// sorted page is the right slice of the sorted list.
//
//   const pg = useHalamanServer('db-vendor', p => vendorHalaman({ ...p, q: q.value }), { kolom, pantau: [q] })
//   <UTable :columns="kolom" :data="pg.rows.value" @urut-kolom="pg.tangkap" />
//   <AppPager v-model:page="pg.hal.value" v-model:per="pg.per.value" :total="pg.total.value" />
//
// A column without a server key (`urutKunci[id] ?? accessorKey`) is left to the
// plugin, which then sorts the visible page by its text.
import type { WatchSource } from 'vue'
import type { HalamanMinta } from '~/composables/useStock'
import type { UrutKolom } from '~/utils/urut-tabel'

type KolomLepas = { id?: string, accessorKey?: string, header?: unknown }

export function useHalamanServer<H extends { rows: unknown[], total: number, page: number }>(
  kunci: string,
  ambil: (p: HalamanMinta) => Promise<H>,
  opsi: {
    per?: number
    kolom?: MaybeRefOrGetter<readonly object[]>
    urutKunci?: Record<string, string>
    /** Filters: a change goes back to page 1. */
    pantau?: WatchSource[]
    /** False = do not fetch (a hidden section); rows stay empty. */
    aktif?: () => boolean
  } = {},
) {
  const hal = ref(1)
  const per = ref(opsi.per ?? 25)
  const urut = ref<{ kunci: string, arah: 'asc' | 'desc' } | null>(null)
  const aktif = computed(() => opsi.aktif?.() ?? true)

  const q = useAsyncData(kunci, async () => (aktif.value
    ? await ambil({ page: hal.value, perPage: per.value, urut: urut.value?.kunci, arah: urut.value?.arah })
    : null), { watch: [hal, per, urut, aktif, ...(opsi.pantau ?? [])] })

  const data = computed(() => q.data.value as H | null | undefined)

  if (opsi.pantau?.length) {
    watch(opsi.pantau, () => {
      hal.value = 1
    })
  }
  // The server clamps a page past the end; follow it.
  watch(() => data.value?.page, (p) => {
    if (p && p !== hal.value) hal.value = p
  })

  function tangkap(e: Event) {
    const d = (e as CustomEvent<UrutKolom>).detail
    if (!d) return
    if (!d.arah) {
      if (urut.value) {
        urut.value = null
        hal.value = 1
        e.preventDefault()
      }
      return
    }
    const daftar = (toValue(opsi.kolom) ?? []) as KolomLepas[]
    const k = daftar.find(c => typeof c.header === 'string' && c.header.trim() === d.label) ?? daftar[d.indeks]
    const id = k?.id ?? k?.accessorKey ?? ''
    const server = opsi.urutKunci?.[id] ?? k?.accessorKey
    if (!server) {
      urut.value = null
      return
    }
    e.preventDefault()
    urut.value = { kunci: server, arah: d.arah }
    hal.value = 1
  }

  const rows = computed(() => (data.value?.rows ?? []) as H['rows'])
  const total = computed(() => data.value?.total ?? 0)
  return { hal, per, rows, total, data, pending: q.pending, refresh: q.refresh, tangkap }
}
