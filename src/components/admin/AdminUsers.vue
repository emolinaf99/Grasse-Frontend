<script setup>
import vTableCards from '@/js/directives/tableCards.js';
import { ref, onMounted } from 'vue';
import { useAdminApi } from '@/js/composables/useAdminApi.js';
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js';
import SkTable from '@/components/skeleton/SkTable.vue';
import SkAdminInline from '@/components/skeleton/SkAdminInline.vue';

const {
  getAdminUsers,
  toggleUserStatus,
  loading,
  error
} = useAdminApi();

// State
const users = ref([]);
const pagination = ref({});
const searchTerm = ref('');
const selectedRole = ref('all');
const selectedStatus = ref('all');
const currentPage = ref(1);
const showUserModal = ref(false);
const selectedUser = ref(null);

// Primera carga: hasta que llega la lista se ve el skeleton, aunque "loading" aún no haya subido
const loaded = ref(false);

// Skeleton de la tabla: mismas columnas que la real (10 filas, como el "limit" de la petición)
const skColumns = [
  { label: 'Usuario', kind: 'primary', w: '4.5rem', sub: true },
  { label: 'Email', kind: 'wide', w: '8.5rem' },
  { label: 'Teléfono', w: '5rem' },
  { label: 'Rol', kind: 'badge', w: '5.5rem' },
  { label: 'Estado', kind: 'badge', w: '4rem' },
  { label: 'Registro', w: '4rem' },
  { label: 'Acciones', kind: 'actions', n: 2 }
];

// Methods
const loadUsers = async () => {
  const params = {
    page: currentPage.value,
    limit: 10,
    search: searchTerm.value,
    role: selectedRole.value,
    status: selectedStatus.value,
    sortBy: 'id',
    sortOrder: 'DESC'
  };

  const result = await getAdminUsers(params);
  loaded.value = true;
  if (result) {
    users.value = result.data;
    pagination.value = result.pagination;
  }
};

const searchUsers = () => {
  currentPage.value = 1;
  loadUsers();
};

const resetFilters = () => {
  searchTerm.value = '';
  selectedRole.value = 'all';
  selectedStatus.value = 'all';
  currentPage.value = 1;
  loadUsers();
};

const changePage = (page) => {
  currentPage.value = page;
  loadUsers();
};

const viewUser = (user) => {
  selectedUser.value = user;
  showUserModal.value = true;
};

const closeUserModal = () => {
  showUserModal.value = false;
  selectedUser.value = null;
};

