<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '../js/stores/userLogged.js'

const router = useRouter()
const userStore = useUserStore()
const isLoggedIn = computed(() => userStore.isLoggedIn)

const showModal = ref(false)

const closeModal = () => {
  showModal.value = false
  // Guardar en sessionStorage que el usuario ya vio el modal (se borra al cerrar navegador)
  sessionStorage.setItem('welcomeModalSeen', 'true')
}

const goToRegister = () => {
  closeModal()
  router.push('/register')
}

// Cerrar el modal automáticamente si el usuario se loguea
watch(isLoggedIn, (newValue) => {
  if (newValue === true && showModal.value) {
    showModal.value = false
  }
})

onMounted(() => {
  // Solo mostrar el modal si:
  // 1. No está logueado
  // 2. No ha visto el modal en esta sesión (guardado en sessionStorage)
  // 3. No está en la página de login o register
  const hasSeenModal = sessionStorage.getItem('welcomeModalSeen')
  const currentPath = router.currentRoute.value.path
  const isAuthPage = currentPath === '/login' || currentPath === '/register'

  if (!isLoggedIn.value && !hasSeenModal && !isAuthPage) {
    // Mostrar el modal después de 3 segundos para no ser intrusivo
    setTimeout(() => {
      showModal.value = true
    }, 3000)
  }
})
</script>

<template>
  <Transition name="modal">
    <div v-if="showModal" class="modalOverlay" @click.self="closeModal">
      <div class="modalContainer">
        <button class="modalClose" @click="closeModal" aria-label="Cerrar">
          <i class="fa-solid fa-xmark"></i>
        </button>

        <div class="modalContent">
          <div class="modalIcon">
            <i class="fa-solid fa-gift"></i>
          </div>

          <h2 class="modalTitle">¡BIENVENIDO A GRASSE!</h2>

          <p class="modalText">
            Regístrate ahora y obtén un <strong>10% de descuento</strong> en tu primera compra.
          </p>

          <div class="modalBenefits">
            <div class="benefit">
              <i class="fa-solid fa-check-circle"></i>
              <span>Descuento exclusivo en tu primer pedido</span>
            </div>
            <div class="benefit">
              <i class="fa-solid fa-check-circle"></i>
              <span>Acceso a ofertas especiales</span>
            </div>
            <div class="benefit">
              <i class="fa-solid fa-check-circle"></i>
              <span>Seguimiento de tus pedidos</span>
            </div>
          </div>

          <button @click="goToRegister" class="modalButton">
            Registrarme Ahora
            <i class="fa-solid fa-arrow-right"></i>
          </button>

          <button @click="closeModal" class="modalSkip">
            Continuar sin registro
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style src="../assets/css/components/WelcomeModal.css"></style>
