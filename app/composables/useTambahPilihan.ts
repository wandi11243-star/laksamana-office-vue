// "+ Tambah industri baru" / "+ Tambah jenis baru" in the client and event forms (owner, 29 Dec 2026): a name typed
// there joins the team's list, the same one as Database Klien › Pengaturan, without leaving the form. Writing the
// list takes the same right as that page; without it the record keeps the typed name and the list stays as it is.
import { SETTING_MKT_BAWAAN, daftarJenisEventMkt, jenisTambahanMkt, salahJenisEventMkt } from '~/utils/marketing'
import { bacaIndustriMkt, daftarIndustriMkt, industriTambahanMkt, salahIndustriMkt } from '~/utils/marketing-profil'

const PILIHAN = {
  jenis: {
    kunci: 'jenisEvent', nama: 'Jenis event', baku: (v: string) => v.trim(), daftar: (v: unknown) => daftarJenisEventMkt(v),
    tambahan: jenisTambahanMkt, salah: salahJenisEventMkt,
  },
  industri: {
    kunci: 'industri', nama: 'Industri', baku: bacaIndustriMkt, daftar: daftarIndustriMkt,
    tambahan: industriTambahanMkt, salah: salahIndustriMkt,
  },
}

export function useTambahPilihanMkt() {
  const { data: st } = useStateMkt()
  const { saya, canView } = useAksesMkt()
  const bisa = computed(() => canView('settings'))

  /** The list's own spelling of a name; '' when it is not on the list. */
  function diDaftar(apa: keyof typeof PILIHAN, nama: string): string {
    const p = PILIHAN[apa]
    const n = p.baku(nama).toLowerCase()
    return p.daftar(st.value.settings[p.kunci]).find(x => x !== 'Lainnya' && x.toLowerCase() === n) ?? ''
  }

  /** Adds the name when it is new. Returns how the list spells it, or '' when it is not on the list. */
  async function tambah(apa: keyof typeof PILIHAN, nama: string): Promise<string> {
    const p = PILIHAN[apa]
    const ada = diDaftar(apa, nama)
    if (ada) return ada
    if (!bisa.value || p.salah(nama, st.value.settings[p.kunci])) return ''
    const n = p.baku(nama)
    const ok = await mktSimpan(
      () => tulisDokumenMkt<Record<string, unknown>>('settings', lama => ({ ...SETTING_MKT_BAWAAN, ...(lama ?? {}), [p.kunci]: p.tambahan([...p.tambahan(lama?.[p.kunci]), n]) })),
      `${p.nama} "${n}" ditambahkan ke daftar.`,
      { refType: 'setting', action: `${p.nama} ditambah`, detail: `${n} · oleh ${saya.value?.user.name ?? ''}` },
    )
    return ok ? n : ''
  }

  return { bisa, diDaftar, tambah }
}
