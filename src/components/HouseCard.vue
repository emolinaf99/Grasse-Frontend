<template>
  <router-link :to="`/houses/${house.id}`" class="house-card">
    <div class="house-card__image-container">
      <img
        v-if="house.logo"
        :src="`/uploads/houses/${house.logo}`"
        :alt="house.name"
        class="house-card__logo"
      />
      <div v-else class="house-card__logo-placeholder">
        {{ house.name.charAt(0) }}
      </div>
    </div>
    <div class="house-card__content">
      <h3 class="house-card__name">{{ house.name }}</h3>
      <p v-if="house.country" class="house-card__country">
        {{ house.country }}
      </p>
      <p v-if="house.description" class="house-card__description">
        {{ truncateDescription(house.description) }}
      </p>
      <div v-if="showFragranceCount && house.fragrances" class="house-card__count">
        {{ house.fragrances.length }} {{ house.fragrances.length === 1 ? 'fragancia' : 'fragancias' }}
      </div>
    </div>
  </router-link>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  house: {
    type: Object,
    required: true
  },
  showFragranceCount: {
    type: Boolean,
    default: false
  }
});

const truncateDescription = (text) => {
  if (!text) return '';
  return text.length > 100 ? text.substring(0, 100) + '...' : text;
};
</script>

<style scoped>
.house-card {
  display: flex;
  flex-direction: column;
  background: white;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  text-decoration: none;
  color: inherit;
  height: 100%;
}

.house-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.house-card__image-container {
  width: 100%;
  aspect-ratio: 16 / 9;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f5f5f5 0%, #e0e0e0 100%);
  padding: 2rem;
}

.house-card__logo {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.house-card__logo-placeholder {
  width: 80px;
  height: 80px;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2rem;
  font-weight: bold;
  color: white;
}

.house-card__content {
  padding: 1.5rem;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.house-card__name {
  font-size: 1.25rem;
  font-weight: 600;
  margin: 0 0 0.5rem 0;
  color: #1a1a1a;
}

.house-card__country {
  font-size: 0.875rem;
  color: #666;
  margin: 0 0 0.75rem 0;
  font-style: italic;
}

.house-card__description {
  font-size: 0.875rem;
  color: #555;
  line-height: 1.5;
  margin: 0 0 1rem 0;
  flex: 1;
}

.house-card__count {
  font-size: 0.875rem;
  color: #6366f1;
  font-weight: 500;
  margin-top: auto;
}

@media (max-width: 768px) {
  .house-card__image-container {
    padding: 1.5rem;
  }

  .house-card__content {
    padding: 1rem;
  }

  .house-card__name {
    font-size: 1.125rem;
  }
}
</style>
