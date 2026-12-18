<script setup>
// Bloque gris de un skeleton. Medidas por propiedades (cualquier unidad CSS).
//   <SkBlock w="60%" h="1rem" />          línea de texto
//   <SkBlock ratio="4 / 5" />              imagen: el alto sale del ancho
//   <SkBlock circle w="40px" h="40px" />   avatar
//   <SkBlock inline w="70%" h="0.8em" />   dentro de un texto real (hereda su interlineado)
defineProps({
  w: { type: String, default: '100%' },
  h: { type: String, default: '1rem' },
  ratio: { type: String, default: '' },
  radius: { type: String, default: '' },
  circle: { type: Boolean, default: false },
  pill: { type: Boolean, default: false },
  strong: { type: Boolean, default: false },
  inline: { type: Boolean, default: false }
});
</script>

<template>
  <span
    class="sk"
    :class="{
      'sk--circle': circle,
      'sk--pill': pill,
      'sk--strong': strong,
      'sk--inline': inline,
      'sk--ratio': ratio
    }"
    :style="{
      '--sk-w': w,
      '--sk-h': h,
      '--sk-ratio': ratio || undefined,
      '--sk-radius': radius || undefined
    }"
    aria-hidden="true"
  ></span>
</template>
