<script setup>
import { ref, onMounted, computed } from 'vue';
import { useUserStore } from '@/js/stores/userLogged.js';
import { useRouter } from 'vue-router';
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js';
import SkRegion from '@/components/skeleton/SkRegion.vue';
import SkBlock from '@/components/skeleton/SkBlock.vue';

const userStore = useUserStore();
const router = useRouter();

const ERP_API_URL = '/api/erp';

// State
const loading = ref(true); // empieza cargando: el skeleton se ve desde el primer cuadro
const loadingPago = ref(false);
const cuentasPorCobrar = ref([]);
const totalPendienteCobrar = ref(0);

// Paginación
const currentPage = ref(1);
const itemsPerPage = ref(10);

// Modal state
const showModal = ref(false);
const showPaymentModal = ref(false);
const selectedOrder = ref(null);

// Form de pago
const paymentForm = ref({
  amount: '',
  notes: '',
  receipt: null
});
const receiptPreview = ref(null);
const receiptInputRef = ref(null);

// Computed
const saldoPendienteSeleccionado = computed(() => {
  if (!selectedOrder.value) return 0;
  return parseFloat(selectedOrder.value.total) - parseFloat(selectedOrder.value.amount_paid || 0);
});

// Paginación computed
const totalPages = computed(() => {
  return Math.ceil(cuentasPorCobrar.value.length / itemsPerPage.value);
});

const paginatedCuentas = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value;
  const end = start + itemsPerPage.value;
  return cuentasPorCobrar.value.slice(start, end);
});

const startIndex = computed(() => {
  if (cuentasPorCobrar.value.length === 0) return 0;
  return (currentPage.value - 1) * itemsPerPage.value + 1;
});

const endIndex = computed(() => {
  const end = currentPage.value * itemsPerPage.value;
  return Math.min(end, cuentasPorCobrar.value.length);
});

