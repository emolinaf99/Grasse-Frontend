<script setup>
import { ref, computed, onMounted } from 'vue';
import { useUserStore } from '@/js/stores/userLogged.js';
import { useRouter } from 'vue-router';
import SkRegion from '@/components/skeleton/SkRegion.vue';
import SkBlock from '@/components/skeleton/SkBlock.vue';

const userStore = useUserStore();
const router = useRouter();
const userRole = computed(() => userStore.getUserRole);

// Estado
const pedidos = ref([]);
const loading = ref(true); // empieza cargando: el skeleton se ve desde el primer cuadro
const loaded = ref(false); // true cuando llegó la primera respuesta (con o sin error)
const error = ref(null);
const total = ref(0);
const currentPage = ref(1);
const limit = 20;
const filterStatus = ref('');
const filterDateRange = ref('1month'); // Por defecto: último mes

// Opciones de rango de fechas
const dateRangeOptions = [
  { value: '7days', label: 'Últimos 7 días' },
  { value: '1month', label: 'Último mes' },
  { value: '3months', label: 'Últimos 3 meses' },
  { value: '6months', label: 'Últimos 6 meses' },
  { value: '1year', label: 'Último año' },
  { value: 'all', label: 'Todo el historial' }
];

// Computed
const isProduccion = computed(() => userRole.value === 'produccion');
const isComercial = computed(() => userRole.value === 'comercial');
const isAdmin = computed(() => userRole.value === 'admin');

const pageTitle = computed(() => {
  if (isProduccion.value) return 'Todos los Pedidos - Producción';
  if (isComercial.value) return 'Mis Ventas';
  return 'Todos los Pedidos';
});

const totalPages = computed(() => Math.ceil(total.value / limit));

// Métodos
const loadPedidos = async () => {
  loading.value = true;
  error.value = null;

  try {
    const offset = (currentPage.value - 1) * limit;

    // Construir parámetros de query
    const params = new URLSearchParams({
      limit: limit.toString(),
      offset: offset.toString()
    });

    // Agregar filtro de fecha (solo para comercial y admin, no para producción)
    if (filterDateRange.value && !isProduccion.value) {
      params.append('dateRange', filterDateRange.value);
    }

    // Agregar filtro de estado
    if (filterStatus.value) {
      params.append('status', filterStatus.value);
    }

    // Determinar endpoint según rol
    let endpoint = '';
    if (isComercial.value) {
      endpoint = `/api/erp/ventas/mis-ventas?${params.toString()}`;
    } else {
      // produccion o admin
      endpoint = `/api/erp/ventas/todos-pedidos?${params.toString()}`;
    }

    const token = localStorage.getItem('authToken');
    // Usa URL relativa - en dev pasa por proxy Vite, en prod por nginx
    const response = await fetch(`${endpoint}`, {
      credentials: 'include',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error('Error al cargar pedidos');
    }

    const data = await response.json();

    if (data.success) {
      pedidos.value = data.data.ventas || data.data.pedidos || [];
      total.value = data.data.total;
    } else {
      throw new Error(data.message || 'Error al cargar pedidos');
    }
  } catch (err) {
    console.error('Error cargando pedidos:', err);
    error.value = err.message;
  } finally {
    loading.value = false;
    loaded.value = true;
  }
};

const getStatusBadgeClass = (status) => {
  const classes = {
    'pending': 'badge-warning',
    'confirmed': 'badge-info',
    'processing': 'badge-primary',
    'finished': 'badge-finished',
    'shipped': 'badge-secondary',
    'delivered': 'badge-success',
    'cancelled': 'badge-danger'
  };
  return classes[status] || 'badge-secondary';
};

const getStatusLabel = (status) => {
  const labels = {
    'pending': 'Pendiente',
    'confirmed': 'Confirmado',
    'processing': 'En Proceso',
    'finished': 'Finalizado',
    'shipped': 'Enviado',
    'delivered': 'Entregado',
    'cancelled': 'Cancelado'
  };
  return labels[status] || status;
};

const getPaymentMethodLabel = (method) => {
  const labels = {
    'pse': 'PSE',
    'mercadopago': 'Mercado Pago',
    'wompi': 'Wompi',
    'efectivo': 'Efectivo',
    'transferencia': 'Transferencia',
    'credito': 'Crédito'
  };
  return labels[method] || method;
};

// Formatear fecha (convierte UTC del servidor a hora local del navegador)
const formatDate = (dateString) => {
  if (!dateString) return 'Fecha no disponible';

  let date = new Date(dateString);

  // Si la fecha no tiene zona horaria, interpretarla como UTC
  if (typeof dateString === 'string' && !dateString.endsWith('Z') && !dateString.includes('+')) {
    date = new Date(dateString + 'Z');
  }

  if (isNaN(date.getTime())) {
    return 'Fecha inválida';
  }

  // toLocaleString convierte automáticamente a la zona horaria del navegador
  return date.toLocaleString('es-CO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

const formatCurrency = (value) => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0
  }).format(value);
};

