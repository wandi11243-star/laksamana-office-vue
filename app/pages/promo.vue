<!--
  Promo & Voucher inside the Office: the owner's prototype (public/promo-voucher/app.html, one
  self-contained file) in a frame. Nothing here reads or writes the API: sample data, kept in this
  browser's localStorage. Superadmin only (MODUL[].boleh, checked in auth.global.ts).
-->
<script setup lang="ts">
useHead({ title: 'Promo & Voucher' })
</script>

<!--
  Edge to edge: the negative margins cancel the layout's padding, so the page scrolls inside the
  frame only. Height = the screen minus the top bar (and, on a phone, the bottom menu).
-->
<template>
  <div class="-mx-4 -mb-[calc(6rem+env(safe-area-inset-bottom))] -mt-5 lg:-mx-8 lg:-mb-12 lg:-mt-4 2xl:-mx-10">
    <iframe
      src="/promo-voucher/app.html"
      title="Promo & Voucher"
      class="block h-[calc(100dvh-7.375rem-max(0.625rem,env(safe-area-inset-top))-env(safe-area-inset-bottom))] w-full border-0 lg:h-[calc(100dvh-4rem)]"
    />
  </div>
</template>
