<!--
  Read-only render of a Katalog design slide (utils/katalog-kanvas.ts): a 16:9
  box that fills its parent's width. Every size is in percent / cqw, so the
  same slide draws identically on a card thumbnail and on a projector.
  `pas` fits the box inside a parent of any shape (presentation): the parent
  must then have a definite height.
-->
<script setup lang="ts">
import type { KanvasKatalog } from '~/utils/katalog-kanvas'
import { isiElemen, kotakElemen } from '~/utils/katalog-kanvas'

const props = defineProps<{ kanvas: KanvasKatalog, pas?: boolean, gelap?: boolean }>()
const elemen = computed(() => props.kanvas.elemen ?? [])
</script>

<template>
  <div :class="pas ? 'kk-pas flex size-full items-center justify-center' : ''">
    <div
      class="kk-kanvas relative aspect-video w-full overflow-hidden"
      :style="{ background: kanvas.latar || 'white' }"
    >
      <MarketingGambar
        v-if="kanvas.latarKey"
        :file-key="kanvas.latarKey"
        img-class="absolute inset-0 size-full object-cover"
      />
      <div
        v-for="e in elemen"
        :key="e.id"
        class="absolute"
        :style="kotakElemen(e)"
      >
        <div
          v-if="e.tipe === 'teks'"
          :style="isiElemen(e)"
        >
          {{ e.teks }}
        </div>
        <div
          v-else-if="e.tipe === 'gambar'"
          class="size-full"
          :style="isiElemen(e)"
        >
          <MarketingGambar
            v-if="e.key"
            :file-key="e.key"
            :alt="e.name ?? ''"
            :img-class="`size-full ${e.pas === 'contain' ? 'object-contain' : 'object-cover'}`"
          />
          <div
            v-else
            class="size-full"
            :class="gelap ? 'bg-white/10' : 'bg-muted'"
          />
        </div>
        <div
          v-else
          class="size-full"
          :style="isiElemen(e)"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.kk-kanvas {
  container-type: inline-size;
}
.kk-pas {
  container-type: size;
}
.kk-pas > .kk-kanvas {
  width: min(100cqw, calc(100cqh * 16 / 9));
}
</style>
