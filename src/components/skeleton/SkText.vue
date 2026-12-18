<script setup>
// Párrafo de skeleton: varias líneas, la última más corta.
//   <SkText :lines="3" />
//   <SkText :lines="2" size="0.875rem" last="40%" gap="0.4rem" />
defineProps({
  lines: { type: Number, default: 3 },
  size: { type: String, default: '0.9rem' },
  last: { type: String, default: '65%' },
  gap: { type: String, default: '0.5rem' }
});
</script>

<template>
  <span class="sk-text" :style="{ '--sk-gap': gap }" aria-hidden="true">
    <span
      v-for="n in lines"
      :key="n"
      class="sk"
      :style="{ '--sk-w': n === lines && lines > 1 ? last : '100%', '--sk-h': size }"
    ></span>
  </span>
</template>
