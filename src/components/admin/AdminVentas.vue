<script setup>
import vTableCards from '@/js/directives/tableCards.js';
import { ref, onMounted, computed } from 'vue';
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js';
import { erpFetch } from '@/js/utils/erpApi.js';
import SkTable from '@/components/skeleton/SkTable.vue';
import SkAdminStats from '@/components/skeleton/SkAdminStats.vue';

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

// Primera carga de cada pestaña: hasta que llega se ve el skeleton (también cuando "loading" aún
// no ha subido, o lo baja la carga de la otra pestaña). Los filtros no vuelven a mostrar las
// tarjetas de totales en skeleton: se actualizan en su sitio, la tabla sí se recarga.
const todasLoaded = ref(false);
const cuentasLoaded = ref(false);
const tableLoading = computed(() =>
  loading.value || !(activeTab.value === 'todas' ? todasLoaded.value : cuentasLoaded.value)
);

// Skeleton: mismas tarjetas de totales y columnas que las tablas reales. La pantalla no pagina
// ni manda "limit", así que se usan 8 filas
const skStatsTodas = [
  { label: 'Total Ventas', w: '8rem' },
  { label: 'Ventas Pagadas', w: '8rem' },
  { label: 'Pendientes de Pago', w: '8rem' },
  { label: 'Total Órdenes', w: '3rem' }
];
const skStatsCuentas = [
  { label: 'Total Pendiente por Cobrar', w: '8rem', wide: true }
];
const skColumnsTodas = [
  { label: 'N° Orden', kind: 'primary', w: '2.75rem' },
  { label: 'Fecha', w: '4rem' },
  { label: 'Cliente', kind: 'wide', w: '4.75rem' },
  { label: 'Total', w: '4.5rem' },
  { label: 'Pagado', w: '4rem' },
  { label: 'Estado', kind: 'badge', w: '5rem' },
  { label: 'Pago', kind: 'badge', w: '5rem' },
  { label: 'Método', kind: 'badge', w: '5.5rem' },
  { label: 'Acciones', kind: 'actions', n: 1 }
];
const skColumnsCuentas = [
  { label: 'N° Orden', kind: 'primary', w: '2.75rem' },
  { label: 'Fecha', w: '3.5rem' },
  { label: 'Cliente', kind: 'wide', w: '4.75rem' },
  { label: 'Total', w: '4.5rem' },
  { label: 'Pagado', w: '4rem' },
  { label: 'Pendiente', w: '4.5rem' },
  { label: 'Abonos', kind: 'badge', w: '5rem' },
  { label: 'Acciones', kind: 'actions', n: 1 }
];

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

