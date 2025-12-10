<script setup>
import { ref, onMounted } from 'vue';
import { useAdminApi } from '@/js/composables/useAdminApi.js';
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js';

const {
  getAdminTypeSizes,
  createTypeSize,
  updateTypeSize,
  loading,
  error
} = useAdminApi();

// State
const typeVolumes = ref([]);
const showModal = ref(false);
const modalMode = ref('create');
const selectedItem = ref(null);

// Form data
const typeVolumeForm = ref({
  description: '',
  abbreviation: ''
});

// Methods
const loadTypeVolumes = async () => {
  const result = await getAdminTypeSizes();
  if (result && result.data) {
    typeVolumes.value = Array.isArray(result.data) ? result.data : [];
  } else {
    typeVolumes.value = [];
  }
};

const openModal = (mode, item = null) => {
  modalMode.value = mode;
  selectedItem.value = item;

  if (mode === 'create') {
    resetForm();
  } else if (mode === 'edit' && item) {
    populateForm(item);
  }

  showModal.value = true;
};

const closeModal = () => {
  showModal.value = false;
  selectedItem.value = null;
  resetForm();
};

const resetForm = () => {
  typeVolumeForm.value = {
    description: '',
    abbreviation: ''
  };
};

const populateForm = (item) => {
  typeVolumeForm.value = {
    description: item.description || '',
    abbreviation: item.abbreviation || ''
  };
};

const handleSubmit = async () => {
  let result;

  if (modalMode.value === 'create') {
    result = await createTypeSize(typeVolumeForm.value);
  } else {
    result = await updateTypeSize(selectedItem.value.id, typeVolumeForm.value);
  }

  if (result) {
    const successMessage = modalMode.value === 'create'
      ? 'Unidad de medida creada exitosamente'
      : 'Unidad de medida actualizada exitosamente';
    mostrarNotificacion(successMessage, 1);
    closeModal();
    loadTypeVolumes();
  } else {
    mostrarNotificacion(error.value || 'Error al procesar la solicitud', 0);
  }
};

// Lifecycle
onMounted(() => {
  loadTypeVolumes();
});
</script>

<template>
  <div class="adminVolumes">
    <!-- Header -->
    <div class="adminCard">
      <div class="adminCardHeader">
        <h3>
          <i class="fas fa-ruler" style="margin-right: 0.5rem;"></i>
          Gestión de Unidades de Medida
        </h3>
        <button @click="openModal('create')" class="adminBtn adminBtnPrimary">
          <i class="fas fa-plus"></i>
          Nueva Unidad
        </button>
      </div>

      <p style="color: #666; margin: 1rem 0;">
        Define las unidades de medida disponibles para tus productos. El volumen específico se define en cada producto (ej: 30, 50, 100, etc.)
      </p>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="adminLoading">
      <div class="adminSpinner"></div>
    </div>

    <!-- Type Volumes Table -->
    <div v-else-if="typeVolumes.length > 0" class="adminCard">
      <div class="adminTableWrapper">
        <table class="adminTable">
          <thead>
            <tr>
              <th>ID</th>
              <th>Descripción</th>
              <th>Abreviatura</th>
              <th>Fecha de Creación</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="typeVolume in typeVolumes" :key="typeVolume.id">
              <td>{{ typeVolume.id }}</td>
              <td>
                <strong>{{ typeVolume.description }}</strong>
              </td>
              <td>
                <span style="background: #e3f2fd; color: #1976d2; padding: 0.25rem 0.5rem; border-radius: 3px; font-size: 0.8rem; font-weight: 600;">
                  {{ typeVolume.abbreviation }}
                </span>
              </td>
              <td>{{ new Date(typeVolume.created_at).toLocaleDateString('es-ES') }}</td>
              <td>
                <div class="adminTableActions">
                  <button
                    @click="openModal('edit', typeVolume)"
                    class="adminBtn adminBtnWarning adminBtnSmall"
                    title="Editar"
                  >
                    <i class="fas fa-edit"></i>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else class="adminCard" style="text-align: center; padding: 3rem;">
      <i class="fas fa-ruler" style="font-size: 3rem; color: #ddd; margin-bottom: 1rem;"></i>
      <h3 style="color: #666; margin-bottom: 1rem;">No hay unidades de medida</h3>
      <p style="color: #999; margin-bottom: 2rem;">
        Comienza creando unidades de medida para organizar tus productos.
      </p>
      <button @click="openModal('create')" class="adminBtn adminBtnPrimary">
        <i class="fas fa-plus"></i>
        Crear Unidad de Medida
      </button>
    </div>

    <!-- Modal -->
    <div v-if="showModal" class="adminModal" @click.self="closeModal">
      <div class="adminModalContent" style="max-width: 500px;">
        <div class="adminModalHeader">
          <h3>
            <i class="fas" :class="modalMode === 'create' ? 'fa-plus' : 'fa-edit'"></i>
            {{ modalMode === 'create' ? 'Nueva' : 'Editar' }} Unidad de Medida
          </h3>
          <button @click="closeModal" class="adminCloseBtn">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <form @submit.prevent="handleSubmit">
          <div class="adminFormGroup">
            <label>Descripción *</label>
            <input
              v-model="typeVolumeForm.description"
              type="text"
              placeholder="Ej: Mililitros, Gramos, Onzas"
              required
            />
            <small style="color: #666; display: block; margin-top: 0.5rem;">
              Nombre completo de la unidad de medida
            </small>
          </div>

          <div class="adminFormGroup">
            <label>Abreviatura *</label>
            <input
              v-model="typeVolumeForm.abbreviation"
              type="text"
              placeholder="Ej: ml, gr, oz"
              maxlength="10"
              required
            />
            <small style="color: #666; display: block; margin-top: 0.5rem;">
              Siglas de la unidad (máximo 10 caracteres)
            </small>
          </div>

          <div class="adminModalActions">
            <button type="button" @click="closeModal" class="adminBtn adminBtnSecondary">
              <i class="fas fa-times"></i>
              Cancelar
            </button>
            <button type="submit" class="adminBtn adminBtnPrimary" :disabled="loading">
              <i class="fas" :class="modalMode === 'create' ? 'fa-plus' : 'fa-save'"></i>
              {{ loading ? 'Guardando...' : (modalMode === 'create' ? 'Crear' : 'Actualizar') }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="adminAlert adminAlertError">
      <i class="fas fa-exclamation-triangle"></i>
      {{ error }}
    </div>
  </div>
</template>

<style scoped>
.adminVolumes {
  padding: 1rem;
}
</style>
