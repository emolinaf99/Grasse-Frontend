<script setup>
import { ref, onMounted, computed } from 'vue';
import { useFragrances } from '@/js/composables/useFragrances.js';
import { useHouses } from '@/js/composables/useHouses.js';
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js';
import { validateForm } from '@/js/composables/useValidateForm.js';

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
  is_featured: false,
  main_image: null
});

// Estado para manejo de imágenes
const selectedMainImage = ref(null);
const mainImagePreview = ref(null);
const mainImageInputRef = ref(null);

const selectedGalleryImages = ref([]);
const galleryImagesPreviews = ref([]);
const galleryImagesInputRef = ref(null);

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
    in: ['masculino', 'femenino', 'unisex']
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
    is_featured: fragrance.is_featured || false,
    main_image: null
  };

  if (fragrance.main_image) {
    mainImagePreview.value = fragrance.main_image;
  }

  // Cargar imágenes de galería si existen
  if (fragrance.images && fragrance.images.length > 0) {
    galleryImagesPreviews.value = fragrance.images
      .filter(img => !img.is_main)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(img => img.image_url);
  }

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
    is_featured: false,
    main_image: null
  };

  // Reset main image
  selectedMainImage.value = null;
  mainImagePreview.value = null;
  if (mainImageInputRef.value) {
    mainImageInputRef.value.value = '';
  }

  // Reset gallery images
  selectedGalleryImages.value = [];
  galleryImagesPreviews.value = [];
  if (galleryImagesInputRef.value) {
    galleryImagesInputRef.value.value = '';
  }
};

