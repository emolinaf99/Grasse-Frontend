<script setup>
import vTableCards from '@/js/directives/tableCards.js';
import { ref, onMounted, onBeforeUnmount, computed } from 'vue';
import { useFragrances } from '@/js/composables/useFragrances.js';
import { useHouses } from '@/js/composables/useHouses.js';
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js';
import { validateForm } from '@/js/composables/useValidateForm.js';
import { fragranceImageUrl, fragranceImageAlt } from '@/js/utils/fragranceImage.js';
import { prepareFragranceImage, formatFileSize, FRAGRANCE_IMAGE_ACCEPT } from '@/js/utils/prepareFragranceImage.js';
import FragranceMedia from '@/components/FragranceMedia.vue';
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
const selectedPhoto = ref('all'); // all | with | without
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
  { label: 'Foto', kind: 'media', w: '48px', h: '60px' },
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

  if (selectedPhoto.value === 'with') {
    params.has_image = true;
  } else if (selectedPhoto.value === 'without') {
    params.has_image = false;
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
  selectedPhoto.value = 'all';
  pagination.value.currentPage = 1;
  loadFragrances();
};

const changePage = (page) => {
  pagination.value.currentPage = page;
  loadFragrances();
};

// ----- Foto del perfume original (campo del formulario) -----
const emptyPhoto = () => ({ file: null, previewUrl: '', fileName: '', size: 0, width: 0, height: 0 });

const photo = ref(emptyPhoto());      // foto nueva elegida (ya revisada y aligerada en el navegador)
const photoRemoved = ref(false);      // la foto guardada se quitará al guardar
const photoError = ref('');
const photoDragging = ref(false);
const photoProcessing = ref(false);
const photoInputRef = ref(null);
const photoAccept = FRAGRANCE_IMAGE_ACCEPT;

// Fragancias sin foto en la lista que se está viendo
const withoutPhotoCount = computed(() => (fragrances.value || []).filter(f => !f.image).length);

// Lo que se ve en la vista previa: la foto nueva o, si no hay, la guardada (salvo que se haya quitado)
const currentPhotoUrl = computed(() => {
  if (photo.value.previewUrl) return photo.value.previewUrl;
  if (photoRemoved.value) return null;
  return fragranceImageUrl(selectedFragrance.value);
});

const currentPhotoAlt = computed(() => {
  const name = fragranceForm.value.name || selectedFragrance.value?.name;
  return name ? `Foto del perfume original ${name}` : 'Foto del perfume original';
});

const currentPhotoInfo = computed(() => {
  if (!photo.value.file) return 'Foto actual';
  return `${photo.value.fileName} · ${formatFileSize(photo.value.size)} · ${photo.value.width} × ${photo.value.height} px`;
});

const releasePhotoPreview = () => {
  if (photo.value.previewUrl) URL.revokeObjectURL(photo.value.previewUrl);
  photo.value = emptyPhoto();
};

const resetPhotoState = () => {
  releasePhotoPreview();
  photoRemoved.value = false;
  photoError.value = '';
  photoDragging.value = false;
  photoProcessing.value = false;
};

const choosePhoto = async (file) => {
  photoError.value = '';
  photoProcessing.value = true;

  try {
    const prepared = await prepareFragranceImage(file);
    releasePhotoPreview();
    photo.value = {
      file: prepared.file,
      previewUrl: URL.createObjectURL(prepared.file),
      fileName: prepared.file.name,
      size: prepared.file.size,
      width: prepared.width,
      height: prepared.height
    };
    photoRemoved.value = false;
  } catch (err) {
    photoError.value = err.message;
  } finally {
    photoProcessing.value = false;
  }
};

const openPhotoPicker = () => {
  photoInputRef.value?.click();
};

const onPhotoInputChange = (event) => {
  const file = event.target.files?.[0];
  event.target.value = ''; // permite volver a elegir el mismo archivo
  if (file) choosePhoto(file);
};

const onPhotoDragLeave = (event) => {
  // Pasar sobre un hijo de la zona también dispara dragleave: solo cuenta salir de la zona
  if (!event.currentTarget.contains(event.relatedTarget)) photoDragging.value = false;
};

const onPhotoDrop = (event) => {
  photoDragging.value = false;
  const file = event.dataTransfer?.files?.[0];
  if (file) choosePhoto(file);
};

