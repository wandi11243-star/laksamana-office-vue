<!--
  A notes textarea with bullet and numbering (owner request, Nov 2026: Marketing
  notes "bisa di setting kaya ada bullet point dan numbering", with paragraphs).
  The text stays plain — "• item", "1. item", a blank line between
  paragraphs — so it reads the same in WhatsApp, in Reservasi notes and in
  every place that already shows the note with its line breaks.

    <AppCatatan v-model="f.catatan" size="lg" autoresize class="w-full" />

  The toolbar turns the selected lines into a list (again: back to plain
  lines). Enter inside a list starts the next item; Enter on an empty item
  ends the list. Every other attribute goes to the UTextarea.
-->
<script setup lang="ts">
defineOptions({ inheritAttrs: false })

defineProps<{ disabled?: boolean }>()
const model = defineModel<string>({ default: '' })

const attrs = useAttrs()
const kelas = computed(() => attrs.class)
const sisa = computed(() => {
  const { class: _c, ...lain } = attrs
  return lain
})

const wrap = ref<HTMLElement | null>(null)
const ta = () => wrap.value?.querySelector('textarea') ?? null

/** Write the new text, then put the cursor back once the textarea has it. */
function tulis(teks: string, mulai: number, akhir = mulai) {
  model.value = teks
  nextTick(() => {
    const el = ta()
    if (!el) return
    el.value = teks
    el.focus()
    el.setSelectionRange(mulai, akhir)
  })
}

function tekan(e: KeyboardEvent) {
  if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
  const el = ta()
  if (!el || el.selectionStart !== el.selectionEnd) return
  const teks = model.value ?? ''
  const pos = el.selectionStart
  const awalBaris = teks.lastIndexOf('\n', pos - 1) + 1
  const baris = teks.slice(awalBaris, pos)
  const b = baris.match(/^(\s*)([•\-*])\s+(.*)$/)
  const n = baris.match(/^(\s*)(\d+)([.)])\s+(.*)$/)
  if (!b && !n) return
  e.preventDefault()
  const isi = (b ? b[3] : n![4]) ?? ''
  if (!isi.trim()) {
    // Enter on an empty item ends the list: the marker goes, the line stays.
    tulis(teks.slice(0, awalBaris) + teks.slice(pos), awalBaris)
    return
  }
  const awalan = b ? `${b[1]}${b[2]} ` : `${n![1]}${Number(n![2]) + 1}${n![3]} `
  const sisip = `\n${awalan}`
  tulis(teks.slice(0, pos) + sisip + teks.slice(pos), pos + sisip.length)
}
</script>

<template>
  <div
    ref="wrap"
    :class="kelas"
  >
    <UTextarea
      v-bind="sisa"
      v-model="model"
      :disabled="disabled"
      class="w-full"
      @keydown="tekan"
    />
  </div>
</template>
