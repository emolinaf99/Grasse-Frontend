<template>
  <router-link :to="`/fragrances/${fragrance.id}`" class="fragrance-card">
    <div class="fragrance-card__image-container">
      <img
        v-if="mainImage"
        :src="mainImage"
        :alt="fragrance.name"
        class="fragrance-card__image"
        loading="lazy"
      />
      <div v-else class="fragrance-card__image-placeholder">
        <span>{{ fragrance.name.charAt(0) }}</span>
      </div>

      <div v-if="hasDiscount" class="fragrance-card__badge fragrance-card__badge--discount">
        -{{ fragrance.discount_percentage || getMaxDiscount() }}%
      </div>

      <div v-if="fragrance.is_featured" class="fragrance-card__badge fragrance-card__badge--featured">
        Destacado
      </div>
    </div>

    <div class="fragrance-card__content">
      <p v-if="fragrance.house" class="fragrance-card__house">
        {{ fragrance.house.name }}
      </p>

      <h3 class="fragrance-card__name">{{ fragrance.name }}</h3>

      <div class="fragrance-card__info">
        <span v-if="fragrance.gender" class="fragrance-card__gender">
          {{ formatGender(fragrance.gender) }}
        </span>
        <span v-if="fragrance.concentration" class="fragrance-card__concentration">
          {{ fragrance.concentration }}
        </span>
      </div>

      <div v-if="showPrice" class="fragrance-card__price">
        <template v-if="minPrice">
          <span v-if="hasDiscount" class="fragrance-card__price--original">
            {{ formatPrice(minPrice) }}
          </span>
          <span class="fragrance-card__price--final">
            {{ formatPrice(finalPrice) }}
          </span>
        </template>
        <span v-else class="fragrance-card__price--text">
          Ver precios
        </span>
      </div>
    </div>
  </router-link>
</template>

<script setup>
import { computed } from 'vue';
import { useFragrances } from '@/js/composables/useFragrances.js';

const props = defineProps({
  fragrance: {
    type: Object,
    required: true
  },
  showPrice: {
    type: Boolean,
    default: true
  }
});

const { getMainImage } = useFragrances();

const mainImage = computed(() => {
  return getMainImage(props.fragrance);
});

const minPrice = computed(() => {
  if (!props.fragrance.variants || props.fragrance.variants.length === 0) return null;
  return Math.min(...props.fragrance.variants.map(v => parseFloat(v.price)));
});

const finalPrice = computed(() => {
  if (!props.fragrance.variants || props.fragrance.variants.length === 0) return null;
  return Math.min(...props.fragrance.variants.map(v => parseFloat(v.final_price || v.price)));
});

const hasDiscount = computed(() => {
  if (!props.fragrance.variants) return false;
  return props.fragrance.variants.some(v => v.discount_percentage > 0);
});

const getMaxDiscount = () => {
  if (!props.fragrance.variants) return 0;
  return Math.max(...props.fragrance.variants.map(v => v.discount_percentage || 0));
};

const formatPrice = (price) => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0
  }).format(price);
};

const formatGender = (gender) => {
  const genders = {
    'masculino': 'Masculino',
    'femenino': 'Femenino',
    'unisex': 'Unisex'
  };
  return genders[gender] || gender;
};
</script>

<style scoped>
.fragrance-card {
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

.fragrance-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.fragrance-card__image-container {
  position: relative;
  width: 100%;
  aspect-ratio: 3 / 4;
  background: #f5f5f5;
  overflow: hidden;
}

.fragrance-card__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.fragrance-card:hover .fragrance-card__image {
  transform: scale(1.05);
}

.fragrance-card__image-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
  color: white;
  font-size: 3rem;
  font-weight: bold;
}

.fragrance-card__badge {
  position: absolute;
  top: 12px;
  padding: 6px 12px;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.fragrance-card__badge--discount {
  right: 12px;
  background: #ef4444;
  color: white;
}

.fragrance-card__badge--featured {
  left: 12px;
  background: #10b981;
  color: white;
}

.fragrance-card__content {
  padding: 1.25rem;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.fragrance-card__house {
  font-size: 0.75rem;
  color: #6366f1;
  text-transform: uppercase;
  letter-spacing: 1px;
  font-weight: 600;
  margin: 0 0 0.5rem 0;
}

.fragrance-card__name {
  font-size: 1.125rem;
  font-weight: 600;
  margin: 0 0 0.75rem 0;
  color: #1a1a1a;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.fragrance-card__info {
  display: flex;
  gap: 0.75rem;
  margin-bottom: 1rem;
  flex-wrap: wrap;
}

.fragrance-card__gender,
.fragrance-card__concentration {
  font-size: 0.75rem;
  color: #666;
  padding: 4px 8px;
  background: #f5f5f5;
  border-radius: 4px;
}

.fragrance-card__price {
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.fragrance-card__price--original {
  font-size: 0.875rem;
  color: #999;
  text-decoration: line-through;
}

.fragrance-card__price--final {
  font-size: 1.25rem;
  font-weight: 700;
  color: #1a1a1a;
}

.fragrance-card__price--text {
  font-size: 1rem;
  color: #6366f1;
  font-weight: 600;
}

@media (max-width: 768px) {
  .fragrance-card__content {
    padding: 1rem;
  }

  .fragrance-card__name {
    font-size: 1rem;
  }

  .fragrance-card__price--final {
    font-size: 1.125rem;
  }
}
</style>
