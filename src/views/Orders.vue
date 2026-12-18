<script setup>
import { ref, onMounted, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useOrder } from '@/js/composables/useOrder.js'
import { useUserStore } from '@/js/stores/userLogged.js'
import SkRegion from '@/components/skeleton/SkRegion.vue'
import SkBlock from '@/components/skeleton/SkBlock.vue'

// Composables
const { getUserOrders, loading, error } = useOrder()
const userStore = useUserStore()

// Estado reactivo
const orders = ref([])
const currentPage = ref(1)
const totalPages = ref(1)

// Primera carga: empieza en true para que el skeleton se vea desde el primer cuadro y nunca
// aparezca "No tienes pedidos aún" antes de saber si hay pedidos. (No se toca el `loading` de
// useOrder: Checkouts lo usa para deshabilitar el botón de pagar.)
const initialLoad = ref(true)

// Computed
const isAuthenticated = computed(() => userStore.isLoggedIn)
// Skeleton durante la primera carga y al cambiar de página
const showSkeleton = computed(() => initialLoad.value || loading.value)

// Función para formatear precio
const formatPrice = (price) => {
  const numericPrice = parseFloat(price)
  if (isNaN(numericPrice) || numericPrice < 0) {
    return '$0'
  }

  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0
  }).format(numericPrice)
}

