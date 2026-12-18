<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useApi } from '@/js/composables/useFetch.js'
import { useUserStore } from '@/js/stores/userLogged.js'
import { useCart } from '@/js/composables/useCart.js'
import SkRegion from '@/components/skeleton/SkRegion.vue'
import SkBlock from '@/components/skeleton/SkBlock.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const { clearCart } = useCart()

const orderId = ref(null)
const orderNumber = ref(null)
const loading = ref(true)
const paymentDetails = ref(null)
const cartCleared = ref(false)

const isAuthenticated = computed(() => userStore.isLoggedIn)

onMounted(async () => {
  // Obtener order_id de la URL
  orderId.value = route.query.order_id

  if (!orderId.value) {
    console.error('No se proporcionó order_id')
    router.push('/')
    return
  }

  try {
    // Consultar el estado del pago
    const { data, error } = await useApi(`/api/payments/status/${orderId.value}`, 'GET')

    if (!error.value && data.value?.success) {
      paymentDetails.value = data.value.data
      orderNumber.value = data.value.data.orderNumber
    } else {
      console.error('Error obteniendo estado del pago:', error.value)
    }
  } catch (err) {
    console.error('Error:', err)
  } finally {
    loading.value = false

    // Limpiar el carrito ahora que el usuario llegó a la página de éxito
    // MercadoPago solo redirige aquí si el pago fue aprobado
    if (!cartCleared.value) {
      try {
        await clearCart()
        cartCleared.value = true
        console.log('🛒 [PAYMENT SUCCESS] Carrito limpiado después de pago exitoso')
      } catch (cartError) {
        console.error('Error limpiando carrito:', cartError)
        // No interrumpir el flujo si falla limpiar el carrito
      }
    }
  }
})

const goToOrders = () => {
  router.push('/orders')
}

const goToHome = () => {
  router.push('/')
}
</script>

<template>
  <section class="paymentResultSection">
    <div class="paymentResultContainer">
      <!-- Success -->
      <div class="resultContent">
        <!-- Header con icono -->
        <div class="resultHeader">
          <div class="iconCircle success">
            <i class="fas fa-check"></i>
          </div>
          <h1>Pago Exitoso</h1>
          <p class="subtitle">Tu compra se ha procesado correctamente</p>
        </div>

        <!-- Skeleton de los datos del pedido: solo estos llegan de la API, el resto del texto es fijo -->
        <SkRegion v-if="loading" class="orderDetails" label="Verificando tu pago">
          <div class="detailRow" aria-hidden="true">
            <span class="detailLabel">Número de orden</span>
            <span class="detailValue"><SkBlock inline w="min(7rem, 17vw)" h="0.8em" /></span>
          </div>
          <div class="detailRow" aria-hidden="true">
            <span class="detailLabel">Total</span>
            <span class="detailValue"><SkBlock inline w="5.5rem" h="0.8em" /></span>
          </div>
          <div class="detailRow" aria-hidden="true">
            <span class="detailLabel">Email</span>
            <span class="detailValue"><SkBlock inline w="min(12rem, 45vw)" h="0.8em" /></span>
          </div>
        </SkRegion>

        <!-- Detalles de la orden -->
        <div class="orderDetails" v-else-if="orderNumber">
          <div class="detailRow">
            <span class="detailLabel">Número de orden</span>
            <span class="detailValue">{{ orderNumber }}</span>
          </div>
          <div class="detailRow" v-if="paymentDetails?.total">
            <span class="detailLabel">Total</span>
            <span class="detailValue">${{ Number(paymentDetails.total).toLocaleString('es-CO') }}</span>
          </div>
          <div class="detailRow" v-if="paymentDetails?.customerEmail">
            <span class="detailLabel">Email</span>
            <span class="detailValue">{{ paymentDetails.customerEmail }}</span>
          </div>
        </div>

        <!-- Mensaje informativo -->
        <div class="infoMessage">
          <i class="fas fa-envelope"></i>
          <p>Recibirás un correo electrónico con los detalles de tu compra y el estado de tu pedido.</p>
        </div>

        <!-- Botones de acción -->
        <div class="actionButtons">
          <button v-if="isAuthenticated" @click="goToOrders" class="btnPrimary">
            Ver mis pedidos
          </button>
          <button @click="goToHome" :class="isAuthenticated ? 'btnSecondary' : 'btnPrimary'">
            Volver al inicio
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Design System - Paleta minimalista */
.paymentResultSection {
  --color-dark: #2C2C2C;
  --color-medium: #6B6B6B;
  --color-light: #9A9A9A;
  --color-border: #E8E8E8;
  --color-bg: #FAFAFA;
  --color-white: #FFFFFF;
  --color-accent: #A58A79;
  --color-success: #6B9B6B;

  margin-top: 6rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-family: 'Roboto', -apple-system, BlinkMacSystemFont, sans-serif;
  background-color: var(--color-bg);
  min-height: calc(100vh - 6rem);
  padding: 2rem 1rem;
}

