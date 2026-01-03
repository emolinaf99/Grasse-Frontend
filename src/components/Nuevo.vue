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
const titulo = route.name === 'FragranceDetail' || route.name === 'ProductDetail' ? 'TAMBIÉN TE PUEDE INTERESAR' : 'LAS FRAGANCIAS MÁS ELEGIDAS'

const fragrances = ref([])
const loading = ref(true)
const error = ref(null)
const showFragrances = ref(false)

// Computed para determinar si se debe mostrar la sección
const shouldShowSection = computed(() => {
  return !loading.value && !error.value && fragrances.value.length > 0
})

const fetchFragrances = async () => {
  try {
    // Usar endpoint de fragancias más vendidas
    const apiUrl = '/api/fragrances/mas-vendidas'

    const { data, error: fetchError } = await useApi(apiUrl)
    if (fetchError.value) {
      error.value = fetchError.value
    } else if (data.value && data.value.success) {
      fragrances.value = data.value.data.fragrances || []

      // Trigger animation after fragrances load
      setTimeout(() => {
        showFragrances.value = true
      }, 100)
    }
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await fetchFragrances()
})
</script>

<template>
  <section v-if="shouldShowSection" class="nuevoSection">
    <div class="nuevoHeader">
      <h2 class="nuevoTitle">{{ titulo }}</h2>
      <RouterLink to="/fragrances" class="nuevoViewAll">
        Ver todos
        <i class="fa-solid fa-arrow-right"></i>
      </RouterLink>
    </div>

    <div class="productsGrid">
      <RouterLink
        v-for="(fragrance, index) in fragrances"
        :key="fragrance.id"
        :to="`/fragrances/${fragrance.id}`"
        class="fragranceCard"
        :class="{ 'visible': showFragrances, [fragrance.gender]: true }"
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
      </RouterLink>
    </div>
  </section>
</template>

<style src="../assets/css/components/NuevoRebajas.css"></style>