// Paginación methods
const goToPage = (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

const prevPage = () => {
  if (currentPage.value > 1) {
    currentPage.value--;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

const nextPage = () => {
  if (currentPage.value < totalPages.value) {
    currentPage.value++;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

// Verificar autenticación
onMounted(async () => {
  if (userStore.isLoggedIn && userStore.user) {
    console.log('[CUENTAS] Usuario autenticado:', { role: userStore.user.role });
  } else {
    await userStore.loadUserFromStorage();
  }

  if (!userStore.isLoggedIn || !userStore.user) {
    mostrarNotificacion('Debes iniciar sesión', 0);
    router.push('/login');
    return;
  }

  if (userStore.user.role !== 'comercial' && userStore.user.role !== 'admin') {
    mostrarNotificacion('No tienes permisos para acceder a esta sección', 0);
    router.push('/');
    return;
  }

  await loadCuentasPorCobrar();
});

// Methods
const formatPrice = (price) => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0
  }).format(price);
};

// Formatear fecha (convierte UTC del servidor a hora local del navegador)
const formatDate = (date) => {
  if (!date) return '-';

  let d = new Date(date);

  // Si la fecha no tiene zona horaria, interpretarla como UTC
  if (typeof date === 'string' && !date.endsWith('Z') && !date.includes('+')) {
    d = new Date(date + 'Z');
  }

  if (isNaN(d.getTime())) return '-';

  return d.toLocaleString('es-CO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

const getCustomerName = (order) => {
  return order.shipping_address?.name || 'Sin nombre';
};

const getCustomerPhone = (order) => {
  return order.shipping_address?.phone || '-';
};

const loadCuentasPorCobrar = async () => {
  loading.value = true;
  try {
    const response = await fetch(`${ERP_API_URL}/ventas/cuentas-por-cobrar`, {
      credentials: 'include'
    });

    if (!response.ok) throw new Error('Error al cargar cuentas por cobrar');

    const data = await response.json();

    if (data.success) {
      cuentasPorCobrar.value = data.data.cuentas;
      totalPendienteCobrar.value = data.data.total_pendiente_cobrar;
      currentPage.value = 1; // Reset a la primera página
    }
  } catch (error) {
    console.error('Error cargando cuentas por cobrar:', error);
    mostrarNotificacion('Error al cargar las cuentas por cobrar', 0);
  } finally {
    loading.value = false;
  }
};

const loadOrderDetails = async (orderId) => {
  try {
    const response = await fetch(`${ERP_API_URL}/ventas/orden/${orderId}/pagos`, {
      credentials: 'include'
    });

    if (!response.ok) throw new Error('Error al cargar detalles');

    const data = await response.json();

    if (data.success) {
      selectedOrder.value = data.data.orden;
    }
  } catch (error) {
    console.error('Error cargando detalles:', error);
    mostrarNotificacion('Error al cargar los detalles', 0);
  }
};

const viewOrderDetails = async (order) => {
  await loadOrderDetails(order.id);
  showModal.value = true;
};

const closeModal = () => {
  showModal.value = false;
  selectedOrder.value = null;
};

const openPaymentModal = (order) => {
  selectedOrder.value = order;
  paymentForm.value = {
    amount: '',
    notes: '',
    receipt: null
  };
  receiptPreview.value = null;
  showPaymentModal.value = true;
};

const closePaymentModal = () => {
  showPaymentModal.value = false;
  selectedOrder.value = null;
  paymentForm.value = { amount: '', notes: '', receipt: null };
  receiptPreview.value = null;
};

const handleReceiptChange = (event) => {
  const file = event.target.files[0];
  if (file) {
    paymentForm.value.receipt = file;

    // Preview
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        receiptPreview.value = e.target.result;
      };
      reader.readAsDataURL(file);
    } else {
      receiptPreview.value = null;
    }
  }
};

const removeReceipt = () => {
  paymentForm.value.receipt = null;
  receiptPreview.value = null;
  if (receiptInputRef.value) {
    receiptInputRef.value.value = '';
  }
};

const fillFullAmount = () => {
  paymentForm.value.amount = saldoPendienteSeleccionado.value.toString();
};

const submitPayment = async () => {
  // Validaciones
  if (!paymentForm.value.amount || parseFloat(paymentForm.value.amount) <= 0) {
    mostrarNotificacion('Ingresa un monto válido', 0);
    return;
  }

  if (parseFloat(paymentForm.value.amount) > saldoPendienteSeleccionado.value) {
    mostrarNotificacion('El monto excede el saldo pendiente', 0);
    return;
  }

  if (!paymentForm.value.receipt) {
    mostrarNotificacion('El comprobante de pago es obligatorio', 0);
    return;
  }

  loadingPago.value = true;

  try {
    const formData = new FormData();
    formData.append('amount', paymentForm.value.amount);
    formData.append('notes', paymentForm.value.notes || '');
    formData.append('receipt', paymentForm.value.receipt);

    const response = await fetch(`${ERP_API_URL}/ventas/orden/${selectedOrder.value.id}/registrar-pago`, {
      method: 'POST',
      credentials: 'include',
      body: formData
    });

    const data = await response.json();

    if (data.success) {
      mostrarNotificacion(data.message, 1);
      closePaymentModal();
      await loadCuentasPorCobrar();
    } else {
      mostrarNotificacion(data.message || 'Error al registrar el pago', 0);
    }
  } catch (error) {
    console.error('Error registrando pago:', error);
    mostrarNotificacion('Error al registrar el pago', 0);
  } finally {
    loadingPago.value = false;
  }
};

const getProgressPercentage = (order) => {
  const paid = parseFloat(order.amount_paid || 0);
  const total = parseFloat(order.total);
  return Math.min(100, (paid / total) * 100);
};
</script>

<template>
  <div class="cuentas-container">
    <div class="cuentas-header">
      <h1>Cuentas por Cobrar</h1>
      <p class="subtitle">Gestiona los pagos pendientes de ventas a crédito</p>
    </div>

    <!-- Estadísticas (mientras carga, el valor es un bloque gris; las etiquetas son fijas) -->
    <div class="stats-grid">
      <div class="stat-card highlight">
        <div class="stat-value">
          <SkRegion v-if="loading" tag="span" label=""><SkBlock inline w="9rem" h="0.8em" strong /></SkRegion>
          <template v-else>{{ formatPrice(totalPendienteCobrar) }}</template>
        </div>
        <div class="stat-label">Total Pendiente por Cobrar</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">
          <SkRegion v-if="loading" tag="span" label=""><SkBlock inline w="2.5rem" h="0.8em" strong /></SkRegion>
          <template v-else>{{ cuentasPorCobrar.length }}</template>
        </div>
        <div class="stat-label">Cuentas Pendientes</div>
      </div>
    </div>

    <!-- Skeleton: mismas tarjetas que las de la lista real -->
    <SkRegion v-if="loading" class="cuentas-list" label="Cargando cuentas por cobrar">
      <div v-for="n in 4" :key="n" class="cuenta-card">
        <div class="cuenta-header">
          <div class="cuenta-order">
            <strong><SkBlock inline w="8rem" h="0.8em" strong /></strong>
            <span class="cuenta-date"><SkBlock inline w="9rem" h="0.8em" /></span>
          </div>
          <div class="cuenta-customer">
            <span class="customer-name"><SkBlock inline w="10.5rem" h="0.8em" /></span>
            <span class="customer-phone"><SkBlock inline w="6rem" h="0.8em" /></span>
          </div>
        </div>

        <div class="cuenta-progress">
          <div class="progress-bar"><SkBlock w="100%" h="100%" radius="4px" /></div>
          <div class="progress-labels">
            <span>Pagado: <SkBlock inline w="4.5rem" h="0.8em" /></span>
            <span>Total: <SkBlock inline w="4.5rem" h="0.8em" /></span>
          </div>
        </div>

        <div class="cuenta-footer">
          <div class="cuenta-pending">
            <span class="pending-label">Pendiente:</span>
            <span class="pending-value"><SkBlock inline w="6.5rem" h="0.8em" strong /></span>
          </div>
          <div class="cuenta-actions">
            <SkBlock w="9rem" h="2.4rem" radius="4px" />
            <SkBlock w="9.6rem" h="2.4rem" radius="4px" strong />
          </div>
        </div>
      </div>
    </SkRegion>

    <!-- Lista de cuentas -->
    <div v-else-if="cuentasPorCobrar.length > 0" class="cuentas-list">
      <div v-for="cuenta in paginatedCuentas" :key="cuenta.id" class="cuenta-card">
        <div class="cuenta-header">
          <div class="cuenta-order">
            <strong>{{ cuenta.order_number }}</strong>
            <span class="cuenta-date">{{ formatDate(cuenta.created_at) }}</span>
          </div>
          <div class="cuenta-customer">
            <span class="customer-name">{{ getCustomerName(cuenta) }}</span>
            <span class="customer-phone">{{ getCustomerPhone(cuenta) }}</span>
          </div>
        </div>

        <div class="cuenta-progress">
          <div class="progress-bar">
            <div class="progress-fill" :style="{ width: getProgressPercentage(cuenta) + '%' }"></div>
          </div>
          <div class="progress-labels">
            <span>Pagado: {{ formatPrice(cuenta.amount_paid || 0) }}</span>
            <span>Total: {{ formatPrice(cuenta.total) }}</span>
          </div>
        </div>

        <div class="cuenta-footer">
          <div class="cuenta-pending">
            <span class="pending-label">Pendiente:</span>
            <span class="pending-value">{{ formatPrice(cuenta.saldo_pendiente) }}</span>
          </div>
          <div class="cuenta-actions">
            <button @click="viewOrderDetails(cuenta)" class="btn btn-secondary">
              <i class="fas fa-eye"></i>
              Ver detalles
            </button>
            <button @click="openPaymentModal(cuenta)" class="btn btn-primary">
              <i class="fas fa-dollar-sign"></i>
              Registrar pago
            </button>
          </div>
        </div>

        <div v-if="cuenta.paymentRecords?.length > 0" class="cuenta-abonos">
          <span class="abonos-count">
            <i class="fas fa-history"></i>
            {{ cuenta.paymentRecords.length }} abono(s) registrado(s)
          </span>
        </div>
      </div>

      <!-- Paginación -->
      <div v-if="totalPages > 1" class="pagination-container">
        <div class="pagination-info">
          Mostrando {{ startIndex }} - {{ endIndex }} de {{ cuentasPorCobrar.length }} cuentas
        </div>
        <div class="pagination-controls">
          <button
            @click="prevPage"
            :disabled="currentPage === 1"
            class="pagination-btn"
          >
            <i class="fas fa-chevron-left"></i>
          </button>

          <template v-for="page in totalPages" :key="page">
            <button
              v-if="page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)"
              @click="goToPage(page)"
              :class="['pagination-btn', { active: page === currentPage }]"
            >
              {{ page }}
            </button>
            <span
              v-else-if="page === currentPage - 2 || page === currentPage + 2"
              class="pagination-ellipsis"
            >...</span>
          </template>

          <button
            @click="nextPage"
            :disabled="currentPage === totalPages"
            class="pagination-btn"
          >
            <i class="fas fa-chevron-right"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- Empty state -->
    <div v-else class="empty-state">
      <i class="fas fa-check-circle"></i>
      <h3>Sin cuentas pendientes</h3>
      <p>No hay cuentas por cobrar en este momento</p>
    </div>

    <!-- Modal de detalles -->
    <Teleport to="body">
      <div v-if="showModal && selectedOrder" class="modal-overlay" @click.self="closeModal">
        <div class="modal-content">
        <div class="modal-header">
          <h3>
            <i class="fas fa-file-invoice" style="margin-right: 0.5rem;"></i>
            Orden {{ selectedOrder.order_number }}
          </h3>
          <button @click="closeModal" class="modal-close">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="modal-body">
          <!-- Info del cliente -->
          <div class="order-info-grid">
            <div class="order-info-item">
              <label>Cliente</label>
              <p>{{ getCustomerName(selectedOrder) }}</p>
            </div>
            <div class="order-info-item">
              <label>Teléfono</label>
              <p>{{ getCustomerPhone(selectedOrder) }}</p>
            </div>
            <div class="order-info-item">
              <label>Fecha</label>
              <p>{{ formatDate(selectedOrder.created_at) }}</p>
            </div>
          </div>

          <!-- Items -->
          <h4 class="section-title">Items de la Orden</h4>
          <div class="order-items">
            <div v-for="item in selectedOrder.items" :key="item.id" class="order-item">
              <div class="item-info">
                <strong>{{ item.fragrance_name }}</strong>
                <span class="item-house">/ {{ item.house_name }}</span>
                <div class="item-details">
                  {{ item.category }} - {{ item.volume }} | Cant: {{ item.quantity }}
                </div>
              </div>
              <div class="item-price">{{ formatPrice(item.total_price) }}</div>
            </div>
          </div>

          <!-- Totales -->
          <div class="order-totals">
            <div class="total-row">
              <span>Total:</span>
              <span class="total-value">{{ formatPrice(selectedOrder.total) }}</span>
            </div>
            <div class="total-row success">
              <span>Pagado:</span>
              <span>{{ formatPrice(selectedOrder.amount_paid || 0) }}</span>
            </div>
            <div class="total-row danger">
              <span>Pendiente:</span>
              <span class="pending-amount">{{ formatPrice(selectedOrder.saldo_pendiente) }}</span>
            </div>
          </div>

          <!-- Historial de pagos -->
          <div v-if="selectedOrder.paymentRecords?.length > 0">
            <h4 class="section-title">Historial de Pagos</h4>
            <div class="payments-list">
              <div v-for="payment in selectedOrder.paymentRecords" :key="payment.id" class="payment-item">
                <div class="payment-info">
                  <strong>{{ formatPrice(payment.amount) }}</strong>
                  <span class="payment-date">{{ formatDate(payment.created_at) }}</span>
                  <div v-if="payment.registeredByUser" class="payment-user">
                    Registrado por: {{ payment.registeredByUser.first_name }} {{ payment.registeredByUser.last_name }}
                  </div>
                  <div v-if="payment.notes" class="payment-notes">{{ payment.notes }}</div>
                </div>
                <a :href="payment.receipt_url" target="_blank" class="btn btn-small btn-secondary">
                  <i class="fas fa-file-image"></i>
                  Ver comprobante
                </a>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button @click="closeModal" class="btn btn-secondary">Cerrar</button>
          <button @click="closeModal(); openPaymentModal(selectedOrder)" class="btn btn-primary">
            <i class="fas fa-dollar-sign"></i>
            Registrar Pago
          </button>
        </div>
      </div>
    </div>
    </Teleport>

    <!-- Modal de pago -->
    <Teleport to="body">
      <div v-if="showPaymentModal && selectedOrder" class="modal-overlay" @click.self="closePaymentModal">
        <div class="modal-content">
        <div class="modal-header">
          <h3>
            <i class="fas fa-dollar-sign" style="margin-right: 0.5rem;"></i>
            Registrar Pago
          </h3>
          <button @click="closePaymentModal" class="modal-close">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="modal-body">
          <div class="payment-summary">
            <div class="summary-row">
              <span>Orden:</span>
              <strong>{{ selectedOrder.order_number }}</strong>
            </div>
            <div class="summary-row">
              <span>Cliente:</span>
              <strong>{{ getCustomerName(selectedOrder) }}</strong>
            </div>
            <div class="summary-row">
              <span>Total:</span>
              <strong>{{ formatPrice(selectedOrder.total) }}</strong>
            </div>
            <div class="summary-row">
              <span>Pagado:</span>
              <strong class="text-success">{{ formatPrice(selectedOrder.amount_paid || 0) }}</strong>
            </div>
            <div class="summary-row highlight">
              <span>Saldo Pendiente:</span>
              <strong class="text-danger">{{ formatPrice(saldoPendienteSeleccionado) }}</strong>
            </div>
          </div>

          <div class="form-group">
            <label>Monto del Abono *</label>
            <div class="amount-input-wrapper">
              <span class="currency-prefix">$</span>
              <input
                type="number"
                v-model="paymentForm.amount"
                placeholder="0"
                :max="saldoPendienteSeleccionado"
                min="1"
                step="1000"
              />
              <button @click="fillFullAmount" class="fill-amount-btn" type="button">
                Pago completo
              </button>
            </div>
          </div>

          <div class="form-group">
            <label>Comprobante de Pago *</label>
            <div class="file-upload-area">
              <input
                ref="receiptInputRef"
                type="file"
                @change="handleReceiptChange"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                class="file-input"
                id="receipt-input"
              />
              <label v-if="!paymentForm.receipt" for="receipt-input" class="file-label">
                <i class="fas fa-cloud-upload-alt"></i>
                <span>Seleccionar archivo</span>
                <small>JPEG, PNG, WebP o PDF (máx. 5MB)</small>
              </label>
              <div v-else class="file-preview">
                <img v-if="receiptPreview" :src="receiptPreview" alt="Vista previa" class="preview-image" />
                <div v-else class="pdf-preview">
                  <i class="fas fa-file-pdf"></i>
                  <span>{{ paymentForm.receipt.name }}</span>
                </div>
                <button @click="removeReceipt" class="remove-file-btn" type="button">
                  <i class="fas fa-times"></i>
                </button>
              </div>
            </div>
          </div>

          <div class="form-group">
            <label>Notas (opcional)</label>
            <textarea
              v-model="paymentForm.notes"
              placeholder="Notas adicionales sobre el pago..."
              rows="2"
            ></textarea>
          </div>
        </div>

        <div class="modal-footer">
          <button @click="closePaymentModal" class="btn btn-secondary" :disabled="loadingPago">
            Cancelar
          </button>
          <button @click="submitPayment" class="btn btn-primary" :disabled="loadingPago">
            <i v-if="loadingPago" class="fas fa-spinner fa-spin"></i>
            <i v-else class="fas fa-check"></i>
            {{ loadingPago ? 'Registrando...' : 'Registrar Pago' }}
          </button>
        </div>
      </div>
    </div>
    </Teleport>
  </div>
</template>

<style scoped>
/* Variables */
:root {
  --color-dark: #2C2C2C;
  --color-medium: #6B6B6B;
  --color-light: #9A9A9A;
  --color-border: #E8E8E8;
  --color-bg: #FAFAFA;
  --color-white: #FFFFFF;
  --color-accent: #A58A79;
  --color-success: #6B9B6B;
  --color-danger: #B56B6B;
  --color-warning: #C4A35A;
}

.cuentas-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
  margin-top: 7rem;
  animation: fadeInUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) forwards;
}