.paymentResultContainer {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-width: 500px;
}

.resultContent {
  text-align: center;
  padding: 2.5rem 2rem;
  background: var(--color-white);
  border-radius: 4px;
  border: 1px solid var(--color-border);
  width: 100%;
}

.resultHeader {
  margin-bottom: 2rem;
}

.iconCircle {
  width: 80px;
  height: 80px;
  margin: 0 auto 1.5rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--color-success);
}

.iconCircle i {
  font-size: 2rem;
  color: var(--color-success);
}

.resultHeader h1 {
  font-size: 1.25rem;
  color: var(--color-dark);
  margin: 0 0 0.5rem 0;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.resultHeader .subtitle {
  font-size: 0.875rem;
  color: var(--color-medium);
  margin: 0;
}

.orderDetails {
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: 4px;
  padding: 1rem;
  margin-bottom: 1.5rem;
  text-align: left;
}

.detailRow {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--color-border);
}

.detailRow:last-child {
  border-bottom: none;
}

.detailLabel {
  color: var(--color-light);
  font-size: 0.6875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.detailValue {
  color: var(--color-dark);
  font-size: 0.875rem;
  font-weight: 400;
}

.infoMessage {
  background: var(--color-bg);
  border-left: 2px solid var(--color-accent);
  border-radius: 0 4px 4px 0;
  padding: 1rem;
  margin-bottom: 1.5rem;
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  text-align: left;
}

.infoMessage i {
  font-size: 1rem;
  color: var(--color-accent);
  flex-shrink: 0;
  margin-top: 0.125rem;
}

.infoMessage p {
  color: var(--color-medium);
  font-size: 0.8125rem;
  margin: 0;
  line-height: 1.6;
}

.actionButtons {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  width: 100%;
}

.btnPrimary,
.btnSecondary {
  width: 100%;
  padding: 1rem 2rem;
  border-radius: 2px;
  font-size: 0.8125rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  cursor: pointer;
  transition: opacity 0.2s ease;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.btnPrimary {
  background-color: var(--color-dark);
  color: var(--color-white);
}

.btnPrimary:hover {
  opacity: 0.9;
}

.btnSecondary {
  background: transparent;
  border: 1px solid var(--color-border);
  color: var(--color-dark);
}

.btnSecondary:hover {
  border-color: var(--color-dark);
}

@media (min-width: 768px) {
  .paymentResultSection {
    padding: 3rem 2rem;
  }

  .resultContent {
    padding: 3rem 2.5rem;
  }

  .actionButtons {
    flex-direction: row;
    justify-content: center;
  }

  .btnPrimary,
  .btnSecondary {
    width: auto;
    min-width: 180px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .btnPrimary,
  .btnSecondary {
    transition: none;
  }
}
</style>