const handleToggleStatus = async (user) => {
  const result = await toggleUserStatus(user.id);
  if (result) {
    const statusMessage = result.data.is_active ? 'Usuario activado exitosamente' : 'Usuario desactivado exitosamente';
    mostrarNotificacion(statusMessage, 1);
    loadUsers();
  } else {
    mostrarNotificacion(error.value || 'Error al cambiar el estado del usuario', 0);
  }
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

  return d.toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

const getRoleBadgeClass = (role) => {
  switch (role) {
    case 'admin': return 'adminBadge--dark';
    case 'mayorista': return 'adminBadge--warning';
    case 'cliente': return 'adminBadge--neutral';
    default: return 'adminBadge--info';
  }
};

const getRoleLabel = (role) => {
  switch (role) {
    case 'admin': return 'Administrador';
    case 'mayorista': return 'Mayorista';
    case 'cliente': return 'Cliente';
    default: return role;
  }
};

// Lifecycle
onMounted(() => {
  loadUsers();
});
</script>

<template>
  <div class="adminUsers">
    <!-- Header Actions -->
    <div class="adminCard">
      <div class="adminCardHeader">
        <h3>
          <i class="fas fa-users" style="margin-right: 0.5rem;"></i>
          Gestión de Usuarios
        </h3>
        <div class="adminFaint">
          Los usuarios se registran desde el frontend. Aquí puedes gestionar su estado y ver su información.
        </div>
      </div>

      <!-- Search and Filters -->
      <div class="adminSearchBar">
        <input
          v-model="searchTerm"
          @input="searchUsers"
          type="text"
          placeholder="Buscar usuarios por nombre, apellido o email..."
        />
        
        <select v-model="selectedRole" @change="searchUsers">
          <option value="all">Todos los roles</option>
          <option value="cliente">Clientes</option>
          <option value="mayorista">Mayoristas</option>
          <option value="admin">Administradores</option>
        </select>
        
        <select v-model="selectedStatus" @change="searchUsers">
          <option value="all">Todos los estados</option>
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
        </select>
        
        <button @click="resetFilters" class="adminBtn adminBtnSecondary">
          <i class="fas fa-undo"></i>
          Limpiar
        </button>
      </div>

      <p class="adminLead">
        <SkAdminInline v-if="!loaded" w="13rem" />
        <template v-else>Mostrando {{ users.length }} de {{ pagination.totalItems || 0 }} usuarios</template>
      </p>
    </div>

    <!-- Loading: skeleton con las columnas de la tabla -->
    <div v-if="loading || !loaded" class="adminCard">
      <SkTable :columns="skColumns" :rows="10" label="Cargando usuarios" />
    </div>

    <!-- Users Table -->
    <div v-else-if="users.length > 0" class="adminCard">
      <div class="adminTableWrapper">
        <table class="adminTable" v-table-cards>
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Email</th>
              <th>Teléfono</th>
              <th>Rol</th>
              <th>Estado</th>
              <th>Registro</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in users" :key="user.id">
              <td class="adminCell--primary" data-label="Usuario">
                <div>
                  <strong>{{ user.first_name }} {{ user.last_name }}</strong>
                  <div class="adminFaint" style="margin-top: 0.25rem;">
                    ID: {{ user.id }}
                  </div>
                </div>
              </td>
              <td class="adminCell--wide" data-label="Email">{{ user.email }}</td>
              <td data-label="Teléfono">{{ user.phone || 'No registrado' }}</td>
              <td data-label="Rol">
                <span class="adminBadge adminBadge--cap" :class="getRoleBadgeClass(user.role)">
                  {{ getRoleLabel(user.role) }}
                </span>
              </td>
              <td data-label="Estado">
                <span class="adminBadge" :class="user.is_active ? 'adminBadge--success' : 'adminBadge--neutral'">
                  {{ user.is_active ? 'Activo' : 'Inactivo' }}
                </span>
              </td>
              <td data-label="Registro">{{ formatDate(user.created_at) }}</td>
              <td class="adminCell--actions" data-label="Acciones">
                <div class="adminTableActions">
                  <button
                    @click="viewUser(user)"
                    class="adminBtn adminBtnSecondary adminBtnSmall"
                    title="Ver detalles"
                  >
                    <i class="fas fa-eye"></i>
                  </button>
                  
                  <button
                    @click="handleToggleStatus(user)"
                    :class="[
                      'adminBtn', 'adminBtnSmall',
                      user.is_active ? 'adminBtnDanger' : 'adminBtnSuccess'
                    ]"
                    :title="user.is_active ? 'Desactivar usuario' : 'Activar usuario'"
                    v-if="user.role !== 'admin'"
                  >
                    <i :class="user.is_active ? 'fas fa-user-slash' : 'fas fa-user-check'"></i>
                  </button>
                  
                  <span v-else class="adminBtn adminBtnSmall" style="opacity: 0.5;" title="No puedes desactivar administradores">
                    <i class="fas fa-lock"></i>
                  </span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="adminPagination" v-if="pagination.totalPages > 1">
        <button
          @click="changePage(currentPage - 1)"
          :disabled="currentPage <= 1"
          class="adminPaginationBtn"
        >
          <i class="fas fa-chevron-left"></i>
          Anterior
        </button>
        
        <span class="adminMuted" style="margin: 0 1rem;">
          Página {{ currentPage }} de {{ pagination.totalPages }}
        </span>
        
        <button
          @click="changePage(currentPage + 1)"
          :disabled="currentPage >= pagination.totalPages"
          class="adminPaginationBtn"
        >
          Siguiente
          <i class="fas fa-chevron-right"></i>
        </button>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else class="adminCard adminEmpty">
      <i class="fas fa-users adminEmpty__icon"></i>
      <h3>No hay usuarios</h3>
      <p>
        {{ searchTerm || selectedRole !== 'all' || selectedStatus !== 'all' 
           ? 'No se encontraron usuarios con los filtros aplicados.' 
           : 'Los usuarios aparecerán aquí cuando se registren en la tienda.' }}
      </p>
    </div>

    <!-- User Details Modal -->
    <div v-if="showUserModal" class="adminModal" @click.self="closeUserModal">
      <div class="adminModalContent">
        <div class="adminModalHeader">
          <h3>
            <i class="fas fa-user"></i>
            Detalles del Usuario
          </h3>
          <button @click="closeUserModal" class="adminCloseBtn">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div v-if="selectedUser" style="display: grid; gap: 1rem;">
          <div class="adminCard adminCard--flat adminCard--soft">
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
              <div>
                <strong>Información Personal</strong>
                <div class="adminMuted" style="margin-top: 0.5rem;">
                  <div><strong>Nombre:</strong> {{ selectedUser.first_name }}</div>
                  <div><strong>Apellido:</strong> {{ selectedUser.last_name }}</div>
                  <div><strong>Email:</strong> {{ selectedUser.email }}</div>
                  <div><strong>Teléfono:</strong> {{ selectedUser.phone || 'No registrado' }}</div>
                </div>
              </div>

              <div>
                <strong>Información de Cuenta</strong>
                <div class="adminMuted" style="margin-top: 0.5rem;">
                  <div><strong>ID:</strong> {{ selectedUser.id }}</div>
                  <div>
                    <strong>Rol:</strong> 
                    <span class="adminBadge adminBadge--cap" :class="getRoleBadgeClass(selectedUser.role)" style="margin-left: 0.5rem;">
                      {{ getRoleLabel(selectedUser.role) }}
                    </span>
                  </div>
                  <div>
                    <strong>Estado:</strong> 
                    <span class="adminBadge" :class="selectedUser.is_active ? 'adminBadge--success' : 'adminBadge--neutral'" style="margin-left: 0.5rem;">
                      {{ selectedUser.is_active ? 'Activo' : 'Inactivo' }}
                    </span>
                  </div>
                  <div><strong>Email verificado:</strong> {{ selectedUser.email_verified_at ? 'Sí' : 'No' }}</div>
                </div>
              </div>
            </div>
          </div>

          <div class="adminCard adminCard--flat">
            <strong style="display: block; margin-bottom: 0.5rem;">Fechas Importantes</strong>
            <div class="adminMuted" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
              <div><strong>Registro:</strong> {{ formatDate(selectedUser.created_at) }}</div>
              <div><strong>Última actualización:</strong> {{ formatDate(selectedUser.updated_at) }}</div>
              <div><strong>Último acceso:</strong> {{ selectedUser.last_login ? formatDate(selectedUser.last_login) : 'Nunca' }}</div>
            </div>
          </div>

          <div class="adminCard adminCard--flat">
            <strong style="display: block; margin-bottom: 0.5rem;">Dirección</strong>
            <div class="adminMuted">
              <div><strong>Dirección:</strong> {{ selectedUser.address || 'No registrada' }}</div>
              <div><strong>Ciudad:</strong> {{ selectedUser.city || 'No registrada' }}</div>
              <div><strong>Código Postal:</strong> {{ selectedUser.postal_code || 'No registrado' }}</div>
            </div>
          </div>

          <div v-if="selectedUser.role === 'mayorista'" class="adminAlert adminAlertWarning" style="margin: 0;">
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
              <i class="fas fa-store" style="margin: 0;"></i>
              <strong>Información de Mayorista</strong>
            </div>
            <div>
              <div><strong>NIT/RUT:</strong> {{ selectedUser.business_id || 'No registrado' }}</div>
              <div><strong>Nombre de empresa:</strong> {{ selectedUser.business_name || 'No registrado' }}</div>
              <div><strong>Descuento automático:</strong> Aplica en productos con descuento</div>
            </div>
          </div>
        </div>

        <div class="adminModalActions">
          <button @click="closeUserModal" class="adminBtn adminBtnSecondary">
            <i class="fas fa-times"></i>
            Cerrar
          </button>
          <button 
            v-if="selectedUser.role !== 'admin'"
            @click="handleToggleStatus(selectedUser); closeUserModal();" 
            :class="[
              'adminBtn',
              selectedUser.is_active ? 'adminBtnDanger' : 'adminBtnSuccess'
            ]"
          >
            <i :class="selectedUser.is_active ? 'fas fa-user-slash' : 'fas fa-user-check'"></i>
            {{ selectedUser.is_active ? 'Desactivar Usuario' : 'Activar Usuario' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="adminAlert adminAlertError">
      <i class="fas fa-exclamation-triangle"></i>
      {{ error }}
    </div>
  </div>
</template>