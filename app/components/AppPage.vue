<!--
  Every page starts with this (DESIGN.md, the WattVision overview head): a big
  display title with one line under it on the left, the page's own buttons on
  the right (#actions) — secondary first, the gold action last.
  #sudut is a small box at the top right from lg up (owner, 29 Dec 2026: the birthday calendar), level with the
  title, so the content under it starts higher. On a phone the box comes last.
-->
<script setup lang="ts">
// A page embedded inside another page's tab (Finance › Kelola Akses) keeps its content and buttons but not a second title.
const tanpaKepala = inject<boolean>('tanpaKepalaPage', false)

defineProps<{
  title: string
  description?: string
  /** A small capital line above the title (the old pages' date or section label, e.g. "Senin, 16 November 2026"). */
  kicker?: string
  back?: { label: string, to: string }
  /** The launcher (Beranda) has no sidebar, so it may use nearly the whole screen. */
  lebar?: boolean
  /** Printing shows only the page's document: the back link and the title head stay off the paper. */
  cetakIsiSaja?: boolean
}>()
</script>

<template>
  <div
    class="mx-auto w-full"
    :class="lebar ? 'max-w-[1760px]' : 'max-w-[1400px]'"
  >
    <ULink
      v-if="back"
      :to="back.to"
      class="-ms-1 mb-1 inline-flex items-center gap-0.5 py-1 text-sm font-semibold text-muted hover:text-highlighted"
      :class="cetakIsiSaja && 'print:hidden'"
    >
      <UIcon
        name="i-lucide-chevron-left"
        class="size-4"
      />{{ back.label }}
    </ULink>
    <!-- Without #sudut every wrapper is `contents`, so the page lays out as if they were not there. -->
    <div :class="$slots.sudut ? 'grid items-start gap-x-6 lg:grid-cols-[minmax(0,1fr)_17rem]' : 'contents'">
      <div :class="$slots.sudut ? 'min-w-0' : 'contents'">
        <header
          v-if="!tanpaKepala"
          class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3"
          :class="[$slots.sudut ? 'mb-4' : 'mb-6 lg:mb-8', cetakIsiSaja && 'print:hidden']"
        >
          <div class="min-w-0">
            <p
              v-if="kicker"
              class="mb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-gold-deep"
            >
              {{ kicker }}
            </p>
            <h1 class="text-balance text-2xl font-extrabold text-highlighted lg:text-[2rem] lg:leading-tight">
              {{ title }}
            </h1>
            <p
              v-if="description"
              class="mt-1 text-[15px] text-muted"
            >
              {{ description }}
            </p>
          </div>
          <div
            v-if="$slots.actions"
            class="flex flex-wrap items-center gap-2 lg:gap-3"
          >
            <slot name="actions" />
          </div>
        </header>
        <div
          v-if="tanpaKepala && $slots.actions"
          class="mb-4 flex flex-wrap items-center justify-end gap-2"
        >
          <slot name="actions" />
        </div>
      </div>
      <div :class="$slots.sudut ? 'min-w-0 lg:col-span-2 lg:row-start-2' : 'contents'">
        <slot />
      </div>
      <div
        v-if="$slots.sudut"
        class="min-w-0 lg:col-start-2 lg:row-start-1"
      >
        <slot name="sudut" />
      </div>
    </div>
  </div>
</template>
