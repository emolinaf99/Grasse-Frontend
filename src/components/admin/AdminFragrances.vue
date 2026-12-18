<script setup>
import vTableCards from '@/js/directives/tableCards.js';
import { ref, onMounted, computed } from 'vue';
import { useFragrances } from '@/js/composables/useFragrances.js';
import { useHouses } from '@/js/composables/useHouses.js';
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js';
import { validateForm } from '@/js/composables/useValidateForm.js';
import SkTable from '@/components/skeleton/SkTable.vue';
import SkAdminInline from '@/components/skeleton/SkAdminInline.vue';

const {
  fragrances,
  loading: fragrancesLoading,
  error: fragrancesError,
  getAllFragrances,
  getFragranceById,
  createFragrance,
  updateFragrance,
  deleteFragrance
} = useFragrances();

const {
  houses,
  loading: housesLoading,
  getAllHouses
} = useHouses();

// State
const pagination = ref({
  currentPage: 1,
  totalPages: 1,
  totalItems: 0,
  itemsPerPage: 10
});
const searchTerm = ref('');
const selectedHouse = ref('all');
const selectedGender = ref('all');
const selectedStatus = ref('all');
const showModal = ref(false);
const modalMode = ref('create');
const selectedFragrance = ref(null);
const showDeleteConfirm = ref(false);
const fragranceToDelete = ref(null);

// Primera carga: hasta que llega la lista se ve el skeleton, aunque "loading" aún no haya subido
// (sus dos banderas, fragancias y casas, empiezan en false)
const loaded = ref(false);

// Skeleton de la tabla: mismas columnas que la real (10 filas, el "itemsPerPage" de la pantalla)
const skColumns = [
  { label: 'Casa', w: '3rem' },
  { label: 'Nombre', kind: 'primary', w: '6.5rem', sub: true },
  { label: 'Género', kind: 'badge', w: '5rem' },
  { label: 'Estado', kind: 'badge', w: '4rem' },
  { label: 'Destacado', w: '1.25rem' },
  { label: 'Acciones', kind: 'actions', n: 2 }
];

// Estado de validaciones
const formErrors = ref({});

// Form data
const fragranceForm = ref({
  house_id: '',
  name: '',
  description: '',
  gender: 'unisex',
  top_notes: '',
  middle_notes: '',
  base_notes: '',
  is_active: true,
  is_featured: false
});

// Reglas de validación
const fragranceValidationRules = {
  house_id: {
    required: true
  },
  name: {
    required: true,
    minLength: 2,
    maxLength: 150
  },
  description: {
    maxLength: 1000
  },
  gender: {
    required: true,
    in: ['masculino', 'femenino', 'unisex', 'todos']
  }
};

const loading = computed(() => fragrancesLoading.value || housesLoading.value);

// Función de validación
const validateFragranceForm = () => {
  formErrors.value = validateForm(fragranceForm.value, fragranceValidationRules);
  return Object.keys(formErrors.value).length === 0;
};

// Methods
const loadFragrances = async () => {
  const params = {
    page: pagination.value.currentPage,
    limit: pagination.value.itemsPerPage,
    search: searchTerm.value
  };

  if (selectedHouse.value !== 'all') {
    params.house_id = selectedHouse.value;
  }

  if (selectedGender.value !== 'all') {
    params.gender = selectedGender.value;
  }

  if (selectedStatus.value === 'active') {
    params.is_active = true;
  } else if (selectedStatus.value === 'inactive') {
    params.is_active = false;
  }

  await getAllFragrances(params);
  loaded.value = true;

  // La paginación vendrá del backend en el futuro
  pagination.value.totalItems = fragrances.value?.length || 0;
  pagination.value.totalPages = Math.ceil((fragrances.value?.length || 0) / pagination.value.itemsPerPage);
};

const loadHouses = async () => {
  await getAllHouses();
};

const searchFragrances = () => {
  pagination.value.currentPage = 1;
  loadFragrances();
};