const getStatusTone = (status) => {
  const tones = {
    pending: 'warning',
    confirmed: 'info',
    processing: 'info',
    shipped: 'info',
    finished: 'success',
    delivered: 'success',
    cancelled: 'danger'
  };
  return tones[status] || 'neutral';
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

const getPaymentTone = (status) => {
  const tones = {
    pending: 'warning',
    paid: 'success',
    failed: 'danger',
    refunded: 'neutral'
  };
  return tones[status] || 'neutral';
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
    todasLoaded.value = true;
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
    cuentasLoaded.value = true;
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

// Función para escapar valores CSV
const escapeCSV = (value) => {
  if (value === null || value === undefined) return '';
  const str = String(value);
  // Si contiene coma, comillas o salto de línea, envolver en comillas
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const exportToExcel = async () => {
  exportingExcel.value = true;

  try {
    // Construir parámetros con los filtros actuales
    const params = new URLSearchParams();
    params.append('limit', '10000');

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

    // Encabezados CSV
    const headers = [
      'N° Orden', 'Fecha', 'Cliente', 'Teléfono', 'Dirección',
      'Total', 'Pagado', 'Pendiente', 'Estado', 'Estado Pago',
      'Método Pago', 'Responsable', 'Productos'
    ];

    // Filas de datos
    const rows = data.data.ventas.map(venta => [
      venta.order_number,
      formatDateForExcel(venta.createdAt),
      getCustomerName(venta),
      getCustomerPhone(venta),
      venta.shipping_address?.address || '-',
      parseFloat(venta.total),
      parseFloat(venta.amount_paid || 0),
      parseFloat(venta.total) - parseFloat(venta.amount_paid || 0),
      getStatusLabel(venta.status),
      getPaymentStatusLabel(venta.payment_status),
      getPaymentMethodLabel(venta.payment_method),
      venta.payment_responsible || '-',
      venta.items?.map(item =>
        `${item.fragrance_name} (${item.volume}) x${item.quantity}`
      ).join('; ') || '-'
    ]);

    // Construir CSV
    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...rows.map(row => row.map(escapeCSV).join(','))
    ].join('\n');

    // Agregar BOM para que Excel reconozca UTF-8
    const BOM = '\uFEFF';
    const csvWithBOM = BOM + csvContent;

    // Generar nombre del archivo
    const fecha = new Date().toISOString().split('T')[0];
    let nombreArchivo = `ventas_${fecha}`;

    if (filtroStatus.value !== 'all' || filtroPaymentStatus.value !== 'all' ||
        filtroPaymentMethod.value !== 'all' || fechaInicio.value || fechaFin.value) {
      nombreArchivo += '_filtrado';
    }

    // Descargar archivo CSV
    const blob = new Blob([csvWithBOM], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${nombreArchivo}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    mostrarNotificacion(`${data.data.ventas.length} ventas exportadas correctamente`, 1);
  } catch (error) {
    console.error('Error exportando ventas:', error);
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
    <SkAdminStats
      v-if="activeTab === 'todas' && !todasLoaded"
      :items="skStatsTodas"
      label="Cargando las estadísticas de ventas"
    />
    <div v-else-if="activeTab === 'todas'" class="adminStatsGrid">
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
    <SkAdminStats
      v-if="activeTab === 'cuentas' && !cuentasLoaded"
      :items="skStatsCuentas"
      label="Cargando el total pendiente por cobrar"
    />
    <div v-else-if="activeTab === 'cuentas'" class="adminStatsGrid">
      <div class="adminStatCard" style="grid-column: 1 / -1;">
        <h3 class="adminTextWarning">{{ formatPrice(totalPendienteCobrar) }}</h3>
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
          <i :class="exportingExcel ? 'fas fa-spinner fa-spin' : 'fas fa-file-csv'"></i>
          {{ exportingExcel ? 'Exportando...' : 'Exportar CSV' }}
        </button>
      </div>
    </div>

    <!-- Loading: skeleton con las columnas de la tabla de cada pestaña -->
    <div v-if="tableLoading" class="adminCard">
      <SkTable v-if="activeTab === 'todas'" :columns="skColumnsTodas" :rows="8" label="Cargando ventas" />
      <SkTable v-else :columns="skColumnsCuentas" :rows="8" label="Cargando cuentas por cobrar" />
    </div>

    <!-- Tabla de Todas las Ventas -->
    <div v-else-if="activeTab === 'todas'" class="adminCard">
      <div v-if="ventas.length > 0" class="adminTableWrapper">
        <table class="adminTable" v-table-cards>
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
              <td class="adminCell--primary" data-label="N° Orden">
                <strong>{{ venta.order_number }}</strong>
              </td>
              <td data-label="Fecha">{{ formatDate(venta.createdAt) }}</td>
              <td class="adminCell--wide" data-label="Cliente">
                <div>{{ getCustomerName(venta) }}</div>
                <small class="adminFaint">{{ getCustomerPhone(venta) }}</small>
              </td>
              <td data-label="Total">
                <strong>{{ formatPrice(venta.total) }}</strong>
              </td>
              <td data-label="Pagado">
                <span :class="parseFloat(venta.amount_paid) >= parseFloat(venta.total) ? 'adminTextSuccess' : 'adminTextWarning'">
                  {{ formatPrice(venta.amount_paid || 0) }}
                </span>
              </td>
              <td data-label="Estado">
                <span class="adminBadge" :class="`adminBadge--${getStatusTone(venta.status)}`">
                  {{ getStatusLabel(venta.status) }}
                </span>
              </td>
              <td data-label="Pago">
                <span class="adminBadge" :class="`adminBadge--${getPaymentTone(venta.payment_status)}`">
                  {{ getPaymentStatusLabel(venta.payment_status) }}
                </span>
              </td>
              <td data-label="Método">
                <span class="adminBadge adminBadge--neutral">
                  {{ getPaymentMethodLabel(venta.payment_method) }}
                </span>
              </td>
              <td class="adminCell--actions" data-label="Acciones">
                <div class="adminTableActions">
                  <button @click="viewOrderDetails(venta)" class="adminBtn adminBtnSmall adminBtnSecondary" title="Ver detalle" aria-label="Ver detalle">
                    <i class="fas fa-eye"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="emptyState">
        <i class="fas fa-inbox adminEmpty__icon"></i>
        <p>No hay ventas registradas</p>
      </div>
    </div>

    <!-- Tabla de Cuentas por Cobrar -->
    <div v-else-if="activeTab === 'cuentas'" class="adminCard">
      <div v-if="cuentasPorCobrar.length > 0" class="adminTableWrapper">
        <table class="adminTable" v-table-cards>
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
              <td class="adminCell--primary" data-label="N° Orden">
                <strong>{{ cuenta.order_number }}</strong>
              </td>
              <td data-label="Fecha">{{ formatDate(cuenta.createdAt) }}</td>
              <td class="adminCell--wide" data-label="Cliente">
                <div>{{ getCustomerName(cuenta) }}</div>
                <small class="adminFaint">{{ getCustomerPhone(cuenta) }}</small>
              </td>
              <td data-label="Total">
                <strong>{{ formatPrice(cuenta.total) }}</strong>
              </td>
              <td class="adminTextSuccess" data-label="Pagado">
                {{ formatPrice(cuenta.amount_paid || 0) }}
              </td>
              <td data-label="Pendiente">
                <strong class="adminTextDanger">
                  {{ formatPrice(cuenta.saldo_pendiente) }}
                </strong>
              </td>
              <td data-label="Abonos">
                <span class="adminBadge adminBadge--neutral">
                  {{ cuenta.paymentRecords?.length || 0 }} abono(s)
                </span>
              </td>
              <td class="adminCell--actions" data-label="Acciones">
                <div class="adminTableActions">
                  <button @click="viewOrderDetails(cuenta)" class="adminBtn adminBtnSmall adminBtnSecondary" title="Ver detalle" aria-label="Ver detalle">
                    <i class="fas fa-eye"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="emptyState">
        <i class="fas fa-check-circle adminEmpty__icon" style="color: #6B9B6B;"></i>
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
              <span class="adminBadge" :class="`adminBadge--${getStatusTone(selectedOrder.status)}`">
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
                <span class="adminFaint"> / {{ item.house_name }}</span>
                <div class="adminFaint">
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
              <span class="adminTextSuccess">-{{ formatPrice(selectedOrder.discount_amount) }}</span>
            </div>
            <div class="orderTotalRow" style="font-weight: bold; font-size: 1.1rem;">
              <span>Total:</span>
              <span>{{ formatPrice(selectedOrder.total) }}</span>
            </div>
            <div class="orderTotalRow adminTextSuccess">
              <span>Pagado:</span>
              <span>{{ formatPrice(selectedOrder.amount_paid || 0) }}</span>
            </div>
            <div v-if="selectedOrder.saldo_pendiente > 0" class="orderTotalRow adminTextDanger" style="font-weight: bold;">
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
                  <span class="adminFaint"> - {{ formatDate(payment.createdAt) }}</span>
                  <div v-if="payment.registeredByUser" class="adminFaint" style="font-size: 0.75rem;">
                    Registrado por: {{ payment.registeredByUser.first_name }} {{ payment.registeredByUser.last_name }}
                  </div>
                  <div v-if="payment.notes" class="adminFaint" style="margin-top: 0.25rem;">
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
  color: #6B6B6B;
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
  color: #6B6B6B;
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
