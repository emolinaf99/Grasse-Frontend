<script setup>
// Skeleton de una tabla. Muestra los encabezados reales (son texto fijo) y filas con
// bloques grises. Usa las mismas clases que las tablas reales del panel y la directiva
// v-table-cards: si la tabla no cabe se ve como tarjetas, igual que cuando llegan los datos.
//
//   <SkTable :columns="[
//     { label: 'Imagen', kind: 'media' },            (w y h opcionales: 60px por defecto)
//     { label: 'Nombre', kind: 'primary', w: '9rem', sub: true },
//     { label: 'Categoría', kind: 'badge' },
//     { label: 'Precio', w: '5rem' },
//     { label: 'Acciones', kind: 'actions', n: 3 }
//   ]" :rows="6" />
//
// kind: 'text' (por defecto) | 'badge' | 'media' | 'primary' | 'wide' | 'actions'
// sub: segunda línea corta bajo la barra (en 'primary' y 'wide')
// w: ancho de la barra (usa rem/px; en celdas de tabla un porcentaje no se resuelve).
import SkRegion from './SkRegion.vue';
import SkBlock from './SkBlock.vue';
import vTableCards from '@/js/directives/tableCards.js';

defineProps({
  columns: { type: Array, required: true },
  rows: { type: Number, default: 6 },
  tableClass: { type: String, default: 'adminTable' },
  wrapperClass: { type: String, default: 'adminTableWrapper' },
  cards: { type: Boolean, default: true },
  label: { type: String, default: 'Cargando datos' }
});

const cellClass = (kind) => (['media', 'primary', 'wide', 'actions'].includes(kind) ? `adminCell--${kind}` : undefined);
</script>

<template>
  <!-- El anuncio es solo el texto "Cargando…": la tabla del skeleton (con encabezados reales) se oculta
       a los lectores de pantalla para que no la lean como si ya fueran los datos -->
  <SkRegion :class="wrapperClass" label="">
    <span class="sk-sr" role="status">{{ label }}</span>
    <table :class="tableClass" v-table-cards="cards" aria-hidden="true">
      <thead>
        <tr>
          <th v-for="c in columns" :key="c.label">{{ c.label }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in rows" :key="r">
          <td v-for="c in columns" :key="c.label" :class="cellClass(c.kind)" :data-label="c.label">
            <SkBlock v-if="c.kind === 'media'" :w="c.w || '60px'" :h="c.h || '60px'" radius="4px" />

            <template v-else-if="c.kind === 'primary'">
              <SkBlock :w="c.w || '8rem'" h="1rem" strong />
              <SkBlock v-if="c.sub" w="4.5rem" h="0.75rem" style="margin-top: 0.4rem;" />
            </template>

            <template v-else-if="c.kind === 'wide'">
              <SkBlock :w="c.w || '8rem'" h="0.9rem" />
              <SkBlock v-if="c.sub" w="5rem" h="0.75rem" style="margin-top: 0.4rem;" />
            </template>

            <SkBlock v-else-if="c.kind === 'badge'" :w="c.w || '4.5rem'" h="1.5rem" />

            <div v-else-if="c.kind === 'actions'" class="adminTableActions sk-actions">
              <SkBlock v-for="n in (c.n || 2)" :key="n" w="34px" h="34px" />
            </div>

            <SkBlock v-else :w="c.w || '5rem'" h="0.9rem" />
          </td>
        </tr>
      </tbody>
    </table>
  </SkRegion>
</template>

<style>
/* En tarjetas, los botones del skeleton se reparten el ancho como los reales */
.adminTable[data-cards] .sk-actions .sk {
  flex: 1 1 0;
  width: auto;
  height: 40px;
}
</style>
