<template>
  <div class="houses-list">
    <div class="houses-list__header">
      <h1 class="houses-list__title">Casas de Perfumes</h1>
      <p class="houses-list__subtitle">
        Explora las mejores marcas de fragancias del mundo
      </p>
    </div>

    <div v-if="loading" class="houses-list__loading">
      <div class="spinner"></div>
      <p>Cargando casas de perfumes...</p>
    </div>

    <div v-else-if="error" class="houses-list__error">
      <p>{{ error }}</p>
      <button @click="loadHouses" class="btn-retry">Reintentar</button>
    </div>

    <div v-else-if="houses.length === 0" class="houses-list__empty">
      <p>No hay casas de perfumes disponibles en este momento.</p>
    </div>

    <div v-else class="houses-list__grid">
      <HouseCard
        v-for="house in houses"
        :key="house.id"
        :house="house"
        :show-fragrance-count="true"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useHouses } from '@/js/composables/useHouses.js';
import HouseCard from '@/components/HouseCard.vue';

const { loading, error, getAllHouses } = useHouses();
const houses = ref([]);

const loadHouses = async () => {
  const result = await getAllHouses({ featured: false });
  if (result) {
    houses.value = result;
  }
};

onMounted(() => {
  loadHouses();
});
</script>

<style scoped>
.houses-list {
  max-width: 1400px;
  margin: 0 auto;
  padding: 3rem 2rem;
  margin-top: 6rem;
}

.houses-list__header {
  text-align: center;
  margin-bottom: 3rem;
}

.houses-list__title {
  font-size: 2.5rem;
  font-weight: 700;
  color: #1a1a1a;
  margin: 0 0 1rem 0;
}

.houses-list__subtitle {
  font-size: 1.125rem;
  color: #666;
  margin: 0;
}

.houses-list__loading,
.houses-list__error,
.houses-list__empty {
  text-align: center;
  padding: 3rem 1rem;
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

.houses-list__error p {
  color: #ef4444;
  margin-bottom: 1rem;
}

.btn-retry {
  background: #6366f1;
  color: white;
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 6px;
  font-size: 1rem;
  cursor: pointer;
  transition: background 0.3s ease;
}

.btn-retry:hover {
  background: #4f46e5;
}

.houses-list__empty p {
  color: #666;
  font-size: 1.125rem;
}

.houses-list__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 2rem;
}

@media (max-width: 768px) {
  .houses-list {
    padding: 2rem 1rem;
  }

  .houses-list__title {
    font-size: 2rem;
  }

  .houses-list__subtitle {
    font-size: 1rem;
  }

  .houses-list__grid {
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: 1.5rem;
  }
}

@media (max-width: 480px) {
  .houses-list__grid {
    grid-template-columns: 1fr;
  }
}
</style>
