<script setup>
import vTableCards from '@/js/directives/tableCards.js';
import { ref, onMounted } from 'vue';
import { useAdminApi } from '@/js/composables/useAdminApi.js';
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js';
import { validateForm } from '@/js/composables/useValidateForm.js';
import SkTable from '@/components/skeleton/SkTable.vue';
import SkAdminInline from '@/components/skeleton/SkAdminInline.vue';

const {
  getAdminHouses,
  toggleHouseStatus,
  createHouse,
  updateHouse,
  deleteHouse,
  loading,
  error
} = useAdminApi();

// State
const houses = ref([]);
const pagination = ref({});
const searchTerm = ref('');
const selectedStatus = ref('all');
const currentPage = ref(1);
const showModal = ref(false);
const modalMode = ref('create');
const selectedHouse = ref(null);
const showDeleteConfirm = ref(false);
const houseToDelete = ref(null);

// Primera carga: hasta que llega la lista se ve el skeleton, aunque "loading" aún no haya subido
const loaded = ref(false);

// Skeleton de la tabla: mismas columnas que la real (10 filas, como el "limit" de la petición)
const skColumns = [
  { label: 'Logo', kind: 'media' },
  { label: 'Nombre', kind: 'primary', w: '4rem' },
  { label: 'País', w: '3.5rem' },
  { label: 'Descripción', kind: 'wide', w: '5.25rem' },
  { label: 'Fragancias', kind: 'badge', w: '5.5rem' },
  { label: 'Estado', kind: 'badge', w: '4rem' },
  { label: 'Fecha de creación', w: '4rem' },
  { label: 'Acciones', kind: 'actions', n: 3 }
];

// Estado de validaciones
const formErrors = ref({});

// Form data
const houseForm = ref({
  name: '',
  description: '',
  country: '',
  is_active: true,
  logo: null
});

// Estado para manejo de logo
const selectedFile = ref(null);
const imagePreview = ref(null);
const fileInputRef = ref(null);

// Reglas de validación para casas
const houseValidationRules = {
  name: {
    required: true,
    minLength: 2,
    maxLength: 100
  },
  description: {
    maxLength: 500
  },
  country: {
    maxLength: 100
  }
};

// Función de validación
const validateHouseForm = () => {
  formErrors.value = validateForm(houseForm.value, houseValidationRules);
  return Object.keys(formErrors.value).length === 0;
};

// Methods
const loadHouses = async () => {
  const params = {
    page: currentPage.value,
    limit: 10,
    search: searchTerm.value,
    status: selectedStatus.value,
    sortBy: 'name',
    sortOrder: 'ASC'
  };

  const result = await getAdminHouses(params);
  loaded.value = true;
  if (result) {
    houses.value = result.data;
    pagination.value = result.pagination;
  }
};

const searchHouses = () => {
  currentPage.value = 1;
  loadHouses();
};

const resetFilters = () => {
  searchTerm.value = '';
  selectedStatus.value = 'all';
  currentPage.value = 1;
  loadHouses();
};

const changePage = (page) => {
  currentPage.value = page;
  loadHouses();
};

const openModal = (mode, house = null) => {
  modalMode.value = mode;
  selectedHouse.value = house;

  if (mode === 'create') {
    resetForm();
  } else if (mode === 'edit' && house) {
    populateForm(house);
  }

  showModal.value = true;
};

const closeModal = () => {
  showModal.value = false;
  selectedHouse.value = null;
  resetForm();
};

const resetForm = () => {
  houseForm.value = {
    name: '',
    description: '',
    country: '',
    is_active: true,
    logo: null
  };
  formErrors.value = {};
  selectedFile.value = null;
  imagePreview.value = null;
  if (fileInputRef.value) {
    fileInputRef.value.value = '';
  }
};

const populateForm = (house) => {
  houseForm.value = {
    name: house.name || '',
    description: house.description || '',
    country: house.country || '',
    is_active: house.is_active !== false,
    logo: house.logo || null
  };

  // Mostrar logo existente
  if (house.logo) {
    imagePreview.value = `/uploads/houses/${house.logo}`;
  } else {
    imagePreview.value = null;
  }

  selectedFile.value = null;
  if (fileInputRef.value) {
    fileInputRef.value.value = '';
  }
};

