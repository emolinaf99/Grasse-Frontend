<script setup>
import { ref, computed, onMounted } from 'vue';
import { useAdminApi } from '@/js/composables/useAdminApi.js';
import SkAdminStats from '@/components/skeleton/SkAdminStats.vue';

const { getDashboardStats, loading, error } = useAdminApi();

// State
const stats = ref(null);

// Primera carga: hasta que termina se ven las tarjetas de estadísticas en skeleton
// (así nunca aparece un instante el estado vacío, "loading" empieza en false)
const loaded = ref(false);
const showSkeleton = computed(() => loading.value || !loaded.value);

// Skeleton de las tarjetas: mismas etiquetas e íconos que las reales
const skStats = [
  { label: 'Total de Productos', icon: 'fa-box' },
  { label: 'Total de Categorías', icon: 'fa-tags' },
  { label: 'Total de Usuarios', icon: 'fa-users' },
  { label: 'Productos Nuevos (Últimos 10)', icon: 'fa-plus' },
  { label: 'Productos en Rebaja', icon: 'fa-percentage' },
  { label: 'Sin Stock', icon: 'fa-exclamation-triangle' }
];

// Methods
const loadStats = async () => {
  const result = await getDashboardStats();
  loaded.value = true;
  if (result) {
    stats.value = result.data;
  }
};

// Lifecycle
onMounted(() => {
  loadStats();
});
</script>

<template>
  <div class="adminDashboard">
    <!-- Error -->
    <div v-if="error && !showSkeleton" class="adminAlert adminAlertError">
      <i class="fas fa-exclamation-triangle"></i>
      {{ error }}
      <button @click="loadStats" class="adminBtn adminBtnPrimary adminBtnSmall" style="margin-left: 1rem;">
        <i class="fas fa-redo"></i>
        Reintentar
      </button>
    </div>

    <!-- Dashboard Content: solo las estadísticas vienen de la API, el resto es texto fijo
         y se ve desde el primer cuadro; las tarjetas muestran su skeleton mientras llegan -->
    <div v-else-if="showSkeleton || stats">
      <!-- Welcome Message -->
      <div class="adminCard" style="margin-bottom: 2rem;">
        <h2 style="color: #333; margin: 0 0 0.5rem;">
          <i class="fas fa-tachometer-alt" style="margin-right: 0.5rem;"></i>
          Bienvenido al Panel de Administración
        </h2>
        <p style="color: #666; margin: 0;">
          Aquí puedes gestionar productos, categorías, usuarios y más.
        </p>
      </div>

      <!-- Stats Grid -->
      <SkAdminStats v-if="showSkeleton" :items="skStats" w="3rem" label="Cargando estadísticas" />

      <div v-else class="adminStatsGrid">
        <div class="adminStatCard">
          <h3>{{ stats.totalProducts }}</h3>
          <p>
            <i class="fas fa-box" style="margin-right: 0.5rem;"></i>
            Total de Productos
          </p>
        </div>

        <div class="adminStatCard">
          <h3>{{ stats.totalCategories }}</h3>
          <p>
            <i class="fas fa-tags" style="margin-right: 0.5rem;"></i>
            Total de Categorías
          </p>
        </div>

        <div class="adminStatCard">
          <h3>{{ stats.totalUsers }}</h3>
          <p>
            <i class="fas fa-users" style="margin-right: 0.5rem;"></i>
            Total de Usuarios
          </p>
        </div>

        <div class="adminStatCard">
          <h3>{{ stats.recentProducts }}</h3>
          <p>
            <i class="fas fa-plus" style="margin-right: 0.5rem;"></i>
            Productos Nuevos (Últimos 10)
          </p>
        </div>

        <div class="adminStatCard">
          <h3>{{ stats.productsOnSale }}</h3>
          <p>
            <i class="fas fa-percentage" style="margin-right: 0.5rem;"></i>
            Productos en Rebaja
          </p>
        </div>

        <div class="adminStatCard">
          <h3>{{ stats.outOfStock }}</h3>
          <p>
            <i class="fas fa-exclamation-triangle" style="margin-right: 0.5rem;"></i>
            Sin Stock
          </p>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="adminCard">
        <div class="adminCardHeader">
          <h3>
            <i class="fas fa-bolt" style="margin-right: 0.5rem;"></i>
            Acciones Rápidas
          </h3>
        </div>
        
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
          <RouterLink to="/admin/productos" class="adminBtn adminBtnPrimary" style="padding: 1rem; text-decoration: none;">
            <i class="fas fa-plus" style="display: block; font-size: 1.5rem; margin-bottom: 0.5rem;"></i>
            Nuevo Producto
          </RouterLink>

          <RouterLink to="/admin/categorias" class="adminBtn adminBtnSecondary" style="padding: 1rem; text-decoration: none;">
            <i class="fas fa-tag" style="display: block; font-size: 1.5rem; margin-bottom: 0.5rem;"></i>
            Nueva Categoría
          </RouterLink>

          <RouterLink to="/admin/usuarios" class="adminBtn adminBtnSecondary" style="padding: 1rem; text-decoration: none;">
            <i class="fas fa-user" style="display: block; font-size: 1.5rem; margin-bottom: 0.5rem;"></i>
            Ver Usuarios
          </RouterLink>

          <RouterLink to="/admin/casas" class="adminBtn adminBtnSecondary" style="padding: 1rem; text-decoration: none;">
            <i class="fas fa-building" style="display: block; font-size: 1.5rem; margin-bottom: 0.5rem;"></i>
            Ver Marcas
          </RouterLink>
        </div>
      </div>

      <!-- System Info -->
      <div class="adminCard">
        <div class="adminCardHeader">
          <h3>
            <i class="fas fa-info-circle" style="margin-right: 0.5rem;"></i>
            Información del Sistema
          </h3>
        </div>
        
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1rem;">
          <div>
            <strong>Versión:</strong>
            <p style="margin: 0.5rem 0; color: #666;">Grasse v1.0.0</p>
          </div>
          
          <div>
            <strong>Estado del Sistema:</strong>
            <p style="margin: 0.5rem 0; color: #28a745;">
              <i class="fas fa-check-circle" style="margin-right: 0.5rem;"></i>
              Operativo
            </p>
          </div>
          
          <div>
            <strong>Última Actualización:</strong>
            <p style="margin: 0.5rem 0; color: #666;">{{ new Date().toLocaleDateString() }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else class="adminCard" style="text-align: center; padding: 3rem;">
      <i class="fas fa-chart-line" style="font-size: 3rem; color: #ddd; margin-bottom: 1rem;"></i>
      <h3 style="color: #666; margin-bottom: 1rem;">No hay datos disponibles</h3>
      <button @click="loadStats" class="adminBtn adminBtnPrimary">
        <i class="fas fa-redo"></i>
        Cargar Datos
      </button>
    </div>
  </div>
</template>