const resetFilters = () => {
  searchTerm.value = '';
  selectedHouse.value = 'all';
  selectedGender.value = 'all';
  selectedStatus.value = 'all';
  pagination.value.currentPage = 1;
  loadFragrances();
};

const changePage = (page) => {
  pagination.value.currentPage = page;
  loadFragrances();
};

const openCreateModal = () => {
  modalMode.value = 'create';
  selectedFragrance.value = null;
  resetForm();
  showModal.value = true;
};

const openEditModal = async (fragrance) => {
  modalMode.value = 'edit';
  selectedFragrance.value = fragrance;

  fragranceForm.value = {
    house_id: fragrance.house_id,
    name: fragrance.name,
    description: fragrance.description || '',
    gender: fragrance.gender,
    top_notes: fragrance.top_notes || '',
    middle_notes: fragrance.middle_notes || '',
    base_notes: fragrance.base_notes || '',
    is_active: fragrance.is_active,
    is_featured: fragrance.is_featured || false
  };

  showModal.value = true;
};

const closeModal = () => {
  showModal.value = false;
  resetForm();
  formErrors.value = {};
};

const resetForm = () => {
  fragranceForm.value = {
    house_id: '',
    name: '',
    description: '',
    gender: 'unisex',
    top_notes: '',
    middle_notes: '',
    base_notes: '',
    is_active: true,
    is_featured: false
  };
};

const saveFragrance = async () => {
  if (!validateFragranceForm()) {
    mostrarNotificacion('Por favor corrige los errores en el formulario', 'error');
    return;
  }

  // Las fragancias ya no tienen imágenes, enviar datos como JSON
  const fragranceData = { ...fragranceForm.value };

  let result;
  if (modalMode.value === 'create') {
    result = await createFragrance(fragranceData);
  } else {
    result = await updateFragrance(selectedFragrance.value.id, fragranceData);
  }

  if (result) {
    mostrarNotificacion(
      modalMode.value === 'create' ? 'Fragancia creada exitosamente' : 'Fragancia actualizada exitosamente',
      'success'
    );
    closeModal();
    loadFragrances();
  }
};

const confirmDelete = (fragrance) => {
  fragranceToDelete.value = fragrance;
  showDeleteConfirm.value = true;
};

const cancelDelete = () => {
  fragranceToDelete.value = null;
  showDeleteConfirm.value = false;
};

const executeDelete = async () => {
  if (fragranceToDelete.value) {
    const result = await deleteFragrance(fragranceToDelete.value.id);
    if (result) {
      mostrarNotificacion('Fragancia eliminada exitosamente', 'success');
      loadFragrances();
    }
    cancelDelete();
  }
};

const getHouseName = (houseId) => {
  const house = houses.value.find(h => h.id === houseId);
  return house ? house.name : 'N/A';
};

onMounted(() => {
  loadHouses();
  loadFragrances();
});
</script>

