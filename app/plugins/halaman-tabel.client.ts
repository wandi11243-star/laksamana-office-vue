// Paging for the hand-made `<table>`s (owner, Dec 2026: "semua tabel pakai
// pagination, jangan satu-satu"). <UTable>s page through <AppTabel>; this
// covers the rest without touching each page, the same way urut-tabel sorts.
//
// A table body with more than 25 plain rows shows 25 at a time (50 / 100 to
// choose) with a pager bar under the table, styled like <AppPager>. Rows of
// other pages get the `hidden` attribute; the order is the DOM order, so a
// column sort (urut-tabel) pages over the sorted list.
//
// Skipped: <UTable> tables (`data-slot="base"`, paged by AppTabel), tables with
// draggable rows, bodies with rows of unequal width (group / subtotal rows —
// reports must stay whole), and `data-no-halaman` on the table or an ancestor.

const PER_AWAL = 25
const UKURAN = [25, 50, 100]

interface Keadaan { hal: number, per: number, nav: HTMLElement, tanda: string }

export default defineNuxtPlugin(() => {
  const keadaan = new WeakMap<HTMLTableElement, Keadaan>()
  const semuaNav = new Set<HTMLElement>()
  let sibuk = false

  function barisOf(table: HTMLTableElement): HTMLTableRowElement[] {
    const tb = table.tBodies[0]
    return tb ? Array.from(tb.rows) : []
  }

  function bolehHalaman(table: HTMLTableElement, rows: HTMLTableRowElement[]): boolean {
    if (table.getAttribute('data-slot') === 'base' || table.closest('[data-no-halaman]')) return false
    if (table.tBodies.length !== 1 || rows.length <= PER_AWAL) return false
    if (rows.some(r => r.getAttribute('draggable') === 'true')) return false
    const lebar = (r: HTMLTableRowElement) => Array.from(r.cells).reduce((a, c) => a + (c.colSpan || 1), 0)
    const w = lebar(rows[0]!)
    return rows.every(r => r.cells.length > 1 && lebar(r) === w && Array.from(r.cells).every(c => (c.colSpan || 1) === 1))
  }

  /** The element the pager goes after: the table, or its scroll wrapper when the table is its only child. */
  function jangkar(table: HTMLTableElement): Element {
    let el: Element = table
    while (el.parentElement && el.parentElement.children.length === 1 && el.parentElement !== document.body) el = el.parentElement
    return el
  }

  function tombol(label: string, aktif: boolean, mati: boolean, aria: string, klik: () => void): HTMLButtonElement {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    b.setAttribute('aria-label', aria)
    if (aktif) b.setAttribute('aria-current', 'page')
    b.disabled = mati
    b.className = aktif
      ? 'min-w-8 rounded-md bg-primary px-2 py-1 text-sm font-semibold text-inverted num'
      : 'min-w-8 rounded-md px-2 py-1 text-sm text-toned num hover:bg-default disabled:opacity-40 disabled:hover:bg-transparent'
    b.addEventListener('click', klik)
    return b
  }

  /** 1 … 4 5 6 … 12 */
  function nomorHalaman(hal: number, maks: number): (number | null)[] {
    const set = new Set([1, maks, hal - 1, hal, hal + 1].filter(n => n >= 1 && n <= maks))
    const urut = [...set].sort((a, b) => a - b)
    const out: (number | null)[] = []
    urut.forEach((n, i) => {
      if (i && n - urut[i - 1]! > 1) out.push(null)
      out.push(n)
    })
    return out
  }

  function gambar(table: HTMLTableElement, k: Keadaan, total: number) {
    const maks = Math.max(1, Math.ceil(total / k.per))
    k.hal = Math.min(Math.max(1, k.hal), maks)
    const mulai = (k.hal - 1) * k.per + 1
    const akhir = Math.min(k.hal * k.per, total)
    // Redraw only when something it shows changed (other DOM changes re-run this often).
    const tanda = `${k.hal}|${k.per}|${total}`
    if (tanda === k.tanda && k.nav.childElementCount) return
    k.tanda = tanda
    const ke = (n: number) => () => {
      k.hal = n
      terapkan(table)
    }

    k.nav.replaceChildren()
    const info = document.createElement('span')
    info.innerHTML = `Menampilkan <b class="text-highlighted num">${mulai}–${akhir}</b> dari <b class="text-highlighted num">${total}</b> baris`
    const kanan = document.createElement('div')
    kanan.className = 'flex flex-wrap items-center gap-3'
    const nomor = document.createElement('div')
    nomor.className = 'flex flex-wrap items-center gap-1'
    nomor.append(tombol('‹', false, k.hal <= 1, 'Halaman sebelumnya', ke(k.hal - 1)))
    for (const n of nomorHalaman(k.hal, maks)) {
      if (n === null) {
        const titik = document.createElement('span')
        titik.className = 'px-1 text-muted'
        titik.textContent = '…'
        nomor.append(titik)
      }
      else {
        nomor.append(tombol(String(n), n === k.hal, false, `Halaman ${n}`, ke(n)))
      }
    }
    nomor.append(tombol('›', false, k.hal >= maks, 'Halaman berikutnya', ke(k.hal + 1)))
    const label = document.createElement('label')
    label.className = 'flex items-center gap-2'
    label.innerHTML = '<span class="text-muted">Per halaman</span>'
    const pilih = document.createElement('select')
    pilih.className = 'rounded-field border border-default bg-default px-2 py-1 text-sm'
    for (const u of UKURAN) {
      const o = document.createElement('option')
      o.value = String(u)
      o.textContent = String(u)
      o.selected = u === k.per
      pilih.append(o)
    }
    pilih.addEventListener('change', () => {
      k.per = Number(pilih.value) || PER_AWAL
      k.hal = 1
      terapkan(table)
    })
    label.append(pilih)
    kanan.append(nomor, label)
    k.nav.append(info, kanan)
  }

  function terapkan(table: HTMLTableElement) {
    sibuk = true
    try {
      const rows = barisOf(table)
      let k = keadaan.get(table)
      if (!bolehHalaman(table, rows)) {
        if (k) {
          rows.forEach(r => r.removeAttribute('hidden'))
          k.nav.remove()
          semuaNav.delete(k.nav)
          keadaan.delete(table)
        }
        return
      }
      if (!k) {
        const nav = document.createElement('nav')
        nav.setAttribute('aria-label', 'Halaman tabel')
        nav.setAttribute('data-halaman-tabel', '')
        nav.className = 'mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-field bg-muted px-3 py-2 text-sm text-toned print:hidden'
        k = { hal: 1, per: PER_AWAL, nav, tanda: '' }
        keadaan.set(table, k)
        semuaNav.add(nav)
      }
      const a = jangkar(table)
      if (k.nav.previousElementSibling !== a) a.after(k.nav)
      gambar(table, k, rows.length)
      const dari = (k.hal - 1) * k.per
      rows.forEach((r, i) => {
        const tampil = i >= dari && i < dari + k!.per
        if (tampil && r.hasAttribute('hidden')) r.removeAttribute('hidden')
        else if (!tampil && !r.hasAttribute('hidden')) r.setAttribute('hidden', '')
      })
    }
    finally {
      amati.takeRecords()
      sibuk = false
    }
  }

  let raf = 0
  const kotor = new Set<HTMLTableElement>()
  let pindai = true

  function jalan() {
    raf = 0
    // A pager whose table left the page leaves with it.
    for (const nav of semuaNav) {
      if (!nav.isConnected || !nav.previousElementSibling) {
        nav.remove()
        semuaNav.delete(nav)
      }
    }
    const daftar = pindai ? Array.from(document.querySelectorAll<HTMLTableElement>('table')) : [...kotor]
    pindai = false
    kotor.clear()
    for (const t of daftar) if (t.isConnected) terapkan(t)
  }

  const amati = new MutationObserver((records) => {
    if (sibuk) return
    for (const r of records) {
      const el = (r.target.nodeType === 1 ? r.target : r.target.parentNode) as Element | null
      if (!el) continue
      const table = el.closest('table')
      if (table) kotor.add(table)
      else if (r.addedNodes.length || r.removedNodes.length) pindai = true
    }
    if ((pindai || kotor.size) && !raf) raf = requestAnimationFrame(jalan)
  })
  amati.observe(document.body, { childList: true, subtree: true })
  // A new column sort starts again at page 1 (the rows move right after this event).
  document.addEventListener('urut-kolom', (e) => {
    const table = (e.target as Element | null)?.closest?.('table')
    const k = table ? keadaan.get(table) : undefined
    if (!k || !table) return
    k.hal = 1
    kotor.add(table)
    if (!raf) raf = requestAnimationFrame(jalan)
  })
  raf = requestAnimationFrame(jalan)
})
