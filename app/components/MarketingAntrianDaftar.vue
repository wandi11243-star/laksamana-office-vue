<!--
  The list of Antrian Follow Up rows inside the page's one list card (28 Dec 2026, compact queue): MarketingAntrianBaris
  rows, with a MarketingAntrianKepala line before each group while every group is shown.
  From lg up a grid of three columns that every row joins as a subgrid: the text, as wide as the widest row (at most
  48rem, see the row), then the buttons right after it, then the empty rest. The buttons line up row under row near the
  text instead of at the far right of a wide screen (28 Dec 2026, the user: "Catat hasil" and WhatsApp "lebih ke kiri").
-->
<template>
  <ul class="divide-y divide-default lg:grid lg:grid-cols-[minmax(0,max-content)_auto_1fr] lg:gap-x-8">
    <slot />
  </ul>
</template>