// Manejo de imagen principal (360°)
const handleMainImageSelect = (event) => {
  const file = event.target.files[0];
  if (file) {
    if (!file.type.startsWith('image/')) {
      mostrarNotificacion('Por favor selecciona un archivo de imagen', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      mostrarNotificacion('La imagen no debe superar 5MB', 'error');
      return;
    }

    selectedMainImage.value = file;
    fragranceForm.value.main_image = file;

    const reader = new FileReader();
    reader.onload = (e) => {
      mainImagePreview.value = e.target.result;
    };
    reader.readAsDataURL(file);
  }
};

const removeMainImage = () => {
  selectedMainImage.value = null;
  mainImagePreview.value = null;
  fragranceForm.value.main_image = null;
  if (mainImageInputRef.value) {
    mainImageInputRef.value.value = '';
  }
};

// Manejo de imágenes de galería
const handleGalleryImagesSelect = (event) => {
  const files = Array.from(event.target.files);

  if (files.length > 4) {
    mostrarNotificacion('Máximo 4 imágenes en la galería', 'error');
    return;
  }

  const validFiles = [];
  for (const file of files) {
    if (!file.type.startsWith('image/')) {
      mostrarNotificacion('Todos los archivos deben ser imágenes', 'error');
      continue;
    }

    if (file.size > 5 * 1024 * 1024) {
      mostrarNotificacion(`${file.name} supera los 5MB`, 'error');
      continue;
    }

    validFiles.push(file);
  }

  selectedGalleryImages.value = validFiles;
  galleryImagesPreviews.value = [];

  validFiles.forEach(file => {
    const reader = new FileReader();
    reader.onload = (e) => {
      galleryImagesPreviews.value.push(e.target.result);
    };
    reader.readAsDataURL(file);
  });
};

const removeGalleryImage = (index) => {
  selectedGalleryImages.value.splice(index, 1);
  galleryImagesPreviews.value.splice(index, 1);

  if (selectedGalleryImages.value.length === 0 && galleryImagesInputRef.value) {
    galleryImagesInputRef.value.value = '';
  }
};

const saveFragrance = async () => {
  if (!validateFragranceForm()) {
    mostrarNotificacion('Por favor corrige los errores en el formulario', 'error');
    return;
  }

  const formData = new FormData();

  // Agregar campos del formulario excepto main_image
  Object.keys(fragranceForm.value).forEach(key => {
    if (key !== 'main_image' && fragranceForm.value[key] !== null && fragranceForm.value[key] !== '') {
      formData.append(key, fragranceForm.value[key]);
    }
  });

  // Agregar imagen principal (360°) si existe
  if (selectedMainImage.value) {
    formData.append('main_image', selectedMainImage.value);
  }

  // Agregar imágenes de galería si existen
  if (selectedGalleryImages.value.length > 0) {
    selectedGalleryImages.value.forEach((file, index) => {
      formData.append('gallery_images', file);
    });
  }

  let result;
  if (modalMode.value === 'create') {
    result = await createFragrance(formData);
  } else {
    result = await updateFragrance(selectedFragrance.value.id, formData);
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
    <!-- Header -->
    <div class="adminHeader">
      <h2>Gestión de Fragancias</h2>
      <button @click="openCreateModal" class="btnPrimary">
        <i class="fa-solid fa-plus"></i>
        Nueva Fragancia
      </button>
    </div>

    <!-- Filtros -->
    <div class="filtersSection">
      <div class="filterGroup">
        <input
          v-model="searchTerm"
          type="text"
          placeholder="Buscar por nombre..."
          class="searchInput"
          @keyup.enter="searchFragrances"
        />
        <button @click="searchFragrances" class="btnSecondary">
          <i class="fa-solid fa-search"></i>
        </button>
      </div>

      <div class="filterGroup">
        <select v-model="selectedHouse" @change="searchFragrances" class="filterSelect">
          <option value="all">Todas las Casas</option>
          <option v-for="house in houses" :key="house.id" :value="house.id">
            {{ house.name }}
          </option>
        </select>

        <select v-model="selectedGender" @change="searchFragrances" class="filterSelect">
          <option value="all">Todos los Géneros</option>
          <option value="masculino">Masculino</option>
          <option value="femenino">Femenino</option>
          <option value="unisex">Unisex</option>
        </select>

        <select v-model="selectedStatus" @change="searchFragrances" class="filterSelect">
          <option value="all">Todos los Estados</option>
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
        </select>

        <button @click="resetFilters" class="btnSecondary">
          <i class="fa-solid fa-rotate-right"></i>
          Limpiar
        </button>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="loadingState">
      <div class="spinner"></div>
      <p>Cargando fragancias...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="fragrancesError" class="errorState">
      <i class="fa-solid fa-exclamation-triangle"></i>
      <p>{{ fragrancesError }}</p>
      <button @click="loadFragrances" class="btnSecondary">Reintentar</button>
    </div>

    <!-- Tabla de Fragancias -->
    <div v-else-if="fragrances && fragrances.length > 0" class="tableContainer">
      <table class="adminTable">
        <thead>
          <tr>
            <th>Imagen</th>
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
            <td>
              <div class="fragranceImage">
                <img
                  v-if="fragrance.main_image"
                  :src="fragrance.main_image"
                  :alt="fragrance.name"
                />
                <div v-else class="noImage">
                  <i class="fa-solid fa-image"></i>
                </div>
              </div>
            </td>
            <td>{{ getHouseName(fragrance.house_id) }}</td>
            <td>
              <div class="fragranceName">
                <strong>{{ fragrance.name }}</strong>
                <small v-if="fragrance.description">{{ fragrance.description.substring(0, 50) }}...</small>
              </div>
            </td>
            <td>
              <span class="genderBadge" :class="`gender-${fragrance.gender}`">
                {{ fragrance.gender }}
              </span>
            </td>
            <td>
              <span class="statusBadge" :class="fragrance.is_active ? 'active' : 'inactive'">
                {{ fragrance.is_active ? 'Activo' : 'Inactivo' }}
              </span>
            </td>
            <td>
              <span v-if="fragrance.is_featured" class="featuredBadge">
                <i class="fa-solid fa-star"></i>
              </span>
              <span v-else class="notFeatured">-</span>
            </td>
            <td>
              <div class="actionButtons">
                <button @click="openEditModal(fragrance)" class="btnEdit" title="Editar">
                  <i class="fa-solid fa-edit"></i>
                </button>
                <button @click="confirmDelete(fragrance)" class="btnDelete" title="Eliminar">
                  <i class="fa-solid fa-trash"></i>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Empty State -->
    <div v-else class="emptyState">
      <i class="fa-solid fa-spray-can"></i>
      <h3>No hay fragancias</h3>
      <p>Comienza agregando tu primera fragancia</p>
    </div>

    <!-- Paginación -->
    <div v-if="pagination.totalPages > 1" class="pagination">
      <button
        @click="changePage(pagination.currentPage - 1)"
        :disabled="pagination.currentPage === 1"
        class="btnSecondary"
      >
        <i class="fa-solid fa-chevron-left"></i>
      </button>

      <span class="pageInfo">
        Página {{ pagination.currentPage }} de {{ pagination.totalPages }}
      </span>

      <button
        @click="changePage(pagination.currentPage + 1)"
        :disabled="pagination.currentPage === pagination.totalPages"
        class="btnSecondary"
      >
        <i class="fa-solid fa-chevron-right"></i>
      </button>
    </div>

    <!-- Modal Crear/Editar -->
    <div v-if="showModal" class="modalOverlay" @click.self="closeModal">
      <div class="modalContent">
        <div class="modalHeader">
          <h3>{{ modalMode === 'create' ? 'Nueva Fragancia' : 'Editar Fragancia' }}</h3>
          <button @click="closeModal" class="btnClose">
            <i class="fa-solid fa-times"></i>
          </button>
        </div>

        <div class="modalBody">
          <form @submit.prevent="saveFragrance">
            <!-- Casa -->
            <div class="formGroup">
              <label>Casa / Marca *</label>
              <select v-model="fragranceForm.house_id" :class="{ error: formErrors.house_id }">
                <option value="">Selecciona una casa</option>
                <option v-for="house in houses" :key="house.id" :value="house.id">
                  {{ house.name }}
                </option>
              </select>
              <span v-if="formErrors.house_id" class="errorMessage">{{ formErrors.house_id }}</span>
            </div>

            <!-- Nombre -->
            <div class="formGroup">
              <label>Nombre de la Fragancia *</label>
              <input
                v-model="fragranceForm.name"
                type="text"
                placeholder="Ej: Sauvage, Good Girl, La Vie Est Belle"
                :class="{ error: formErrors.name }"
              />
              <span v-if="formErrors.name" class="errorMessage">{{ formErrors.name }}</span>
            </div>

            <!-- Descripción -->
            <div class="formGroup">
              <label>Descripción</label>
              <textarea
                v-model="fragranceForm.description"
                placeholder="Descripción de la fragancia..."
                rows="3"
                :class="{ error: formErrors.description }"
              ></textarea>
              <span v-if="formErrors.description" class="errorMessage">{{ formErrors.description }}</span>
            </div>

            <!-- Género -->
            <div class="formGroup">
              <label>Género *</label>
              <select v-model="fragranceForm.gender" :class="{ error: formErrors.gender }">
                <option value="masculino">Masculino</option>
                <option value="femenino">Femenino</option>
                <option value="unisex">Unisex</option>
              </select>
              <span v-if="formErrors.gender" class="errorMessage">{{ formErrors.gender }}</span>
            </div>

            <!-- Notas Olfativas -->
            <div class="formGroup">
              <label>Notas de Salida (Top Notes)</label>
              <input
                v-model="fragranceForm.top_notes"
                type="text"
                placeholder="Ej: Bergamota, Limón, Pimienta (separadas por comas)"
              />
            </div>

            <div class="formGroup">
              <label>Notas de Corazón (Middle Notes)</label>
              <input
                v-model="fragranceForm.middle_notes"
                type="text"
                placeholder="Ej: Lavanda, Geranio, Rosa (separadas por comas)"
              />
            </div>

            <div class="formGroup">
              <label>Notas de Fondo (Base Notes)</label>
              <input
                v-model="fragranceForm.base_notes"
                type="text"
                placeholder="Ej: Ámbar, Vainilla, Madera (separadas por comas)"
              />
            </div>

            <!-- Imagen Principal (360°) -->
            <div class="formGroup">
              <label class="labelWithIcon">
                <span>Imagen Principal (360°) *</span>
                <span class="labelHint">PNG con fondo transparente recomendado</span>
              </label>
              <input
                ref="mainImageInputRef"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                @change="handleMainImageSelect"
                class="fileInput"
              />

              <div v-if="mainImagePreview" class="imagePreviewContainer mainImagePreview">
                <div class="previewBadge">
                  <i class="fa-solid fa-sync-alt"></i>
                  <span>360°</span>
                </div>
                <img :src="mainImagePreview" alt="Main Preview" class="imagePreview" />
                <button type="button" @click="removeMainImage" class="btnRemoveImage">
                  <i class="fa-solid fa-times"></i>
                </button>
              </div>
            </div>

            <!-- Galería de Imágenes -->
            <div class="formGroup">
              <label class="labelWithIcon">
                <span>Galería de Imágenes</span>
                <span class="labelHint">Hasta 4 imágenes adicionales</span>
              </label>
              <input
                ref="galleryImagesInputRef"
                type="file"
                accept="image/*"
                multiple
                @change="handleGalleryImagesSelect"
                class="fileInput"
              />

              <div v-if="galleryImagesPreviews.length > 0" class="galleryPreviewGrid">
                <div v-for="(preview, index) in galleryImagesPreviews" :key="index" class="galleryPreviewItem">
                  <img :src="preview" :alt="`Gallery ${index + 1}`" class="imagePreview" />
                  <button type="button" @click="removeGalleryImage(index)" class="btnRemoveImage">
                    <i class="fa-solid fa-times"></i>
                  </button>
                  <div class="previewOrder">{{ index + 1 }}</div>
                </div>
              </div>
            </div>

            <!-- Checkboxes -->
            <div class="formGroup checkboxGroup">
              <label class="checkboxLabel">
                <input v-model="fragranceForm.is_active" type="checkbox" />
                <span>Activo</span>
              </label>

              <label class="checkboxLabel">
                <input v-model="fragranceForm.is_featured" type="checkbox" />
                <span>Destacado</span>
              </label>
            </div>

            <!-- Botones -->
            <div class="modalActions">
              <button type="button" @click="closeModal" class="btnSecondary">
                Cancelar
              </button>
              <button type="submit" class="btnPrimary" :disabled="loading">
                {{ loading ? 'Guardando...' : 'Guardar' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Modal Confirmar Eliminación -->
    <div v-if="showDeleteConfirm" class="modalOverlay" @click.self="cancelDelete">
      <div class="modalContent modalSmall">
        <div class="modalHeader">
          <h3>Confirmar Eliminación</h3>
          <button @click="cancelDelete" class="btnClose">
            <i class="fa-solid fa-times"></i>
          </button>
        </div>

        <div class="modalBody">
          <p>¿Estás seguro de que deseas eliminar la fragancia <strong>{{ fragranceToDelete?.name }}</strong>?</p>
          <p class="warningText">Esta acción no se puede deshacer.</p>
        </div>

        <div class="modalActions">
          <button @click="cancelDelete" class="btnSecondary">Cancelar</button>
          <button @click="executeDelete" class="btnDelete">Eliminar</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.adminFragrances {
  padding: 24px;
  max-width: 1400px;
  margin: 0 auto;
}

/* Header */
.adminHeader {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.adminHeader h2 {
  font-size: 24px;
  font-weight: 300;
  color: var(--color-dark);
  letter-spacing: 0.5px;
  margin: 0;
}

/* Filters */
.filtersSection {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.filterGroup {
  display: flex;
  gap: 8px;
  align-items: center;
}

.searchInput {
  padding: 10px 16px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  font-size: 14px;
  min-width: 250px;
  font-family: inherit;
  font-weight: 300;
}

.filterSelect {
  padding: 10px 16px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  font-size: 14px;
  font-family: inherit;
  font-weight: 300;
  background: white;
  cursor: pointer;
}

/* Buttons */
.btnPrimary {
  padding: 10px 20px;
  background: var(--color-dark);
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 300;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s;
}

.btnPrimary:hover {
  background: var(--color-medium);
}

.btnSecondary {
  padding: 10px 16px;
  background: white;
  color: var(--color-dark);
  border: 1px solid var(--color-border);
  border-radius: 4px;
  font-size: 14px;
  font-weight: 300;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s;
}

.btnSecondary:hover:not(:disabled) {
  border-color: var(--color-dark);
  background: var(--color-bg);
}

.btnSecondary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Loading State */
.loadingState {
  text-align: center;
  padding: 60px 20px;
  color: var(--color-medium);
}

.spinner {
  width: 32px;
  height: 32px;
  border: 2px solid var(--color-border);
  border-top-color: var(--color-dark);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin: 0 auto 16px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* Error State */
.errorState {
  text-align: center;
  padding: 60px 20px;
  color: var(--color-medium);
}

.errorState i {
  font-size: 48px;
  color: #dc3545;
  margin-bottom: 16px;
}

/* Table */
.tableContainer {
  background: white;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  overflow-x: auto;
}

.adminTable {
  width: 100%;
  border-collapse: collapse;
}

.adminTable thead {
  background: var(--color-bg);
  border-bottom: 1px solid var(--color-border);
}

.adminTable th {
  padding: 16px;
  text-align: left;
  font-weight: 400;
  font-size: 13px;
  color: var(--color-medium);
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.adminTable td {
  padding: 16px;
  border-bottom: 1px solid var(--color-border);
  font-size: 14px;
  font-weight: 300;
  color: var(--color-dark);
}

.adminTable tbody tr:last-child td {
  border-bottom: none;
}

.adminTable tbody tr:hover {
  background: var(--color-bg);
}

/* Fragrance Image */
.fragranceImage {
  width: 50px;
  height: 50px;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid var(--color-border);
}

.fragranceImage img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.noImage {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg);
  color: var(--color-light);
}

/* Fragrance Name */
.fragranceName {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.fragranceName small {
  color: var(--color-light);
  font-size: 12px;
}

/* Badges */
.genderBadge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 400;
  text-transform: capitalize;
}

.gender-masculino {
  background: #e3f2fd;
  color: #1976d2;
}

.gender-femenino {
  background: #fce4ec;
  color: #c2185b;
}

.gender-unisex {
  background: #f3e5f5;
  color: #7b1fa2;
}

.statusBadge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 400;
}

.statusBadge.active {
  background: #e8f5e9;
  color: #2e7d32;
}

.statusBadge.inactive {
  background: #ffebee;
  color: #c62828;
}

.featuredBadge {
  color: #ffc107;
  font-size: 16px;
}

.notFeatured {
  color: var(--color-light);
}

/* Actions */
.actionButtons {
  display: flex;
  gap: 8px;
}

.btnEdit, .btnDelete {
  padding: 8px 12px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: white;
  cursor: pointer;
  transition: all 0.2s;
}

.btnEdit {
  color: var(--color-medium);
}

.btnEdit:hover {
  background: var(--color-bg);
  border-color: var(--color-dark);
  color: var(--color-dark);
}

.btnDelete {
  color: #dc3545;
}

.btnDelete:hover {
  background: #ffebee;
  border-color: #dc3545;
}

/* Empty State */
.emptyState {
  text-align: center;
  padding: 80px 20px;
  color: var(--color-medium);
}

.emptyState i {
  font-size: 64px;
  color: var(--color-light);
  margin-bottom: 16px;
}

.emptyState h3 {
  font-size: 20px;
  font-weight: 300;
  margin-bottom: 8px;
}

/* Pagination */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-top: 24px;
}

.pageInfo {
  font-size: 14px;
  color: var(--color-medium);
}

/* Modal */
.modalOverlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modalContent {
  background: white;
  border-radius: 8px;
  max-width: 600px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.modalSmall {
  max-width: 400px;
}

.modalHeader {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px;
  border-bottom: 1px solid var(--color-border);
}

.modalHeader h3 {
  font-size: 20px;
  font-weight: 400;
  margin: 0;
  color: var(--color-dark);
}

.btnClose {
  background: none;
  border: none;
  font-size: 20px;
  color: var(--color-medium);
  cursor: pointer;
  padding: 4px;
}

.btnClose:hover {
  color: var(--color-dark);
}

.modalBody {
  padding: 24px;
}

.formGroup {
  margin-bottom: 20px;
}

.formGroup label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 400;
  color: var(--color-dark);
}

.formGroup input,
.formGroup select,
.formGroup textarea {
  width: 100%;
  padding: 10px 16px;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  font-size: 14px;
  font-family: inherit;
  font-weight: 300;
}

.formGroup input.error,
.formGroup select.error,
.formGroup textarea.error {
  border-color: #dc3545;
}

.errorMessage {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: #dc3545;
}

.fileInput {
  cursor: pointer;
}

.imagePreviewContainer {
  position: relative;
  margin-top: 12px;
  display: inline-block;
}

.imagePreview {
  max-width: 200px;
  max-height: 200px;
  border-radius: 4px;
  border: 1px solid var(--color-border);
}

.btnRemoveImage {
  position: absolute;
  top: -8px;
  right: -8px;
  background: #dc3545;
  color: white;
  border: none;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 12px;
  transition: opacity 0.2s;
}

.btnRemoveImage:hover {
  opacity: 0.8;
}

/* Label with icon and hint */
.labelWithIcon {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.labelHint {
  font-size: 12px;
  color: var(--color-light);
  font-weight: 300;
  font-style: italic;
}

/* Main Image Preview with 360° badge */
.mainImagePreview {
  position: relative;
}

.previewBadge {
  position: absolute;
  top: 8px;
  left: 8px;
  background: rgba(44, 44, 44, 0.9);
  color: white;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 400;
  display: flex;
  align-items: center;
  gap: 4px;
  z-index: 1;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.previewBadge i {
  font-size: 10px;
}

/* Gallery Images Grid */
.galleryPreviewGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 12px;
  margin-top: 12px;
}

.galleryPreviewItem {
  position: relative;
  aspect-ratio: 1;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid var(--color-border);
}

.galleryPreviewItem img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.galleryPreviewItem .btnRemoveImage {
  top: 4px;
  right: 4px;
}

.previewOrder {
  position: absolute;
  bottom: 4px;
  right: 4px;
  background: rgba(44, 44, 44, 0.8);
  color: white;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 400;
}

.checkboxGroup {
  display: flex;
  gap: 24px;
}

.checkboxLabel {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-weight: 300;
}

.checkboxLabel input[type="checkbox"] {
  width: auto;
  cursor: pointer;
}

.modalActions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid var(--color-border);
}

.warningText {
  color: #dc3545;
  font-size: 13px;
  margin-top: 8px;
}

/* Responsive */
@media (max-width: 768px) {
  .adminHeader {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }

  .filtersSection {
    flex-direction: column;
  }

  .filterGroup {
    width: 100%;
  }

  .searchInput {
    min-width: auto;
    flex: 1;
  }

  .tableContainer {
    overflow-x: scroll;
  }

  .adminTable {
    min-width: 800px;
  }
}
</style>
