<script setup>
import { ref, onMounted, computed } from 'vue';
import { useAdminApi } from '@/js/composables/useAdminApi.js';
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js';

const {
  getAdminTypeSizes,
  getAdminSizes,
  createTypeSize,
  updateTypeSize,
  createSize,
  updateSize,
  loading,
  error
} = useAdminApi();

// State
const activeTab = ref('volumes'); // 'volumes' o 'type-volumes'
const typeVolumes = ref([]);
const volumes = ref([]);
const showModal = ref(false);
const modalMode = ref('create');
const modalType = ref('volume'); // 'volume' o 'type-volume'
const selectedItem = ref(null);

// Form data
const volumeForm = ref({
  name: '',
  type_size_id: '' // El backend usa type_size_id
});

const typeVolumeForm = ref({
  description: ''
});

// Computed
const filteredVolumes = computed(() => {
  if (!Array.isArray(volumes.value)) return [];

  return [...volumes.value].sort((a, b) => {
    // Ordenar por tipo de volumen y luego por nombre
    const typeIdA = a.type_volume_id || a.type_size_id || 0;
    const typeIdB = b.type_volume_id || b.type_size_id || 0;

    if (typeIdA !== typeIdB) {
      return typeIdA - typeIdB;
    }
    const nameA = a.name || '';
    const nameB = b.name || '';
    return nameA.localeCompare(nameB);
  });
});

const volumesByType = computed(() => {
  const grouped = {};

  filteredVolumes.value.forEach(volume => {
    if (!volume) return;

    // El backend usa type_size_id en lugar de type_volume_id
    const typeId = volume.type_volume_id || volume.type_size_id || 'sin-tipo';

    if (!grouped[typeId]) {
      const typeVolume = typeVolumes.value.find(t => t && t.id === typeId);
      grouped[typeId] = {
        typeVolume: typeVolume || { description: 'Sin tipo asignado' },
        volumes: []
      };
    }
    grouped[typeId].volumes.push(volume);
  });

  return grouped;
});

// Methods
const loadTypeVolumes = async () => {
  const result = await getAdminTypeSizes();
  if (result && result.data) {
    // Si result.data es un objeto con typeSizes, usarlo
    if (result.data.typeSizes) {
      typeVolumes.value = Array.isArray(result.data.typeSizes) ? result.data.typeSizes : [];
    } else if (Array.isArray(result.data)) {
      typeVolumes.value = result.data;
    } else {
      typeVolumes.value = [];
    }
  } else {
    typeVolumes.value = [];
  }
};

const loadVolumes = async () => {
  const result = await getAdminSizes();
  if (result && result.data) {
    // Si result.data es un objeto con sizes, usarlo
    if (result.data.sizes) {
      volumes.value = Array.isArray(result.data.sizes) ? result.data.sizes : [];
    } else if (Array.isArray(result.data)) {
      volumes.value = result.data;
    } else {
      volumes.value = [];
    }
  } else {
    volumes.value = [];
  }
};

const loadData = () => {
  loadTypeVolumes();
  loadVolumes();
};

const openModal = (type, mode, item = null) => {
  modalType.value = type;
  modalMode.value = mode;
  selectedItem.value = item;

  if (mode === 'create') {
    resetForm();
  } else if (mode === 'edit' && item) {
    populateForm(type, item);
  }

  showModal.value = true;
};

const closeModal = () => {
  showModal.value = false;
  selectedItem.value = null;
  resetForm();
};

const resetForm = () => {
  volumeForm.value = {
    name: '',
    type_size_id: ''
  };
  typeVolumeForm.value = {
    description: ''
  };
};

const populateForm = (type, item) => {
  if (type === 'volume') {
    volumeForm.value = {
      name: item.name || '',
      type_size_id: item.type_size_id || item.type_volume_id || ''
    };
  } else {
    typeVolumeForm.value = {
      description: item.description || ''
    };
  }
};