// Función para manejar selección de archivo
const handleFileSelect = (event) => {
  const file = event.target.files[0];
  if (file) {
    // Validar tipo de archivo
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      mostrarNotificacion('Solo se permiten archivos de imagen (JPEG, PNG, WebP)', 0);
      event.target.value = '';
      return;
    }

    // Validar tamaño (5MB máximo)
    if (file.size > 5 * 1024 * 1024) {
      mostrarNotificacion('El archivo es demasiado grande. Máximo 5MB', 0);
      event.target.value = '';
      return;
    }

    selectedFile.value = file;

    // Crear preview
    const reader = new FileReader();
    reader.onload = (e) => {
      imagePreview.value = e.target.result;
    };
    reader.readAsDataURL(file);
  }
};

// Función para eliminar logo seleccionado
const removeImage = () => {
  selectedFile.value = null;
  imagePreview.value = null;
  houseForm.value.logo = null;
  if (fileInputRef.value) {
    fileInputRef.value.value = '';
  }
};

const handleSubmit = async () => {
  // Validar formulario antes de enviar
  if (!validateHouseForm()) {
    mostrarNotificacion('Por favor corrige los errores en el formulario', 0);
    return;
  }

  // Crear FormData para enviar archivos
  const formData = new FormData();
  formData.append('name', houseForm.value.name);
  formData.append('description', houseForm.value.description || '');
  formData.append('country', houseForm.value.country || '');
  formData.append('is_active', houseForm.value.is_active);

  // Agregar logo solo si se seleccionó uno nuevo
  // Si no hay archivo nuevo en modo edición, el backend mantiene el logo existente automáticamente
  if (selectedFile.value) {
    formData.append('logo', selectedFile.value);
  }

  let result;
  if (modalMode.value === 'create') {
    result = await createHouse(formData);
  } else if (modalMode.value === 'edit') {
    result = await updateHouse(selectedHouse.value.id, formData);
  }

  if (result) {
    const successMessage = modalMode.value === 'create' ? 'Marca creada exitosamente' : 'Marca actualizada exitosamente';
    mostrarNotificacion(successMessage, 1);
    closeModal();
    loadHouses();
  } else {
    mostrarNotificacion(error.value || 'Error al procesar la marca', 0);
  }
};

const handleToggleStatus = async (house) => {
  const result = await toggleHouseStatus(house.id);
  if (result) {
    const statusMessage = result.data.is_active ? 'Marca activada exitosamente' : 'Marca desactivada exitosamente';
    mostrarNotificacion(statusMessage, 1);
    loadHouses();
  } else {
    mostrarNotificacion(error.value || 'Error al cambiar el estado de la marca', 0);
  }
};

const confirmDelete = (house) => {
  houseToDelete.value = house;
  showDeleteConfirm.value = true;
};