const nextPage = () => {
  if (currentPage.value < totalPages.value) {
    currentPage.value++;
    loadPedidos();
  }
};

const prevPage = () => {
  if (currentPage.value > 1) {
    currentPage.value--;
    loadPedidos();
  }
};

const goToPage = (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page;
    loadPedidos();
  }
};

// Computed para páginas visibles en la paginación
const visiblePages = computed(() => {
  const pages = [];
  const total = totalPages.value;
  const current = currentPage.value;
  const maxVisible = 5;

  if (total <= maxVisible) {
    // Mostrar todas las páginas
    for (let i = 1; i <= total; i++) {
      pages.push(i);
    }
  } else {
    // Mostrar páginas alrededor de la actual
    let start = Math.max(1, current - 2);
    let end = Math.min(total, start + maxVisible - 1);

    // Ajustar si estamos cerca del final
    if (end - start < maxVisible - 1) {
      start = Math.max(1, end - maxVisible + 1);
    }

    // Primera página siempre visible
    if (start > 1) {
      pages.push(1);
      if (start > 2) pages.push('...');
    }

    for (let i = start; i <= end; i++) {
      if (i !== 1 && i !== total) {
        pages.push(i);
      }
    }

    // Última página siempre visible
    if (end < total) {
      if (end < total - 1) pages.push('...');
      pages.push(total);
    }
  }

  return pages;
});

const applyFilter = () => {
  currentPage.value = 1;
  loadPedidos();
};

const toggleDetails = (index) => {
  const currentState = pedidos.value[index].showDetails;

  // Cerrar todos los pedidos
  pedidos.value.forEach((pedido) => {
    pedido.showDetails = false;
  });

  // Abrir el pedido clickeado (si estaba cerrado)
  pedidos.value[index].showDetails = !currentState;
};

const marcarComoFinalizado = async (pedido) => {
  if (!confirm(`¿Marcar el pedido ${pedido.order_number} como finalizado?`)) {
    return;
  }

  try {
    const token = localStorage.getItem('authToken');
    const response = await fetch(`/api/erp/ventas/pedido/${pedido.id}/estado`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        nuevo_estado: 'finished'
      })
    });

    const data = await response.json();

    if (!response.ok) {
      // Si hay error, mostrar el mensaje del backend
      const errorMessage = data.message || 'Error al cambiar el estado del pedido';
      alert(`⚠️ ${errorMessage}`);
      return;
    }

    if (data.success) {
      alert(`✅ Pedido ${pedido.order_number} marcado como finalizado`);
      await loadPedidos(); // Recargar pedidos
    } else {
      alert(`⚠️ ${data.message || 'Error desconocido'}`);
    }
  } catch (err) {
    console.error('Error:', err);
    alert('Error al marcar el pedido como finalizado: ' + err.message);
  }
};

