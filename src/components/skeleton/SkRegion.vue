<script setup>
// Contenedor del skeleton de una sección o de una vista completa.
// Pasa sus clases y estilos al elemento raíz, así puede llevar las clases reales
// del layout (por ejemplo class="nuevoSection") y ocupar el mismo espacio.
//
// - role="status" + aria-busy: los lectores de pantalla anuncian "Cargando…".
//   Con label="" no anuncia nada (para regiones anidadas dentro de otra).
// - Aparece con un retardo de 150 ms (ver Skeleton.css): si los datos llegan antes,
//   no hay parpadeo.
defineProps({
  tag: { type: String, default: 'div' },
  label: { type: String, default: 'Cargando…' }
});
</script>

<template>
  <component
    :is="tag"
    class="sk-region"
    :role="label ? 'status' : undefined"
    :aria-live="label ? 'polite' : undefined"
    aria-busy="true"
  >
    <span v-if="label" class="sk-sr">{{ label }}</span>
    <slot />
  </component>
</template>
