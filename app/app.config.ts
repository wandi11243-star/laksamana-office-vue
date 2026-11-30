// Nuxt UI defaults for the Laksamana look (DESIGN.md): light, technical,
// gold-accented. Change the look here, not in pages.
// One field height per size, the same as AppTanggal / AppJam / AppBulan
// (owner request, Nov 2026: a USelect next to an AppJam looked a size smaller).
// Desktop only (lg+): phones keep Nuxt UI's own compact fields (owner, Nov 2026).
const TINGGI_FIELD = {
  xs: { base: 'lg:min-h-7' },
  sm: { base: 'lg:min-h-8' },
  md: { base: 'lg:min-h-9' },
  lg: { base: 'lg:min-h-10' },
  xl: { base: 'lg:min-h-12' },
}

export default defineAppConfig({
  ui: {
    colors: {
      // The old Office gold ramp (--color-laksamana-* in main.css); --ui-primary
      // itself is pinned to the deep gold #85600F for AA contrast.
      primary: 'laksamana',
      neutral: 'ink',
    },
    button: {
      // Every word capitalised on buttons (owner request, Nov 2026); the source
      // copy stays sentence case. Opt out with `normal-case` on the button.
      slots: { base: 'font-semibold rounded-field capitalize' },
      compoundVariants: [
        // Gold action button: white on deep gold, a shade darker on hover.
        { color: 'primary', variant: 'solid', class: 'text-white bg-primary shadow-md shadow-laksamana-600/25 hover:bg-laksamana-700 active:bg-laksamana-800' },
        // Secondary (WattVision "Last 24 Hours"): a grey tile with gold words.
        { color: 'neutral', variant: 'soft', class: 'bg-shell text-gold-deep hover:bg-ink-200' },
        { color: 'neutral', variant: 'outline', class: 'ring-default bg-default hover:bg-muted' },
      ],
    },
    // Every field glows gold on hover, like AppTanggal / AppJam (owner request, Nov 2026).
    // `enabled:` keeps disabled fields still.
    input: {
      slots: { base: 'rounded-field transition-colors enabled:hover:ring-gold' },
      variants: { size: TINGGI_FIELD },
    },
    inputMenu: {
      slots: { base: 'rounded-field transition-colors enabled:hover:ring-gold' },
      variants: { size: TINGGI_FIELD },
    },
    // Dropdowns (every USelect / USelectMenu in the app): a roomy rounded panel
    // with a soft shadow, gold-tinted hover, the chosen item bold in deep gold
    // with a gold check, quiet uppercase group labels, and a chevron that turns
    // while open. The panel may grow wider than its trigger so long names show.
    select: {
      slots: {
        base: 'rounded-field transition-colors enabled:hover:ring-gold data-[state=open]:ring-2 data-[state=open]:ring-gold',
        trailingIcon: 'transition-transform duration-200 group-data-[state=open]:rotate-180',
        content: 'w-auto min-w-(--reka-select-trigger-width) max-w-[min(26rem,92vw)] rounded-xl ring-1 ring-default shadow-xl shadow-ink-900/10',
        viewport: 'divide-y-0',
        group: 'p-1.5',
        label: 'px-2.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted',
        item: 'before:rounded-lg data-highlighted:not-data-disabled:before:bg-gold-soft/60 data-[state=checked]:font-semibold data-[state=checked]:text-gold-deep',
        itemTrailingIcon: 'text-gold-deep',
      },
      variants: { size: {
        ...TINGGI_FIELD,
        sm: { ...TINGGI_FIELD.sm, item: 'px-2.5 py-1.5 text-xs' },
        md: { ...TINGGI_FIELD.md, item: 'px-2.5 py-2 text-sm' },
      } },
    },
    selectMenu: {
      slots: {
        base: 'rounded-field transition-colors enabled:hover:ring-gold data-[state=open]:ring-2 data-[state=open]:ring-gold',
        trailingIcon: 'transition-transform duration-200 group-data-[state=open]:rotate-180',
        content: 'w-auto min-w-(--reka-combobox-trigger-width) max-w-[min(26rem,92vw)] rounded-xl ring-1 ring-default shadow-xl shadow-ink-900/10',
        input: 'border-b border-default',
        group: 'p-1.5',
        label: 'px-2.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted',
        item: 'before:rounded-lg data-highlighted:not-data-disabled:before:bg-gold-soft/60 data-[state=checked]:font-semibold data-[state=checked]:text-gold-deep',
        itemTrailingIcon: 'text-gold-deep',
      },
      variants: { size: {
        ...TINGGI_FIELD,
        sm: { ...TINGGI_FIELD.sm, item: 'px-2.5 py-1.5 text-xs' },
        md: { ...TINGGI_FIELD.md, item: 'px-2.5 py-2 text-sm' },
      } },
    },
    textarea: {
      // Drag the corner to make any text box taller, like the old Office
      // (textarea.inp{resize:vertical}).
      slots: { base: 'rounded-field transition-colors enabled:hover:ring-gold resize-y' },
      // autoresize boxes get resize-none from Nuxt UI; keep the handle there too.
      variants: { autoresize: { true: { base: 'resize-y' } } },
    },
    checkbox: {
      slots: { base: 'transition-colors enabled:hover:ring-gold' },
    },
    formField: {
      // The hint wraps under a long label instead of pushing the field (and the
      // dialog around it) wider than the screen.
      slots: { label: 'font-semibold text-highlighted', labelWrapper: 'flex-wrap gap-x-3', hint: 'min-w-0' },
    },
    // Calendar days are circles you can see: the chosen day filled gold, today
    // ringed (owner request, Nov 2026: bold alone was hard to see).
    calendar: {
      slots: { cellTrigger: 'data-today:not-data-selected:bg-gold-soft data-today:not-data-selected:ring-2 data-today:not-data-selected:ring-inset data-today:not-data-selected:ring-gold data-today:font-bold data-selected:font-bold data-selected:shadow-md data-selected:shadow-laksamana-600/30' },
    },
    // WattVision sidebar: the active item is a white card with a soft shadow on
    // the shell, words and icon in deep gold; others are muted, whiten on hover.
    navigationMenu: {
      slots: { list: 'flex flex-col gap-1', link: 'rounded-field px-4 py-2.5 hover:before:bg-default/60' },
      compoundVariants: [
        // Long labels ("Check-in Penerimaan", "Kelola Akses Ordering") wrap to a
        // second line instead of being cut with an ellipsis.
        { orientation: 'vertical', class: { linkLabel: 'whitespace-normal text-left leading-snug' } },
        { orientation: 'vertical', active: true, class: {
          link: 'text-gold-deep font-semibold before:bg-default before:shadow-panel',
          linkLeadingIcon: 'text-gold-deep',
        } },
      ],
    },
    avatar: {
      variants: { color: { neutral: { root: 'bg-ink-900 text-white rounded-full', fallback: 'text-white font-bold' } } },
    },
    card: {
      slots: { root: 'rounded-panel ring-1 ring-default shadow-panel' },
    },
    // Pop-ups stand apart from the page: a dark, lightly blurred overlay and a
    // deep shadow, so the white dialog never melts into the white cards behind.
    // The body never scrolls sideways — content wraps instead.
    modal: {
      slots: {
        overlay: 'backdrop-blur-[2px]',
        content: 'rounded-panel ring-0 shadow-2xl shadow-ink-900/30',
        body: 'overflow-x-hidden',
      },
      // The modal's overlay colour lives in its `overlay` variant (applied after
      // the slots), so the dark tint must be set there or the light default wins.
      variants: { overlay: { true: { overlay: 'bg-ink-900/55' } } },
      // `overflow-clip`, not `hidden`: a hidden box can still be scrolled by the
      // browser (focusing an off-screen input inside it), which slid the whole
      // dialog up and left it blank white. A clipped box cannot scroll at all;
      // the body keeps its own scroll.
      compoundVariants: [{ scrollable: false, fullscreen: false, class: { content: 'overflow-clip' } }],
    },
    slideover: {
      slots: { overlay: 'bg-ink-900/55 backdrop-blur-[2px]', content: 'ring-0 shadow-2xl shadow-ink-900/30', body: 'overflow-x-hidden' },
    },
    drawer: {
      slots: { overlay: 'bg-ink-900/55 backdrop-blur-[2px]', content: 'ring-0 shadow-2xl shadow-ink-900/30', body: 'overflow-x-hidden' },
    },
    // Data table (DESIGN.md › Tabel): muted capital head, a hairline under
    // every row, a quiet hover.
    table: {
      slots: {
        thead: 'bg-muted',
        th: 'text-muted text-xs font-semibold uppercase tracking-wide py-3 whitespace-nowrap',
        td: 'num py-3 text-default align-middle',
        // A total row reads as figures, not as a second capital-letter head.
        tfoot: '[&_th]:normal-case [&_th]:tracking-normal [&_th]:text-[13px] [&_th]:font-bold [&_th]:text-highlighted',
        // Hover only on body rows (rows with a td): on the head row it greyed the dark heads.
        tr: 'border-b border-default [&:has(td)]:hover:bg-muted/70',
      },
    },
    badge: {
      slots: { base: 'rounded-md font-semibold' },
    },
    tabs: {
      slots: { list: 'rounded-field', indicator: 'rounded-[8px]', trigger: 'rounded-[8px] font-semibold' },
    },
  },
})