const marcarComoEntregado = async (pedido) => {
  if (!confirm(`¿Confirmar que el pedido ${pedido.order_number} fue entregado al cliente?`)) {
    return;
  }

  try {
    const token = localStorage.getItem('authToken');
    const response = await fetch(`/api/erp/ventas/pedido/${pedido.id}/estado`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        nuevo_estado: 'delivered'
      })
    });

    const data = await response.json();

    if (!response.ok) {
      const errorMessage = data.message || 'Error al cambiar el estado del pedido';
      alert(`⚠️ ${errorMessage}`);
      return;
    }

    if (data.success) {
      alert(`✅ Pedido ${pedido.order_number} marcado como entregado`);
      await loadPedidos();
    } else {
      alert(`⚠️ ${data.message || 'Error desconocido'}`);
    }
  } catch (err) {
    console.error('Error:', err);
    alert('Error al marcar el pedido como entregado: ' + err.message);
  }
};

onMounted(() => {
  loadPedidos();
});
</script>

<template>
  <div class="pedidos-erp-container">
    <div class="pedidos-header">
      <h1>{{ pageTitle }}</h1>
      <p class="subtitle" v-if="isVentas">
        Aquí puedes ver todas las ventas manuales que has creado
      </p>
      <p class="subtitle" v-else>
        Vista completa de todos los pedidos del sistema (manuales y ecommerce)
      </p>
    </div>

    <!-- Filtros -->
    <div class="filters">
      <!-- Filtro de fecha (para comercial y admin, NO para producción) -->
      <div class="filter-group" v-if="!isProduccion">
        <label for="date-filter">Período:</label>
        <select id="date-filter" v-model="filterDateRange" @change="applyFilter">
          <option v-for="option in dateRangeOptions" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </select>
      </div>

      <!-- Filtro de estado (para todos los roles) -->
      <div class="filter-group">
        <label for="status-filter">Estado:</label>
        <select id="status-filter" v-model="filterStatus" @change="applyFilter">
          <option value="">Todos</option>
          <!-- Opciones para Producción: solo confirmed, processing, finished -->
          <template v-if="isProduccion">
            <option value="confirmed">Confirmado</option>
            <option value="processing">En Proceso</option>
            <option value="finished">Finalizado</option>
          </template>
          <!-- Opciones para Comercial: todos los estados -->
          <template v-else-if="isComercial">
            <option value="pending">Pendiente</option>
            <option value="confirmed">Confirmado</option>
            <option value="processing">En Proceso</option>
            <option value="finished">Finalizado</option>
            <option value="shipped">Enviado</option>
            <option value="delivered">Entregado</option>
            <option value="cancelled">Cancelado</option>
          </template>
          <!-- Opciones para Admin: todos los estados -->
          <template v-else-if="isAdmin">
            <option value="pending">Pendiente</option>
            <option value="confirmed">Confirmado</option>
            <option value="processing">En Proceso</option>
            <option value="finished">Finalizado</option>
            <option value="shipped">Enviado</option>
            <option value="delivered">Entregado</option>
            <option value="cancelled">Cancelado</option>
          </template>
        </select>
      </div>

      <!-- Resumen de resultados -->
      <div class="filter-summary">
        <span class="total-count">
          <SkRegion v-if="!loaded" tag="span" label=""><SkBlock inline w="4.5rem" h="0.8em" /></SkRegion>
          <template v-else>{{ total }} pedido{{ total !== 1 ? 's' : '' }}</template>
        </span>
      </div>
    </div>

    <!-- Skeleton: mismas tarjetas (con el encabezado cerrado) que las de la lista real -->
    <SkRegion v-if="loading" class="pedidos-list" label="Cargando pedidos">
      <div v-for="n in 6" :key="n" class="pedido-card">
        <div class="pedido-header">
          <div class="pedido-info">
            <h3><SkBlock inline w="8.5rem" h="0.8em" strong /></h3>
            <SkBlock w="6.25rem" h="1.665rem" pill />
          </div>
          <div class="pedido-meta">
            <p class="date"><SkBlock inline w="10.5rem" h="0.8em" /></p>
            <p class="total"><SkBlock inline w="6rem" h="0.8em" strong /></p>
          </div>
          <i class="fas fa-chevron-down toggle-icon"></i>
        </div>
      </div>
    </SkRegion>

    <!-- Error -->
    <div v-else-if="error" class="error-message">
      <i class="fas fa-exclamation-triangle"></i>
      {{ error }}
      <button @click="loadPedidos" class="btn-retry">Reintentar</button>
    </div>

    <!-- Lista de pedidos -->
    <div v-else-if="pedidos.length > 0" class="pedidos-list">
      <div v-for="(pedido, index) in pedidos" :key="pedido.id" class="pedido-card">
        <div class="pedido-header" @click="toggleDetails(index)">
          <div class="pedido-info">
            <h3>{{ pedido.order_number }}</h3>
            <span :class="['badge', getStatusBadgeClass(pedido.status)]">
              {{ getStatusLabel(pedido.status) }}
            </span>
          </div>
          <div class="pedido-meta">
            <p class="date">{{ formatDate(pedido.createdAt || pedido.created_at) }}</p>
            <p class="total">{{ formatCurrency(pedido.total) }}</p>
          </div>
          <i class="fas fa-chevron-down toggle-icon" :class="{ rotated: pedido.showDetails }"></i>
        </div>

        <div v-if="pedido.showDetails" class="pedido-details">
          <div class="details-grid">
            <div class="detail-item">
              <strong>Cliente:</strong>
              <p>{{ pedido.shipping_address?.name || pedido.customer_email }}</p>
            </div>
            <div class="detail-item">
              <strong>Método de Pago:</strong>
              <p>{{ getPaymentMethodLabel(pedido.payment_method) }}</p>
            </div>
            <div class="detail-item" v-if="pedido.payment_responsible">
              <strong>Responsable:</strong>
              <p>{{ pedido.payment_responsible }}</p>
            </div>
            <div class="detail-item">
              <strong>Método de Entrega:</strong>
              <p>{{ pedido.delivery_method === 'envio' ? 'Envío' : 'Recogida' }}</p>
            </div>
            <div class="detail-item">
              <strong>Subtotal:</strong>
              <p>{{ formatCurrency(pedido.subtotal) }}</p>
            </div>
            <div class="detail-item" v-if="pedido.discount_amount > 0">
              <strong>Descuento:</strong>
              <p>{{ formatCurrency(pedido.discount_amount) }}</p>
            </div>
          </div>

          <!-- Items del pedido -->
          <div class="items-section" v-if="pedido.items && pedido.items.length > 0">
            <h4>Productos ({{ pedido.items.length }})</h4>
            <div class="product-cards">
              <div v-for="item in pedido.items" :key="item.id" class="product-card-item">
                <div class="product-header">
                  <div class="product-name">
                    <span class="house-tag">{{ item.house_name }}</span>
                    <h5>{{ item.fragrance_name }}</h5>
                  </div>
                  <div class="product-quantity">
                    <span class="qty-badge">×{{ item.quantity }}</span>
                  </div>
                </div>

                <div class="product-details-grid">
                  <div class="product-detail">
                    <span class="detail-label">Categoría</span>
                    <span class="detail-value">{{ item.category }}</span>
                  </div>
                  <div class="product-detail">
                    <span class="detail-label">Volumen</span>
                    <span class="detail-value">{{ item.volume }}</span>
                  </div>
                  <div class="product-detail">
                    <span class="detail-label">Género</span>
                    <span class="detail-value">{{ item.gender }}</span>
                  </div>
                  <div class="product-detail">
                    <span class="detail-label">P. Unitario</span>
                    <span class="detail-value">{{ formatCurrency(item.unit_price) }}</span>
                  </div>
                </div>

                <div class="product-total">
                  <span class="total-label">Total</span>
                  <span class="total-value">{{ formatCurrency(item.total_price) }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Notas -->
          <div class="notes-section" v-if="pedido.notes">
            <h4>Notas</h4>
            <p>{{ pedido.notes }}</p>
          </div>

          <!-- Acciones de Edición (comercial y admin) -->
          <div class="acciones-edicion" v-if="(isComercial || isAdmin) && ['confirmed', 'processing'].includes(pedido.status)">
            <button @click="router.push(`/editar-orden/${pedido.id}`)" class="btn-editar">
              <i class="fas fa-pen"></i>
              Editar Orden
            </button>
            <p class="accion-descripcion">
              Puedes cambiar fragancias o productos (si el precio es igual)
            </p>
          </div>

          <!-- Acciones de Producción -->
          <div class="acciones-produccion" v-if="isProduccion && pedido.status === 'processing'">
            <button @click="marcarComoFinalizado(pedido)" class="btn-finalizar">
              <i class="fas fa-check-circle"></i>
              Marcar como Finalizado
            </button>
            <p class="accion-descripcion">
              Marca este pedido como finalizado cuando la producción esté completa
            </p>
          </div>

          <!-- Acciones de Entrega (comercial y admin) -->
          <div class="acciones-entrega" v-if="(isComercial || isAdmin) && pedido.status === 'shipped'">
            <button @click="marcarComoEntregado(pedido)" class="btn-entregado">
              <i class="fas fa-box-open"></i>
              Marcar como Entregado
            </button>
            <p class="accion-descripcion">
              Confirma que el cliente recibió el pedido
            </p>
          </div>
        </div>
      </div>

      <!-- Paginación mejorada -->
      <div class="pagination" v-if="totalPages > 1">
        <button @click="prevPage" :disabled="currentPage === 1" class="btn-page btn-nav">
          <i class="fas fa-chevron-left"></i>
        </button>

        <div class="page-numbers">
          <template v-for="page in visiblePages" :key="page">
            <span v-if="page === '...'" class="page-ellipsis">...</span>
            <button
              v-else
              @click="goToPage(page)"
              :class="['btn-page-number', { active: page === currentPage }]"
            >
              {{ page }}
            </button>
          </template>
        </div>

        <button @click="nextPage" :disabled="currentPage === totalPages" class="btn-page btn-nav">
          <i class="fas fa-chevron-right"></i>
        </button>

        <span class="page-info-text">
          {{ (currentPage - 1) * limit + 1 }}-{{ Math.min(currentPage * limit, total) }} de {{ total }}
        </span>
      </div>
    </div>

    <!-- Sin pedidos -->
    <div v-else class="no-pedidos">
      <i class="fas fa-box-open"></i>
      <h3>No hay pedidos</h3>
      <p v-if="isVentas">Aún no has creado ninguna venta manual</p>
      <p v-else>No se encontraron pedidos en el sistema</p>
    </div>
  </div>
</template>

<style scoped>
/* Variables del sistema de diseño minimalista */
:root {
  --color-dark: #2C2C2C;
  --color-medium: #6B6B6B;
  --color-light: #9A9A9A;
  --color-border: #E8E8E8;
  --color-bg: #FAFAFA;
  --color-white: #FFFFFF;
  --color-accent: #A58A79;
  --color-accent-hover: #8B7366;
  --color-success: #6B9B6B;
  --color-danger: #B56B6B;
  --color-warning: #C4A35A;
}

.pedidos-erp-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  animation: fadeInUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) forwards;
  margin-top: 7rem;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.pedidos-header {
  margin-bottom: 2.5rem;
  text-align: center;
  animation: fadeInUp 0.5s cubic-bezier(0.4, 0, 0.2, 1) 0.1s forwards;
  opacity: 0;
}

