// Click a column header to sort the table (owner request, Des 2026: "pastikan
// bisa di sorting per kolom"). One listener for the whole app, like
// seret-gulir: every `<UTable>` and hand-made `<table>` gets it without
// touching the page.
//
// Click cycles naik → turun → asal. Rows are ordered by the visible TEXT of the
// cell (`kunciTeks` reads "Rp1.234", "8 Des 2026", "12,5%" as numbers/dates),
// so a column filled through a slot sorts the way it reads. A cell may set
// `data-urut="<value>"` to sort by something else.
//
// Only `<tr>` nodes are moved, each into the slot another `<tr>` held, so
// Vue's fragment anchors stay put; when Vue re-renders the body (new data,
// edits) the observer sorts it again. Rows Vue adds while sorted get the next
// "original" number, so "asal" puts them last.
//
// Paged tables: the page slices its rows, so sorting the DOM would only sort
// one page. Such a page listens for the cancelable `urut-kolom` event
// (`useUrutTabel`) and sorts the whole list itself; a cancelled event leaves the
// DOM alone and only moves the header arrow.
//
// Opt out: `data-no-urut` on the table (or an ancestor) or on one `<th>`.
// Skipped automatically: empty / "#" / "No" / "Aksi" headers, headers that are
// themselves controls, tables with draggable rows, bodies with group rows, and
// calendar grids (UCalendar is a <table> with role="application": its weekday
// headers got sort arrows and a click shuffled the weeks).
import { bandingKunci, kunciTeks, type ArahUrut, type Kunci, type UrutKolom } from '~/utils/urut-tabel'

interface Status { indeks: number, arah: ArahUrut, luar: boolean }