const removePhoto = () => {
  releasePhotoPreview();
  photoError.value = '';
  // Si la fragancia ya tenía una foto guardada, se quita al guardar
  if (selectedFragrance.value?.image) photoRemoved.value = true;
};

const undoRemovePhoto = () => {
  photoRemoved.value = false;
};

const openCreateModal = () => {
  modalMode.value = 'create';
  selectedFragrance.value = null;
  resetForm();
  resetPhotoState();
  showModal.value = true;
};

const openEditModal = async (fragrance) => {
  modalMode.value = 'edit';
  selectedFragrance.value = fragrance;
  resetPhotoState();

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
  resetPhotoState();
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
    mostrarNotificacion('Por favor corrige los errores en el formulario', 0);
    return;
  }

  // Sin foto que subir ni quitar viaja como JSON; con foto, como formulario (lo resuelve el composable)
  const fragranceData = { ...fragranceForm.value };

  let result;
  try {
    if (modalMode.value === 'create') {
      result = await createFragrance(fragranceData, photo.value.file);
    } else {
      const imageChange = photo.value.file
        ? { imageFile: photo.value.file }
        : { removeImage: photoRemoved.value };
      result = await updateFragrance(selectedFragrance.value.id, fragranceData, imageChange);
    }
  } catch (err) {
    mostrarNotificacion(err.message || 'No se pudo guardar la fragancia', 0);
    return;
  }

  if (result) {
    mostrarNotificacion(
      modalMode.value === 'create' ? 'Fragancia creada exitosamente' : 'Fragancia actualizada exitosamente',
      1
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
      mostrarNotificacion('Fragancia eliminada exitosamente', 1);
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

onBeforeUnmount(releasePhotoPreview);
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

      <div class="adminSearchBar fragranceFilters">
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

        <select v-model="selectedPhoto" @change="searchFragrances" aria-label="Filtrar por foto">
          <option value="all">Todas las fotos</option>
          <option value="with">Con foto</option>
          <option value="without">Sin foto</option>
        </select>

        <button @click="resetFilters" class="adminBtn adminBtnSecondary">
          <i class="fas fa-undo"></i>
          Limpiar
        </button>
      </div>

      <p class="adminLead">
        <SkAdminInline v-if="!loaded" w="9rem" />
        <template v-else>
          Mostrando {{ fragrances ? fragrances.length : 0 }} fragancias
          <template v-if="withoutPhotoCount > 0"> · <strong class="photoCount">{{ withoutPhotoCount }} sin foto</strong></template>
        </template>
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
              <th>Foto</th>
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
              <td class="adminCell--media" data-label="Foto">
                <div v-if="fragrance.image" class="fragranceThumb">
                  <FragranceMedia
                    :src="fragranceImageUrl(fragrance)"
                    :alt="fragranceImageAlt(fragrance.name, getHouseName(fragrance.house_id))"
                  />
                </div>
                <div v-else class="fragranceThumbEmpty">
                  <span class="fragranceThumb fragranceThumb--empty" role="img" aria-label="Sin foto">
                    <i class="fa-regular fa-image"></i>
                  </span>
                  <span class="adminBadge adminBadge--warning fragranceThumbChip">Sin foto</span>
                </div>
              </td>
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
          <!-- Foto del perfume original -->
          <div class="adminFormGroup" role="group" aria-labelledby="fragrancePhotoLabel">
            <span id="fragrancePhotoLabel" class="photoLabel">Foto del perfume original</span>

            <div class="photoField">
              <div v-if="currentPhotoUrl" class="photoPreview">
                <FragranceMedia :src="currentPhotoUrl" :alt="currentPhotoAlt" />
              </div>

              <div
                class="photoDropzone"
                :class="{ 'photoDropzone--active': photoDragging, 'photoDropzone--error': photoError }"
                @dragenter.prevent="photoDragging = true"
                @dragover.prevent="photoDragging = true"
                @dragleave.prevent="onPhotoDragLeave"
                @drop.prevent="onPhotoDrop"
              >
                <i class="fas fa-arrow-up-from-bracket photoDropzone__icon" aria-hidden="true"></i>
                <span v-if="photoProcessing" class="photoDropzone__title" role="status">Preparando la foto...</span>
                <span v-else-if="photoDragging" class="photoDropzone__title photoDropzone__title--strong">Suelta la foto para subirla</span>
                <span v-else class="photoDropzone__title">
                  Arrastra una foto aquí o
                  <button type="button" class="photoDropzone__pick" @click="openPhotoPicker">elige un archivo</button>
                </span>
                <span class="photoDropzone__specs">
                  PNG, JPG o WebP · fondo blanco o transparente<br>Mínimo 800 × 1000 px · máximo 5 MB
                </span>
              </div>
            </div>

            <input
              ref="photoInputRef"
              type="file"
              :accept="photoAccept"
              hidden
              aria-labelledby="fragrancePhotoLabel"
              @change="onPhotoInputChange"
            />

            <div v-if="currentPhotoUrl" class="photoMeta">
              <span>{{ currentPhotoInfo }}</span>
              <button type="button" class="photoMeta__remove" @click="removePhoto">Quitar foto</button>
            </div>

            <p v-if="photoRemoved" class="photoMeta photoMeta--note">
              La foto actual se quitará al guardar.
              <button type="button" class="photoDropzone__pick" @click="undoRemovePhoto">Deshacer</button>
            </p>

            <p v-if="photoError" class="photoError" role="alert">
              <i class="fas fa-circle-exclamation" aria-hidden="true"></i>
              {{ photoError }}
            </p>
          </div>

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

/* Con el filtro de foto hay un control más: selectores y separación algo más compactos para que quepan en una fila */
.fragranceFilters {
  gap: 0.75rem;
}

.fragranceFilters select {
  padding: 0.75rem 0.625rem;
  font-size: 0.875rem;
}

/* La lista de casas es larga: sin tope, el selector se ensancha hasta el nombre más largo y empuja a los demás */
.fragranceFilters select[aria-label="Filtrar por casa"] {
  max-width: 9.5rem;
}

.fragranceFilters input {
  flex-basis: 8rem;
}

/* ----- Foto del perfume original: columna de la tabla ----- */
.fragranceThumb {
  width: 48px;
  height: 60px;
  border-radius: 2px;
  overflow: hidden;
}

.fragranceThumb--empty {
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  border: 1px dashed #BDB3A9;
  color: var(--color-medium);
}

.fragranceThumbEmpty {
  display: flex;
  align-items: center;
  gap: 0.625rem;
}

/* En tarjetas (celular) solo queda el recuadro punteado: el texto "Sin foto" ya va en su etiqueta */
.adminTable[data-cards] .fragranceThumbChip {
  display: none;
}

.photoCount {
  font-weight: 500;
  color: #7A5F1F;
}

/* ----- Foto del perfume original: campo del formulario ----- */
.photoLabel {
  display: block;
  margin-bottom: 0.5rem;
  font-size: 0.75rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-medium);
}

.photoField {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  align-items: stretch;
}

.photoPreview {
  flex: 0 0 112px;
  height: 140px;
  border-radius: 2px;
  overflow: hidden;
}

.photoDropzone {
  flex: 1 1 14rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 140px;
  padding: 1rem;
  box-sizing: border-box;
  text-align: center;
  background: var(--color-bg);
  border: 1px dashed #BDB3A9;
  border-radius: 4px;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.photoDropzone--active {
  background: #F3EEE7;
  border: 2px solid var(--color-dark);
}

.photoDropzone--error {
  border-color: var(--color-danger);
}

.photoDropzone__icon {
  font-size: 1.25rem;
  color: var(--color-medium);
}

.photoDropzone__title {
  font-size: 0.875rem;
  color: var(--color-dark);
}

.photoDropzone__title--strong {
  font-weight: 500;
}

.photoDropzone__specs {
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--color-medium);
}

.photoDropzone__pick {
  padding: 0;
  font: inherit;
  color: var(--color-dark);
  text-decoration: underline;
  background: none;
  border: 0;
  cursor: pointer;
}

.photoDropzone__pick:focus-visible,
.photoMeta__remove:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.photoMeta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.875rem;
  margin: 0.625rem 0 0;
  font-size: 0.8125rem;
  color: var(--color-medium);
}

.photoMeta--note {
  gap: 0.5rem;
}

.photoMeta__remove {
  padding: 0;
  font: inherit;
  color: #8A4545;
  text-decoration: underline;
  background: none;
  border: 0;
  cursor: pointer;
}

.photoError {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  margin: 0.75rem 0 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: #8A4545;
}

.photoError i {
  margin-top: 0.15rem;
}
</style>
