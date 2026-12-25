// Ulang Tahun Klien — reads and writes through Marketing (laksamana-api/docs/api/marketing.md), no
// endpoint of its own. The clients come from the shared `GET /marketing/state`. What was done for a
// birthday is one field of the client row (`ultah`), written with PATCH and the row's version, so
// every screen and every person sees the same note. The greeting text is `pesanUltah` in Marketing's
// `settings` document. Company anniversaries (profile "HUT perusahaan", Dec 2026) are rows of the same
// list marked `hut`: their note is `hutCatatan` and their text `pesanHut`. Rules: utils/ulang-tahun.ts.
import type { ClientMkt, UltahMkt } from '~/utils/marketing'
import type { BarisUltah } from '~/utils/ulang-tahun'
import { SETTING_MKT_BAWAAN, menangClientMkt, selesaiClientMkt } from '~/utils/marketing'
import { belanjaClientMkt } from '~/utils/marketing-uang'
import { PESAN_HUT_BAWAAN, PESAN_ULTAH_BAWAAN, daftarUcapan, hubunganKlien, isiPesanHut, isiPesanUltah, namaBarisUltah, orangUltah, tglLahirSah } from '~/utils/ulang-tahun'
import { fTglP, hariIni } from '~/utils/format'

export function useUlangTahun() {
  const { data: st } = useStateMkt()
  const { saya, can } = useAksesMkt()

  const hari = hariIni()
  const clients = computed(() => st.value.clients)
  const baris = computed(() => daftarUcapan(clients.value, hari))
  const belumLengkap = computed(() => clients.value.filter(c => !tglLahirSah(c.birthday)))
  /** Recording a greeting or a gift changes the client row, so it follows the right to edit client data (Database Klien, `edit_client`). */
  const bolehUbah = computed(() => can('edit_client'))

  const selesai = (c: ClientMkt) => selesaiClientMkt(st.value.events, c.id)
  const hubungan = (c: ClientMkt) =>
    hubunganKlien(belanjaClientMkt(st.value.events, st.value.settings, c.id), selesai(c).length, menangClientMkt(st.value.events, c.id).length)

  const pesan = computed(() => String(st.value.settings.pesanUltah || '') || PESAN_ULTAH_BAWAAN)
  const pesanHut = computed(() => String(st.value.settings.pesanHut || '') || PESAN_HUT_BAWAAN)
  const pesanUntuk = (c: ClientMkt, hut = false) => (hut ? isiPesanHut(pesanHut.value, c) : isiPesanUltah(pesan.value, orangUltah(c)))

  // Saved one client at a time, without reloading everything (useSimpanKlienMkt).
  const { sibuk, simpanKlien } = useSimpanKlienMkt()
  /** The note of THIS birthday with `ubah` on top. The whole field is replaced, so an undefined value clears it. */
  const catatan = (b: BarisUltah, ubah: Partial<UltahMkt>): UltahMkt => ({ ...b.catatan, tahun: Number(b.tgl.slice(0, 4)), ...ubah })
  /** The field that note lives in: the person's birthday or the company's anniversary. */
  const tulisCatatan = (b: BarisUltah, ubah: Partial<UltahMkt>): Partial<ClientMkt> =>
    (b.hut ? { hutCatatan: catatan(b, ubah) } : { ultah: catatan(b, ubah) })
  const apa = (b: BarisUltah) => (b.hut ? 'HUT perusahaan' : 'ulang tahun')

  /** WhatsApp was opened with the text: note it, so nobody greets twice. */
  const catatUcapan = (b: BarisUltah) => simpanKlien(b.c,
    { ...tulisCatatan(b, { ucap: hari, ucapOleh: saya.value?.user.name ?? '' }), lastContact: hari },
    `Ucapan untuk ${namaBarisUltah(b)} dicatat.`, `Ucapan ${apa(b)} dikirim`, `${namaBarisUltah(b)} · WhatsApp`)

  /** The message was not sent after all. */
  const batalUcapan = (b: BarisUltah) => simpanKlien(b.c,
    tulisCatatan(b, { ucap: undefined, ucapOleh: undefined }),
    `${namaBarisUltah(b)} ditandai belum diucapkan.`, `Tanda ucapan ${apa(b)} dibatalkan`, namaBarisUltah(b))

  const ubahHadiah = (b: BarisUltah, hadiah: UltahMkt['hadiah'], label: string) => simpanKlien(b.c,
    tulisCatatan(b, { hadiah }),
    `Hadiah ${namaBarisUltah(b)}: ${label.toLowerCase()}.`, `Hadiah ${apa(b)} diperbarui`, `${namaBarisUltah(b)} · ${label}`)

  const isiTanggalLahir = (c: ClientMkt, birthday: string) => simpanKlien(c,
    { birthday }, `Tanggal lahir ${c.nama} tersimpan: ${fTglP(birthday)} ${birthday.slice(0, 4)}.`, 'Tanggal lahir client diisi')

  /**
   * Read-modify-write, so the other Marketing settings are never replaced by an old copy. Both greeting
   * texts in one write: the sheet edits them side by side.
   */
  const simpanPesan = (ubah: { pesanUltah?: string, pesanHut?: string }) => mktSimpan(
    () => tulisDokumenMkt<Record<string, unknown>>('settings', lama => ({ ...SETTING_MKT_BAWAAN, ...(lama ?? {}), ...ubah })),
    'Pesan ucapan tersimpan untuk semua kru.',
    { refType: 'setting', action: 'Pesan ucapan diubah', detail: [ubah.pesanUltah !== undefined && 'ulang tahun', ubah.pesanHut !== undefined && 'HUT perusahaan'].filter(Boolean).join(' & ') })

  return {
    hari, clients, baris, belumLengkap, bolehUbah, selesai, hubungan, pesan, pesanHut, pesanUntuk, sibuk,
    catatUcapan, batalUcapan, ubahHadiah, isiTanggalLahir, simpanPesan,
  }
}

/**
 * Red count on Marketing's menu row Ulang tahun klien and on its tab of that name (key `ultah`):
 * birthdays and company anniversaries today that nobody has greeted yet.
 */
export function useLencanaUlangTahun() {
  const { data: st } = useStateMkt()
  return computed(() => ({ ultah: daftarUcapan(st.value.clients, hariIni(), 0).filter(b => !b.catatan?.ucap).length }))
}
