<script setup>
// Barra gris DENTRO de un texto real del panel (hereda su tamaño e interlineado): sirve para
// un dato suelto que viene de la API, como el "Mostrando N de M productos" del encabezado.
// Aparece con el mismo retardo de 150 ms que las regiones de skeleton (no hay parpadeo si
// los datos llegan rápido) y no anuncia nada: el anuncio lo hace la región de la tabla.
//
//   <p class="adminLead"><SkAdminInline w="13rem" /></p>
import SkRegion from './SkRegion.vue';
import SkBlock from './SkBlock.vue';

defineProps({
  w: { type: String, default: '12rem' },
  h: { type: String, default: '0.9em' },
  strong: { type: Boolean, default: false }
});
</script>

<template>
  <SkRegion tag="span" label="">
    <SkBlock inline :w="w" :h="h" :strong="strong" />
  </SkRegion>
</template>
