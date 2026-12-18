<script setup>
import { ref, computed, watch } from 'vue';

// Foto del perfume original de una fragancia. Rellena la caja de quien la usa.
//   <FragranceMedia :src="fragranceImageUrl(fragrance)" alt="Frasco del perfume original Sauvage de Dior" />
const props = defineProps({
  // Ruta de la foto. Sin ella se muestra el frasco genérico.
  src: { type: String, default: null },
  // Vacío = foto decorativa (el nombre del perfume ya está en el texto de al lado).
  alt: { type: String, default: '' }
});

// Si la foto no carga (archivo borrado, falla de red) se ve el frasco genérico en vez de una imagen rota
const failed = ref(false);
watch(() => props.src, () => { failed.value = false; });

const showPhoto = computed(() => Boolean(props.src) && !failed.value);
</script>

<template>
  <div class="fragranceMedia">
    <img
      v-if="showPhoto"
      class="fragranceMedia__photo"
      :src="src"
      :alt="alt"
      loading="lazy"
      decoding="async"
      @error="failed = true"
    >
    <svg v-else class="fragranceMedia__empty" viewBox="0 0 80 100" fill="none" aria-hidden="true">
      <rect x="31" y="8" width="18" height="14" rx="2" />
      <path d="M35 22v8h10v-8" />
      <rect x="18" y="30" width="44" height="60" rx="8" />
      <path d="M28 44v28" opacity="0.6" />
    </svg>
  </div>
</template>

<style src="../assets/css/components/FragranceMedia.css"></style>