.pedidos-header h1 {
  color: var(--color-dark);
  font-size: 2rem;
  font-weight: 300;
  letter-spacing: 0.04em;
  margin-bottom: 0.75rem;
}

.subtitle {
  color: var(--color-medium);
  font-size: 0.875rem;
  font-weight: 400;
  letter-spacing: 0.02em;
}

.filters {
  background: var(--color-white);
  padding: 1.25rem 1.5rem;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  border: 1px solid var(--color-border);
  margin-bottom: 2rem;
  animation: fadeInUp 0.5s cubic-bezier(0.4, 0, 0.2, 1) 0.2s forwards;
  opacity: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.5rem;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.filter-group label {
  font-size: 0.6875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-light);
}

.filter-group select {
  padding: 0.5rem 2rem 0.5rem 0.875rem;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  font-size: 0.8125rem;
  color: var(--color-dark);
  background: var(--color-white);
  cursor: pointer;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236B6B6B' d='M6 8L2 4h8z'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.75rem center;
}

.filter-group select:focus {
  outline: none;
  border-color: var(--color-accent);
  box-shadow: 0 0 0 3px rgba(165, 138, 121, 0.1);
}

.filter-summary {
  margin-left: auto;
}

.total-count {
  font-size: 0.8125rem;
  color: var(--color-medium);
  font-weight: 400;
}