@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.cuentas-header {
  margin-bottom: 2.5rem;
  border-bottom: 1px solid var(--color-border);
  padding-bottom: 1.5rem;
}

.cuentas-header h1 {
  font-size: 2rem;
  font-weight: 300;
  letter-spacing: 0.04em;
  margin: 0 0 0.75rem 0;
  color: var(--color-dark);
}

.subtitle {
  color: var(--color-medium);
  font-size: 0.875rem;
  margin: 0;
}

/* Stats */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.stat-card {
  background: var(--color-white);
  border: 1px solid var(--color-border);
  padding: 1.5rem;
  border-radius: 8px;
  text-align: center;
}

.stat-card.highlight {
  background: linear-gradient(135deg, #B56B6B 0%, #A55858 100%);
  border: none;
  color: white;
  /* Skeleton: sobre el fondo rojo los bloques son blancos translúcidos para que se vean */
  --sk-base: rgba(255, 255, 255, 0.28);
  --sk-strong: rgba(255, 255, 255, 0.4);
  --sk-shine: rgba(255, 255, 255, 0.45);
}

.stat-card.highlight .stat-value,
.stat-card.highlight .stat-label {
  color: white;
}

.stat-value {
  font-size: 1.75rem;
  font-weight: 300;
  color: var(--color-dark);
  margin-bottom: 0.25rem;
}

.stat-label {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--color-light);
}

