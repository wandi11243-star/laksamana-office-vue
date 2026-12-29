<!--
  Forms and confirmations: a bottom sheet (UDrawer) on phones, a dialog (UModal)
  on desktop. Same content either way.
    <ResponsiveSheet v-model:open="open" title="Absen masuk?" description="...">
      <template #footer> <UButton ... /> </template>
    </ResponsiveSheet>
-->
<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'

defineProps<{
  title: string
  description?: string
  /** Wider modal and bounded, independently scrollable body for long record details. */
  detail?: boolean
  /**
   * A record card (owner request, Dec 2026: the client card): a wide panel from the right on desktop, the tall
   * bottom sheet on phones. The body is paper, so the content sits in white cards on it.
   */
  samping?: boolean
  /**
   * Wider dialog for a form whose fields sit side by side (owner request,
   * Nov 2026: "Rabu, 18…" was cut in a 3-column row of the default 512px
   * dialog). `true` = 896px for three or more columns; 'sedang' = 672px for two
   * columns holding a date / hour field; 'penuh' = the whole screen, for a
   * table plan (owner request, Nov 2026: "denah langsung full screen").
   * 'besar' = about 90% of the screen both ways, for picking tables on a plan
   * (owner request, Nov 2026: move / add table "80% layar juga gpp"); on a phone
   * the bottom sheet then grows to 92% of the height too.
   * Other values leave phones unaffected (bottom sheet).
   */
  lebar?: boolean | 'sedang' | 'penuh' | 'besar'
  /**
   * Draw above any other sheet. For the confirmation host: it is mounted before the pages, so without this a
   * question asked from inside a sheet opens hidden behind that sheet.
   */
  diAtas?: boolean
}>()

const open = defineModel<boolean>('open', { default: false })
const desktop = useMediaQuery('(min-width: 1024px)')
</script>

<template>
  <USlideover
    v-if="desktop && samping"
    v-model:open="open"
    :title="title"
    :description="description"
    :ui="{
      content: 'max-w-3xl',
      header: 'items-start py-4 ps-4 pe-14 sm:ps-5 sm:pe-14',
      body: 'bg-muted px-4 pt-0 pb-4 sm:px-5 sm:pt-0 sm:pb-5',
    }"
  >
    <template
      v-if="$slots.title"
      #title
    >
      <slot name="title" />
    </template>
    <template
      v-if="$slots.default"
      #body
    >
      <slot />
    </template>
  </USlideover>
  <UModal
    v-else-if="desktop"
    v-model:open="open"
    :title="title"
    :description="description"
    :fullscreen="lebar === 'penuh'"
    :ui="diAtas ? { overlay: 'z-[60]', content: 'z-[60]' } : detail ? {
      content: 'max-w-4xl rounded-xl',
      // Big name + status title: room around it and a clear gap to the date line (owner, Nov 2026).
      header: 'shrink-0 px-4 pt-5 pb-4 sm:px-6',
      description: 'mt-2.5',
      body: 'max-h-[72vh] overflow-y-auto',
      footer: 'flex-wrap justify-end',
    } : lebar === 'penuh' ? { content: 'rounded-none', body: 'flex-1 overflow-y-auto' }
      : lebar === 'besar' ? { content: 'w-[92vw] max-w-[92vw] h-[90vh] max-h-[90vh]', body: 'min-h-0 flex-1 overflow-y-auto' }
        : lebar ? { content: lebar === 'sedang' ? 'max-w-2xl' : 'max-w-4xl' } : undefined"
  >
    <template
      v-if="$slots.title"
      #title
    >
      <slot name="title" />
    </template>
    <template
      v-if="$slots.default"
      #body
    >
      <slot />
    </template>
    <template
      v-if="$slots.footer"
      #footer
    >
      <div :class="detail ? 'flex w-full flex-wrap items-center justify-end gap-2' : 'flex w-full flex-row-reverse gap-2'">
        <slot name="footer" />
      </div>
    </template>
  </UModal>
  <UDrawer
    v-else
    v-model:open="open"
    :title="title"
    :description="description"
    :close="detail || samping || lebar === 'besar'"
    :ui="diAtas ? { overlay: 'z-[60]', content: 'z-[60]' } : detail || samping || lebar === 'besar' ? {
      content: 'max-h-[92dvh]',
      container: 'h-[92dvh] max-h-[92dvh] gap-0 overflow-hidden p-0',
      header: 'shrink-0 px-4 pt-5 pb-4 sm:px-6',
      description: 'mt-2.5',
      body: samping ? 'min-h-0 flex-1 overflow-y-auto bg-muted px-4 pt-0 pb-[calc(1rem+env(safe-area-inset-bottom))]' : 'min-h-0 flex-1 overflow-y-auto px-4 py-3',
      footer: 'shrink-0 border-t border-default bg-default px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]',
    } : undefined"
  >
    <template
      v-if="$slots.title"
      #title
    >
      <slot name="title" />
    </template>
    <template
      v-if="$slots.default"
      #body
    >
      <slot />
    </template>
    <template
      v-if="$slots.footer"
      #footer
    >
      <!-- Footer labels wrap instead of being cut with an ellipsis on a narrow phone. -->
      <div :class="[detail ? 'grid w-full grid-cols-2 gap-2 [&>*]:min-h-11 [&>*]:w-full [&>*]:justify-center' : 'grid gap-2 [&>*]:w-full [&>*]:justify-center', '[&_[data-slot=label]]:whitespace-normal [&_[data-slot=label]]:text-center']">
        <slot name="footer" />
      </div>
    </template>
  </UDrawer>
</template>
