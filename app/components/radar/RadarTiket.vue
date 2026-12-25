<!--
  Ticket sales of one event as Radar shows them: tickets taken per category,
  what each costs, and what it comes with (event briefing E.3). No sales money.
-->
<script setup lang="ts">
import type { AsalDetail, RadarTiket } from '~/composables/useRadar'
import { getRadarFileUrl } from '~/composables/useRadar'
import { angka, rupiah } from '~/utils/format'

const props = withDefaults(defineProps<{ tiket: RadarTiket, asal?: AsalDetail }>(), { asal: 'radar' })

/** The package written for a category in the briefing; names are matched loosely (Reguler+ = Regular+). */
const kunci = (n: string) => n.toLowerCase().replace(/regular/g, 'reguler').replace(/\s/g, '')
const paketUntuk = (nama: string) => props.tiket.paket.filter(p => kunci(p.nama) === kunci(nama) && p.paket.trim()).map(p => p.paket)
const paketLain = computed(() => props.tiket.paket.filter(p => p.paket.trim() && !props.tiket.kelas.some(k => kunci(k.nama) === kunci(p.nama))))
const promo = (p: RadarTiket['promo'][number]) => p.type === 'gratis'
  ? `Beli ${p.buy} gratis ${p.free}`
  : p.tiers.map(t => `mulai ${t.min} tiket ${rupiah(t.price)}`).join(' · ')
const gambar = (n: string) => /\.(jpe?g|png|webp|gif)$/i.test(n)
const kosong = computed(() => !props.tiket.paket.some(p => p.paket.trim()) && !props.tiket.menu.length && !props.tiket.catatanPaket.trim())

// the files need the token, so each is fetched and shown from memory
const url = ref<Record<string, string>>({})
watch(() => props.tiket.menu, async (menu) => {
  for (const f of menu) {
    if (f.key in url.value) continue
    url.value[f.key] = ''
    try {
      url.value[f.key] = await getRadarFileUrl(f.key, props.asal)
    }
    catch {
      url.value[f.key] = 'gagal'
    }
  }
}, { immediate: true })
onBeforeUnmount(() => {
  for (const u of Object.values(url.value)) if (u.startsWith('blob:')) URL.revokeObjectURL(u)
})
</script>

<template>
  <div class="grid gap-3">
    <div class="rounded-panel border border-default p-3">
      <p class="text-sm text-muted">
        Tiket terjual
      </p>
      <p class="text-3xl font-bold text-highlighted num">
        {{ angka(tiket.total) }} <span class="text-base font-normal text-muted">dari {{ angka(tiket.kapasitas) }} kursi</span>
      </p>
      <p class="text-base font-semibold text-highlighted num">
        Sisa {{ angka(Math.max(0, tiket.kapasitas - tiket.total)) }} kursi
      </p>
      <p class="text-sm text-muted num">
        {{ angka(tiket.lunas) }} lunas · {{ angka(tiket.total - tiket.lunas) }} belum lunas · {{ angka(tiket.masuk) }} sudah masuk
      </p>
    </div>
    <ul class="grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
      <li
        v-for="k in tiket.kelas"
        :key="k.nama"
        class="min-w-0 rounded-panel border border-default p-3"
      >
        <b class="block truncate text-base text-highlighted">{{ k.nama }}</b>
        <p class="text-3xl font-bold text-highlighted num">
          {{ angka(k.terjual) }} <span class="text-base font-normal text-muted">dari {{ angka(k.kapasitas) }}</span>
        </p>
        <p class="text-sm text-muted num">
          sisa {{ angka(Math.max(0, k.kapasitas - k.terjual)) }} · {{ angka(k.masuk) }} sudah masuk
        </p>
        <p class="mt-2 border-t border-default pt-2 text-base font-semibold text-highlighted num">
          {{ rupiah(k.harga) }}<span class="text-sm font-normal text-muted"> / tiket</span>
        </p>
        <p
          v-for="(p, i) in paketUntuk(k.nama)"
          :key="i"
          class="mt-1 whitespace-pre-line break-words text-sm text-toned"
        >
          {{ p }}
        </p>
      </li>
    </ul>

    <div
      v-if="tiket.promo.length"
      class="rounded-panel bg-muted p-3 text-sm"
    >
      <b class="text-highlighted">Promo</b>
      <p
        v-for="p in tiket.promo"
        :key="p.name"
        class="break-words num"
      >
        {{ p.name }}: {{ promo(p) }}
      </p>
    </div>

    <div class="rounded-panel border border-default p-3 text-sm">
      <b class="text-highlighted">Isi menu / paket</b>
      <p
        v-if="kosong"
        class="text-muted"
      >
        Belum diisi. Isi lewat Event › buka acaranya › Briefing E.3 (paket tiap kategori atau foto daftar menu).
      </p>
      <p
        v-for="(p, i) in paketLain"
        :key="i"
        class="whitespace-pre-line break-words"
      >
        <b>{{ p.nama || 'Paket' }}</b>: {{ p.paket }}
      </p>
      <p
        v-if="tiket.catatanPaket.trim()"
        class="whitespace-pre-line break-words"
      >
        {{ tiket.catatanPaket }}
      </p>
      <div
        v-if="tiket.menu.length"
        class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3"
      >
        <a
          v-for="f in tiket.menu"
          :key="f.key"
          :href="url[f.key]?.startsWith('blob:') ? url[f.key] : undefined"
          target="_blank"
          class="min-w-0 overflow-hidden rounded-field border border-default"
        >
          <img
            v-if="gambar(f.name) && url[f.key]?.startsWith('blob:')"
            :src="url[f.key]"
            :alt="f.ket || f.name"
            class="w-full object-contain"
          >
          <span class="block truncate p-2 text-xs">{{ url[f.key] === 'gagal' ? `Gagal memuat ${f.name}` : f.ket || f.name }}</span>
        </a>
      </div>
    </div>
  </div>
</template>