.error-message {
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--color-danger);
  color: var(--color-dark);
  padding: 1.5rem;
  border-radius: 6px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.error-message i {
  color: var(--color-danger);
}

.btn-retry {
  margin-top: 0.5rem;
  padding: 0.625rem 1.5rem;
  background: var(--color-dark);
  color: var(--color-white);
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 400;
  font-size: 0.875rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  transition: opacity 0.2s ease;
}

.btn-retry:hover {
  opacity: 0.9;
}

.pedidos-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.pedido-card {
  background: var(--color-white);
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  border: 1px solid var(--color-border);
  overflow: hidden;
  transition: box-shadow 0.35s cubic-bezier(0.4, 0, 0.2, 1), transform 0.35s cubic-bezier(0.4, 0, 0.2, 1);
}

.pedido-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
  transform: translateY(-2px);
}

.pedido-header {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1rem;
  padding: 1.5rem;
  cursor: pointer;
  border-bottom: 1px solid var(--color-border);
  transition: background-color 0.2s ease;
}

.pedido-header:hover {
  background-color: var(--color-bg);
}

.pedido-info {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.pedido-info h3 {
  margin: 0;
  color: var(--color-dark);
  font-size: 1rem;
  font-weight: 400;
  letter-spacing: 0.02em;
}

.badge {
  padding: 0.375rem 0.875rem;
  border-radius: 20px;
  font-size: 0.6875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  border: 1px solid;
}

.badge-success {
  background: rgba(107, 155, 107, 0.08);
  color: var(--color-success);
  border-color: rgba(107, 155, 107, 0.2);
}

.badge-warning {
  background: rgba(196, 163, 90, 0.08);
  color: var(--color-warning);
  border-color: rgba(196, 163, 90, 0.2);
}

.badge-danger {
  background: rgba(181, 107, 107, 0.08);
  color: var(--color-danger);
  border-color: rgba(181, 107, 107, 0.2);
}

.badge-info {
  background: rgba(165, 138, 121, 0.08);
  color: var(--color-accent);
  border-color: rgba(165, 138, 121, 0.2);
}

.badge-primary {
  background: rgba(44, 44, 44, 0.08);
  color: var(--color-dark);
  border-color: rgba(44, 44, 44, 0.2);
}

.badge-secondary {
  background: rgba(154, 154, 154, 0.08);
  color: var(--color-medium);
  border-color: rgba(154, 154, 154, 0.2);
}

.badge-finished {
  background: rgba(107, 155, 107, 0.12);
  color: #5A8A5A;
  border-color: rgba(107, 155, 107, 0.3);
}

.pedido-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.375rem;
  width: 100%;
}

