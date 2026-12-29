<!--
  A row of filter pills (AppSaringPil), like a shop's filter bar (28 Dec 2026). From a tablet up the pills wrap;
  on a phone they stay on one line and scroll sideways, so the filters cost one row there too. It bleeds to the
  edges of a `p-4` parent on a phone so a pill can scroll under the edge. Put the "clear" button last in the slot.
-->
<template>
  <div
    role="group"
    aria-label="Saringan"
    class="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
  >
    <UIcon
      name="i-lucide-sliders-horizontal"
      class="size-4 shrink-0 text-muted"
    />
    <slot />
  </div>
</template>
