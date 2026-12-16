/**
 * Reorder the rows of an editable table by a handle (owner request, Dec 2026).
 * Pointer events, not HTML5 drag: the same handle works with a mouse and a
 * finger, and text in the inputs stays selectable. Arrow up/down on the
 * focused handle moves the row too.
 *
 * Row: `v-bind="baris(i)"`; handle: `<AppPegangan v-bind="pegangan(i, rows.length)" />`.
 * `grup` keeps several lists of one component apart: a row never leaves its list.
 * Give the table `data-no-urut data-no-halaman`: the app-wide header sort and
 * pager would move the row nodes themselves.
 */
export function useSeretBaris(pindah: (dari: number, ke: number, grup: string) => void) {
  const uid = useId()
  const seret = ref<{ grup: string, dari: number, ke: number } | null>(null)
  const kunci = (grup: string, i: number) => `${uid}:${grup}:${i}`

  /** The row under the pointer, when it belongs to the same list. */
  function barisDi(x: number, y: number, grup: string): number | null {
    const el = document.elementFromPoint(x, y)?.closest('[data-seret-baris]')?.getAttribute('data-seret-baris')
    const awal = kunci(grup, 0).slice(0, -1)
    return el?.startsWith(awal) ? Number(el.slice(awal.length)) : null
  }

  /** Scroll the page or the sheet when the pointer is held near its edge. */
  function gulir(asal: Element, y: number) {
    let n: Element | null = asal.parentElement
    while (n && !(n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY))) n = n.parentElement
    const el = n ?? document.scrollingElement
    if (!el) return
    const r = n ? n.getBoundingClientRect() : { top: 0, bottom: window.innerHeight }
    const atas = Math.max(0, r.top)
    const bawah = Math.min(window.innerHeight, r.bottom)
    if (y < atas + 70) el.scrollTop -= 10
    else if (y > bawah - 70) el.scrollTop += 10
  }

  let berhenti: (() => void) | null = null

  function mulai(e: PointerEvent, grup: string, i: number) {
    if (e.button !== 0) return
    e.preventDefault()
    berhenti?.()
    const asal = e.currentTarget as HTMLElement
    asal.focus({ preventScroll: true })
    seret.value = { grup, dari: i, ke: i }
    let x = e.clientX
    let y = e.clientY
    let raf = 0
    const langkah = () => {
      gulir(asal, y)
      const ke = barisDi(x, y, grup)
      if (seret.value && ke !== null) seret.value.ke = ke
      raf = requestAnimationFrame(langkah)
    }
    raf = requestAnimationFrame(langkah)
    const gerak = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return
      x = ev.clientX
      y = ev.clientY
    }
    const selesai = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return
      const ke = ev.type === 'pointerup' ? (barisDi(ev.clientX, ev.clientY, grup) ?? seret.value?.ke ?? i) : i
      berhenti?.()
      if (ke !== i) pindah(i, ke, grup)
    }
    berhenti = () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', gerak)
      window.removeEventListener('pointerup', selesai)
      window.removeEventListener('pointercancel', selesai)
      seret.value = null
      berhenti = null
    }
    window.addEventListener('pointermove', gerak)
    window.addEventListener('pointerup', selesai)
    window.addEventListener('pointercancel', selesai)
  }
  onBeforeUnmount(() => berhenti?.())

  async function tombol(e: KeyboardEvent, grup: string, i: number, n: number) {
    const ke = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : -1
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    e.preventDefault()
    if (ke < 0 || ke >= n) return
    pindah(i, ke, grup)
    await nextTick()
    // Phone and desktop lists both exist in the DOM; focus the one on screen.
    for (const el of document.querySelectorAll<HTMLElement>(`[data-seret-baris="${CSS.escape(kunci(grup, ke))}"] [data-pegangan]`)) {
      if (el.offsetParent) el.focus()
    }
  }

  /** Attributes of a row; the row the dragged one would land on is tinted. */
  const baris = (i: number, grup = '') => {
    const s = seret.value?.grup === grup ? seret.value : null
    return {
      'data-seret-baris': kunci(grup, i),
      'class': s && s.dari === i ? 'opacity-50' : s && s.ke === i ? 'bg-gold-soft' : '',
    }
  }
  /** Attributes of the handle of row `i` in a list of `n` rows. */
  const pegangan = (i: number, n: number, grup = '') => ({
    onPointerdown: (e: PointerEvent) => mulai(e, grup, i),
    onKeydown: (e: KeyboardEvent) => tombol(e, grup, i, n),
  })

  return { baris, pegangan }
}

/** The list with row `dari` taken out and put back at position `ke`. */
export function pindahBaris<T>(rows: readonly T[], dari: number, ke: number): T[] {
  const out = [...rows]
  const [satu] = out.splice(dari, 1)
  if (satu !== undefined) out.splice(ke, 0, satu)
  return out
}
