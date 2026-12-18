<script setup>
import { ref, onMounted, computed } from 'vue'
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

// Determinar si estamos en ProductDetail para mostrar productos en lugar de fragancias
const isProductDetail = computed(() => route.name === 'ProductDetail')
const titulo = computed(() => isProductDetail.value ? 'TAMBIÉN TE PUEDE INTERESAR' : 'LAS FRAGANCIAS MÁS ELEGIDAS')
const linkDestino = computed(() => isProductDetail.value ? '/categorias' : '/fragrances')

const fragrances = ref([])
const products = ref([])
const loading = ref(true)
const error = ref(null)
const showItems = ref(false)

// Computed para determinar si se debe mostrar la sección
const shouldShowSection = computed(() => {
  if (isProductDetail.value) {
    return !loading.value && !error.value && products.value.length > 0
  }
  return !loading.value && !error.value && fragrances.value.length > 0
})

// Fetch fragancias más vendidas
const fetchFragrances = async () => {
  try {
    const apiUrl = '/api/fragrances/mas-vendidas'
    const { data, error: fetchError } = await useApi(apiUrl)

    if (fetchError.value) {
      error.value = fetchError.value
    } else if (data.value && data.value.success) {
      fragrances.value = data.value.data.fragrances || []
      setTimeout(() => { showItems.value = true }, 100)
    }
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

// Fetch productos más vendidos
const fetchBestSellingProducts = async () => {
  try {
    let apiUrl = '/api/products/mas-vendidos?limit=4'

    // Excluir el producto actual si estamos en ProductDetail
    if (props.currentProductId) {
      apiUrl += `&exclude=${props.currentProductId}`
    }

    const { data, error: fetchError } = await useApi(apiUrl)

    if (fetchError.value) {
      error.value = fetchError.value
    } else if (data.value && data.value.success) {
      products.value = data.value.data.products || []
      setTimeout(() => { showItems.value = true }, 100)
    }
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

// Helper para obtener URL de imagen del producto
const getProductImageUrl = (product) => {
  if (product.main_image) {
    return `/uploads/products/${product.main_image}`
  }
  if (product.images && product.images.length > 0) {
    const mainImage = product.images.find(img => img.is_main) || product.images[0]
    return `/uploads/products/${mainImage.image_url}`
  }
  return '/img/placeholder-product.png'
}

// Formatear precio
const formatPrice = (price) => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(price)
}

onMounted(async () => {
  if (isProductDetail.value) {
    await fetchBestSellingProducts()
  } else {
    await fetchFragrances()
  }
})
</script>

<template>
  <section v-if="shouldShowSection" class="nuevoSection">
    <div class="nuevoHeader">
      <h2 v-lines="{ scroll: true }" class="nuevoTitle">{{ titulo }}</h2>
      <RouterLink :to="linkDestino" class="nuevoViewAll">
        Ver todos
        <i class="fa-solid fa-arrow-right"></i>
      </RouterLink>
    </div>

    <!-- Mostrar PRODUCTOS cuando estamos en ProductDetail -->
    <div v-if="isProductDetail" class="productsGrid productsGridCards">
      <RouterLink
        v-for="(product, index) in products"
        :key="product.id"
        :to="`/product/${product.id}`"
        class="productCard"
        :class="{ 'visible': showItems }"
        :style="{ transitionDelay: `${index * 0.08}s` }"
      >
        <div class="productImageContainer">
          <img
            :src="getProductImageUrl(product)"
            :alt="product.name"
            class="productImage"
            loading="lazy"
          />
          <span v-if="product.discount_percentage > 0" class="discountBadge">
            -{{ Math.round(product.discount_percentage) }}%
          </span>
          <span class="productGenderBadge" :class="product.gender">
            {{ product.gender === 'masculino' ? 'M' : product.gender === 'femenino' ? 'F' : 'U' }}
          </span>
        </div>
        <div class="productInfo">
          <p class="productCategory">{{ product.category?.name }}</p>
          <h3 class="productName">{{ product.name }}</h3>
          <p class="productVolume">{{ product.volume }} {{ product.category?.typeSize?.abbreviation || '' }}</p>
          <div class="productPricing">
            <span v-if="product.discount_percentage > 0" class="originalPrice">
              {{ formatPrice(product.price) }}
            </span>
            <span class="finalPrice">
              {{ formatPrice(product.final_price || product.price) }}
            </span>
          </div>
          <p v-if="product.total_vendido > 0" class="salesBadge">
            ⭐ {{ product.total_vendido }} {{ product.total_vendido === 1 ? 'venta' : 'ventas' }}
          </p>
        </div>
      </RouterLink>
    </div>

    <!-- Mostrar FRAGANCIAS en Home -->
    <div v-else class="productsGrid">
      <div
        v-for="(fragrance, index) in fragrances"
        :key="fragrance.id"
        class="fragranceCard"
        :class="{ 'visible': showItems, [fragrance.gender]: true }"
        :style="{ transitionDelay: `${index * 0.08}s` }"
      >
        <div class="fragranceInfo">
          <span class="genderBadge" :class="fragrance.gender">
            {{ fragrance.gender === 'masculino' ? 'M' : fragrance.gender === 'femenino' ? 'F' : 'U' }}
          </span>
          <p class="houseName">{{ fragrance.house_name }}</p>
          <h3 class="fragranceName">{{ fragrance.name }}</h3>
          <p v-if="fragrance.total_vendido" class="salesBadge">
            ⭐ {{ fragrance.total_vendido }} {{ fragrance.total_vendido === 1 ? 'venta' : 'ventas' }}
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

<style src="../assets/css/components/NuevoRebajas.css"></style>
