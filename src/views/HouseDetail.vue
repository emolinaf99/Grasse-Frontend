<template>
  <div class="house-detail">
    <div v-if="loading" class="house-detail__loading">
      <div class="spinner"></div>
      <p>Cargando...</p>
    </div>

    <div v-else-if="error" class="house-detail__error">
      <p>{{ error }}</p>
      <router-link to="/houses" class="btn-back">Volver a casas</router-link>
    </div>

    <div v-else-if="house" class="house-detail__container">
      <!-- Header de la casa -->
      <div class="house-detail__header">
        <div class="house-detail__logo-container">
          <img
            v-if="house.logo"
            :src="`/uploads/houses/${house.logo}`"
            :alt="house.name"
            class="house-detail__logo"
          />
          <div v-else class="house-detail__logo-placeholder">
            {{ house.name.charAt(0) }}
          </div>
        </div>

        <div class="house-detail__info">
          <h1 class="house-detail__name">{{ house.name }}</h1>
          <p v-if="house.country" class="house-detail__country">
            <span class="icon">📍</span> {{ house.country }}
          </p>
          <p v-if="house.description" class="house-detail__description">
            {{ house.description }}
          </p>
        </div>
      </div>

      <!-- Filtros -->
      <div class="house-detail__filters">
        <h2 class="house-detail__section-title">Nuestras Fragancias</h2>

        <div class="filters">
          <div class="filter-group">
            <label for="gender-filter">Género:</label>
            <select id="gender-filter" v-model="selectedGender" class="filter-select">
              <option value="">Todos</option>
              <option value="masculino">Masculino</option>
              <option value="femenino">Femenino</option>
              <option value="unisex">Unisex</option>
            </select>
          </div>

          <div class="filter-group">
            <label for="category-filter">Categoría:</label>
            <select id="category-filter" v-model="selectedCategory" class="filter-select">
              <option value="">Todas</option>
              <option v-for="cat in availableCategories" :key="cat.id" :value="cat.id">
                {{ cat.name }}
              </option>
            </select>
          </div>
        </div>
      </div>

      <!-- Grid de fragancias -->
      <div v-if="loadingFragrances" class="house-detail__loading-fragrances">
        <div class="spinner"></div>
        <p>Cargando fragancias...</p>
      </div>

      <div v-else-if="filteredFragrances.length === 0" class="house-detail__no-fragrances">
        <p>No hay fragancias disponibles con los filtros seleccionados.</p>
      </div>

      <div v-else class="house-detail__fragrances-grid">
        <FragranceCard
          v-for="fragrance in filteredFragrances"
          :key="fragrance.id"
          :fragrance="fragrance"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useHouses } from '@/js/composables/useHouses.js';
import FragranceCard from '@/components/FragranceCard.vue';

const route = useRoute();
const { loading, error, getHouseById, getFragrancesByHouse } = useHouses();

const house = ref(null);
const fragrances = ref([]);
const loadingFragrances = ref(false);
const selectedGender = ref('');
const selectedCategory = ref('');
const availableCategories = ref([]);

const filteredFragrances = computed(() => {
  return fragrances.value;
});

const loadHouseData = async () => {
  const houseId = route.params.id;

  // Cargar información de la casa
  const houseData = await getHouseById(houseId);
  if (houseData) {
    house.value = houseData;
  }

  // Cargar fragancias
  await loadFragrances();
};

const loadFragrances = async () => {
  loadingFragrances.value = true;
  const houseId = route.params.id;

  const filters = {};
  if (selectedGender.value) filters.gender = selectedGender.value;
  if (selectedCategory.value) filters.category = selectedCategory.value;

  const result = await getFragrancesByHouse(houseId, filters);
  if (result) {
    fragrances.value = result;

    // Extraer categorías únicas
    const categoriesSet = new Set();
    result.forEach(fragrance => {
      if (fragrance.variants) {
        fragrance.variants.forEach(variant => {
          if (variant.category) {
            categoriesSet.add(JSON.stringify({
              id: variant.category.id,
              name: variant.category.name
            }));
          }
        });
      }
    });

    availableCategories.value = Array.from(categoriesSet).map(cat => JSON.parse(cat));
  }

  loadingFragrances.value = false;
};

// Recargar fragancias cuando cambien los filtros
watch([selectedGender, selectedCategory], () => {
  loadFragrances();
});

onMounted(() => {
  loadHouseData();
});
</script>

<style scoped>
.house-detail {
  min-height: 100vh;
  background: #f9fafb;
}

.house-detail__loading,
.house-detail__error,
.house-detail__loading-fragrances {
  text-align: center;
  padding: 4rem 2rem;
}

.spinner {
  width: 50px;
  height: 50px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #6366f1;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.house-detail__container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 3rem 2rem;
}

.house-detail__header {
  background: white;
  border-radius: 12px;
  padding: 3rem;
  margin-bottom: 3rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  gap: 3rem;
  align-items: center;
}

.house-detail__logo-container {
  flex-shrink: 0;
}

.house-detail__logo {
  width: 200px;
  height: 200px;
  object-fit: contain;
}

.house-detail__logo-placeholder {
  width: 200px;
  height: 200px;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 4rem;
  font-weight: bold;
  color: white;
}

.house-detail__info {
  flex: 1;
}

.house-detail__name {
  font-size: 3rem;
  font-weight: 700;
  color: #1a1a1a;
  margin: 0 0 1rem 0;
}

.house-detail__country {
  font-size: 1.125rem;
  color: #666;
  margin: 0 0 1.5rem 0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.house-detail__description {
  font-size: 1.125rem;
  color: #555;
  line-height: 1.7;
  margin: 0;
}

.house-detail__filters {
  background: white;
  border-radius: 12px;
  padding: 2rem;
  margin-bottom: 2rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.house-detail__section-title {
  font-size: 1.75rem;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0 0 1.5rem 0;
}

.filters {
  display: flex;
  gap: 1.5rem;
  flex-wrap: wrap;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.filter-group label {
  font-size: 0.875rem;
  font-weight: 600;
  color: #555;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.filter-select {
  padding: 0.75rem 1rem;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  font-size: 1rem;
  background: white;
  cursor: pointer;
  transition: border-color 0.3s ease;
  min-width: 200px;
}

.filter-select:focus {
  outline: none;
  border-color: #6366f1;
}

.house-detail__no-fragrances {
  text-align: center;
  padding: 4rem 2rem;
  color: #666;
}

.house-detail__fragrances-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 2rem;
}

.btn-back {
  display: inline-block;
  background: #6366f1;
  color: white;
  text-decoration: none;
  padding: 0.75rem 1.5rem;
  border-radius: 6px;
  font-size: 1rem;
  transition: background 0.3s ease;
}

.btn-back:hover {
  background: #4f46e5;
}

@media (max-width: 768px) {
  .house-detail__container {
    padding: 2rem 1rem;
  }

  .house-detail__header {
    flex-direction: column;
    text-align: center;
    padding: 2rem;
    gap: 2rem;
  }

  .house-detail__logo,
  .house-detail__logo-placeholder {
    width: 150px;
    height: 150px;
  }

  .house-detail__name {
    font-size: 2rem;
  }

  .house-detail__filters {
    padding: 1.5rem;
  }

  .filters {
    flex-direction: column;
  }

  .filter-select {
    width: 100%;
  }

  .house-detail__fragrances-grid {
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: 1.5rem;
  }
}

@media (max-width: 480px) {
  .house-detail__fragrances-grid {
    grid-template-columns: 1fr;
  }
}
</style>