/* Cuentas list */
.cuentas-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.cuenta-card {
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 1.5rem;
  transition: box-shadow 0.2s ease;
}

.cuenta-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.cuenta-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1rem;
}

.cuenta-order strong {
  font-size: 1rem;
  color: var(--color-dark);
}

.cuenta-date {
  display: block;
  font-size: 0.75rem;
  color: var(--color-light);
  margin-top: 0.25rem;
}

.cuenta-customer {
  text-align: right;
}

.customer-name {
  display: block;
  font-weight: 500;
  color: var(--color-dark);
}

.customer-phone {
  font-size: 0.8rem;
  color: var(--color-light);
}

.cuenta-progress {
  margin-bottom: 1rem;
}

.progress-bar {
  height: 8px;
  background: var(--color-bg);
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 0.5rem;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--color-success) 0%, #5a8a5a 100%);
  border-radius: 4px;
  transition: width 0.3s ease;
}

.progress-labels {
  display: flex;
  justify-content: space-between;
  font-size: 0.75rem;
  color: var(--color-medium);
}

.cuenta-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 1rem;
  border-top: 1px solid var(--color-border);
}

.pending-label {
  font-size: 0.75rem;
  color: var(--color-medium);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.pending-value {
  display: block;
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--color-danger);
}

.cuenta-actions {
  display: flex;
  gap: 0.5rem;
}

