// One page of a list that already sits in the browser, for <AppPager>
// (owner request, Dec 2026: Stock tables drew hundreds of rows at once). Rows
// are sorted over the WHOLE list first (useUrutTabel), then sliced:
//
//   const pg = useHalamanTabel(() => list.value, () => kolom)
//   <UTable :columns="kolom" :data="pg.rows.value" @urut-kolom="pg.tangkap" />
//   <AppPager v-model:page="pg.hal.value" v-model:per="pg.per.value" :total="pg.total.value" />
//
// Without `kolom` the page is sliced as given (cards, plain lists). The page
// goes back to 1 when the sort changes or the list shrinks below it.
export function useHalamanTabel<T>(
  daftar: MaybeRefOrGetter<readonly T[]>,
  kolom?: MaybeRefOrGetter<readonly (string | ((r: T) => unknown) | null | object)[]>,
  opsi: { per?: number, nilai?: Record<string, (r: T) => unknown> } = {},
) {
  const hal = ref(1)
  const per = ref(opsi.per ?? 25)
  const urut = kolom ? useUrutTabel<T>(kolom, opsi.nilai) : null
  const terurut = computed(() => (urut ? urut.terapkan(toValue(daftar)) : [...toValue(daftar)]))
  const total = computed(() => terurut.value.length)
  const rows = computed(() => terurut.value.slice((hal.value - 1) * per.value, hal.value * per.value))
  if (urut) {
    watch(urut.versi, () => {
      hal.value = 1
    })
  }
  watch(total, (n) => {
    if ((hal.value - 1) * per.value >= n) hal.value = 1
  })
  const tangkap = (e: Event) => urut?.tangkap(e)
  return { hal, per, rows, total, tangkap }
}
