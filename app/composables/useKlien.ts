// Database Klien (pages/klien) has no API: it is a self-contained page in a frame
// (public/database-klien/app.html) with sample data in the browser. The only thing the
// Office keeps is the menu that page reports, so the sidebar shows the same rows and counts.

/** One row of the framed page's own menu: a screen its current role may open, and its red count. */
export interface BarisMenuKlien {
  /** `Layar.key` in utils/layar/klien.ts. */
  halaman: string
  lencana: number
}

/** The menu as the frame last reported it; null until it has loaded once. */
export const useMenuKlien = () => useState<BarisMenuKlien[] | null>('klien-menu', () => null)
