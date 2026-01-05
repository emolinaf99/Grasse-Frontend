<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useApi } from '@/js/composables/useFetch.js'
import { useUserStore } from '@/js/stores/userLogged.js'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const orderId = ref(null)
const orderNumber = ref(null)
const loading = ref(true)
const paymentDetails = ref(null)

const isAuthenticated = computed(() => userStore.isLoggedIn)

onMounted(async () => {
  // Obtener order_id de la URL
  orderId.value = route.query.order_id

  if (!orderId.value) {
    console.error('No se proporcionó order_id')
    router.push('/orders')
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
      <!-- Loading -->
      <div v-if="loading" class="loadingState">
        <i class="fas fa-spinner fa-spin"></i>
        <p>Verificando tu pago...</p>
      </div>

      <!-- Pending -->
      <div v-else class="resultContent">
        <!-- Header con icono -->
        <div class="resultHeader">
          <div class="iconCircle pending">
            <i class="fas fa-clock"></i>
          </div>
          <h1>Pago Pendiente</h1>
          <p class="subtitle">Estamos procesando tu pago</p>
        </div>

        <!-- Detalles de la orden -->
        <div class="orderDetails">
          <div class="detailRow">
            <span class="detailLabel">Número de orden:</span>
            <span class="detailValue">{{ orderNumber }}</span>
          </div>
          <div class="detailRow">
            <span class="detailLabel">Estado:</span>
            <span class="detailValue statusPending">Pago en proceso</span>
          </div>
          <div class="detailRow" v-if="paymentDetails?.paymentDetails">
            <span class="detailLabel">Método de pago:</span>
            <span class="detailValue">{{ paymentDetails.paymentDetails.payment_method_id }}</span>
          </div>
        </div>

        <!-- Mensaje informativo -->
        <div class="infoMessage">
          <i class="fas fa-info-circle"></i>
          <div>
            <p class="infoTitle">Tu pago está siendo procesado</p>
            <p class="infoText">
              Estamos esperando la confirmación de tu método de pago. Este proceso puede tomar algunos minutos.
              Te notificaremos por correo electrónico cuando el pago sea confirmado.
            </p>
            <ul>
              <li>Puedes revisar el estado de tu pedido en la sección "Mis Pedidos"</li>
              <li>Recibirás un email cuando el pago sea confirmado</li>
              <li>Si tienes dudas, contáctanos a través de nuestros canales de atención</li>
            </ul>
          </div>
        </div>

        <!-- Botones de acción -->
        <div class="actionButtons">
          <button v-if="isAuthenticated" @click="goToOrders" class="btnPrimary">
            <i class="fas fa-receipt"></i>
            Ver mis pedidos
          </button>
          <button @click="goToHome" :class="isAuthenticated ? 'btnSecondary' : 'btnPrimary'">
            <i class="fas fa-home"></i>
            Volver al inicio
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.paymentResultSection {
  margin-top: 6rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-family: 'Roboto', -apple-system, BlinkMacSystemFont, sans-serif;
  background: linear-gradient(180deg, #fafafa 0%, #ffffff 100%);
  min-height: calc(100vh - 6rem);
  padding: 2rem 1rem;
}

.paymentResultContainer {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-width: 600px;
}

.loadingState {
  text-align: center;
  padding: 4rem 2rem;
  background: white;
  border-radius: 20px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
}

.loadingState i {
  font-size: 3rem;
  color: #f06baa;
  margin-bottom: 1.5rem;
}

.loadingState p {
  font-size: 1.125rem;
  color: #666;
}

.resultContent {
  text-align: center;
  padding: 3rem 2rem;
  background: white;
  border-radius: 20px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  width: 100%;
}

.resultHeader {
  margin-bottom: 2.5rem;
}

.iconCircle {
  width: 120px;
  height: 120px;
  margin: 0 auto 2rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: scaleIn 0.5s ease-out;
}

.iconCircle.pending {
  background: linear-gradient(135deg, rgba(255, 152, 0, 0.1), rgba(245, 124, 0, 0.1));
}

.iconCircle i {
  font-size: 3.5rem;
  color: #ff9800;
  animation: pulse 2s ease-in-out infinite;
}

@keyframes scaleIn {
  0% {
    transform: scale(0);
    opacity: 0;
  }
  50% {
    transform: scale(1.1);
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

.resultHeader h1 {
  font-size: 2rem;
  color: #222;
  margin: 0 0 0.5rem 0;
  font-weight: 700;
}

.resultHeader .subtitle {
  font-size: 1.125rem;
  color: #666;
  margin: 0;
}

.orderDetails {
  background: #fafafa;
  border-radius: 12px;
  padding: 1.5rem;
  margin-bottom: 2rem;
  text-align: left;
}

.detailRow {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 0;
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
}

.detailRow:last-child {
  border-bottom: none;
}

.detailLabel {
  color: #666;
  font-size: 0.95rem;
  font-weight: 500;
}

.detailValue {
  color: #222;
  font-size: 1rem;
  font-weight: 600;
}

.statusPending {
  color: #ff9800;
}

.infoMessage {
  background: linear-gradient(135deg, rgba(255, 152, 0, 0.05), rgba(245, 124, 0, 0.05));
  border-radius: 12px;
  padding: 1.5rem;
  margin-bottom: 2rem;
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  text-align: left;
}

.infoMessage i {
  font-size: 1.5rem;
  color: #ff9800;
  flex-shrink: 0;
  margin-top: 0.25rem;
}

.infoMessage .infoTitle {
  color: #222;
  font-size: 1rem;
  font-weight: 600;
  margin: 0 0 0.5rem 0;
}

.infoMessage .infoText {
  color: #666;
  font-size: 0.95rem;
  margin: 0 0 1rem 0;
  line-height: 1.6;
}

.infoMessage ul {
  color: #666;
  font-size: 0.95rem;
  margin: 0;
  padding-left: 1.25rem;
  line-height: 1.6;
}

.infoMessage li {
  margin-bottom: 0.5rem;
}

.infoMessage li:last-child {
  margin-bottom: 0;
}

.actionButtons {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
}

.btnPrimary,
.btnSecondary {
  padding: 1rem 2rem;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  cursor: pointer;
  transition: all 0.3s ease;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
}

.btnPrimary {
  background: linear-gradient(135deg, #f06baa, #e85a9b);
  color: white;
}

.btnPrimary:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(240, 107, 170, 0.3);
}

.btnSecondary {
  background: transparent;
  border: 2px solid #f06baa;
  color: #f06baa;
}

.btnSecondary:hover {
  background: rgba(240, 107, 170, 0.05);
  transform: translateY(-2px);
}

@media (min-width: 768px) {
  .actionButtons {
    flex-direction: row;
    justify-content: center;
  }

  .btnPrimary,
  .btnSecondary {
    flex: 1;
    max-width: 250px;
  }
}
</style>
