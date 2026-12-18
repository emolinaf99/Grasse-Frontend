<script setup>
import { ref, onMounted } from 'vue';
import SkRegion from '@/components/skeleton/SkRegion.vue';
import SkBlock from '@/components/skeleton/SkBlock.vue';
import SkText from '@/components/skeleton/SkText.vue';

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
  <!-- Skeleton: mismo contenedor y columna de texto que el real -->
  <section v-if="loading" class="aboutSection">
    <SkRegion class="aboutContainer visible" label="Cargando quiénes somos">
      <div class="aboutContent">
        <h2 class="aboutTitle"><SkBlock inline w="min(14rem, 60%)" h="0.8em" strong /></h2>
        <SkText :lines="6" size="1em" gap="0.9em" last="55%" class="aboutText" />
      </div>
    </SkRegion>
  </section>

  <section v-else class="aboutSection">
    <div class="aboutContainer" :class="{ 'visible': showContent }">
      <!-- Text Content (60%) -->
      <div class="aboutContent">
        <h2 v-lines="{ scroll: true }" class="aboutTitle">{{ content.title }}</h2>

        <div v-if="content.content" class="aboutText" v-html="content.content.replace(/\n/g, '<br>')"></div>
        <p v-else class="aboutText">Sin contenido disponible</p>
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
