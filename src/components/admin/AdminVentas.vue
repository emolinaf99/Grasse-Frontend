<script setup>
import { ref, onMounted, computed } from 'vue';
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js';
import { erpFetch } from '@/js/utils/erpApi.js';
// XLSX se importa dinámicamente solo cuando se necesita exportar

// State
const loading = ref(false);
const activeTab = ref('todas');
const ventas = ref([]);
const cuentasPorCobrar = ref([]);
const estadisticas = ref({
  total_ventas: 0,
  ventas_pagadas: 0,
  ventas_pendientes: 0
});
const totalPendienteCobrar = ref(0);
const pagination = ref({ total: 0 });

// Filters
const filtroStatus = ref('all');
const filtroPaymentStatus = ref('all');
const filtroPaymentMethod = ref('all');
const fechaInicio = ref('');
const fechaFin = ref('');

// Modal
const showModal = ref(false);
const selectedOrder = ref(null);

// Computed
const ventasFiltradas = computed(() => {
  return ventas.value;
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

const getStatusLabel = (status) => {
  const labels = {
    pending: 'Pendiente',
    confirmed: 'Confirmado',
    processing: 'En proceso',
    finished: 'Finalizado',
    shipped: 'Enviado',
    delivered: 'Entregado',
    cancelled: 'Cancelado'
  };
  return labels[status] || status;
};

const getStatusColor = (status) => {
  const colors = {
    pending: '#C4A35A',
    confirmed: '#1976d2',
    processing: '#7b1fa2',
    finished: '#6B9B6B',
    shipped: '#0288d1',
    delivered: '#388e3c',
    cancelled: '#B56B6B'
  };
  return colors[status] || '#6B6B6B';
};

const getPaymentStatusLabel = (status) => {
  const labels = {
    pending: 'Pendiente',
    paid: 'Pagado',
    failed: 'Fallido',
    refunded: 'Reembolsado'
  };
  return labels[status] || status;
};

const getPaymentStatusColor = (status) => {
  const colors = {
    pending: '#C4A35A',
    paid: '#6B9B6B',
    failed: '#B56B6B',
    refunded: '#7b1fa2'
  };
  return colors[status] || '#6B6B6B';
};

const getPaymentMethodLabel = (method) => {
  const labels = {
    pse: 'PSE',
    mercadopago: 'Mercado Pago',
    wompi: 'Wompi',
    efectivo: 'Efectivo',
    transferencia: 'Transferencia',
    credito: 'Crédito'
  };
  return labels[method] || method;
};

const loadTodasVentas = async () => {
  loading.value = true;
  try {
    const params = new URLSearchParams();

    if (filtroStatus.value !== 'all') params.append('status', filtroStatus.value);
    if (filtroPaymentStatus.value !== 'all') params.append('payment_status', filtroPaymentStatus.value);
    if (filtroPaymentMethod.value !== 'all') params.append('payment_method', filtroPaymentMethod.value);
    if (fechaInicio.value) params.append('fecha_inicio', fechaInicio.value);
    if (fechaFin.value) params.append('fecha_fin', fechaFin.value);

    const data = await erpFetch(`/ventas/todas-ventas?${params.toString()}`);

    if (data.success) {
      ventas.value = data.data.ventas;
      pagination.value.total = data.data.total;
      estadisticas.value = data.data.estadisticas;
    }
  } catch (error) {
    console.error('Error cargando ventas:', error);
    mostrarNotificacion('Error al cargar las ventas', 0);
  } finally {
    loading.value = false;
  }
};

const loadCuentasPorCobrar = async () => {
  loading.value = true;
  try {
    const data = await erpFetch('/ventas/cuentas-por-cobrar');

    if (data.success) {
      cuentasPorCobrar.value = data.data.cuentas;
      totalPendienteCobrar.value = data.data.total_pendiente_cobrar;
    }
  } catch (error) {
    console.error('Error cargando cuentas por cobrar:', error);
    mostrarNotificacion('Error al cargar las cuentas por cobrar', 0);
  } finally {
    loading.value = false;
  }
};

const changeTab = (tab) => {
  activeTab.value = tab;
  if (tab === 'todas') {
    loadTodasVentas();
  } else {
    loadCuentasPorCobrar();
  }
};

const applyFilters = () => {
  loadTodasVentas();
};

const resetFilters = () => {
  filtroStatus.value = 'all';
  filtroPaymentStatus.value = 'all';
  filtroPaymentMethod.value = 'all';
  fechaInicio.value = '';
  fechaFin.value = '';
  loadTodasVentas();
};

const viewOrderDetails = (order) => {
  selectedOrder.value = order;
  showModal.value = true;
};

const closeModal = () => {
  showModal.value = false;
  selectedOrder.value = null;
};

const getCustomerName = (order) => {
  return order.shipping_address?.name || 'Sin nombre';
};

const getCustomerPhone = (order) => {
  return order.shipping_address?.phone || '-';
};

// Exportar a Excel
const exportingExcel = ref(false);

const exportToExcel = async () => {
  exportingExcel.value = true;

  try {
    // Importar xlsx dinámicamente solo cuando se necesita
    const XLSX = await import('xlsx');

    // Construir parámetros con los filtros actuales
    const params = new URLSearchParams();
    params.append('limit', '10000'); // Obtener todas las ventas

    if (filtroStatus.value !== 'all') params.append('status', filtroStatus.value);
    if (filtroPaymentStatus.value !== 'all') params.append('payment_status', filtroPaymentStatus.value);
    if (filtroPaymentMethod.value !== 'all') params.append('payment_method', filtroPaymentMethod.value);
    if (fechaInicio.value) params.append('fecha_inicio', fechaInicio.value);
    if (fechaFin.value) params.append('fecha_fin', fechaFin.value);

    const data = await erpFetch(`/ventas/todas-ventas?${params.toString()}`);

    if (!data.success || !data.data.ventas.length) {
      mostrarNotificacion('No hay ventas para exportar', 0);
      return;
    }

    // Preparar datos para Excel
    const ventasParaExcel = data.data.ventas.map(venta => ({
      'N° Orden': venta.order_number,
      'Fecha': formatDateForExcel(venta.createdAt),
      'Cliente': getCustomerName(venta),
      'Teléfono': getCustomerPhone(venta),
      'Dirección': venta.shipping_address?.address || '-',
      'Total': parseFloat(venta.total),
      'Pagado': parseFloat(venta.amount_paid || 0),
      'Pendiente': parseFloat(venta.total) - parseFloat(venta.amount_paid || 0),
      'Estado': getStatusLabel(venta.status),
      'Estado Pago': getPaymentStatusLabel(venta.payment_status),
      'Método Pago': getPaymentMethodLabel(venta.payment_method),
      'Responsable': venta.payment_responsible || '-',
      'Productos': venta.items?.map(item =>
        `${item.fragrance_name} (${item.volume}) x${item.quantity}`
      ).join('; ') || '-'
    }));

    // Crear workbook y worksheet
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(ventasParaExcel);
    XLSX.utils.book_append_sheet(wb, ws, 'Ventas');

    // Ajustar ancho de columnas
    const colWidths = [
      { wch: 18 },  // N° Orden
      { wch: 18 },  // Fecha
      { wch: 25 },  // Cliente
      { wch: 15 },  // Teléfono
      { wch: 35 },  // Dirección
      { wch: 12 },  // Total
      { wch: 12 },  // Pagado
      { wch: 12 },  // Pendiente
      { wch: 12 },  // Estado
      { wch: 12 },  // Estado Pago
      { wch: 15 },  // Método Pago
      { wch: 12 },  // Responsable
      { wch: 50 },  // Productos
    ];
    ws['!cols'] = colWidths;

    // Generar nombre del archivo con fecha
    const fecha = new Date().toISOString().split('T')[0];
    let nombreArchivo = `ventas_${fecha}`;

    // Agregar indicador de filtros si hay alguno activo
    if (filtroStatus.value !== 'all' || filtroPaymentStatus.value !== 'all' ||
        filtroPaymentMethod.value !== 'all' || fechaInicio.value || fechaFin.value) {
      nombreArchivo += '_filtrado';
    }

    // Descargar archivo usando Blob (evita solicitud de acceso a red local)
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${nombreArchivo}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    mostrarNotificacion(`${data.data.ventas.length} ventas exportadas correctamente`, 1);
  } catch (error) {
    console.error('Error exportando a Excel:', error);
    mostrarNotificacion('Error al exportar las ventas', 0);
  } finally {
    exportingExcel.value = false;
  }
};

// Formatear fecha para Excel (sin conversión de zona horaria)
const formatDateForExcel = (date) => {
  if (!date) return '-';

  let d = new Date(date);

  if (typeof date === 'string' && !date.endsWith('Z') && !date.includes('+')) {
    d = new Date(date + 'Z');
  }

  if (isNaN(d.getTime())) return '-';

  return d.toLocaleString('es-CO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
};

// Lifecycle
onMounted(() => {
  loadTodasVentas();
});
</script>

<template>
  <div class="adminVentas">
    <!-- Header -->
    <div class="adminCard">
      <div class="adminCardHeader">
        <h3>
          <i class="fas fa-chart-line" style="margin-right: 0.5rem;"></i>
          Gestión de Ventas
        </h3>
      </div>

      <!-- Tabs -->
      <div class="ventasTabs">
        <button
          :class="['ventasTab', { active: activeTab === 'todas' }]"
          @click="changeTab('todas')"
        >
          <i class="fas fa-list"></i>
          Todas las Ventas
        </button>
        <button
          :class="['ventasTab', { active: activeTab === 'cuentas' }]"
          @click="changeTab('cuentas')"
        >
          <i class="fas fa-file-invoice-dollar"></i>
          Cuentas por Cobrar
          <span v-if="cuentasPorCobrar.length > 0" class="ventasTabBadge">
            {{ cuentasPorCobrar.length }}
          </span>
        </button>
      </div>
    </div>

    <!-- Estadísticas (solo en tab 'todas') -->
    <div v-if="activeTab === 'todas'" class="adminStatsGrid">
      <div class="adminStatCard">
        <h3>{{ formatPrice(estadisticas.total_ventas) }}</h3>
        <p>Total Ventas</p>
      </div>
      <div class="adminStatCard">
        <h3>{{ formatPrice(estadisticas.ventas_pagadas) }}</h3>
        <p>Ventas Pagadas</p>
      </div>
      <div class="adminStatCard">
        <h3>{{ formatPrice(estadisticas.ventas_pendientes) }}</h3>
        <p>Pendientes de Pago</p>
      </div>
      <div class="adminStatCard">
        <h3>{{ pagination.total }}</h3>
        <p>Total Órdenes</p>
      </div>
    </div>

    <!-- Total Pendiente (solo en tab 'cuentas') -->
    <div v-if="activeTab === 'cuentas'" class="adminStatsGrid">
      <div class="adminStatCard" style="grid-column: 1 / -1;">
        <h3 style="color: var(--color-warning);">{{ formatPrice(totalPendienteCobrar) }}</h3>
        <p>Total Pendiente por Cobrar</p>
      </div>
    </div>

    <!-- Filtros (solo en tab 'todas') -->
    <div v-if="activeTab === 'todas'" class="adminCard">
      <div class="adminSearchBar">
        <select v-model="filtroStatus" @change="applyFilters">
          <option value="all">Todos los estados</option>
          <option value="pending">Pendiente</option>
          <option value="confirmed">Confirmado</option>
          <option value="processing">En proceso</option>
          <option value="finished">Finalizado</option>
          <option value="shipped">Enviado</option>
          <option value="delivered">Entregado</option>
          <option value="cancelled">Cancelado</option>
        </select>

        <select v-model="filtroPaymentStatus" @change="applyFilters">
          <option value="all">Estado de pago</option>
          <option value="pending">Pendiente</option>
          <option value="paid">Pagado</option>
          <option value="failed">Fallido</option>
          <option value="refunded">Reembolsado</option>
        </select>

        <select v-model="filtroPaymentMethod" @change="applyFilters">
          <option value="all">Método de pago</option>
          <option value="efectivo">Efectivo</option>
          <option value="transferencia">Transferencia</option>
          <option value="credito">Crédito</option>
          <option value="mercadopago">Mercado Pago</option>
        </select>

        <input type="date" v-model="fechaInicio" @change="applyFilters" placeholder="Desde" />
        <input type="date" v-model="fechaFin" @change="applyFilters" placeholder="Hasta" />

        <button @click="resetFilters" class="adminBtn adminBtnSecondary">
          <i class="fas fa-undo"></i>
          Limpiar
        </button>

        <button
          @click="exportToExcel"
          :disabled="exportingExcel || loading"
          class="adminBtn adminBtnPrimary exportBtn"
        >
          <i :class="exportingExcel ? 'fas fa-spinner fa-spin' : 'fas fa-file-excel'"></i>
          {{ exportingExcel ? 'Exportando...' : 'Exportar Excel' }}
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="adminLoading">
      <div class="adminSpinner"></div>
    </div>

    <!-- Tabla de Todas las Ventas -->
    <div v-else-if="activeTab === 'todas'" class="adminCard">
      <div v-if="ventas.length > 0" class="adminTableWrapper">
        <table class="adminTable">
          <thead>
            <tr>
              <th>N° Orden</th>
              <th>Fecha</th>
              <th>Cliente</th>
              <th>Total</th>
              <th>Pagado</th>
              <th>Estado</th>
              <th>Pago</th>
              <th>Método</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="venta in ventas" :key="venta.id">
              <td>
                <strong>{{ venta.order_number }}</strong>
              </td>
              <td>{{ formatDate(venta.createdAt) }}</td>
              <td>
                <div>{{ getCustomerName(venta) }}</div>
                <small style="color: #999;">{{ getCustomerPhone(venta) }}</small>
              </td>
              <td>
                <strong>{{ formatPrice(venta.total) }}</strong>
              </td>
              <td>
                <span :style="{ color: parseFloat(venta.amount_paid) >= parseFloat(venta.total) ? '#6B9B6B' : '#C4A35A' }">
                  {{ formatPrice(venta.amount_paid || 0) }}
                </span>
              </td>
              <td>
                <span :style="{
                  background: getStatusColor(venta.status),
                  color: 'white',
                  padding: '0.25rem 0.5rem',
                  borderRadius: '3px',
                  fontSize: '0.75rem'
                }">
                  {{ getStatusLabel(venta.status) }}
                </span>
              </td>
              <td>
                <span :style="{
                  background: getPaymentStatusColor(venta.payment_status),
                  color: 'white',
                  padding: '0.25rem 0.5rem',
                  borderRadius: '3px',
                  fontSize: '0.75rem'
                }">
                  {{ getPaymentStatusLabel(venta.payment_status) }}
                </span>
              </td>
              <td>
                <span style="background: #e9ecef; padding: 0.25rem 0.5rem; border-radius: 3px; font-size: 0.75rem;">
                  {{ getPaymentMethodLabel(venta.payment_method) }}
                </span>
              </td>
              <td>
                <div class="adminTableActions">
                  <button @click="viewOrderDetails(venta)" class="adminBtn adminBtnSmall adminBtnSecondary">
                    <i class="fas fa-eye"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="emptyState">
        <i class="fas fa-inbox" style="font-size: 3rem; color: #ccc; margin-bottom: 1rem;"></i>
        <p>No hay ventas registradas</p>
      </div>
    </div>

    <!-- Tabla de Cuentas por Cobrar -->
    <div v-else-if="activeTab === 'cuentas'" class="adminCard">
      <div v-if="cuentasPorCobrar.length > 0" class="adminTableWrapper">
        <table class="adminTable">
          <thead>
            <tr>
              <th>N° Orden</th>
              <th>Fecha</th>
              <th>Cliente</th>
              <th>Total</th>
              <th>Pagado</th>
              <th>Pendiente</th>
              <th>Abonos</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="cuenta in cuentasPorCobrar" :key="cuenta.id">
              <td>
                <strong>{{ cuenta.order_number }}</strong>
              </td>
              <td>{{ formatDate(cuenta.createdAt) }}</td>
              <td>
                <div>{{ getCustomerName(cuenta) }}</div>
                <small style="color: #999;">{{ getCustomerPhone(cuenta) }}</small>
              </td>
              <td>
                <strong>{{ formatPrice(cuenta.total) }}</strong>
              </td>
              <td style="color: #6B9B6B;">
                {{ formatPrice(cuenta.amount_paid || 0) }}
              </td>
              <td>
                <strong style="color: #B56B6B;">
                  {{ formatPrice(cuenta.saldo_pendiente) }}
                </strong>
              </td>
              <td>
                <span style="background: #e9ecef; padding: 0.25rem 0.5rem; border-radius: 3px; font-size: 0.75rem;">
                  {{ cuenta.paymentRecords?.length || 0 }} abono(s)
                </span>
              </td>
              <td>
                <div class="adminTableActions">
                  <button @click="viewOrderDetails(cuenta)" class="adminBtn adminBtnSmall adminBtnSecondary">
                    <i class="fas fa-eye"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="emptyState">
        <i class="fas fa-check-circle" style="font-size: 3rem; color: #6B9B6B; margin-bottom: 1rem;"></i>
        <p>No hay cuentas pendientes por cobrar</p>
      </div>
    </div>

    <!-- Modal de Detalles -->
    <div v-if="showModal" class="adminModal" @click.self="closeModal">
      <div class="adminModalContent" style="max-width: 700px;">
        <div class="adminModalHeader">
          <h3>
            <i class="fas fa-file-invoice" style="margin-right: 0.5rem;"></i>
            Orden {{ selectedOrder?.order_number }}
          </h3>
          <button @click="closeModal" class="adminCloseBtn">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div v-if="selectedOrder" class="orderDetails">
          <!-- Info general -->
          <div class="orderInfoGrid">
            <div class="orderInfoItem">
              <label>Cliente</label>
              <p>{{ getCustomerName(selectedOrder) }}</p>
            </div>
            <div class="orderInfoItem">
              <label>Teléfono</label>
              <p>{{ getCustomerPhone(selectedOrder) }}</p>
            </div>
            <div class="orderInfoItem">
              <label>Fecha</label>
              <p>{{ formatDate(selectedOrder.createdAt) }}</p>
            </div>
            <div class="orderInfoItem">
              <label>Estado</label>
              <span :style="{
                background: getStatusColor(selectedOrder.status),
                color: 'white',
                padding: '0.25rem 0.5rem',
                borderRadius: '3px',
                fontSize: '0.75rem'
              }">
                {{ getStatusLabel(selectedOrder.status) }}
              </span>
            </div>
          </div>

          <!-- Items -->
          <h4 style="margin: 1.5rem 0 0.75rem; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.1em; color: #6B6B6B;">
            Items de la Orden
          </h4>
          <div class="orderItemsList">
            <div v-for="item in selectedOrder.items" :key="item.id" class="orderItem">
              <div class="orderItemInfo">
                <strong>{{ item.fragrance_name }}</strong>
                <span style="color: #999;"> / {{ item.house_name }}</span>
                <div style="font-size: 0.8rem; color: #666;">
                  {{ item.category }} - {{ item.volume }} | Cant: {{ item.quantity }}
                </div>
              </div>
              <div class="orderItemPrice">
                {{ formatPrice(item.total_price) }}
              </div>
            </div>
          </div>

          <!-- Totales -->
          <div class="orderTotals">
            <div class="orderTotalRow">
              <span>Subtotal:</span>
              <span>{{ formatPrice(selectedOrder.subtotal) }}</span>
            </div>
            <div v-if="selectedOrder.discount_amount > 0" class="orderTotalRow">
              <span>Descuento:</span>
              <span style="color: #6B9B6B;">-{{ formatPrice(selectedOrder.discount_amount) }}</span>
            </div>
            <div class="orderTotalRow" style="font-weight: bold; font-size: 1.1rem;">
              <span>Total:</span>
              <span>{{ formatPrice(selectedOrder.total) }}</span>
            </div>
            <div class="orderTotalRow" style="color: #6B9B6B;">
              <span>Pagado:</span>
              <span>{{ formatPrice(selectedOrder.amount_paid || 0) }}</span>
            </div>
            <div v-if="selectedOrder.saldo_pendiente > 0" class="orderTotalRow" style="color: #B56B6B; font-weight: bold;">
              <span>Pendiente:</span>
              <span>{{ formatPrice(selectedOrder.saldo_pendiente) }}</span>
            </div>
          </div>

          <!-- Historial de Pagos -->
          <div v-if="selectedOrder.paymentRecords?.length > 0">
            <h4 style="margin: 1.5rem 0 0.75rem; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.1em; color: #6B6B6B;">
              Historial de Pagos
            </h4>
            <div class="paymentsList">
              <div v-for="payment in selectedOrder.paymentRecords" :key="payment.id" class="paymentItem">
                <div class="paymentInfo">
                  <strong>{{ formatPrice(payment.amount) }}</strong>
                  <span style="color: #999;"> - {{ formatDate(payment.createdAt) }}</span>
                  <div v-if="payment.registeredByUser" style="font-size: 0.75rem; color: #666;">
                    Registrado por: {{ payment.registeredByUser.first_name }} {{ payment.registeredByUser.last_name }}
                  </div>
                  <div v-if="payment.notes" style="font-size: 0.8rem; color: #666; margin-top: 0.25rem;">
                    {{ payment.notes }}
                  </div>
                </div>
                <a :href="payment.receipt_url" target="_blank" class="adminBtn adminBtnSmall adminBtnSecondary">
                  <i class="fas fa-file-image"></i>
                  Ver
                </a>
              </div>
            </div>
          </div>
        </div>

        <div class="adminModalActions">
          <button @click="closeModal" class="adminBtn adminBtnSecondary">
            Cerrar
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.adminVentas {
  width: 100%;
}