<template>
  <div class="adminFragrances">
    <!-- Encabezado y filtros -->
    <div class="adminCard">
      <div class="adminCardHeader">
        <h3>
          <i class="fas fa-spray-can" style="margin-right: 0.5rem;"></i>
          Gestión de Fragancias
        </h3>
        <button @click="openCreateModal" class="adminBtn adminBtnPrimary">
          <i class="fas fa-plus"></i>
          Nueva Fragancia
        </button>
      </div>

      <div class="adminSearchBar">
        <input
          v-model="searchTerm"
          type="text"
          placeholder="Buscar por nombre..."
          aria-label="Buscar fragancias por nombre"
          @keyup.enter="searchFragrances"
        />

        <button @click="searchFragrances" class="adminBtn adminBtnSecondary" title="Buscar" aria-label="Buscar">
          <i class="fas fa-search"></i>
        </button>

        <select v-model="selectedHouse" @change="searchFragrances" aria-label="Filtrar por casa">
          <option value="all">Todas las Casas</option>
          <option v-for="house in houses" :key="house.id" :value="house.id">
            {{ house.name }}
          </option>
        </select>

        <select v-model="selectedGender" @change="searchFragrances" aria-label="Filtrar por género">
          <option value="all">Todos los Géneros</option>
          <option value="masculino">Masculino</option>
          <option value="femenino">Femenino</option>
          <option value="unisex">Unisex</option>
          <option value="todos">Todos (cualquier fragancia)</option>
        </select>

        <select v-model="selectedStatus" @change="searchFragrances" aria-label="Filtrar por estado">
          <option value="all">Todos los Estados</option>
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
        </select>

        <button @click="resetFilters" class="adminBtn adminBtnSecondary">
          <i class="fas fa-undo"></i>
          Limpiar
        </button>
      </div>

      <p class="adminLead">
        <SkAdminInline v-if="!loaded" w="9rem" />
        <template v-else>Mostrando {{ fragrances ? fragrances.length : 0 }} fragancias</template>
      </p>
    </div>

    <!-- Loading State: skeleton con las columnas de la tabla -->
    <div v-if="loading || !loaded" class="adminCard">
      <SkTable :columns="skColumns" :rows="10" label="Cargando fragancias" />
    </div>

    <!-- Error State -->
    <div v-else-if="fragrancesError" class="adminCard adminEmpty">
      <i class="fas fa-exclamation-triangle adminEmpty__icon"></i>
      <p>{{ fragrancesError }}</p>
      <button @click="loadFragrances" class="adminBtn adminBtnSecondary">
        <i class="fas fa-redo"></i>
        Reintentar
      </button>
    </div>

    <!-- Tabla de Fragancias -->
    <div v-else-if="fragrances && fragrances.length > 0" class="adminCard">
      <div class="adminTableWrapper">
        <table class="adminTable" v-table-cards>
          <thead>
            <tr>
              <th>Casa</th>
              <th>Nombre</th>
              <th>Género</th>
              <th>Estado</th>
              <th>Destacado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="fragrance in fragrances" :key="fragrance.id">
              <td data-label="Casa">{{ getHouseName(fragrance.house_id) }}</td>
              <td class="adminCell--primary" data-label="Nombre">
                <div class="fragranceName">
                  <strong>{{ fragrance.name }}</strong>
                  <small v-if="fragrance.description">{{ fragrance.description.substring(0, 50) }}...</small>
                </div>
              </td>
              <td data-label="Género">
                <span class="adminBadge adminBadge--neutral adminBadge--cap">
                  {{ fragrance.gender }}
                </span>
              </td>
              <td data-label="Estado">
                <span class="adminBadge" :class="fragrance.is_active ? 'adminBadge--success' : 'adminBadge--neutral'">
                  {{ fragrance.is_active ? 'Activo' : 'Inactivo' }}
                </span>
              </td>
              <td data-label="Destacado">
                <span v-if="fragrance.is_featured" class="featuredBadge" role="img" aria-label="Destacado" title="Destacado">
                  <i class="fas fa-star"></i>
                </span>
                <span v-else class="adminFaint">-</span>
              </td>
              <td class="adminCell--actions" data-label="Acciones">
                <div class="adminTableActions">
                  <button
                    @click="openEditModal(fragrance)"
                    class="adminBtn adminBtnWarning adminBtnSmall"
                    title="Editar"
                    aria-label="Editar"
                  >
                    <i class="fas fa-edit"></i>
                  </button>

                  <button
                    @click="confirmDelete(fragrance)"
                    class="adminBtn adminBtnDanger adminBtnSmall"
                    title="Eliminar"
                    aria-label="Eliminar"
                  >
                    <i class="fas fa-trash"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Paginación -->
      <div class="adminPagination" v-if="pagination.totalPages > 1">
        <button
          @click="changePage(pagination.currentPage - 1)"
          :disabled="pagination.currentPage === 1"
          class="adminPaginationBtn"
        >
          <i class="fas fa-chevron-left"></i>
          Anterior
        </button>

        <span class="adminMuted" style="margin: 0 1rem;">
          Página {{ pagination.currentPage }} de {{ pagination.totalPages }}
        </span>

        <button
          @click="changePage(pagination.currentPage + 1)"
          :disabled="pagination.currentPage === pagination.totalPages"
          class="adminPaginationBtn"
        >
          Siguiente
          <i class="fas fa-chevron-right"></i>
        </button>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else class="adminCard adminEmpty">
      <i class="fas fa-spray-can adminEmpty__icon"></i>
      <h3>No hay fragancias</h3>
      <p>
        {{ searchTerm || selectedHouse !== 'all' || selectedGender !== 'all' || selectedStatus !== 'all'
           ? 'No se encontraron fragancias con los filtros aplicados.'
           : 'Comienza agregando tu primera fragancia.' }}
      </p>
      <button @click="openCreateModal" class="adminBtn adminBtnPrimary">
        <i class="fas fa-plus"></i>
        Crear Fragancia
      </button>
    </div>

    <!-- Modal Crear/Editar -->
    <div v-if="showModal" class="adminModal" @click.self="closeModal">
      <div class="adminModalContent" role="dialog" aria-modal="true" aria-labelledby="fragranceModalTitle">
        <div class="adminModalHeader">
          <h3 id="fragranceModalTitle">
            <i class="fas" :class="modalMode === 'create' ? 'fa-plus' : 'fa-edit'"></i>
            {{ modalMode === 'create' ? 'Nueva Fragancia' : 'Editar Fragancia' }}
          </h3>
          <button type="button" @click="closeModal" class="adminCloseBtn" aria-label="Cerrar">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <form @submit.prevent="saveFragrance">
          <div class="adminFormRow">
            <!-- Casa -->
            <div class="adminFormGroup">
              <label for="fragranceHouse">Casa / Marca *</label>
              <select id="fragranceHouse" v-model="fragranceForm.house_id" :class="{ adminInvalid: formErrors.house_id }">
                <option value="">Selecciona una casa</option>
                <option v-for="house in houses" :key="house.id" :value="house.id">
                  {{ house.name }}
                </option>
              </select>
              <div class="error" v-if="formErrors.house_id">
                <p>{{ formErrors.house_id }}</p>
              </div>
            </div>

            <!-- Género -->
            <div class="adminFormGroup">
              <label for="fragranceGender">Género *</label>
              <select id="fragranceGender" v-model="fragranceForm.gender" :class="{ adminInvalid: formErrors.gender }">
                <option value="masculino">Masculino</option>
                <option value="femenino">Femenino</option>
                <option value="unisex">Unisex</option>
                <option value="todos">Todos (cualquier fragancia)</option>
              </select>
              <div class="error" v-if="formErrors.gender">
                <p>{{ formErrors.gender }}</p>
              </div>
            </div>
          </div>

          <!-- Nombre -->
          <div class="adminFormGroup">
            <label for="fragranceName">Nombre de la Fragancia *</label>
            <input
              id="fragranceName"
              v-model="fragranceForm.name"
              type="text"
              placeholder="Ej: Sauvage, Good Girl, La Vie Est Belle"
              :class="{ adminInvalid: formErrors.name }"
            />
            <div class="error" v-if="formErrors.name">
              <p>{{ formErrors.name }}</p>
            </div>
          </div>

          <!-- Descripción -->
          <div class="adminFormGroup">
            <label for="fragranceDescription">Descripción</label>
            <textarea
              id="fragranceDescription"
              v-model="fragranceForm.description"
              placeholder="Descripción de la fragancia..."
              rows="3"
              :class="{ adminInvalid: formErrors.description }"
            ></textarea>
            <div class="error" v-if="formErrors.description">
              <p>{{ formErrors.description }}</p>
            </div>
          </div>

          <!-- Notas Olfativas -->
          <div class="adminFormGroup">
            <label for="fragranceTopNotes">Notas de Salida (Top Notes)</label>
            <input
              id="fragranceTopNotes"
              v-model="fragranceForm.top_notes"
              type="text"
              placeholder="Ej: Bergamota, Limón, Pimienta (separadas por comas)"
            />
          </div>

          <div class="adminFormGroup">
            <label for="fragranceMiddleNotes">Notas de Corazón (Middle Notes)</label>
            <input
              id="fragranceMiddleNotes"
              v-model="fragranceForm.middle_notes"
              type="text"
              placeholder="Ej: Lavanda, Geranio, Rosa (separadas por comas)"
            />
          </div>

          <div class="adminFormGroup">
            <label for="fragranceBaseNotes">Notas de Fondo (Base Notes)</label>
            <input
              id="fragranceBaseNotes"
              v-model="fragranceForm.base_notes"
              type="text"
              placeholder="Ej: Ámbar, Vainilla, Madera (separadas por comas)"
            />
          </div>

          <!-- Estado -->
          <div class="adminCheckRow">
            <label class="adminCheck">
              <input v-model="fragranceForm.is_active" type="checkbox" />
              <span>Activo</span>
            </label>

            <label class="adminCheck">
              <input v-model="fragranceForm.is_featured" type="checkbox" />
              <span>Destacado</span>
            </label>
          </div>

          <!-- Botones -->
          <div class="adminModalActions">
            <button type="button" @click="closeModal" class="adminBtn adminBtnSecondary">
              <i class="fas fa-times"></i>
              Cancelar
            </button>
            <button type="submit" class="adminBtn adminBtnPrimary" :disabled="loading">
              <i class="fas" :class="modalMode === 'create' ? 'fa-plus' : 'fa-save'"></i>
              {{ loading ? 'Guardando...' : (modalMode === 'create' ? 'Crear Fragancia' : 'Guardar Cambios') }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal Confirmar Eliminación -->
    <div v-if="showDeleteConfirm" class="adminModal" @click.self="cancelDelete">
      <div
        class="adminModalContent"
        style="max-width: 400px;"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="fragranceDeleteTitle"
      >
        <div class="adminModalHeader">
          <h3 id="fragranceDeleteTitle" class="adminTextDanger">
            <i class="fas fa-exclamation-triangle"></i>
            Confirmar Eliminación
          </h3>
          <button type="button" @click="cancelDelete" class="adminCloseBtn" aria-label="Cerrar">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div style="padding: 1rem 0;">
          <p>¿Estás seguro de que deseas eliminar la fragancia <strong>{{ fragranceToDelete?.name }}</strong>?</p>

          <div class="adminAlert adminAlertError adminAlert--inline">
            <div style="display: flex; align-items: center; margin-bottom: 0.5rem;">
              <i class="fas fa-exclamation-triangle" style="margin-right: 0.5rem;"></i>
              <strong>Eliminar fragancia permanentemente</strong>
            </div>
            <p style="margin: 0; font-size: 0.9rem;">
              Esta acción no se puede deshacer.
            </p>
          </div>
        </div>

        <div class="adminModalActions">
          <button @click="cancelDelete" class="adminBtn adminBtnSecondary">
            <i class="fas fa-times"></i>
            Cancelar
          </button>
          <button @click="executeDelete" class="adminBtn adminBtnDanger" :disabled="loading">
            <i class="fas fa-trash"></i>
            {{ loading ? 'Eliminando...' : 'Eliminar Fragancia' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* La pantalla usa las clases compartidas del panel (AdminPanel.css);
   aquí solo queda lo propio de las fragancias. */
.fragranceName {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.fragranceName small {
  color: var(--color-medium);
  font-size: 0.75rem;
  font-weight: 300;
}

.featuredBadge {
  color: #A8873A;
  font-size: 1rem;
}
</style>
