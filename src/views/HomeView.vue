<script setup>
  import Banner from '../components/Banner.vue'
  import TrustBar from '../components/TrustBar.vue'
  import CategoriesView from '../components/CategoriesView.vue'
  import QuienesSomosReview from '../components/QuienesSomosReview.vue'
  import Nuevo from '../components/Nuevo.vue'
  import Rebajas from '../components/Rebajas.vue'
  import Instagram from '../components/Instagram.vue'
  import InfoAdicional from '../components/InfoAdicional.vue'
  import Newsletter from '../components/Newsletter.vue'
</script>

<template>
  <Banner />
  <div class="trustCategoriesWrapper">
    <TrustBar />
    <CategoriesView />
  </div>
  <QuienesSomosReview />
  <Nuevo />
  <Rebajas />
  <Instagram />
  <InfoAdicional />
  <Newsletter />
</template>

<style>
/* =============================================
   TRUST + CATEGORIES WRAPPER
   Fondo compartido con imagen y transparencia elegante
   ============================================= */

.trustCategoriesWrapper {
  position: relative;
  background-image: url('/img/Fondo.jpg');
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  background-attachment: fixed;
}

/* Overlay elegante para suavizar el fondo */
.trustCategoriesWrapper::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.88) 0%,
    rgba(255, 255, 255, 0.82) 50%,
    rgba(255, 255, 255, 0.88) 100%
  );
  pointer-events: none;
  z-index: 0;
}

/* Asegurar que los componentes hijos estén por encima del overlay */
.trustCategoriesWrapper > * {
  position: relative;
  z-index: 1;
}

/* Tablet */
@media (min-width: 768px) {
  .trustCategoriesWrapper::before {
    background: linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.85) 0%,
      rgba(255, 255, 255, 0.78) 50%,
      rgba(255, 255, 255, 0.85) 100%
    );
  }
}

/* Desktop */
@media (min-width: 1280px) {
  .trustCategoriesWrapper::before {
    background: linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.82) 0%,
      rgba(255, 255, 255, 0.75) 50%,
      rgba(255, 255, 255, 0.82) 100%
    );
  }
}
</style>