.ventasTabs {
  display: flex;
  gap: 0.5rem;
  margin-top: 1rem;
}

.ventasTab {
  padding: 0.75rem 1.25rem;
  border: 1px solid #E8E8E8;
  background: white;
  color: #6B6B6B;
  border-radius: 2px;
  cursor: pointer;
  font-size: 0.875rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.2s ease;
}

.ventasTab:hover {
  border-color: #2C2C2C;
  color: #2C2C2C;
}

.ventasTab.active {
  background: #2C2C2C;
  color: white;
  border-color: #2C2C2C;
}

.ventasTabBadge {
  background: #B56B6B;
  color: white;
  padding: 0.1rem 0.4rem;
  border-radius: 10px;
  font-size: 0.7rem;
  font-weight: bold;
}

.emptyState {
  text-align: center;
  padding: 3rem;
  color: #999;
}

.orderDetails {
  max-height: 60vh;
  overflow-y: auto;
}

.orderInfoGrid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
  padding: 1rem;
  background: #FAFAFA;
  border-radius: 4px;
  margin-bottom: 1rem;
}

.orderInfoItem label {
  display: block;
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #9A9A9A;
  margin-bottom: 0.25rem;
}

.orderInfoItem p {
  margin: 0;
  color: #2C2C2C;
}

