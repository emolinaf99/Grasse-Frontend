<script setup>
import { ref, onMounted } from 'vue';

// Estado
const content = ref({
  title: 'GRASSE', // Título por defecto
  content: 'Descubre la elegancia en cada esencia. En Grasse, nos especializamos en fragancias de alta calidad inspiradas en las mejores casas de perfumería del mundo. Cada aroma cuenta una historia única, diseñada para acompañarte en cada momento especial.\n\nNuestra pasión es ofrecerte experiencias olfativas excepcionales que despiertan tus sentidos y realzan tu personalidad. Porque creemos que una fragancia no es solo un perfume, es una expresión de quién eres.' // Contenido por defecto
});
const loading = ref(true);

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
  }
};

// Lifecycle
onMounted(() => {
  loadContent();
});
</script>

<template>
    <section class="quienesSomosReviewContenedor">
        <div class="bloqueQuienesSomos">
            <h4 v-if="!loading">{{ content.title }}</h4>
            <h4 v-else>Cargando...</h4>
            
            <p v-if="!loading && content.content" v-html="content.content.replace(/\n/g, '<br>')"></p>
            <p v-else-if="!loading">Sin contenido disponible</p>
            <p v-else>Cargando contenido...</p>
        </div>
    </section>
</template>