// Función para formatear fecha (convierte UTC del servidor a hora local del navegador)
const formatDate = (dateString) => {
  if (!dateString) return ''

  let date = new Date(dateString)

  // Si la fecha no tiene zona horaria, interpretarla como UTC
  if (typeof dateString === 'string' && !dateString.endsWith('Z') && !dateString.includes('+')) {
    date = new Date(dateString + 'Z')
  }

  if (isNaN(date.getTime())) return ''

  return date.toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

const formatTime = (dateString) => {
  if (!dateString) return ''

  let date = new Date(dateString)

  // Si la fecha no tiene zona horaria, interpretarla como UTC
  if (typeof dateString === 'string' && !dateString.endsWith('Z') && !dateString.includes('+')) {
    date = new Date(dateString + 'Z')
  }

  if (isNaN(date.getTime())) return ''

  return date.toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

// Función para obtener el estado en español
const getStatusText = (status) => {
  const statusMap = {
    'pending': 'Pendiente',
    'confirmed': 'Confirmada',
    'processing': 'En proceso',
    'shipped': 'Enviada',
    'delivered': 'Entregada',
    'cancelled': 'Cancelada'
  }
  return statusMap[status] || status
}

// Función para obtener el estado de pago en español
const getPaymentStatusText = (paymentStatus) => {
  const statusMap = {
    'pending': 'Pendiente',
    'paid': 'Pagada',
    'failed': 'Fallida',
    'refunded': 'Reembolsada'
  }
  return statusMap[paymentStatus] || paymentStatus
}

// Cargar órdenes
const loadOrders = async (page = 1) => {
  if (!isAuthenticated.value) return

  try {
    const result = await getUserOrders(page, 10)
    if (result.success) {
      orders.value = result.data.orders
      currentPage.value = result.data.pagination.page
      totalPages.value = result.data.pagination.totalPages
    }
  } catch (err) {
    console.error('Error cargando órdenes:', err)
  }
}

// Cargar órdenes al montar
onMounted(async () => {
  try {
    await userStore.loadUserFromStorage()
    if (isAuthenticated.value) {
      await loadOrders()
    }
  } finally {
    initialLoad.value = false
  }
})
</script>

<template>
  <section class="ordersSection">
    <div class="ordersContainer">
      <!-- Header con icono -->
      <div class="ordersHeader">
        <i class="fa-solid fa-receipt headerIcon"></i>
        <h1>Mis Pedidos</h1>
        <p class="itemCount" v-if="showSkeleton"><SkBlock inline w="5.5rem" h="0.9em" /></p>
        <p class="itemCount" v-else-if="orders.length > 0">
          {{ orders.length }} {{ orders.length === 1 ? 'pedido' : 'pedidos' }}
        </p>
      </div>

      <!-- Skeleton: mismas tarjetas de pedido que las reales (cabecera, estados, artículos y pie).
           La página real trae hasta 10 pedidos; aquí bastan 3 para llenar la pantalla. -->
      <SkRegion v-if="showSkeleton" class="ordersContent" label="Cargando tus pedidos">
        <div class="ordersList" aria-hidden="true">
          <div v-for="n in 3" :key="n" class="orderCard">
            <!-- Order header -->
            <div class="orderCardHeader">
              <div class="orderNumber">
                <span class="label">Pedido</span>
                <span class="number"><SkBlock inline w="6rem" h="0.8em" strong /></span>
              </div>
              <div class="orderMeta">
                <span class="date"><SkBlock inline w="8.5rem" h="0.8em" /></span>
                <span class="time"><SkBlock inline w="3.5rem" h="0.8em" /></span>
              </div>
            </div>

            <!-- Status bar -->
            <div class="statusBar">
              <div class="statusGroup">
                <span class="statusLabel">Estado</span>
                <SkBlock w="5.5rem" h="1.5rem" radius="3px" />
              </div>
              <div class="statusGroup">
                <span class="statusLabel">Pago</span>
                <SkBlock w="5rem" h="1.5rem" radius="3px" />
              </div>
            </div>

            <!-- Order items -->
            <div class="orderItems">
              <div class="itemsHeader">
                <span class="itemsCount"><SkBlock inline w="4.5rem" h="0.9em" /></span>
              </div>
              <div class="itemsList">
                <div v-for="m in 2" :key="m" class="orderItem">
                  <div class="itemInfo">
                    <span class="itemName"><SkBlock inline w="min(15rem, 60vw)" h="0.8em" strong /></span>
                    <span class="itemDetails"><SkBlock inline w="min(11rem, 45vw)" h="0.8em" /></span>
                  </div>
                  <div class="itemPrice"><SkBlock inline w="5rem" h="0.8em" /></div>
                </div>
              </div>
            </div>

            <!-- Order footer -->
            <div class="orderCardFooter">
              <div class="orderTotal">
                <span class="totalLabel">Total</span>
                <span class="totalAmount"><SkBlock inline w="6.5rem" h="0.8em" strong /></span>
              </div>
              <!-- Botón "Ver detalles" -->
              <SkBlock class="skBtnDetails" w="11rem" h="2.43rem" radius="2px" strong />
            </div>
          </div>
        </div>
      </SkRegion>

      <!-- Error state -->
      <div v-else-if="error" class="errorState">
        <i class="fa-solid fa-exclamation-triangle errorIcon"></i>
        <h3>¡Oops! Algo salió mal</h3>
        <p>{{ error }}</p>
        <button @click="loadOrders()" class="retryButton">
          <i class="fa-solid fa-rotate-right"></i>
          Reintentar
        </button>
      </div>

      <!-- Empty state -->
      <div v-else-if="orders.length === 0" class="emptyOrdersState">
        <div class="emptyIcon">
          <i class="fa-solid fa-receipt"></i>
        </div>
        <h3>No tienes pedidos aún</h3>
        <p>Explora nuestros productos y realiza tu primer pedido</p>
        <RouterLink to="/" class="exploreButton">
          <i class="fa-solid fa-compass"></i>
          Explorar productos
        </RouterLink>
      </div>

      <!-- Orders list -->
      <div v-else class="ordersContent">
        <div class="ordersList">
          <div
            v-for="(order, index) in orders"
            :key="order.id"
            class="orderCard"
          >
            <!-- Order header -->
            <div class="orderCardHeader">
              <div class="orderNumber">
                <span class="label">Pedido</span>
                <span class="number">#{{ order.order_number }}</span>
              </div>
              <div class="orderMeta">
                <span class="date">{{ formatDate(order.created_at) }}</span>
                <span class="time">{{ formatTime(order.created_at) }}</span>
              </div>
            </div>

            <!-- Status bar -->
            <div class="statusBar">
              <div class="statusGroup">
                <span class="statusLabel">Estado</span>
                <span :class="`statusBadge status-${order.status}`">
                  {{ getStatusText(order.status) }}
                </span>
              </div>
              <div class="statusGroup">
                <span class="statusLabel">Pago</span>
                <span :class="`statusBadge payment-${order.payment_status}`">
                  {{ getPaymentStatusText(order.payment_status) }}
                </span>
              </div>
            </div>

            <!-- Order items -->
            <div class="orderItems">
              <div class="itemsHeader">
                <span class="itemsCount">{{ order.items?.length || 0 }} {{ order.items?.length === 1 ? 'artículo' : 'artículos' }}</span>
              </div>
              <div class="itemsList">
                <div
                  v-for="item in order.items"
                  :key="item.id"
                  class="orderItem"
                >
                  <div class="itemInfo">
                    <span class="itemName">{{ item.house_name }} - {{ item.fragrance_name }}</span>
                    <span class="itemDetails">{{ item.volume }} · {{ item.gender }} · Cantidad: {{ item.quantity }}</span>
                  </div>
                  <div class="itemPrice">{{ formatPrice(item.total_price) }}</div>
                </div>
              </div>
            </div>

            <!-- Order footer -->
            <div class="orderCardFooter">
              <div class="orderTotal">
                <span class="totalLabel">Total</span>
                <span class="totalAmount">{{ formatPrice(order.total) }}</span>
              </div>
              <RouterLink
                :to="`/orders/${order.id}`"
                class="btnDetails"
              >
                Ver detalles
                <i class="fa-solid fa-arrow-right"></i>
              </RouterLink>
            </div>
          </div>
        </div>

        <!-- Pagination -->
        <div v-if="totalPages > 1" class="pagination">
          <button
            @click="loadOrders(currentPage - 1)"
            :disabled="currentPage <= 1"
            class="paginationBtn"
          >
            <i class="fa-solid fa-chevron-left"></i>
          </button>

          <span class="pageInfo">
            <span class="current">{{ currentPage }}</span>
            <span class="separator">/</span>
            <span class="total">{{ totalPages }}</span>
          </span>

          <button
            @click="loadOrders(currentPage + 1)"
            :disabled="currentPage >= totalPages"
            class="paginationBtn"
          >
            <i class="fa-solid fa-chevron-right"></i>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Variables del sistema minimalista */
.ordersSection {
  --color-dark: #2C2C2C;
  --color-medium: #6B6B6B;
  --color-light: #9A9A9A;
  --color-border: #E8E8E8;
  --color-bg: #FAFAFA;
  --color-white: #FFFFFF;
  --color-accent: #A58A79;
  --color-accent-hover: #8B7366;

  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  justify-content: flex-start;
  align-items: center;
  margin-top: 7rem;
  font-family: 'Roboto', -apple-system, BlinkMacSystemFont, sans-serif;
  color: var(--color-dark);
  padding: 2rem 1rem;
  min-height: calc(100vh - 6rem);

  /* Fondo con imagen */
  background-image: url('/img/Fondo.jpg');
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  background-attachment: fixed;
}

/* Overlay elegante para suavizar el fondo */
.ordersSection::before {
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

/* Asegurar que los contenidos estén por encima del overlay */
.ordersSection > * {
  position: relative;
  z-index: 1;
}

.ordersContainer {
  width: 100%;
  max-width: 1000px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 2.5rem;
}

/* ========================================
   HEADER
   ======================================== */

.ordersHeader {
  text-align: center;
  position: relative;
  width: 100%;
}

.headerIcon {
  font-size: 2rem;
  color: var(--color-light);
  margin-bottom: 1rem;
  display: block;
}

.ordersHeader h1 {
  font-size: 1.5rem;
  font-weight: 300;
  color: var(--color-dark);
  margin: 0 0 0.5rem 0;
  letter-spacing: 0.04em;
}

.itemCount {
  font-size: 0.8125rem;
  color: var(--color-light);
  margin: 0;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

/* ========================================
   ERROR STATE
   ======================================== */

.errorState {
  text-align: center;
  padding: 3rem 2rem;
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: 4px;
  margin: 2rem 0;
}

.errorIcon {
  font-size: 2rem;
  color: var(--color-light);
  margin-bottom: 1rem;
}

.errorState h3 {
  color: var(--color-dark);
  font-size: 1.125rem;
  font-weight: 400;
  margin: 0 0 0.75rem 0;
}

.errorState p {
  color: var(--color-medium);
  font-size: 0.9375rem;
  margin: 1rem 0;
}

.retryButton {
  background-color: var(--color-dark);
  color: var(--color-white);
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 2px;
  cursor: pointer;
  font-size: 0.8125rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  transition: opacity 0.2s ease;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.retryButton:hover {
  opacity: 0.9;
}

/* ========================================
   EMPTY STATE
   ======================================== */

.emptyOrdersState {
  text-align: center;
  padding: 4rem 2rem;
  background: var(--color-white);
  border-radius: 4px;
  border: 1px solid var(--color-border);
  max-width: 500px;
  margin: 0 auto;
}

.emptyIcon {
  width: 80px;
  height: 80px;
  margin: 0 auto 1.5rem;
  background: var(--color-bg);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.emptyIcon i {
  font-size: 2rem;
  color: var(--color-light);
}

.emptyOrdersState h3 {
  font-size: 1.25rem;
  color: var(--color-dark);
  margin: 0 0 0.75rem 0;
  font-weight: 300;
  letter-spacing: 0.02em;
}

.emptyOrdersState p {
  color: var(--color-medium);
  font-size: 0.9375rem;
  margin-bottom: 2rem;
  line-height: 1.6;
}

.exploreButton {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  background-color: var(--color-dark);
  color: var(--color-white);
  padding: 0.875rem 2rem;
  border-radius: 2px;
  font-size: 0.8125rem;
  font-weight: 400;
  text-decoration: none;
  transition: opacity 0.2s ease;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.exploreButton:hover {
  opacity: 0.9;
}

.exploreButton i {
  font-size: 0.875rem;
}

/* ========================================
   ORDERS CONTENT
   ======================================== */

.ordersContent {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.ordersList {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

/* ========================================
   ORDER CARD
   ======================================== */

.orderCard {
  display: flex;
  flex-direction: column;
  width: 100%;
  background: var(--color-white);
  border-radius: 4px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  transition: box-shadow 0.2s ease;
  border: 1px solid var(--color-border);
}

.orderCard:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

/* Order header */
.orderCardHeader {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem 2rem;
  border-bottom: 1px solid var(--color-border);
}

.orderNumber {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
}

.orderNumber .label {
  font-size: 0.6875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--color-light);
}

.orderNumber .number {
  font-size: 1rem;
  font-weight: 500;
  color: var(--color-dark);
  letter-spacing: -0.01em;
}

.orderMeta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.25rem;
}

.orderMeta .date {
  font-size: 0.875rem;
  color: var(--color-medium);
  font-weight: 400;
}

.orderMeta .time {
  font-size: 0.75rem;
  color: var(--color-light);
  font-weight: 400;
}

/* Status bar */
.statusBar {
  display: flex;
  gap: 2rem;
  padding: 1.25rem 2rem;
  background: var(--color-bg);
  border-bottom: 1px solid var(--color-border);
}

.statusGroup {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.statusLabel {
  font-size: 0.6875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--color-light);
}

.statusBadge {
  padding: 0.25rem 0.75rem;
  border-radius: 3px;
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.02em;
  border: 1px solid;
}

/* Estados con colores minimalistas */
.status-pending,
.payment-pending {
  background: transparent;
  color: var(--color-medium);
  border-color: var(--color-border);
}

.status-confirmed,
.status-processing {
  background: rgba(165, 138, 121, 0.1);
  color: var(--color-accent);
  border-color: rgba(165, 138, 121, 0.2);
}

.payment-paid {
  background: rgba(44, 44, 44, 0.05);
  color: var(--color-dark);
  border-color: rgba(44, 44, 44, 0.1);
}

.status-shipped,
.status-delivered {
  background: rgba(44, 44, 44, 0.05);
  color: var(--color-dark);
  border-color: rgba(44, 44, 44, 0.1);
}

.status-cancelled,
.payment-failed {
  background: transparent;
  color: var(--color-light);
  border-color: var(--color-border);
  text-decoration: line-through;
}

/* Order items */
.orderItems {
  padding: 1.5rem 2rem;
}

.itemsHeader {
  margin-bottom: 1rem;
}

.itemsCount {
  font-size: 0.6875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--color-light);
}

.itemsList {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.orderItem {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 0.875rem 0;
  border-bottom: 1px solid var(--color-border);
}

.orderItem:last-child {
  border-bottom: none;
}

.itemInfo {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  flex: 1;
}

.itemName {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-dark);
  letter-spacing: -0.01em;
}

.itemDetails {
  font-size: 0.75rem;
  color: var(--color-light);
  font-weight: 400;
}

.itemPrice {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-medium);
  white-space: nowrap;
  margin-left: 1rem;
}

/* Order footer */
.orderCardFooter {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem 2rem;
  border-top: 1px solid var(--color-border);
  background: var(--color-bg);
}

.orderTotal {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.totalLabel {
  font-size: 0.6875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--color-light);
}

.totalAmount {
  font-size: 1.25rem;
  font-weight: 500;
  color: var(--color-dark);
  letter-spacing: -0.02em;
}

.btnDetails {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  background: var(--color-dark);
  color: var(--color-white);
  border: none;
  border-radius: 2px;
  font-size: 0.8125rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  text-decoration: none;
  transition: opacity 0.2s ease;
}

.btnDetails:hover {
  opacity: 0.9;
}

.btnDetails i {
  font-size: 0.75rem;
}

/* ========================================
   PAGINATION
   ======================================== */

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1.5rem;
  padding: 1.5rem;
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.paginationBtn {
  width: 2.5rem;
  height: 2.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  color: var(--color-dark);
  border: 1px solid var(--color-border);
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.paginationBtn:hover:not(:disabled) {
  border-color: var(--color-dark);
  color: var(--color-dark);
}

.paginationBtn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.pageInfo {
  display: flex;
  align-items: baseline;
  gap: 0.375rem;
  font-size: 0.875rem;
  color: var(--color-medium);
  font-weight: 400;
}

.pageInfo .current {
  font-size: 1.125rem;
  font-weight: 500;
  color: var(--color-dark);
}

.pageInfo .separator {
  color: var(--color-light);
}

.pageInfo .total {
  color: var(--color-light);
}

/* ========================================
   RESPONSIVE
   ======================================== */

@media screen and (min-width: 768px) {
  .ordersSection {
    padding: 2rem;
  }

  .ordersContainer {
    width: 90%;
  }

  .ordersHeader h1 {
    font-size: 1.75rem;
  }
}

@media screen and (min-width: 1024px) {
  .ordersHeader h1 {
    font-size: 2rem;
  }
}

@media (max-width: 768px) {
  .ordersSection {
    padding: 2rem 1rem;
  }

  .orderCardHeader {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 1.25rem 1.5rem;
  }

  .orderMeta {
    flex-direction: row;
    align-items: center;
    gap: 0.5rem;
  }

  .orderMeta .date::after {
    content: '·';
    margin-left: 0.5rem;
    color: var(--color-light);
  }

  .statusBar {
    flex-direction: column;
    gap: 1rem;
    padding: 1rem 1.5rem;
  }

  .orderItems {
    padding: 1.25rem 1.5rem;
  }

  .orderItem {
    flex-direction: column;
    gap: 0.5rem;
  }

  .itemPrice {
    margin-left: 0;
  }

  .orderCardFooter {
    flex-direction: column;
    align-items: stretch;
    gap: 1rem;
    padding: 1.25rem 1.5rem;
  }

  .orderTotal {
    flex-direction: row;
    justify-content: space-between;
    align-items: baseline;
  }

  .btnDetails,
  .skBtnDetails {
    justify-content: center;
    width: 100%;
  }
}

/* Accesibilidad - Reducir movimiento */
@media (prefers-reduced-motion: reduce) {
  .orderCard,
  .exploreButton,
  .retryButton,
  .btnDetails,
  .paginationBtn {
    animation: none;
    transition: none;
  }
}
</style>