.orderItemsList {
  border: 1px solid #E8E8E8;
  border-radius: 4px;
  overflow: hidden;
}

.orderItem {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #E8E8E8;
}

.orderItem:last-child {
  border-bottom: none;
}

.orderItemPrice {
  font-weight: bold;
  white-space: nowrap;
}

.orderTotals {
  margin-top: 1rem;
  padding: 1rem;
  background: #FAFAFA;
  border-radius: 4px;
}

.orderTotalRow {
  display: flex;
  justify-content: space-between;
  padding: 0.5rem 0;
  border-bottom: 1px solid #E8E8E8;
}

.orderTotalRow:last-child {
  border-bottom: none;
}

.paymentsList {
  border: 1px solid #E8E8E8;
  border-radius: 4px;
  overflow: hidden;
}

.paymentItem {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #E8E8E8;
}

.paymentItem:last-child {
  border-bottom: none;
}

.exportBtn {
  margin-left: auto;
  background: #217346 !important;
  border-color: #217346 !important;
}

.exportBtn:hover:not(:disabled) {
  background: #1a5c38 !important;
  border-color: #1a5c38 !important;
}

.exportBtn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.exportBtn i {
  margin-right: 0.5rem;
}

@media screen and (max-width: 768px) {
  .ventasTabs {
    flex-direction: column;
  }

  .orderInfoGrid {
    grid-template-columns: 1fr;
  }

  .exportBtn {
    margin-left: 0;
    width: 100%;
    margin-top: 0.5rem;
  }
}
</style>
