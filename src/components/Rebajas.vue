<script setup>
import { ref, onMounted, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useApi } from '/src/js/composables/useFetch.js'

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
  <section v-if="shouldShowSection" class="rebajasSection">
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
