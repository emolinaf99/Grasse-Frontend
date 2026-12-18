<script setup>
// Skeleton de las listas de filtros de la columna de escritorio de CategoryDetail.
// Imita la geometría de CategoryFilters.vue (.cf, .cf__group, .cf__legend, .cf__opt):
// si cambia ahí, hay que ajustarla aquí. No lleva región propia: va dentro del skeleton
// de la columna (SkRegion), que ya anuncia la carga.
//
//   <SkCategoryFilters />                  → 2 grupos: Género (4 opciones) y Precio (4)
//   <SkCategoryFilters :groups="[4, 4]" /> → opciones por grupo
import SkBlock from './SkBlock.vue';

defineProps({
  groups: { type: Array, default: () => [4, 4] }
});

// Anchos de la barra de texto de cada opción (rem: el flex de la fila no resuelve %)
const widths = ['3.5rem', '5.5rem', '4.5rem', '6rem', '5rem', '7rem'];
const widthOf = (g, o) => widths[(g * 2 + o) % widths.length];
</script>

<template>
  <div class="skcf" aria-hidden="true">
    <div v-for="(options, g) in groups" :key="g" class="skcf__group">
      <div class="skcf__legend"><SkBlock inline w="3.75rem" h="0.8em" /></div>
      <div v-for="o in options" :key="o" class="skcf__opt">
        <SkBlock circle w="16px" h="16px" />
        <span class="skcf__text"><SkBlock inline :w="widthOf(g, o)" h="0.8em" /></span>
        <SkBlock w="1.1rem" h="0.7rem" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.skcf {
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
}

.skcf__group {
  min-width: 0;
}

/* Misma tipografía que la leyenda real: la barra hereda su alto de línea */
.skcf__legend {
  margin: 0 0 0.375rem;
  font-size: 0.6875rem;
}

/* Misma fila que .cf__opt: marca + texto + cantidad */
.skcf__opt {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin: 0 -0.5rem;
  padding: 0.5rem;
  font-size: 0.875rem;
  line-height: 1.3;
}

.skcf__text {
  flex: 1;
  min-width: 0;
}
</style>
