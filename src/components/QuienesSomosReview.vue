<script setup>
import { ref, onMounted } from 'vue';

// Estado
const content = ref({
  title: 'GRASSE',
  content: 'Descubre la elegancia en cada esencia. En Grasse, nos especializamos en fragancias de alta calidad inspiradas en las mejores casas de perfumería del mundo. Cada aroma cuenta una historia única, diseñada para acompañarte en cada momento especial.\n\nNuestra pasión es ofrecerte experiencias olfativas excepcionales que despiertan tus sentidos y realzan tu personalidad. Porque creemos que una fragancia no es solo un perfume, es una expresión de quién eres.'
});
const loading = ref(true);
const showContent = ref(false);

// Cargar contenido desde el backend
const loadContent = async () => {
  try {
    const url = '/api/about-us';
    console.log('Cargando about-us desde:', url);
    const response = await fetch(url);

    if (response.ok) {
      const data = await response.json();
      if (data.success && data.content) {
        content.value = data.content;
      }
    }
  } catch (error) {
    console.error('Error loading about us content:', error);
    // Mantener contenido por defecto en caso de error
  } finally {
    loading.value = false;
    // Trigger animation after loading
    setTimeout(() => {
      showContent.value = true;
    }, 100);
  }
};

// Lifecycle
onMounted(() => {
  loadContent();
});
</script>

<template>
  <section class="aboutSection">
    <div class="aboutContainer" :class="{ 'visible': showContent }">
      <!-- Text Content (60%) -->
      <div class="aboutContent">
        <h2 v-if="!loading" v-lines="{ scroll: true }" class="aboutTitle">{{ content.title }}</h2>
        <h2 v-else class="aboutTitle">Cargando...</h2>

        <div v-if="!loading && content.content" class="aboutText" v-html="content.content.replace(/\n/g, '<br>')"></div>
        <p v-else-if="!loading" class="aboutText">Sin contenido disponible</p>
        <p v-else class="aboutText">Cargando contenido...</p>
      </div>

      <!-- Decorative Image (40%) -->
      <div class="aboutImage">
        <div class="imagePlaceholder">
          <i class="fa-solid fa-spray-can-sparkles"></i>
        </div>
      </div>
    </div>
  </section>
</template>

<style src="../assets/css/components/QuienesSomosReview.css"></style>
