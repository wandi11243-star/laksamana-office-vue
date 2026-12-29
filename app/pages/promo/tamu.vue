<!--
  Promo & Voucher › Tampilan tamu: what a guest would see. Inside the Office only for now (owner, 29 Des 2026);
  "Data untuk website" copies the same safe feed. No costs, crew tasks or unique codes.
-->
<script setup lang="ts">
import type { PromoTamu } from '~/utils/promo-voucher'
import { hariT, jamR, kiniWib, manfaatT, snk, tglPromo } from '~/utils/promo-voucher'

definePageMeta({ access: ['promo'] })

const salin = useSalinPromo()
const { data: list, error, refresh } = useAsyncData('promo-tamu', async () => (await useApi()<Envelope<PromoTamu[]>>('/promo/tamu')).data)
onMounted(() => void refresh())

const manfaat = (x: PromoTamu) => manfaatT({ manfaat: { ...x.manfaat, normal: null } })
const salinData = () => salin(JSON.stringify({
  diperbarui: kiniWib(),
  promo: (list.value ?? []).map(x => ({
    kode: x.kode, nama: x.nama, jenis: x.jenis, manfaat: manfaat(x), ringkas: x.ringkas, status: x.status, mulai: x.mulai,
    selesai: x.selesai, hari: hariT(x.syarat.hari), jam: jamR(x), kodePromo: x.kodeUmum || null, mitra: x.mitra || null, syarat: snk(x),
  })),
}, null, 2), 'Data promo untuk website tersalin.')
</script>

<template>
  <AppPage
    kicker="Eksternal"
    title="Tampilan tamu"
    description="Program yang dicentang “Tampilkan di halaman tamu”. Biaya, tugas divisi, dan kode voucher unik tidak pernah ikut tampil."
  >
    <template #actions>
      <UButton
        color="neutral"
        variant="outline"
        icon="i-lucide-copy"
        :disabled="!list"
        @click="salinData"
      >
        Data untuk website
      </UButton>
    </template>

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      :title="apiErrorMessage(error)"
    />
    <div class="mx-auto max-w-3xl rounded-panel bg-default p-5 shadow-panel sm:p-8">
      <header class="flex items-center gap-3">
        <img
          src="/app-icon.png"
          alt=""
          class="size-12 rounded-lg"
        >
        <div>
          <b class="block font-display text-lg text-highlighted">Laksamana Muda</b>
          <span class="text-sm text-muted">Coffee & Live Space, Pekanbaru</span>
        </div>
      </header>
      <h2 class="my-5 font-display text-2xl font-extrabold text-highlighted">
        Promo yang bisa kamu pakai
      </h2>
      <p
        v-if="list && !list.length"
        class="text-muted"
      >
        Belum ada promo saat ini. Cek lagi nanti.
      </p>
      <div class="grid gap-4 sm:grid-cols-2">
        <article
          v-for="x in list ?? []"
          :key="x.kode"
          class="overflow-hidden rounded-xl border border-default"
        >
          <div class="bg-gold-soft p-4">
            <span class="text-xs font-bold text-gold-deep">{{ x.status === 'berjalan' ? `Berlaku sampai ${tglPromo(x.selesai)}` : `Mulai ${tglPromo(x.mulai)}` }}</span>
            <p class="font-display text-lg font-extrabold leading-snug text-highlighted">
              {{ manfaat(x) }}
            </p>
          </div>
          <div class="p-4">
            <h3 class="normal-case font-bold text-highlighted">
              {{ x.nama }}
            </h3>
            <p class="text-sm text-muted">
              {{ x.ringkas }}
            </p>
            <p class="mt-2 text-xs text-muted">
              {{ hariT(x.syarat.hari) }}<br>{{ jamR(x) }}<template v-if="x.mitra">
                <br>Bersama {{ x.mitra }}
              </template>
            </p>
            <p
              v-if="x.kodeUmum"
              class="mt-2 text-sm"
            >
              Sebutkan kode <code class="rounded bg-shell px-1 font-bold">{{ x.kodeUmum }}</code> ke kasir
            </p>
            <details class="mt-2 text-sm">
              <summary class="cursor-pointer font-semibold text-gold-deep">
                Syarat dan ketentuan
              </summary>
              <ul class="mt-1 list-disc ps-5 text-muted">
                <li
                  v-for="s in snk(x)"
                  :key="s"
                >
                  {{ s }}
                </li>
              </ul>
            </details>
          </div>
        </article>
      </div>
      <footer class="mt-6 border-t border-default pt-4 text-sm text-muted">
        Jl. Soekarno Hatta No. 39, Payung Sekaki, Pekanbaru<br>
        <ULink
          to="https://wa.me/6285365234898"
          target="_blank"
          class="font-semibold text-gold-deep"
        >
          Tanya atau reservasi lewat WhatsApp 0853-6523-4898
        </ULink>
      </footer>
    </div>
  </AppPage>
</template>