const handleSubmit = async () => {
  let result;

  if (modalType.value === 'type-volume') {
    if (modalMode.value === 'create') {
      result = await createTypeSize(typeVolumeForm.value);
    } else {
      result = await updateTypeSize(selectedItem.value.id, typeVolumeForm.value);
    }
  } else {
    if (modalMode.value === 'create') {
      result = await createSize(volumeForm.value);
    } else {
      result = await updateSize(selectedItem.value.id, volumeForm.value);
    }
  }

  if (result) {
    const entityName = modalType.value === 'type-volume' ? 'tipo de volumen' : 'volumen';
    const successMessage = modalMode.value === 'create'
      ? `${entityName.charAt(0).toUpperCase() + entityName.slice(1)} creado exitosamente`
      : `${entityName.charAt(0).toUpperCase() + entityName.slice(1)} actualizado exitosamente`;
    mostrarNotificacion(successMessage, 1);
    closeModal();
    loadData();
  } else {
    mostrarNotificacion(error.value || 'Error al procesar la solicitud', 0);
  }
};

// Lifecycle
onMounted(() => {
  loadData();
});
</script>

<template>
  <div class="adminVolumes">
    <!-- Tabs -->
    <div class="adminCard" style="margin-bottom: 1.5rem;">
      <div class="adminTabs">
        <button
          @click="activeTab = 'volumes'"
          :class="['adminTab', { active: activeTab === 'volumes' }]"
        >
          <i class="fas fa-flask"></i>
          Volúmenes
        </button>
        <button
          @click="activeTab = 'type-volumes'"
          :class="['adminTab', { active: activeTab === 'type-volumes' }]"
        >
          <i class="fas fa-ruler"></i>
          Tipos de Volumen
        </button>
      </div>
    </div>

    <!-- Volúmenes Tab -->
    <div v-if="activeTab === 'volumes'">
      <div class="adminCard">
        <div class="adminCardHeader">
          <h3>
            <i class="fas fa-flask" style="margin-right: 0.5rem;"></i>
            Gestión de Volúmenes
          </h3>
          <button @click="openModal('volume', 'create')" class="adminBtn adminBtnPrimary">
            <i class="fas fa-plus"></i>
            Nuevo Volumen
          </button>
        </div>

        <p style="color: #666; margin: 1rem 0;">
          Define los volúmenes específicos disponibles (ej: 30ml, 50ml, 100ml, 280gr)
        </p>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="adminLoading">
        <div class="adminSpinner"></div>
      </div>

      <!-- Volumes List grouped by Type -->
      <div v-else-if="Object.keys(volumesByType).length > 0">
        <div
          v-for="(group, typeId) in volumesByType"
          :key="typeId"
          class="adminCard"
          style="margin-bottom: 1.5rem;"
        >
          <h4 style="margin: 0 0 1rem; color: #333; display: flex; align-items: center; gap: 0.5rem;">
            <i class="fas fa-ruler" style="color: #A58A79;"></i>
            {{ group.typeVolume?.description || 'Sin tipo' }}
          </h4>

          <div class="volumeGrid">
            <div
              v-for="volume in group.volumes"
              :key="volume.id"
              class="volumeCard"
            >
              <div class="volumeCardContent">
                <h5>{{ volume.name }}</h5>
              </div>
              <div class="volumeCardActions">
                <button
                  @click="openModal('volume', 'edit', volume)"
                  class="adminBtn adminBtnWarning adminBtnSmall"
                  title="Editar"
                >
                  <i class="fas fa-edit"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div v-else class="adminCard" style="text-align: center; padding: 3rem;">
        <i class="fas fa-flask" style="font-size: 3rem; color: #ddd; margin-bottom: 1rem;"></i>
        <h3 style="color: #666; margin-bottom: 1rem;">No hay volúmenes</h3>
        <p style="color: #999; margin-bottom: 2rem;">
          Comienza creando volúmenes específicos para tus productos.
        </p>
        <button @click="openModal('volume', 'create')" class="adminBtn adminBtnPrimary">
          <i class="fas fa-plus"></i>
          Crear Volumen
        </button>
      </div>
    </div>

    <!-- Tipos de Volumen Tab -->
    <div v-if="activeTab === 'type-volumes'">
      <div class="adminCard">
        <div class="adminCardHeader">
          <h3>
            <i class="fas fa-ruler" style="margin-right: 0.5rem;"></i>
            Gestión de Tipos de Volumen
          </h3>
          <button @click="openModal('type-volume', 'create')" class="adminBtn adminBtnPrimary">
            <i class="fas fa-plus"></i>
            Nuevo Tipo
          </button>
        </div>

        <p style="color: #666; margin: 1rem 0;">
          Define las unidades de medida disponibles (ej: Mililitros (ml), Gramos (gr), Onzas (oz))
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
                <th>Volúmenes Asociados</th>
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
                  <span style="background: #e9ecef; padding: 0.25rem 0.5rem; border-radius: 3px; font-size: 0.8rem;">
                    {{ volumes.filter(v => (v.type_volume_id || v.type_size_id) === typeVolume.id).length }} volúmenes
                  </span>
                </td>
                <td>
                  <div class="adminTableActions">
                    <button
                      @click="openModal('type-volume', 'edit', typeVolume)"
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
        <h3 style="color: #666; margin-bottom: 1rem;">No hay tipos de volumen</h3>
        <p style="color: #999; margin-bottom: 2rem;">
          Comienza creando tipos de volumen para organizar tus productos.
        </p>
        <button @click="openModal('type-volume', 'create')" class="adminBtn adminBtnPrimary">
          <i class="fas fa-plus"></i>
          Crear Tipo de Volumen
        </button>
      </div>
    </div>

    <!-- Modal -->
    <div v-if="showModal" class="adminModal" @click.self="closeModal">
      <div class="adminModalContent" style="max-width: 500px;">
        <div class="adminModalHeader">
          <h3>
            <i class="fas" :class="modalMode === 'create' ? 'fa-plus' : 'fa-edit'"></i>
            {{ modalMode === 'create' ? 'Nuevo' : 'Editar' }}
            {{ modalType === 'type-volume' ? 'Tipo de Volumen' : 'Volumen' }}
          </h3>
          <button @click="closeModal" class="adminCloseBtn">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <form @submit.prevent="handleSubmit">
          <!-- Type Volume Form -->
          <template v-if="modalType === 'type-volume'">
            <div class="adminFormGroup">
              <label>Descripción *</label>
              <input
                v-model="typeVolumeForm.description"
                type="text"
                placeholder="Ej: Mililitros (ml), Gramos (gr), Onzas (oz)"
                required
              />
              <small style="color: #666; display: block; margin-top: 0.5rem;">
                Describe la unidad de medida
              </small>
            </div>
          </template>

          <!-- Volume Form -->
          <template v-else>
            <div class="adminFormGroup">
              <label>Tipo de Volumen *</label>
              <select v-model="volumeForm.type_size_id" required>
                <option value="">Selecciona un tipo</option>
                <option v-for="type in typeVolumes" :key="type.id" :value="type.id">
                  {{ type.description }}
                </option>
              </select>
            </div>

            <div class="adminFormGroup">
              <label>Nombre del Volumen *</label>
              <input
                v-model="volumeForm.name"
                type="text"
                placeholder="Ej: 30ml, 50ml, 100ml, 280gr"
                required
              />
              <small style="color: #666; display: block; margin-top: 0.5rem;">
                Especifica el volumen o cantidad exacta
              </small>
            </div>
          </template>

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
.adminTabs {
  display: flex;
  gap: 0.5rem;
  border-bottom: 2px solid #E8E8E8;
}

.adminTab {
  padding: 0.75rem 1.5rem;
  background: transparent;
  border: none;
  border-bottom: 3px solid transparent;
  cursor: pointer;
  font-size: 0.95rem;
  color: #666;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.adminTab:hover {
  color: #2C2C2C;
  background: #FAFAFA;
}

.adminTab.active {
  color: #A58A79;
  border-bottom-color: #A58A79;
  font-weight: 500;
}

.volumeGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 1rem;
}

.volumeCard {
  background: #FAFAFA;
  border: 1px solid #E8E8E8;
  border-radius: 8px;
  padding: 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: all 0.3s ease;
}

.volumeCard:hover {
  border-color: #A58A79;
  box-shadow: 0 2px 8px rgba(165, 138, 121, 0.1);
}

.volumeCardContent h5 {
  margin: 0;
  color: #2C2C2C;
  font-size: 1rem;
}

.volumeCardActions {
  display: flex;
  gap: 0.5rem;
}
</style>
