<script setup>
import { computed } from 'vue';
import FragranceMedia from '@/components/FragranceMedia.vue';
import { fragranceImageUrl, fragranceImageAlt, genderLabel, genderLetter } from '@/js/utils/fragranceImage.js';

// Tarjeta de fragancia: foto del perfume original, "Inspirada en", casa y nombre.
// Sirve para el catálogo (fragrance.house.name) y para el inicio (fragrance.house_name + total_vendido).
const props = defineProps({
  fragrance: { type: Object, required: true },
  // Unidades vendidas: si es mayor que 0 se muestra la insignia "N vendidos"
  sales: { type: Number, default: 0 }
});

const houseName = computed(() => props.fragrance.house?.name || props.fragrance.house_name || '');
const imageUrl = computed(() => fragranceImageUrl(props.fragrance));
const imageAlt = computed(() => fragranceImageAlt(props.fragrance.name, houseName.value));
const salesText = computed(() => (props.sales > 0 ? `${props.sales} ${props.sales === 1 ? 'vendido' : 'vendidos'}` : ''));
</script>

<template>
  <article class="fragranceTile">
    <div class="fragranceTile__media">
      <FragranceMedia :src="imageUrl" :alt="imageAlt" />
      <span
        class="fragranceTile__gender"
        :class="`fragranceTile__gender--${fragrance.gender}`"
        role="img"
        :aria-label="genderLabel(fragrance.gender)"
      >{{ genderLetter(fragrance.gender) }}</span>
      <span v-if="salesText" class="fragranceTile__sales">{{ salesText }}</span>
    </div>

    <div class="fragranceTile__info">
      <p class="fragranceTile__eyebrow">Inspirada en</p>
      <p v-if="houseName" class="fragranceTile__house">{{ houseName }}</p>
      <h3 class="fragranceTile__name">{{ fragrance.name }}</h3>
    </div>
  </article>
</template>

<style src="../assets/css/components/FragranceTile.css"></style>