.pedido-meta .date {
  color: var(--color-light);
  font-size: 0.8125rem;
  font-weight: 400;
  letter-spacing: 0.02em;
  margin: 0;
}

.pedido-meta .total {
  color: var(--color-dark);
  font-weight: 300;
  font-size: 1.25rem;
  letter-spacing: 0.02em;
  margin: 0;
}

.toggle-icon {
  color: var(--color-light);
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), color 0.2s ease;
  font-size: 0.875rem;
}

.pedido-header:hover .toggle-icon {
  color: var(--color-accent);
}

.toggle-icon.rotated {
  transform: rotate(180deg);
}

.pedido-details {
  padding: 2rem;
  background: var(--color-bg);
  animation: slideDown 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.details-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.detail-item strong {
  display: block;
  color: var(--color-medium);
  font-size: 0.6875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  margin-bottom: 0.5rem;
}

.detail-item p {
  margin: 0;
  color: var(--color-dark);
  font-size: 0.9375rem;
  font-weight: 400;
  letter-spacing: 0.01em;
}

.items-section {
  margin-top: 2rem;
}

.items-section h4 {
  color: var(--color-dark);
  font-size: 0.875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin-bottom: 1.25rem;
}

.product-cards {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.product-card-item {
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 1.25rem;
  transition: box-shadow 0.2s ease;
}

.product-card-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.product-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--color-border);
}

