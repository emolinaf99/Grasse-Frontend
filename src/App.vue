<script setup>
  import {reactive, ref, onMounted} from 'vue'
  import { RouterLink, RouterView, useRoute} from 'vue-router'
  import HeaderPartial from './components/Header.vue'
  import FooterPartial from './components/Footer.vue'
  import WelcomeModal from './components/WelcomeModal.vue'
  import { useUserStore } from '@/js/stores/userLogged.js'
  import { isRouteLoading } from '@/router/index.js'
  import { useHeaderMotion } from '@/js/motion/useHeaderMotion.js'
  import { gsap, reducedMotion, EASE } from '@/js/motion/gsap.js'
  import { watch, nextTick } from 'vue'

  const route = useRoute()
  const userStore = useUserStore()

  useHeaderMotion()

  // Entrada suave del contenido en cada cambio de ruta (solo opacidad: no
  // rompe elementos fixed dentro de <main>)
  watch(() => route.path, async () => {
    if (reducedMotion()) return
    await nextTick()
    gsap.fromTo('main', { opacity: 0 }, { opacity: 1, duration: 0.9, ease: EASE.soft, clearProps: 'opacity' })
  })

  // Cargar usuario al iniciar la aplicación
  onMounted(() => {
    userStore.loadUserFromStorage()
  })

</script>

<template>
    <!-- Barra de progreso de navegación -->
    <Transition name="progress">
      <div v-if="isRouteLoading" class="progress-bar-container">
        <div class="progress-bar"></div>
      </div>
    </Transition>

    <header>
      <HeaderPartial

      />
    </header>

    <main>
      <RouterView />
    </main>


    <footer >
      <FooterPartial

      />
    </footer>

    <!-- Modal de bienvenida -->
    <WelcomeModal />
</template>

<style scoped>
/* Barra de progreso de navegación estilo NProgress */
.progress-bar-container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 3px;
  z-index: 999999;
  overflow: hidden;
}

.progress-bar {
  height: 100%;
  width: 100%;
  background: linear-gradient(90deg, #2C2C2C 0%, #A58A79 50%, #2C2C2C 100%);
  background-size: 200% 100%;
  animation: progressAnimation 1.2s ease-in-out infinite;
  transform-origin: left;
}

@keyframes progressAnimation {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

/* Transiciones de entrada/salida */
.progress-enter-active {
  transition: opacity 0.1s ease;
}

.progress-leave-active {
  transition: opacity 0.3s ease;
}

.progress-enter-from,
.progress-leave-to {
  opacity: 0;
}
</style>