const handleDelete = async () => {
  if (houseToDelete.value) {
    const result = await deleteHouse(houseToDelete.value.id);
    if (result) {
      showDeleteConfirm.value = false;
      mostrarNotificacion(result.message || 'Marca eliminada exitosamente', 1);
      houseToDelete.value = null;
      loadHouses();
    } else {
      mostrarNotificacion(error.value || 'Error al eliminar la marca', 0);
    }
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

// Lifecycle
onMounted(() => {
  loadHouses();
});
</script>

<template>
  <div class="adminHouses">
    <!-- Header Actions -->
    <div class="adminCard">
      <div class="adminCardHeader">
        <h3>
          <i class="fas fa-building" style="margin-right: 0.5rem;"></i>
          Gestión de Marcas
        </h3>
        <button @click="openModal('create')" class="adminBtn adminBtnPrimary">
          <i class="fas fa-plus"></i>
          Nueva Marca
        </button>
      </div>

      <!-- Search and Filters -->
      <div class="adminSearchBar">
        <input
          v-model="searchTerm"
          @input="searchHouses"
          type="text"
          placeholder="Buscar marcas por nombre, descripción o país..."
        />

        <select v-model="selectedStatus" @change="searchHouses">
          <option value="all">Todos los estados</option>
          <option value="active">Activas</option>
          <option value="inactive">Inactivas</option>
        </select>

        <button @click="resetFilters" class="adminBtn adminBtnSecondary">
          <i class="fas fa-undo"></i>
          Limpiar
        </button>
      </div>

      <p class="adminLead">
        <SkAdminInline v-if="!loaded" w="12rem" />
        <template v-else>Mostrando {{ houses.length }} de {{ pagination.totalItems || 0 }} marcas</template>
      </p>
    </div>

    <!-- Loading: skeleton con las columnas de la tabla -->
    <div v-if="loading || !loaded" class="adminCard">
      <SkTable :columns="skColumns" :rows="10" label="Cargando marcas" />
    </div>

    <!-- Houses Table -->
    <div v-else-if="houses.length > 0" class="adminCard">
      <div class="adminTableWrapper">
        <table class="adminTable" v-table-cards>
        <thead>
          <tr>
            <th>Logo</th>
            <th>Nombre</th>
            <th>País</th>
            <th>Descripción</th>
            <th>Fragancias</th>
            <th>Estado</th>
            <th>Fecha de creación</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="house in houses" :key="house.id">
            <td class="adminCell--media" data-label="Logo">
              <div v-if="house.logo" style="width: 60px; height: 60px; display: flex; align-items: center; justify-content: center; background: #FAFAFA; border-radius: 4px; overflow: hidden;">
                <img :src="`/uploads/houses/${house.logo}`" :alt="house.name" style="max-width: 100%; max-height: 100%; object-fit: contain;" />
              </div>
              <div v-else style="width: 60px; height: 60px; display: flex; align-items: center; justify-content: center; background: #F0EEEA; border-radius: 4px; color: #6B6B6B;">
                <i class="fas fa-building"></i>
              </div>
            </td>
            <td class="adminCell--primary" data-label="Nombre">
              <strong>{{ house.name }}</strong>
            </td>
            <td data-label="País">
              <span v-if="house.country" class="adminMuted">
                {{ house.country }}
              </span>
              <span v-else class="adminFaint" style="font-style: italic;">
                Sin país
              </span>
            </td>
            <td class="adminCell--wide" data-label="Descripción">
              <div style="max-width: 300px; overflow: hidden; text-overflow: ellipsis;">
                {{ house.description || 'Sin descripción' }}
              </div>
            </td>
            <td data-label="Fragancias">
              <span class="adminBadge adminBadge--neutral">
                {{ house.fragrances_count || 0 }} fragancias
              </span>
            </td>
            <td data-label="Estado">
              <span class="adminBadge" :class="house.is_active ? 'adminBadge--success' : 'adminBadge--neutral'">
                {{ house.is_active ? 'Activa' : 'Inactiva' }}
              </span>
            </td>
            <td data-label="Fecha de creación">{{ formatDate(house.created_at) }}</td>
            <td class="adminCell--actions" data-label="Acciones">
              <div class="adminTableActions">
                <button
                  @click="openModal('edit', house)"
                  class="adminBtn adminBtnWarning adminBtnSmall"
                  title="Editar"
                >
                  <i class="fas fa-edit"></i>
                </button>

                <button
                  @click="handleToggleStatus(house)"
                  :class="[
                    'adminBtn', 'adminBtnSmall',
                    house.is_active ? 'adminBtnDanger' : 'adminBtnSuccess'
                  ]"
                  :title="house.is_active ? 'Desactivar' : 'Activar'"
                >
                  <i :class="house.is_active ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
                </button>

                <button
                  @click="confirmDelete(house)"
                  class="adminBtn adminBtnDanger adminBtnSmall"
                  title="Eliminar"
                  :disabled="house.fragrances_count > 0"
                >
                  <i class="fas fa-trash"></i>
                </button>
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
      <i class="fas fa-building adminEmpty__icon"></i>
      <h3>No hay marcas</h3>
      <p>
        {{ searchTerm || selectedStatus !== 'all'
           ? 'No se encontraron marcas con los filtros aplicados.'
           : 'Comienza creando tu primera marca.' }}
      </p>
      <button @click="openModal('create')" class="adminBtn adminBtnPrimary">
        <i class="fas fa-plus"></i>
        Crear Marca
      </button>
    </div>

    <!-- House Modal -->
    <div v-if="showModal" class="adminModal" @click.self="closeModal">
      <div class="adminModalContent">
        <div class="adminModalHeader">
          <h3>
            <i class="fas" :class="modalMode === 'create' ? 'fa-plus' : 'fa-edit'"></i>
            {{ modalMode === 'create' ? 'Nueva Marca' : 'Editar Marca' }}
          </h3>
          <button @click="closeModal" class="adminCloseBtn">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <form @submit.prevent="handleSubmit">
          <div class="adminFormGroup">
            <label>Nombre de la Marca *</label>
            <input v-model="houseForm.name" type="text" @blur="validateHouseForm" placeholder="Ej: Chanel, Dior, Carolina Herrera" />
            <div class="error" v-if="formErrors.name">
              <p>{{ formErrors.name }}</p>
            </div>
          </div>

          <div class="adminFormGroup">
            <label>País de Origen</label>
            <input v-model="houseForm.country" type="text" @blur="validateHouseForm" placeholder="Ej: Francia, Estados Unidos, España" />
            <div class="error" v-if="formErrors.country">
              <p>{{ formErrors.country }}</p>
            </div>
          </div>

          <div class="adminFormGroup">
            <label>Descripción</label>
            <textarea v-model="houseForm.description" rows="4" placeholder="Descripción opcional de la marca" @blur="validateHouseForm"></textarea>
            <div class="error" v-if="formErrors.description">
              <p>{{ formErrors.description }}</p>
            </div>
          </div>

          <!-- Sección de logo -->
          <div class="adminFormGroup">
            <label>Logo de la Marca</label>

            <!-- Preview de logo -->
            <div v-if="imagePreview" class="imagePreviewContainer">
              <img :src="imagePreview" alt="Preview" class="imagePreview" />
              <button type="button" @click="removeImage" class="removeImageBtn">
                <i class="fas fa-times"></i>
              </button>
            </div>

            <!-- Input de archivo -->
            <div class="fileInputContainer">
              <input
                ref="fileInputRef"
                type="file"
                @change="handleFileSelect"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                class="fileInput"
                id="houseLogo"
              />
              <label for="houseLogo" class="fileInputLabel">
                <i class="fas fa-cloud-upload-alt"></i>
                {{ imagePreview ? 'Cambiar logo' : 'Seleccionar logo' }}
              </label>
            </div>

            <small class="adminHint">
              Formatos permitidos: JPEG, PNG, WebP. Tamaño máximo: 5MB
            </small>
          </div>

          <div style="margin: 1.5rem 0;">
            <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
              <input v-model="houseForm.is_active" type="checkbox" />
              Marca activa
            </label>
          </div>

          <div class="adminModalActions">
            <button type="button" @click="closeModal" class="adminBtn adminBtnSecondary">
              <i class="fas fa-times"></i>
              Cancelar
            </button>
            <button type="submit" class="adminBtn adminBtnPrimary" :disabled="loading">
              <i class="fas" :class="modalMode === 'create' ? 'fa-plus' : 'fa-save'"></i>
              {{ loading ? 'Guardando...' : (modalMode === 'create' ? 'Crear Marca' : 'Actualizar Marca') }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div v-if="showDeleteConfirm" class="adminModal" @click.self="showDeleteConfirm = false">
      <div class="adminModalContent" style="max-width: 400px;">
        <div class="adminModalHeader">
          <h3 class="adminTextDanger">
            <i class="fas fa-exclamation-triangle"></i>
            Confirmar Eliminación
          </h3>
          <button @click="showDeleteConfirm = false" class="adminCloseBtn">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div style="padding: 1rem 0;">
          <p>¿Estás seguro de que deseas eliminar la marca <strong>{{ houseToDelete?.name }}</strong>?</p>

          <div v-if="houseToDelete?.fragrances_count > 0" class="adminAlert adminAlertError adminAlert--inline">
            <div style="display: flex; align-items: center; margin-bottom: 0.5rem;">
              <i class="fas fa-exclamation-triangle" style="margin-right: 0.5rem;"></i>
              <strong>No se puede eliminar</strong>
            </div>
            <p style="margin: 0; font-size: 0.9rem;">
              Esta marca tiene <strong>{{ houseToDelete.fragrances_count }} fragancia(s)</strong> asociada(s).
              Elimina las fragancias primero o desactiva la marca.
            </p>
          </div>

          <div v-else class="adminAlert adminAlertError adminAlert--inline">
            <div style="display: flex; align-items: center; margin-bottom: 0.5rem;">
              <i class="fas fa-exclamation-triangle" style="margin-right: 0.5rem;"></i>
              <strong>Eliminar marca permanentemente</strong>
            </div>
            <p style="margin: 0; font-size: 0.9rem;">
              Esta marca será <strong>eliminada completamente</strong>.
              Esta acción no se puede deshacer.
            </p>
          </div>
        </div>

        <div class="adminModalActions">
          <button @click="showDeleteConfirm = false" class="adminBtn adminBtnSecondary">
            <i class="fas fa-times"></i>
            Cancelar
          </button>
          <button
            @click="handleDelete"
            class="adminBtn adminBtnDanger"
            :disabled="loading || houseToDelete?.fragrances_count > 0"
          >
            <i class="fas fa-trash"></i>
            {{ loading ? 'Eliminando...' : 'Eliminar Marca' }}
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
