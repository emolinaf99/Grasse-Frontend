<template>
  <section class="featured-houses" v-if="shouldShowSection">
    <div class="featured-houses__container">
      <h2 class="featured-houses__title">NUESTRAS MARCAS</h2>
      <p class="featured-houses__subtitle">Explora las mejores casas de perfumes</p>

      <div class="featured-houses__grid">
        <RouterLink
          v-for="house in displayedHouses"
          :key="house.id"
          :to="`/houses/${house.id}`"
          class="house-item"
        >
          <div class="house-item__image-container">
            <img
              v-if="house.logo"
              :src="`/uploads/houses/${house.logo}`"
              :alt="house.name"
              class="house-item__logo"
            />
            <div v-else class="house-item__logo-placeholder">
              {{ house.name.charAt(0) }}
            </div>
          </div>
          <div class="house-item__content">
            <h3 class="house-item__name">{{ house.name }}</h3>
            <p v-if="house.country" class="house-item__country">
              <i class="fa-solid fa-location-dot"></i> {{ house.country }}
            </p>
          </div>
        </RouterLink>
      </div>

      <div class="featured-houses__cta" v-if="houses.length > displayLimit">
        <RouterLink to="/houses" class="btn-view-all">
          VER TODAS LAS MARCAS
          <i class="fa-solid fa-arrow-right"></i>
        </RouterLink>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useHouses } from '@/js/composables/useHouses.js';

const { loading, error, getAllHouses } = useHouses();
const houses = ref([]);
const displayLimit = 6;

const displayedHouses = computed(() => {
  return houses.value.slice(0, displayLimit);
});

const shouldShowSection = computed(() => {
  return !loading.value && !error.value && houses.value.length > 0;
});

const loadHouses = async () => {
  const result = await getAllHouses({ featured: true });
  if (result && result.length > 0) {
    houses.value = result;
  } else {
    // Si no hay casas destacadas, mostrar todas
    const allHouses = await getAllHouses();
    if (allHouses) {
      houses.value = allHouses;
    }
  }
};

onMounted(() => {
  loadHouses();
});
</script>

<style scoped>
.featured-houses {
  width: 100%;
  padding: 4rem 2rem;
  background: linear-gradient(180deg, #ffffff 0%, #f9fafb 100%);
}

.featured-houses__container {
  max-width: 1400px;
  margin: 0 auto;
}

.featured-houses__title {
  text-align: center;
  font-size: 2.5rem;
  font-weight: 700;
  color: #1a1a1a;
  margin: 0 0 0.5rem 0;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.featured-houses__subtitle {
  text-align: center;
  font-size: 1.125rem;
  color: #666;
  margin: 0 0 3rem 0;
}

.featured-houses__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 2rem;
  margin-bottom: 3rem;
}

.house-item {
  display: flex;
  flex-direction: column;
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  text-decoration: none;
  color: inherit;
}

.house-item:hover {
  transform: translateY(-8px);
  box-shadow: 0 12px 24px rgba(0, 0, 0, 0.15);
}

.house-item__image-container {
  width: 100%;
  aspect-ratio: 16 / 9;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f5f5f5 0%, #e0e0e0 100%);
  padding: 2rem;
}

.house-item__logo {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.house-item__logo-placeholder {
  width: 100px;
  height: 100px;
  background: linear-gradient(135deg, #f06baa 0%, #e85a9b 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 3rem;
  font-weight: bold;
  color: white;
}

.house-item__content {
  padding: 1.5rem;
  text-align: center;
}

.house-item__name {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0 0 0.5rem 0;
}

.house-item__country {
  font-size: 0.875rem;
  color: #666;
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.house-item__country i {
  color: #f06baa;
}

.featured-houses__cta {
  text-align: center;
}

.btn-view-all {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem 2rem;
  background: linear-gradient(135deg, #f06baa 0%, #e85a9b 100%);
  color: white;
  text-decoration: none;
  border-radius: 10px;
  font-weight: 600;
  font-size: 1rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 4px 12px rgba(240, 107, 170, 0.3);
}

.btn-view-all:hover {
  background: linear-gradient(135deg, #e85a9b 0%, #d0487d 100%);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(240, 107, 170, 0.4);
}

.btn-view-all i {
  transition: transform 0.3s ease;
}

.btn-view-all:hover i {
  transform: translateX(4px);
}

@media (max-width: 768px) {
  .featured-houses {
    padding: 3rem 1rem;
  }

  .featured-houses__title {
    font-size: 2rem;
  }

  .featured-houses__subtitle {
    font-size: 1rem;
  }

  .featured-houses__grid {
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: 1.5rem;
    margin-bottom: 2rem;
  }

  .house-item__name {
    font-size: 1.125rem;
  }
}

@media (max-width: 480px) {
  .featured-houses__grid {
    grid-template-columns: 1fr;
  }
}
</style>