.product-name {
  flex: 1;
}

.house-tag {
  display: inline-block;
  font-size: 0.6875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--color-accent);
  background: rgba(165, 138, 121, 0.08);
  padding: 0.25rem 0.625rem;
  border-radius: 4px;
  margin-bottom: 0.5rem;
}

.product-name h5 {
  margin: 0;
  font-size: 1rem;
  font-weight: 400;
  color: var(--color-dark);
  letter-spacing: 0.01em;
  line-height: 1.4;
}

.qty-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2.5rem;
  height: 2.5rem;
  padding: 0 0.75rem;
  background: var(--color-dark);
  color: var(--color-white);
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 400;
  letter-spacing: 0.02em;
}

.product-details-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
  margin-bottom: 1rem;
}

.product-detail {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.detail-label {
  font-size: 0.6875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--color-medium);
}

.detail-value {
  font-size: 0.875rem;
  font-weight: 400;
  color: var(--color-dark);
  letter-spacing: 0.01em;
}

.product-total {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 1rem;
  border-top: 1px solid var(--color-border);
}

.total-label {
  font-size: 0.75rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-medium);
}

.total-value {
  font-size: 1.125rem;
  font-weight: 300;
  letter-spacing: 0.02em;
  color: var(--color-dark);
}

.notes-section {
  margin-top: 2rem;
  padding: 1.5rem;
  background: var(--color-white);
  border-left: 3px solid var(--color-accent);
  border-radius: 6px;
  border: 1px solid var(--color-border);
  border-left-width: 3px;
  border-left-color: var(--color-accent);
}

.notes-section h4 {
  margin-top: 0;
  color: var(--color-dark);
  font-size: 0.8125rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin-bottom: 0.75rem;
}

.notes-section p {
  margin: 0;
  color: var(--color-medium);
  font-size: 0.9375rem;
  line-height: 1.6;
}

.acciones-produccion {
  margin-top: 2rem;
  padding: 1.5rem;
  background: rgba(107, 155, 107, 0.05);
  border: 1px solid rgba(107, 155, 107, 0.2);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
}

.btn-finalizar {
  width: 100%;
  max-width: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  padding: 1rem 2rem;
  background: #6B9B6B;
  color: #FFFFFF;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.btn-finalizar:hover {
  background: #5A8A5A;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(107, 155, 107, 0.3);
}

.btn-finalizar:active {
  transform: translateY(0);
}

.btn-finalizar i {
  font-size: 1.25rem;
}

.accion-descripcion {
  margin: 0;
  color: #5A8A5A;
  font-size: 0.8125rem;
  text-align: center;
  font-style: italic;
}

/* Acciones de Edición */
.acciones-edicion {
  margin-top: 2rem;
  padding: 1.5rem;
  background: rgba(165, 138, 121, 0.05);
  border: 1px solid rgba(165, 138, 121, 0.2);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
}

.btn-editar {
  width: 100%;
  max-width: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  padding: 1rem 2rem;
  background: var(--color-accent);
  color: #FFFFFF;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.btn-editar:hover {
  background: var(--color-accent-hover);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(165, 138, 121, 0.3);
}

.btn-editar:active {
  transform: translateY(0);
}

.btn-editar i {
  font-size: 1rem;
}

.acciones-edicion .accion-descripcion {
  color: var(--color-accent);
}

/* Acciones de Entrega */
.acciones-entrega {
  margin-top: 2rem;
  padding: 1.5rem;
  background: rgba(56, 142, 60, 0.05);
  border: 1px solid rgba(56, 142, 60, 0.2);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
}

.btn-entregado {
  width: 100%;
  max-width: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  padding: 1rem 2rem;
  background: #388e3c;
  color: #FFFFFF;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.btn-entregado:hover {
  background: #2e7d32;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(56, 142, 60, 0.3);
}

.btn-entregado:active {
  transform: translateY(0);
}

.btn-entregado i {
  font-size: 1.25rem;
}

