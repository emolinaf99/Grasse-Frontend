<script setup>
// Skeleton de las tarjetas de estadísticas del panel (.adminStatsGrid > .adminStatCard).
// Usa las mismas clases que las tarjetas reales, así la rejilla (3 + 3 en escritorio, 2 en
// tablet, 1 en celular) y las alturas son las mismas. La etiqueta de cada tarjeta es texto
// fijo y se muestra real; solo el número, que viene de la API, es un bloque gris.
//
//   <SkAdminStats :items="[
//     { label: 'Total de Productos', icon: 'fa-box', w: '3rem' },
//     { label: 'Total Ventas', w: '7rem' },
//     { label: 'Total Pendiente por Cobrar', w: '8rem', wide: true }
//   ]" label="Cargando estadísticas" />
//
// item: { label, icon?, w? (ancho del número, en rem), wide? (ocupa todas las columnas) }
// w (prop): ancho del número cuando el item no trae el suyo.
import SkRegion from './SkRegion.vue';
import SkBlock from './SkBlock.vue';

defineProps({
  items: { type: Array, required: true },
  label: { type: String, default: 'Cargando estadísticas' },
  w: { type: String, default: '4rem' }
});
</script>

<template>
  <SkRegion class="adminStatsGrid" :label="label">
    <div
      v-for="item in items"
      :key="item.label"
      class="adminStatCard"
      :style="item.wide ? 'grid-column: 1 / -1;' : undefined"
    >
      <h3><SkBlock inline :w="item.w || w" h="0.8em" strong /></h3>
      <p><i v-if="item.icon" class="fas" :class="item.icon" style="margin-right: 0.5rem;"></i> {{ item.label }}</p>
    </div>
  </SkRegion>
</template>
