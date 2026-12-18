
<script setup>
  import {reactive,ref,onMounted, watch} from 'vue'
  import { RouterLink, RouterView, useRoute} from 'vue-router'
  import {scrollearConClick} from '/src/js/scrollWithClick'
  import { useCategories } from '../js/composables/useCategories.js';
  import { checkOverflow } from '/src/js/overflow.js'
  import SkBlock from '@/components/skeleton/SkBlock.vue'

  // Usar el composable de categorías
  const { categories, loading, error } = useCategories();

  onMounted(() => {
    let contenedorScroll = document.querySelector('.vitrinaSlide')
    let itemIntoScroll = document.querySelector('.blockCategory')

    let scrollDerechaCategorias = document.querySelector('.scrollDerechaCategorias')
    let scrollIzquierdaCategorias = document.querySelector('.scrollIzquierdaCategorias')

    scrollDerechaCategorias.addEventListener('click',() => {
      scrollearConClick(contenedorScroll,itemIntoScroll,0)
    })

    scrollIzquierdaCategorias.addEventListener('click',() => {
      scrollearConClick(contenedorScroll,itemIntoScroll,1)
    })

    checkOverflow(contenedorScroll, scrollIzquierdaCategorias, scrollDerechaCategorias)
    window.addEventListener('resize', () => checkOverflow(contenedorScroll, scrollIzquierdaCategorias, scrollDerechaCategorias))
  })

</script>

<template>
  <section class="categoriesSection">
    <div class="categoriesHeader">
      <h2 v-lines="{ scroll: true }" class="categoriesTitle">NUESTRA LÍNEA DE PRODUCTOS</h2>
      <p class="categoriesSubtitle">Descubre perfumes y cremas corporales inspiradas en fragancias de lujo</p>
    </div>

    <div class="contenedorGeneralCategorias">
      <div class="botonesSlideOutside">
        <button class="navButton scrollIzquierdaCategorias" aria-label="Scroll izquierda">
          <i class="fa-solid fa-chevron-left"></i>
        </button>
        <button class="navButton scrollDerechaCategorias" aria-label="Scroll derecha">
          <i class="fa-solid fa-chevron-right"></i>
        </button>
      </div>
      
      <div class="sectionSlide">
        
        <div v-reveal="{ children: '.blockCategory', y: 50, stagger: 0.1 }" class="vitrinaSlide" :aria-busy="loading">
          <!-- Skeleton: mismas tarjetas (160 x 200) que las reales -->
          <template v-if="loading">
            <span class="sk-sr" role="status">Cargando categorías…</span>
            <div v-for="n in 6" :key="`sk-${n}`" class="blockCategory" aria-hidden="true">
              <div class="categoryImageWrapper">
                <SkBlock w="100%" h="100%" radius="4px" />
                <div class="categoryContent">
                  <SkBlock w="70%" h="0.9rem" strong />
                </div>
              </div>
            </div>
          </template>

          <template v-else>
            <RouterLink
              v-for="category in categories"
              :to="`/category/${category.id}`"
              class="blockCategory"
              :key="category.id"
            >
              <div class="categoryImageWrapper">
                <div v-if="!category.image" class="categoryNoImage">
                  <i class="fa-solid fa-spray-can-sparkles"></i>
                </div>
                <img
                  v-else
                  :src="`/uploads/categories/${category.image}`"
                  :alt="category.name"
                >
                <!-- Overlay elegante como el banner -->
                <div class="categoryOverlay"></div>
                <!-- Nombre sobre la imagen -->
                <div class="categoryContent">
                  <p class="categoryName">{{ category.name }}</p>
                </div>
              </div>
            </RouterLink>
          </template>

        </div>
      </div>
    </div>
  </section>
</template>