// Who may see crew personal data in the Office rosters. The server decides and
// blanks the fields it hides (laksamana-api AccountService::rosterAccess); this
// is the same rule for screens that must say WHY a field is empty instead of
// showing "belum punya Employee ID" for everybody, or exporting a file that
// Talenta would silently skip.
//
//   data HR (Employee ID, jabatan, cabang, ...): superadmin, admin of `jadwal`
//     (Tim HRD included) or `hr`, or a member of `hr`.
//   nomor HP: the above plus members of `marketing` and `bd`.
//
// A viewer's OWN row is always complete on the server; this helper is about
// other people's rows.

interface AksesMe {
  modules?: string[]
  adminModules?: string[]
}

const adalahAdmin = (me: AksesMe | null | undefined, ...kunci: string[]) =>
  (me?.adminModules ?? []).some(k => k === '*' || kunci.includes(k))

/** Employee ID Talenta and the six HR columns of other crew members. */
export function bolehDataHr(me: AksesMe | null | undefined): boolean {
  return adalahAdmin(me, 'jadwal', 'hr') || (me?.modules ?? []).includes('hr')
}

/** Phone numbers of other crew members. */
export function bolehNoHp(me: AksesMe | null | undefined): boolean {
  return bolehDataHr(me) || (me?.modules ?? []).includes('marketing') || (me?.modules ?? []).includes('bd')
}
