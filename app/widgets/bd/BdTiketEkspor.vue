<!--
  Task Management › Tiket Sistem: export as PDF to hand the requests to an
  AI assistant (owner request, Dec 2026). It is the browser's own "Simpan
  sebagai PDF" and carries the attached images.
  `satu` = one ticket from its detail, so there is no status to choose.
-->
<script setup lang="ts">
import type { BdTiket, StatusTiket } from '~/composables/useBd'
import { STATUS_TIKET, lampiranGambar, lampiranSah, urlLampiranBd } from '~/composables/useBd'
import { waktuTiket } from '~/utils/bd-tiket'
import { cetakPdf, namaBerkas } from '~/utils/cetak'
import BdTiketLabel from '~/widgets/bd/BdTiketLabel.vue'

const props = defineProps<{ tiket: BdTiket[], satu?: boolean }>()
const open = defineModel<boolean>('open', { default: false })
/** True while the paper below is what the browser prints; the page hides itself then. */
const mencetak = defineModel<boolean>('mencetak', { default: false })

const status = ref<StatusTiket[]>(['Baru', 'Diproses'])
const dipilih = computed(() => props.satu ? props.tiket : props.tiket.filter(t => status.value.includes(t.status)))
const dibuat = ref('')
const nama = () => namaBerkas('Tiket Sistem', props.satu ? props.tiket[0]?.judul : `${dipilih.value.length} tiket`, dibuat.value.split(',')[0])

const kertas = ref<HTMLElement | null>(null)
const lembar = ref<BdTiket[]>([])
const gambar = ref<Record<string, string>>({})

/** An image the browser cannot load or draw (e.g. HEIC) stays out; the paper then names it instead. */
async function muatGambar(key: string) {
  try {
    const url = await urlLampiranBd(key)
    const img = new Image()
    img.src = url
    await img.decode()
    gambar.value[key] = url
  }
  catch { /* named on the paper */ }
}

async function cetak() {
  dibuat.value = waktuTiket(new Date().toISOString())
  const judul = nama()
  const isi = dipilih.value
  await Promise.all(isi.flatMap(t => lampiranSah(t.files)).filter(lampiranGambar).map(f => muatGambar(f.key)))
  lembar.value = isi
  mencetak.value = true
  open.value = false
  await nextTick()
  await Promise.allSettled(Array.from(kertas.value?.querySelectorAll('img') ?? []).map(i => i.decode()))
  // The closing dialog must be off the screen, or it lands on the paper.
  await new Promise(r => setTimeout(r, 400))
  window.addEventListener('afterprint', () => {
    mencetak.value = false
  }, { once: true })
  cetakPdf(judul)
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    title="Ekspor tiket ke PDF"
    :description="satu ? tiket[0]?.judul : 'Unduh daftar revisi untuk dibaca atau diberikan ke AI.'"
  >
    <div class="grid gap-4">
      <UFormField
        v-if="!satu"
        label="Status yang diekspor"
      >
        <UCheckboxGroup
          v-model="status"
          :items="[...STATUS_TIKET]"
        />
      </UFormField>
      <p class="text-sm text-muted">
        <b class="text-highlighted">{{ dipilih.length }} tiket</b> akan diekspor, lengkap dengan gambar lampirannya. Di jendela cetak, pilih "Simpan sebagai PDF".
      </p>
    </div>
    <template #footer>
      <UButton
        label="Ekspor PDF"
        icon="i-lucide-file-text"
        loading-auto
        :disabled="!dipilih.length"
        @click="cetak"
      />
    </template>
  </ResponsiveSheet>

  <article
    v-if="mencetak"
    ref="kertas"
    class="hidden text-sm print:block"
  >
    <h1 class="text-xl font-bold text-highlighted">
      Daftar revisi sistem Laksamana Office
    </h1>
    <p class="mt-1 text-xs text-muted">
      Diekspor {{ dibuat }} · {{ lembar.length }} tiket
    </p>
    <section
      v-for="(t, i) in lembar"
      :key="t.id"
      class="mt-5 border-t border-default pt-4"
    >
      <h2 class="break-words text-base font-bold normal-case text-highlighted">
        {{ i + 1 }}. {{ t.judul }}
      </h2>
      <p class="mt-1 text-xs text-muted">
        Status: {{ t.status }} · Pelapor: {{ t.pelaporNama }} · Dibuat: {{ waktuTiket(t.createdAt) }}
      </p>
      <BdTiketLabel
        :label="t.label"
        class="mt-2"
      />
      <p class="mt-3 whitespace-pre-wrap break-words">
        {{ t.deskripsi || 'Tanpa deskripsi.' }}
      </p>
      <figure
        v-for="f in lampiranSah(t.files)"
        :key="f.key"
        class="mt-3 break-inside-avoid"
      >
        <img
          v-if="gambar[f.key]"
          :src="gambar[f.key]"
          :alt="f.name"
          class="max-h-[220mm] w-auto max-w-full border border-default object-contain"
        >
        <figcaption class="mt-1 text-xs text-muted">
          Lampiran: {{ f.name }}
        </figcaption>
      </figure>
    </section>
  </article>
</template>
