/*
 * Weak Office PINs (laksamana-api LM-SEC-006, Des 2026). The server refuses a
 * weak new PIN (`default_pin` / `weak_pin`), limits a login that must change
 * its PIN to /me, PUT /me/pin and logout (403 `pin_wajib_ganti`), and locks an
 * account still on a weak PIN after 7 days (login: 403 `akun_dikunci`).
 *
 * pinLemah() is the same rule as PinWajibGanti::lemah() on the server, so the
 * form can say why before sending; the server stays the judge.
 */

const UMUM = ['1212', '121212', '1122', '112233', '2580', '1004', '2468', '1357', '1010', '2020',
  '123123', '1313', '6969', '696969', '7777777', '0852', '1478', '3690']

/** Empty, 1111, one digit repeated, a straight run up or down (1234, 9876) or a well-known pattern. */
export function pinLemah(pin: string): boolean {
  const p = pin.trim()
  if (p === '' || p === '1111' || /^(\d)\1+$/.test(p) || UMUM.includes(p)) return true
  if (!/^\d{4,}$/.test(p)) return false
  let naik = true
  let turun = true
  for (let i = 1; i < p.length; i++) {
    const d = Number(p[i]) - Number(p[i - 1])
    naik &&= d === 1
    turun &&= d === -1
  }
  return naik || turun
}

export const PESAN_PIN_LEMAH = 'PIN ini terlalu mudah ditebak (angka kembar, berurutan, atau pola umum). Pilih kombinasi lain.'
export const PESAN_PIN_BAWAAN = 'PIN 1111 adalah PIN bawaan. Pilih angka lain.'

/** Problem with a new PIN before it is sent, or '' when it may go to the server. */
export function cekPinBaru(pin: string, ulang?: string): string {
  if (!/^\d{4,8}$/.test(pin)) return 'PIN baru harus 4–8 angka.'
  if (pin === '1111') return PESAN_PIN_BAWAAN
  if (pinLemah(pin)) return PESAN_PIN_LEMAH
  if (ulang !== undefined && pin !== ulang) return 'Ulangi PIN baru dengan angka yang sama.'
  return ''
}

/** The server's refusal of PUT /me/pin, in words. `lama` names the PIN typed first. */
export function pesanGantiPin(e: unknown, lama = 'PIN lama'): string {
  switch (apiErrorCode(e)) {
    case 'invalid_credentials': return `${lama} salah.`
    case 'same_pin': return `PIN baru tidak boleh sama dengan ${lama}.`
    case 'default_pin': return PESAN_PIN_BAWAAN
    case 'weak_pin': return PESAN_PIN_LEMAH
    default: return apiErrorMessage(e)
  }
}

/** The server's refusal of POST /auth/login, in words. */
export function pesanLogin(e: unknown, salah = 'Nama atau PIN salah, atau akun belum aktif.'): string {
  switch (apiErrorCode(e)) {
    case 'invalid_credentials': return salah
    case 'akun_dikunci': return 'Akun kamu dikunci karena PIN tidak diganti dalam 7 hari. Hubungi HRD untuk mendapat PIN baru.'
    case 'too_many_attempts': return 'Terlalu banyak percobaan yang salah. Tunggu 15 menit, lalu coba lagi.'
    default: return apiErrorMessage(e, 'Tidak bisa masuk. Coba lagi sebentar lagi.')
  }
}
