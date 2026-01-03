<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useFragrances } from '@/js/composables/useFragrances.js';
import { useHouses } from '@/js/composables/useHouses.js';

const { loading: loadingFragrances, error, getAllFragrances } = useFragrances();
const { getAllHouses } = useHouses();

const fragrances = ref([]);
const houses = ref([]);
const loadingHouses = ref(true);
const showFragrances = ref(false);

// Filtros
const searchQuery = ref('');
const selectedHouse = ref('');
const selectedGender = ref('');
const sortBy = ref('name'); // name, house, newest

// Cargar casas para el filtro
const loadHouses = async () => {
  const result = await getAllHouses({ featured: false });
  if (result) {
    houses.value = result;
  }
  loadingHouses.value = false;
};

// Cargar fragancias
const loadFragrances = async () => {
  const filters = {
    is_active: true
  };

  if (selectedHouse.value) {
    filters.house_id = selectedHouse.value;
  }

  if (selectedGender.value) {
    filters.gender = selectedGender.value;
  }

  const result = await getAllFragrances(filters);
  if (result) {
    fragrances.value = result;
    // Trigger animation after fragrances load
    setTimeout(() => {
      showFragrances.value = true;
    }, 100);
  }
};

// Fragancias filtradas y ordenadas
const filteredFragrances = computed(() => {
  let result = [...fragrances.value];

  // Filtro de búsqueda por nombre
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase();
    result = result.filter(f =>
      f.name.toLowerCase().includes(query) ||
      f.house?.name.toLowerCase().includes(query)
    );
  }

  // Ordenamiento
  result.sort((a, b) => {
    switch (sortBy.value) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'house':
        return (a.house?.name || '').localeCompare(b.house?.name || '');
      case 'newest':
        return new Date(b.created_at) - new Date(a.created_at);
      default:
        return 0;
    }
  });

  return result;
});

// Limpiar filtros
const clearFilters = () => {
  searchQuery.value = '';
  selectedHouse.value = '';
  selectedGender.value = '';
  sortBy.value = 'name';
};

// Watchers para recargar cuando cambian los filtros
watch([selectedHouse, selectedGender], () => {
  showFragrances.value = false;
  loadFragrances();
});

onMounted(() => {
  loadHouses();
  loadFragrances();
});
</script>

<template>
  <div class="catalogSection">
    <!-- Header -->
    <div class="catalogHeader">
      <h1 class="catalogTitle">CATÁLOGO DE FRAGANCIAS</h1>
      <p class="catalogSubtitle">
        Explora nuestra colección completa de fragancias inspiradas en las mejores marcas del mundo
      </p>
    </div>

    <!-- Filters -->
    <div class="catalogFilters">
      <div class="filtersRow">
        <!-- Search -->
        <div class="filterGroup filterSearch">
          <label for="search">
            <i class="fa-solid fa-search"></i>
            Buscar
          </label>
          <input
            id="search"
            v-model="searchQuery"
            type="text"
            placeholder="Buscar por nombre o casa..."
            class="filterInput"
          />
        </div>

        <!-- House Filter -->
        <div class="filterGroup">
          <label for="house">
            <i class="fa-solid fa-building"></i>
            Casa
          </label>
          <select id="house" v-model="selectedHouse" class="filterSelect">
            <option value="">Todas las casas</option>
            <option v-for="house in houses" :key="house.id" :value="house.id">
              {{ house.name }}
            </option>
          </select>
        </div>

        <!-- Gender Filter -->
        <div class="filterGroup">
          <label for="gender">
            <i class="fa-solid fa-venus-mars"></i>
            Género
          </label>
          <select id="gender" v-model="selectedGender" class="filterSelect">
            <option value="">Todos</option>
            <option value="masculino">Masculino</option>
            <option value="femenino">Femenino</option>
            <option value="unisex">Unisex</option>
          </select>
        </div>

        <!-- Sort -->
        <div class="filterGroup">
          <label for="sort">
            <i class="fa-solid fa-sort"></i>
            Ordenar
          </label>
          <select id="sort" v-model="sortBy" class="filterSelect">
            <option value="name">A-Z</option>
            <option value="house">Por Casa</option>
            <option value="newest">Más Recientes</option>
          </select>
        </div>

        <!-- Clear Filters -->
        <button @click="clearFilters" class="btnClear">
          <i class="fa-solid fa-times"></i>
          Limpiar
        </button>
      </div>

      <!-- Results count -->
      <div class="resultsCount">
        <span v-if="!loadingFragrances">
          {{ filteredFragrances.length }} {{ filteredFragrances.length === 1 ? 'fragancia encontrada' : 'fragancias encontradas' }}
        </span>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loadingFragrances" class="catalogLoading">
      <div class="spinner"></div>
      <p>Cargando fragancias...</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="catalogError">
      <i class="fa-solid fa-exclamation-triangle"></i>
      <p>{{ error }}</p>
      <button @click="loadFragrances" class="btnRetry">Reintentar</button>
    </div>

    <!-- Empty -->
    <div v-else-if="filteredFragrances.length === 0" class="catalogEmpty">
      <i class="fa-solid fa-spray-can-sparkles"></i>
      <p>No se encontraron fragancias con los filtros seleccionados</p>
      <button @click="clearFilters" class="btnClear">Limpiar filtros</button>
    </div>

    <!-- Grid -->
    <div v-else class="catalogGrid">
      <RouterLink
        v-for="(fragrance, index) in filteredFragrances"
        :key="fragrance.id"
        :to="`/fragrances/${fragrance.id}`"
        class="fragranceCard"
        :class="{ 'visible': showFragrances, [fragrance.gender]: true }"
        :style="{ transitionDelay: `${index * 0.03}s` }"
      >
        <div class="fragranceInfo">
          <h3 class="fragranceName">{{ fragrance.name }}</h3>
          <p class="fragranceHouse">{{ fragrance.house?.name }}</p>
          <div class="fragranceDetails">
            <span class="fragranceGender">
              <i class="fa-solid" :class="{
                'fa-mars': fragrance.gender === 'masculino',
                'fa-venus': fragrance.gender === 'femenino',
                'fa-venus-mars': fragrance.gender === 'unisex'
              }"></i>
              {{ fragrance.gender.charAt(0).toUpperCase() + fragrance.gender.slice(1) }}
            </span>
          </div>
        </div>
      </RouterLink>
    </div>
  </div>
</template>

<style src="../assets/css/views/FragrancesCatalog.css"></style>
