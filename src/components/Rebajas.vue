<script setup>
import { ref, onMounted, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useApi } from '/src/js/composables/useFetch.js'
import SkRegion from '@/components/skeleton/SkRegion.vue'
import SkBlock from '@/components/skeleton/SkBlock.vue'

const products = ref([])
const loading = ref(true)
const error = ref(null)
const showProducts = ref(false)

// Computed para determinar si se debe mostrar la sección
const shouldShowSection = computed(() => {
  return !loading.value && !error.value && products.value.length > 0
})

const fetchSaleProducts = async () => {
  try {
    // Usar endpoint de productos en rebaja
    const { data, error: fetchError } = await useApi('/api/products/rebajas')
    if (fetchError.value) {
      error.value = fetchError.value
    } else if (data.value && data.value.success) {
      products.value = data.value.data.products || []

      // Trigger animation after products load
      setTimeout(() => {
        showProducts.value = true
      }, 100)
    }
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

const formatPrice = (price) => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0
  }).format(price)
}

const getMainImage = (product) => {
  // Para productos, usar el campo main_image
  if (product.main_image) {
    return `/uploads/products/${product.main_image}`
  }
  return '/img/placeholder.jpg'
}

onMounted(async () => {
  await fetchSaleProducts()
})
</script>

<template>
  <!-- Skeleton: misma sección, encabezado y rejilla que la real -->
  <SkRegion v-if="loading" tag="section" class="rebajasSection" label="Cargando ofertas especiales">
    <div class="rebajasHeader">
      <h2 class="rebajasTitle"><SkBlock inline w="min(18rem, 80vw)" h="0.8em" strong /></h2>
      <span class="rebajasViewAll"><SkBlock inline w="6.5rem" h="0.9em" /></span>
    </div>

    <div class="productsGrid">
      <div v-for="n in 4" :key="n" class="productCard visible">
        <div class="productImageWrapper">
          <SkBlock w="100%" h="100%" radius="0" />
        </div>
        <div class="productInfo">
          <h3 class="productName">
            <span style="display: block;"><SkBlock inline w="90%" h="0.8em" /><br><SkBlock inline w="55%" h="0.8em" /></span>
          </h3>
          <p class="productCategory"><SkBlock inline w="40%" h="0.8em" /></p>
          <p class="productSize"><SkBlock inline w="25%" h="0.8em" /></p>
          <div class="productPrice">
            <SkBlock w="3.5rem" h="0.75rem" />
            <SkBlock w="5rem" h="1rem" strong />
          </div>
        </div>
      </div>
    </div>
  </SkRegion>

  <section v-else-if="shouldShowSection" class="rebajasSection">
    <div class="rebajasHeader">
      <h2 v-lines="{ scroll: true }" class="rebajasTitle">OFERTAS ESPECIALES</h2>
      <RouterLink to="/category/discount" class="rebajasViewAll">
        Ver todos
        <i class="fa-solid fa-arrow-right"></i>
      </RouterLink>
    </div>

    <div class="productsGrid">
      <RouterLink
        v-for="(product, index) in products"
        :key="product.id"
        :to="`/products/${product.id}`"
        class="productCard"
        :class="{ 'visible': showProducts }"
        :style="{ transitionDelay: `${index * 0.08}s` }"
      >
        <div class="productImageWrapper">
          <img :src="getMainImage(product)" :alt="product.name" class="productImage">
          <div v-if="product.discount_percentage > 0" class="discountBadge">
            -{{ Math.floor(product.discount_percentage) }}%
          </div>
        </div>

        <div class="productInfo">
          <h3 class="productName">{{ product.name }}</h3>
          <p v-if="product.category" class="productCategory">
            {{ product.category.name }}
          </p>
          <p v-if="product.volume && product.category?.typeSize?.abbreviation" class="productSize">
            {{ product.volume }} {{ product.category.typeSize.abbreviation }}
          </p>
          <div class="productPrice">
            <span v-if="product.discount_percentage > 0" class="originalPrice">
              {{ formatPrice(product.price) }}
            </span>
            <span class="currentPrice">
              {{ formatPrice(product.final_price) }}
            </span>
          </div>
        </div>
      </RouterLink>
    </div>
  </section>
</template>

<style src="../assets/css/components/NuevoRebajas.css"></style>
