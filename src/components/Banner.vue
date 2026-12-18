
<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useBanner } from '@/js/composables/useBanner.js'
import SkRegion from '@/components/skeleton/SkRegion.vue'
import SkBlock from '@/components/skeleton/SkBlock.vue'

// Usar el composable del banner
const { bannerUrl, loading, error, loadBanner, resetToDefault } = useBanner()

// Estado local para controlar cuando la imagen está completamente cargada en el DOM
const imageLoaded = ref(false)
const showContent = ref(false)

// Manejo de eventos de la imagen
const handleImageError = (event) => {
  console.error('Error cargando imagen del banner:', bannerUrl.value)
  imageLoaded.value = true // Mostrar fallback inmediatamente
  resetToDefault()
}

const handleImageLoad = () => {
  console.log('Imagen del banner cargada exitosamente:', bannerUrl.value)
  imageLoaded.value = true
  // Mostrar contenido con animación después de que la imagen cargue
  setTimeout(() => {
    showContent.value = true
  }, 100)
}

// Cuando bannerUrl cambia, resetear el estado de carga de la imagen
watch(bannerUrl, (newUrl) => {
  if (newUrl) {
    imageLoaded.value = false
    showContent.value = false
  }
})

// Router para navegación
const router = useRouter()

// Navegar al catálogo de fragancias
const goToCatalog = () => {
  router.push('/fragrances')
}

// Lifecycle
onMounted(() => {
  loadBanner()
})
</script>

<template>
  <section class="heroBanner">
    <!-- Skeleton del banner - Se muestra mientras carga desde API O mientras la imagen se renderiza.
         Usa .heroContainer, así ocupa el mismo alto que el banner real en cada tamaño de pantalla -->
    <SkRegion v-if="loading || !imageLoaded" class="heroContainer" label="Cargando el banner principal">
      <SkBlock w="100%" h="100%" radius="0" />
      <div class="heroContent visible sk-stack">
        <SkBlock w="min(34rem, 80%)" h="1.75rem" strong />
        <SkBlock w="min(22rem, 55%)" h="1.75rem" strong />
        <SkBlock w="11.5rem" h="3.25rem" radius="4px" strong />
      </div>
    </SkRegion>

    <!-- Hero container - Siempre renderizado para que la imagen pueda cargar -->
    <div class="heroContainer" :class="{ 'hidden': loading || !imageLoaded }">
      <!-- Banner image - Solo se renderiza cuando tenemos la URL de la API -->
      <img
        v-if="bannerUrl"
        :src="bannerUrl"
        alt="Banner principal"
        v-parallax="{ amount: 8 }"
        class="heroImage"
        @error="handleImageError"
        @load="handleImageLoad"
      >

      <!-- Overlay gradient -->
      <div class="heroOverlay"></div>

      <!-- Hero content -->
      <div class="heroContent" :class="{ 'visible': showContent }">
        <h1 v-if="showContent" v-lines="{ delay: 0.15 }" class="heroTitle">FRAGANCIAS INSPIRADAS EN LAS GRANDES MARCAS</h1>
        <!-- <p class="heroSubtitle">Perfumes y cremas corporales de alta calidad</p> -->
        <button v-magnetic @click="goToCatalog" class="heroCta">
          Ver Catálogo
          <i class="fa-solid fa-arrow-right"></i>
        </button>
      </div>
    </div>
  </section>
</template>

<style src="../assets/css/components/Banner.css"></style>