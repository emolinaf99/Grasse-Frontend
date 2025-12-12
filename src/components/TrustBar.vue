<script setup>
import { ref, onMounted } from 'vue';

// Animation: fade-in con stagger
const items = ref([
  {
    icon: 'fa-truck-fast',
    title: 'ENVÍOS A TODA COLOMBIA',
    description: 'Llegamos a todas las ciudades del país'
  },
  {
    icon: 'fa-shield-halved',
    title: 'PAGO 100% SEGURO',
    description: 'Transacciones protegidas y encriptadas'
  },
  {
    icon: 'fa-check-circle',
    title: 'CALIDAD GARANTIZADA',
    description: 'Productos de alta calidad inspirados en fragancias de lujo'
  },
  {
    icon: 'fa-flask',
    title: 'ELABORACIÓN BAJO PEDIDO',
    description: 'Cada producto se elabora al momento para ti'
  }
]);

const showItems = ref(false);

onMounted(() => {
  // Trigger animation after mount
  setTimeout(() => {
    showItems.value = true;
  }, 100);
});
</script>

<template>
  <section class="trustBar">
    <div class="trustBarContainer">
      <div
        v-for="(item, index) in items"
        :key="index"
        class="trustItem"
        :class="{ 'visible': showItems }"
        :style="{ transitionDelay: `${index * 0.08}s` }"
      >
        <div class="trustIcon">
          <i class="fa-solid" :class="item.icon"></i>
        </div>
        <div class="trustContent">
          <h3 class="trustTitle">{{ item.title }}</h3>
          <p class="trustDescription">{{ item.description }}</p>
        </div>
      </div>
    </div>
  </section>
</template>

<style src="../assets/css/components/TrustBar.css"></style>
