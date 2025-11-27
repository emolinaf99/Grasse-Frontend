
<script setup>
import { ref, onMounted, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useBanner } from '@/js/composables/useBanner.js'

// Usar el composable del banner
const { bannerUrl, loading, error, loadBanner, resetToDefault } = useBanner()

// Estado local para controlar cuando la imagen está completamente cargada en el DOM
const imageLoaded = ref(false)

// Manejo de eventos de la imagen
const handleImageError = (event) => {
  console.error('Error cargando imagen del banner:', bannerUrl.value)
  imageLoaded.value = true // Mostrar fallback inmediatamente
  resetToDefault()
}

const handleImageLoad = () => {
  console.log('Imagen del banner cargada exitosamente:', bannerUrl.value)
  imageLoaded.value = true
}

// Cuando bannerUrl cambia, resetear el estado de carga de la imagen
watch(bannerUrl, (newUrl) => {
  if (newUrl) {
    imageLoaded.value = false
  }
})

// Lifecycle
onMounted(() => {
  loadBanner()
})
</script>

<template>
    <RouterLink to="/" class="bannerBlock">
        <!-- Loading spinner - Se muestra mientras carga desde API O mientras la imagen se renderiza -->
        <div v-if="loading || !imageLoaded" class="bannerLoading">
          <div class="spinner"></div>
        </div>

        <!-- Banner image - Solo se renderiza cuando tenemos la URL de la API -->
        <img
          v-if="bannerUrl"
          :src="bannerUrl"
          alt="Banner principal"
          :class="{ 'imageHidden': !imageLoaded }"
          @error="handleImageError"
          @load="handleImageLoad"
        >
    </RouterLink>
</template>

<style scoped>
.bannerLoading {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  background: #FAFAFA;
  width: 100%;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #E8E8E8;
  border-top-color: #2C2C2C;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.imageHidden {
  display: none;
}

/* Ajuste para mobile */
@media screen and (max-width: 1279px) {
  .bannerLoading {
    min-height: 300px;
  }
}

@media screen and (min-width: 1280px) {
  .bannerLoading {
    min-height: 500px;
  }
}
</style>