const LEWATI = /^(#|no\.?|aksi|action|opsi)$/i
const KONTROL = 'button, a, input, select, textarea, [role="checkbox"], [role="button"], [role="switch"]'

export default defineNuxtPlugin(() => {
  const status = new WeakMap<HTMLTableElement, Status>()
  const asal = new WeakMap<HTMLTableRowElement, number>()
  const nomorBerikut = new WeakMap<HTMLTableSectionElement, number>()
  let sibuk = false

  const labelOf = (th: Element) => th.textContent?.replace(/\s+/g, ' ').trim() ?? ''

  function bisaUrut(th: HTMLTableCellElement): boolean {
    if (th.closest('[data-no-urut], table[role="application"], table[role="grid"]') || th.closest('tfoot')) return false
    const thead = th.closest('thead')
    const kepala = thead ? barisKepala(thead) : null
    if (!kepala || th.parentElement !== kepala) return false
    const label = labelOf(th)
    if (!label || LEWATI.test(label)) return false
    const table = th.closest('table')
    if (!table || table.querySelector('tbody tr[draggable="true"]')) return false
    // The page sorts this table itself (Analytics › Menu, Konten antrian, Reservasi).
    if (Array.from(kepala.cells).some(sortirSendiri)) return false
    return true
  }

  /** The last header row that has cells (UTable adds an empty separator <tr> after it). */
  function barisKepala(thead: HTMLTableSectionElement): HTMLTableRowElement | null {
    for (let i = thead.rows.length - 1; i >= 0; i--) if (thead.rows[i]!.cells.length) return thead.rows[i]!
    return null
  }

  /** A header the page already made clickable: a pointer cell, or a cell that is just a button. */
  function sortirSendiri(th: HTMLTableCellElement): boolean {
    if (th.classList.contains('cursor-pointer')) return true
    const label = labelOf(th)
    const kontrol = th.querySelector('button, [role="button"]')
    return !!label && !!kontrol && labelOf(kontrol) === label
  }

  function indeksKolom(th: HTMLTableCellElement): number {
    let i = 0
    for (let c = th.previousElementSibling; c; c = c.previousElementSibling) i += (c as HTMLTableCellElement).colSpan || 1
    return i
  }

  /** The cell under column `indeks`, or null when a colspan covers it. */
  function selDi(tr: HTMLTableRowElement, indeks: number): HTMLTableCellElement | null {
    let i = 0
    for (const c of Array.from(tr.cells)) {
      const span = c.colSpan || 1
      if (i === indeks) return span === 1 ? c : null
      if (indeks < i + span) return null
      i += span
    }
    return null
  }

  function kunciSel(c: HTMLTableCellElement | null): Kunci {
    if (!c) return [2, '']
    const tetap = c.getAttribute('data-urut')
    if (tetap !== null) return kunciTeks(tetap)
    const f = c.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input:not([type="checkbox"]):not([type="hidden"]), select, textarea')
    if (f && f.value) return kunciTeks(f.value)
    return kunciTeks(c.innerText ?? c.textContent ?? '')
  }

  const barisTotal = (tr: HTMLTableRowElement) => /^(total|jumlah|grand total|subtotal)\b/i.test(labelOf(tr.cells[0] ?? tr))

  function nomori(tbody: HTMLTableSectionElement, ulang: boolean) {
    let n = ulang ? 0 : nomorBerikut.get(tbody) ?? 0
    for (const tr of Array.from(tbody.rows)) {
      if (ulang || !asal.has(tr)) asal.set(tr, n++)
    }
    nomorBerikut.set(tbody, n)
  }

  function urutBody(tbody: HTMLTableSectionElement, st: Status | null) {
    const rows = Array.from(tbody.rows).filter(tr => tr.parentElement === tbody)
    if (rows.length < 2) return
    nomori(tbody, false)
    let urut: HTMLTableRowElement[]
    if (!st) {
      urut = [...rows].sort((a, b) => (asal.get(a) ?? 0) - (asal.get(b) ?? 0))
    }
    else {
      const lebar = Math.max(...rows.map(tr => Array.from(tr.cells).reduce((s, c) => s + (c.colSpan || 1), 0)))
      // A row spanning the whole width mid-body is a group header: sorting would scatter the groups.
      if (rows.some((tr, i) => tr.cells.length === 1 && lebar > 1 && i < rows.length - 1)) return
      const isi = rows.filter(tr => !barisTotal(tr))
      const total = rows.filter(tr => barisTotal(tr))
      const kunci = new Map(isi.map(tr => [tr, kunciSel(selDi(tr, st.indeks))]))
      isi.sort((a, b) => bandingKunci(kunci.get(a)!, kunci.get(b)!, st.arah) || (asal.get(a) ?? 0) - (asal.get(b) ?? 0))
      urut = [...isi, ...total]
    }
    if (urut.every((tr, i) => tr === rows[i])) return
    const unit = unitBaris(rows)
    if (!unit) return
    // Swap each row (with its own fragment anchors) into the slot of the row it
    // replaces; every other node stays where Vue put it.
    const tanda = rows.map((tr) => {
      const c = document.createComment('')
      tbody.insertBefore(c, unit.get(tr)![0]!)
      return c
    })
    tanda.forEach((c, i) => c.replaceWith(...unit.get(urut[i]!)!))
  }

  const jangkar = (n: Node | undefined) => !!n && n.nodeType === Node.TEXT_NODE && n.nodeValue === ''
  /**
   * Each row with the invisible nodes Vue keeps around it. UTable renders a row
   * as a fragment (empty-text start, <tr>, v-if comment, empty-text end), and
   * moving the <tr> alone tore those fragments apart: Vue's next patch then
   * duplicated rows (seen on Database & Vendor after clearing the search).
   * The nodes between two rows are the same pattern every time: its last
   * empty-text node opens the next row's fragment, the rest close this one.
   * A pattern that differs between rows is something else → null (no sort).
   */
  function unitBaris(rows: HTMLTableRowElement[]): Map<HTMLTableRowElement, Node[]> | null {
    const sela = rows.slice(0, -1).map((tr, i) => {
      const g: Node[] = []
      for (let n = tr.nextSibling; n && n !== rows[i + 1]; n = n.nextSibling) g.push(n)
      return g
    })
    const pola = sela[0] ?? []
    const L = pola.length
    const tipe = (n: Node) => (jangkar(n) ? 'j' : `${n.nodeType}`)
    if (sela.some(g => g.length !== L || g.some((n, k) => tipe(n) !== tipe(pola[k]!)))) return null
    const depan = L && jangkar(pola[L - 1]) ? 1 : 0
    const belakang = L - depan
    const hasil = new Map<HTMLTableRowElement, Node[]>()
    for (const [i, tr] of rows.entries()) {
      const sebelum: Node[] = []
      if (i > 0) sebelum.push(...sela[i - 1]!.slice(L - depan))
      else for (let n = tr.previousSibling, k = 0; k < depan; k++, n = n?.previousSibling ?? null) {
        if (!n || tipe(n) !== tipe(pola[L - depan + k]!)) return null
        sebelum.unshift(n)
      }
      const sesudah: Node[] = []
      if (i < rows.length - 1) sesudah.push(...sela[i]!.slice(0, belakang))
      else for (let n = tr.nextSibling, k = 0; k < belakang; k++, n = n?.nextSibling ?? null) {
        if (!n || tipe(n) !== tipe(pola[k]!)) return null
        sesudah.push(n)
      }
      hasil.set(tr, [...sebelum, tr, ...sesudah])
    }
    return hasil
  }

  function terapkan(table: HTMLTableElement) {
    const st = status.get(table) ?? null
    if (st?.luar) return
    sibuk = true
    try {
      for (const tb of Array.from(table.tBodies)) urutBody(tb, st)
    }
    finally {
      amati.takeRecords()
      sibuk = false
    }
  }

  function tandai(table: HTMLTableElement) {
    const st = status.get(table)
    const thead = table.tHead
    if (!thead) return
    for (const th of Array.from(thead.querySelectorAll<HTMLTableCellElement>('th'))) {
      if (!bisaUrut(th)) {
        if (th.hasAttribute('data-urut')) th.removeAttribute('data-urut')
        continue
      }
      const nilai = st && indeksKolom(th) === st.indeks ? st.arah : ''
      if (th.getAttribute('data-urut') !== nilai) th.setAttribute('data-urut', nilai)
    }
  }

  function klik(e: MouseEvent) {
    if (e.defaultPrevented || e.button !== 0) return
    const target = e.target as Element | null
    const th = target?.closest?.('th') as HTMLTableCellElement | null
    if (!th || !th.hasAttribute('data-urut')) return
    // A control inside the header (filter, menu) keeps its own click.
    const kontrol = target!.closest(KONTROL)
    if (kontrol && th.contains(kontrol)) return
    if (!bisaUrut(th)) return
    const table = th.closest('table')!
    const indeks = indeksKolom(th)
    const lama = status.get(table)
    const arah: ArahUrut | null = lama?.indeks !== indeks ? 'asc' : lama.arah === 'asc' ? 'desc' : null

    if (!lama) for (const tb of Array.from(table.tBodies)) nomori(tb, true)
    const detail: UrutKolom = { indeks, label: labelOf(th), arah }
    const ev = new CustomEvent<UrutKolom>('urut-kolom', { bubbles: true, cancelable: true, detail })
    const luar = !table.dispatchEvent(ev)

    // null status = original order (terapkan sorts by the stamped number).
    if (arah) status.set(table, { indeks, arah, luar })
    else status.delete(table)
    if (!luar) terapkan(table)
    tandai(table)
  }

  let raf = 0
  const kotor = new Set<HTMLTableElement>()
  let pindaiHeader = false

  function jalan() {
    raf = 0
    if (pindaiHeader) {
      pindaiHeader = false
      for (const t of Array.from(document.querySelectorAll<HTMLTableElement>('table'))) tandai(t)
    }
    for (const t of kotor) {
      if (!t.isConnected) continue
      if (status.has(t)) terapkan(t)
      else for (const tb of Array.from(t.tBodies)) nomori(tb, true)
    }
    kotor.clear()
  }

  const amati = new MutationObserver((records) => {
    if (sibuk) return
    for (const r of records) {
      const el = (r.target.nodeType === 1 ? r.target : r.target.parentNode) as Element | null
      if (!el) continue
      if (el.closest('thead') || (r.type === 'childList' && Array.from(r.addedNodes).some(n => n.nodeType === 1 && ((n as Element).matches('table, th, thead') || (n as Element).querySelector?.('table'))))) {
        pindaiHeader = true
      }
      const tbody = el.closest('tbody')
      const table = tbody?.closest('table')
      if (table) kotor.add(table)
    }
    if ((pindaiHeader || kotor.size) && !raf) raf = requestAnimationFrame(jalan)
  })

  amati.observe(document.body, { childList: true, subtree: true, characterData: true })
  document.addEventListener('click', klik)
  pindaiHeader = true
  raf = requestAnimationFrame(jalan)
})