.cuenta-abonos {
  margin-top: 1rem;
  padding-top: 0.75rem;
  border-top: 1px dashed var(--color-border);
}

.abonos-count {
  font-size: 0.75rem;
  color: var(--color-medium);
}

.abonos-count i {
  margin-right: 0.5rem;
}

/* Empty state */
.empty-state {
  text-align: center;
  padding: 4rem 2rem;
  color: var(--color-light);
}

.empty-state i {
  font-size: 4rem;
  color: var(--color-success);
  margin-bottom: 1rem;
}

.empty-state h3 {
  font-size: 1.25rem;
  color: var(--color-dark);
  margin-bottom: 0.5rem;
}

/* Buttons */
.btn {
  padding: 0.625rem 1.25rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.875rem;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.2s ease;
  text-decoration: none;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--color-dark);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  opacity: 0.9;
}

.btn-secondary {
  background: transparent;
  color: var(--color-dark);
  border: 1px solid var(--color-border);
}

.btn-secondary:hover:not(:disabled) {
  border-color: var(--color-dark);
}

.btn-small {
  padding: 0.4rem 0.75rem;
  font-size: 0.75rem;
}

/* Pagination */
.pagination-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--color-border);
}

.pagination-info {
  font-size: 0.8rem;
  color: var(--color-medium);
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.pagination-btn {
  min-width: 36px;
  height: 36px;
  padding: 0.5rem;
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.875rem;
  color: var(--color-dark);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.pagination-btn:hover:not(:disabled):not(.active) {
  border-color: var(--color-dark);
  background: var(--color-bg);
}

.pagination-btn.active {
  background: var(--color-dark);
  color: white;
  border-color: var(--color-dark);
}

.pagination-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.pagination-ellipsis {
  padding: 0 0.5rem;
  color: var(--color-light);
}

/* Modal - usando :global() para que funcione con Teleport */
:global(.modal-overlay) {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(2px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100000;
  padding: 1rem;
}

:global(.modal-content) {
  background: white;
  border-radius: 8px;
  max-width: 600px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
}

:global(.modal-header) {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  border-bottom: 1px solid #E8E8E8;
}

:global(.modal-header h3) {
  margin: 0;
  font-size: 1rem;
  font-weight: 400;
  color: #2C2C2C;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

:global(.modal-close) {
  background: none;
  border: none;
  font-size: 1.25rem;
  color: #9A9A9A;
  cursor: pointer;
  padding: 0.25rem;
  border-radius: 50%;
  transition: all 0.2s ease;
}

:global(.modal-close:hover) {
  color: #2C2C2C;
  background: #FAFAFA;
}

:global(.modal-body) {
  padding: 1.5rem;
}

:global(.modal-footer) {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1.5rem;
  border-top: 1px solid #E8E8E8;
}

/* Order details - Global para Teleport */
:global(.order-info-grid) {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  padding: 1rem;
  background: #FAFAFA;
  border-radius: 6px;
  margin-bottom: 1.5rem;
}

:global(.order-info-item label) {
  display: block;
  font-size: 0.65rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #9A9A9A;
  margin-bottom: 0.25rem;
}

:global(.order-info-item p) {
  margin: 0;
  color: #2C2C2C;
  font-size: 0.875rem;
}

:global(.section-title) {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: #6B6B6B;
  margin: 0 0 0.75rem 0;
  font-weight: 400;
}

:global(.order-items) {
  border: 1px solid #E8E8E8;
  border-radius: 6px;
  overflow: hidden;
  margin-bottom: 1rem;
}

:global(.order-item) {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #E8E8E8;
}

:global(.order-item:last-child) {
  border-bottom: none;
}

:global(.item-house) {
  color: #9A9A9A;
}

:global(.item-details) {
  font-size: 0.75rem;
  color: #6B6B6B;
  margin-top: 0.25rem;
}

:global(.item-price) {
  font-weight: 600;
  white-space: nowrap;
}

:global(.order-totals) {
  background: #FAFAFA;
  border-radius: 6px;
  padding: 1rem;
  margin-bottom: 1.5rem;
}

:global(.total-row) {
  display: flex;
  justify-content: space-between;
  padding: 0.5rem 0;
  border-bottom: 1px solid #E8E8E8;
}

:global(.total-row:last-child) {
  border-bottom: none;
}

:global(.total-row.success span:last-child) {
  color: #6B9B6B;
}

:global(.total-row.danger span:last-child) {
  color: #B56B6B;
  font-weight: 600;
}

:global(.total-value) {
  font-weight: 600;
}

:global(.pending-amount) {
  font-size: 1.1rem;
}

/* Payments list */
:global(.payments-list) {
  border: 1px solid #E8E8E8;
  border-radius: 6px;
  overflow: hidden;
}

:global(.payment-item) {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #E8E8E8;
}

:global(.payment-item:last-child) {
  border-bottom: none;
}

:global(.payment-date) {
  color: #9A9A9A;
  margin-left: 0.5rem;
}

:global(.payment-user) {
  font-size: 0.7rem;
  color: #6B6B6B;
  margin-top: 0.25rem;
}

:global(.payment-notes) {
  font-size: 0.8rem;
  color: #6B6B6B;
  font-style: italic;
  margin-top: 0.25rem;
}

/* Payment form */
:global(.payment-summary) {
  background: #FAFAFA;
  border-radius: 6px;
  padding: 1rem;
  margin-bottom: 1.5rem;
}

:global(.summary-row) {
  display: flex;
  justify-content: space-between;
  padding: 0.4rem 0;
}

:global(.summary-row.highlight) {
  padding-top: 0.75rem;
  margin-top: 0.5rem;
  border-top: 1px solid #E8E8E8;
}

:global(.text-success) {
  color: #6B9B6B;
}

:global(.text-danger) {
  color: #B56B6B;
}

:global(.form-group) {
  margin-bottom: 1.25rem;
}

:global(.form-group label) {
  display: block;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #6B6B6B;
  margin-bottom: 0.5rem;
}

:global(.form-group input),
:global(.form-group textarea) {
  width: 100%;
  padding: 0.75rem 1rem;
  border: 1px solid #E8E8E8;
  border-radius: 6px;
  font-size: 0.875rem;
  color: #2C2C2C;
  transition: border-color 0.2s ease;
}

:global(.form-group input:focus),
:global(.form-group textarea:focus) {
  outline: none;
  border-color: #A58A79;
}

:global(.amount-input-wrapper) {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

:global(.currency-prefix) {
  font-size: 1.25rem;
  color: #6B6B6B;
}

:global(.amount-input-wrapper input) {
  flex: 1;
}

:global(.fill-amount-btn) {
  padding: 0.5rem 1rem;
  background: #6B9B6B;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 0.75rem;
  cursor: pointer;
  white-space: nowrap;
  transition: opacity 0.2s ease;
}

:global(.fill-amount-btn:hover) {
  opacity: 0.9;
}

/* File upload */
:global(.file-upload-area) {
  position: relative;
}

:global(.file-input) {
  display: none;
}

:global(.file-label) {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  border: 2px dashed #E8E8E8;
  border-radius: 8px;
  cursor: pointer;
  text-align: center;
  transition: all 0.2s ease;
}

:global(.file-label:hover) {
  border-color: #A58A79;
  background: rgba(165, 138, 121, 0.05);
}

:global(.file-label i) {
  font-size: 2rem;
  color: #A58A79;
  margin-bottom: 0.75rem;
}

:global(.file-label span) {
  font-weight: 500;
  color: #2C2C2C;
  margin-bottom: 0.25rem;
}

:global(.file-label small) {
  font-size: 0.7rem;
  color: #9A9A9A;
}

:global(.file-preview) {
  position: relative;
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  background: #FAFAFA;
  border-radius: 8px;
}

:global(.preview-image) {
  width: 100px;
  height: 100px;
  object-fit: cover;
  border-radius: 6px;
}

:global(.pdf-preview) {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

:global(.pdf-preview i) {
  font-size: 2rem;
  color: #B56B6B;
}

:global(.remove-file-btn) {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  width: 24px;
  height: 24px;
  background: #B56B6B;
  color: white;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
}

/* Responsive */
@media screen and (max-width: 768px) {
  .cuentas-container {
    padding: 1rem;
    margin-top: 7.5rem;
  }

  .cuenta-header {
    flex-direction: column;
    gap: 0.75rem;
  }

  .cuenta-customer {
    text-align: left;
  }

  .cuenta-footer {
    flex-direction: column;
    gap: 1rem;
    align-items: stretch;
  }

  .cuenta-actions {
    flex-direction: column;
  }

  .cuenta-actions .btn {
    width: 100%;
    justify-content: center;
  }

  /* Los botones del skeleton también ocupan todo el ancho */
  .cuenta-actions .sk {
    width: 100%;
  }

  :global(.order-info-grid) {
    grid-template-columns: 1fr;
  }

  :global(.modal-footer) {
    flex-direction: column;
  }

  :global(.modal-footer .btn) {
    width: 100%;
    justify-content: center;
  }

  :global(.amount-input-wrapper) {
    flex-direction: column;
    align-items: stretch;
  }

  :global(.fill-amount-btn) {
    width: 100%;
    margin-top: 0.5rem;
  }

  .pagination-container {
    gap: 0.75rem;
  }

  .pagination-info {
    font-size: 0.75rem;
    text-align: center;
  }

  .pagination-btn {
    min-width: 32px;
    height: 32px;
    font-size: 0.8rem;
  }
}
</style>