.acciones-entrega .accion-descripcion {
  color: #388e3c;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.5rem;
  margin-top: 2.5rem;
  padding: 1.5rem;
  background: var(--color-white);
  border-radius: 8px;
  border: 1px solid var(--color-border);
}

.btn-page.btn-nav {
  width: 36px;
  height: 36px;
  padding: 0;
  background: transparent;
  border: 1px solid var(--color-border);
  color: var(--color-medium);
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.btn-page.btn-nav:hover:not(:disabled) {
  border-color: var(--color-dark);
  color: var(--color-dark);
}

.btn-page.btn-nav:disabled {
  background: var(--color-bg);
  border-color: var(--color-border);
  color: var(--color-light);
  cursor: not-allowed;
}

.page-numbers {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  margin: 0 0.5rem;
}

.btn-page-number {
  min-width: 36px;
  height: 36px;
  padding: 0 0.5rem;
  background: transparent;
  border: 1px solid transparent;
  color: var(--color-medium);
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.8125rem;
  font-weight: 400;
  transition: all 0.2s ease;
}

.btn-page-number:hover:not(.active) {
  background: var(--color-bg);
  border-color: var(--color-border);
}

.btn-page-number.active {
  background: var(--color-dark);
  color: var(--color-white);
  border-color: var(--color-dark);
}

.page-ellipsis {
  padding: 0 0.25rem;
  color: var(--color-light);
  font-size: 0.8125rem;
}

.page-info-text {
  margin-left: 1rem;
  padding-left: 1rem;
  border-left: 1px solid var(--color-border);
  color: var(--color-light);
  font-size: 0.75rem;
  letter-spacing: 0.02em;
}

.no-pedidos {
  text-align: center;
  padding: 6rem 2rem;
  color: var(--color-medium);
}

.no-pedidos i {
  font-size: 4rem;
  color: var(--color-border);
  margin-bottom: 1.5rem;
}

.no-pedidos h3 {
  color: var(--color-dark);
  font-size: 1.25rem;
  font-weight: 300;
  letter-spacing: 0.02em;
  margin-bottom: 0.75rem;
}

.no-pedidos p {
  color: var(--color-medium);
  font-size: 0.9375rem;
  font-weight: 400;
  letter-spacing: 0.01em;
}

@media (max-width: 768px) {
  .pedidos-erp-container {
    padding: 1rem;
    margin-top: 5rem;
  }

  .filters {
    flex-direction: column;
    align-items: stretch;
    gap: 1rem;
    padding: 1rem;
  }

  .filter-group {
    flex-direction: column;
    align-items: stretch;
    gap: 0.5rem;
  }

  .filter-group select {
    width: 100%;
  }

  .filter-summary {
    margin-left: 0;
    text-align: center;
    padding-top: 0.5rem;
    border-top: 1px solid var(--color-border);
  }

  .pagination {
    flex-wrap: wrap;
    gap: 0.75rem;
    padding: 1rem;
  }

  .page-numbers {
    order: 1;
    width: 100%;
    justify-content: center;
  }

  .btn-page.btn-nav {
    order: 2;
  }

  .page-info-text {
    order: 3;
    width: 100%;
    text-align: center;
    margin-left: 0;
    padding-left: 0;
    padding-top: 0.75rem;
    margin-top: 0.5rem;
    border-left: none;
    border-top: 1px solid var(--color-border);
  }

  .details-grid {
    grid-template-columns: 1fr;
  }

  /* Estilos responsive para product cards */
  .product-card-item {
    padding: 1rem;
  }

  .product-header {
    flex-direction: column;
    gap: 0.75rem;
    align-items: stretch;
  }

  .qty-badge {
    align-self: flex-start;
    min-width: 2rem;
    height: 2rem;
    font-size: 0.8125rem;
  }

  .product-details-grid {
    grid-template-columns: 1fr;
    gap: 0.875rem;
  }

  .product-total {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
  }

  .total-value {
    font-size: 1.25rem;
  }

  .btn-finalizar {
    font-size: 0.875rem;
    padding: 0.875rem 1.5rem;
  }

  .accion-descripcion {
    font-size: 0.75rem;
  }
}
</style>
