<script setup>
import { ref, onMounted, watch, computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useApi } from '/src/js/composables/useFetch.js'

// Props para recibir el ID del producto actual (cuando esté en ProductDetail)
const props = defineProps({
  currentProductId: {
    type: [String, Number],
    default: null
  }
})

const route = useRoute()
const titulo = route.name === 'FragranceDetail' || route.name === 'ProductDetail' ? 'TAMBIÉN TE PUEDE INTERESAR' : 'LO MÁS ELEGIDO'

const products = ref([])
const loading = ref(true)
const error = ref(null)
const showProducts = ref(false)

// Computed para determinar si se debe mostrar la sección
const shouldShowSection = computed(() => {
  return !loading.value && !error.value && products.value.length > 0
})

const fetchProducts = async () => {
  try {
    // Usar endpoint de productos nuevos/destacados
    let apiUrl = '/api/products/nuevo'
    let excludeProductId = null

    // Si estamos en ProductDetail, excluir el producto actual
    if (route.name === 'ProductDetail' || route.name === 'FragranceDetail') {
      excludeProductId = props.currentProductId
      console.log('🔍 Frontend - Current product ID to exclude:', excludeProductId)
    }

    const params = new URLSearchParams()
    if (excludeProductId) {
      params.append('exclude', excludeProductId)
    }
    params.append('limit', '8')

    const finalUrl = params.toString() ? `${apiUrl}?${params}` : apiUrl
    console.log('🔍 Frontend - Final URL:', finalUrl)

    const { data, error: fetchError } = await useApi(finalUrl)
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

// Watcher para recargar productos cuando cambie el currentProductId
watch(() => props.currentProductId, () => {
  if (route.name === 'FragranceDetail') {
    showProducts.value = false
    fetchProducts()
  }
})

onMounted(async () => {
  await fetchProducts()
})

// Watch para recargar productos cuando cambia la ruta
watch(() => route.params.id, async (newId, oldId) => {
  if (newId !== oldId && route.name === 'FragranceDetail') {
    loading.value = true
    showProducts.value = false
    await fetchProducts()
  }
})
</script>

<template>
  <section v-if="shouldShowSection" class="nuevoSection">
    <div class="nuevoHeader">
      <h2 class="nuevoTitle">{{ titulo }}</h2>
      <RouterLink to="/category/new" class="nuevoViewAll">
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
            <span v-if="product.volume?.name"> - {{ product.volume.name }}</span>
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
