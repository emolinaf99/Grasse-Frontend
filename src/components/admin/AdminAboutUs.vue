<script setup>
import { ref, onMounted } from 'vue';
import { useAdminApi } from '@/js/composables/useAdminApi.js';
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js';
import { validateForm } from '@/js/composables/useValidateForm.js';
import SkRegion from '@/components/skeleton/SkRegion.vue';
import SkBlock from '@/components/skeleton/SkBlock.vue';
import SkText from '@/components/skeleton/SkText.vue';

const {
  loading,
  error
} = useAdminApi();

// Estado
const currentContent = ref({
  title: '',
  content: ''
});
const isEditing = ref(false);
const isSaving = ref(false);

// El contenido actual viene de la API: empieza cargando (así no se ve un instante
// "Sin título configurado" / "Sin contenido configurado")
const loadingContent = ref(true);

// Estado de validaciones
const formErrors = ref({});

// Form data
const contentForm = ref({
  title: '',
  content: ''
});

// Reglas de validación
const contentValidationRules = {
  title: {
    required: true,
    minLength: 2,
    maxLength: 100
  },
  content: {
    required: true,
    minLength: 10,
    maxLength: 2000
  }
};

// Función de validación
const validateContentForm = () => {
  formErrors.value = validateForm(contentForm.value, contentValidationRules);
  return Object.keys(formErrors.value).length === 0;
};

// Cargar contenido actual
const loadCurrentContent = async () => {
  try {
    const response = await fetch('/api/admin/about-us', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      if (data.success && data.content) {
        currentContent.value = data.content;
      }
    }
  } catch (err) {
    console.error('Error loading about us content:', err);
  } finally {
    loadingContent.value = false;
  }
};

// Iniciar edición
const startEditing = () => {
  contentForm.value = {
    title: currentContent.value.title || '',
    content: currentContent.value.content || ''
  };
  formErrors.value = {};
  isEditing.value = true;
};

// Cancelar edición
const cancelEditing = () => {
  isEditing.value = false;
  contentForm.value = {
    title: '',
    content: ''
  };
  formErrors.value = {};
};

// Guardar contenido
const saveContent = async () => {
  // Validar formulario antes de enviar
  if (!validateContentForm()) {
    mostrarNotificacion('Por favor corrige los errores en el formulario', 0);
    return;
  }

  isSaving.value = true;

  try {
    const response = await fetch('/api/admin/about-us', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(contentForm.value)
    });

    const data = await response.json();

    if (response.ok) {
      currentContent.value = data.content;
      isEditing.value = false;
      contentForm.value = {
        title: '',
        content: ''
      };
      formErrors.value = {};
      mostrarNotificacion('Contenido actualizado exitosamente', 1);
    } else {
      mostrarNotificacion(data.message || 'Error al guardar el contenido', 0);
    }
  } catch (err) {
    console.error('Error saving about us content:', err);
    mostrarNotificacion('Error al guardar el contenido', 0);
  } finally {
    isSaving.value = false;
  }
};

// Lifecycle
onMounted(() => {
  loadCurrentContent();
});
</script>

<template>
  <div class="adminAboutUs">
    <div class="adminCard">
      <div class="adminCardHeader">
        <h3>
          <i class="fas fa-info-circle" style="margin-right: 0.5rem;"></i>
          Gestión de "Quienes Somos"
        </h3>
        <p class="adminLead">
          Administra el título y contenido de la sección "Quienes Somos" que aparece en la página principal.
        </p>
      </div>

      <!-- Vista de Contenido Actual -->
      <div v-if="!isEditing" style="display: grid; gap: 2rem;">
        <div>
          <h4 style="margin-bottom: 1rem;">Contenido Actual</h4>
          
          <!-- Skeleton: mismo contenedor y mismas secciones que el contenido real -->
          <SkRegion v-if="loadingContent" class="contentPreview" label="Cargando el contenido de Quiénes somos">
            <div class="previewSection">
              <label><strong>Título:</strong></label>
              <div class="currentTitle"><SkBlock inline w="min(14rem, 60%)" h="0.8em" strong /></div>
            </div>

            <div class="previewSection">
              <label><strong>Contenido:</strong></label>
              <div class="currentContent"><SkText :lines="4" size="1em" gap="0.6em" /></div>
            </div>
          </SkRegion>

          <div v-else class="contentPreview">
            <div class="previewSection">
              <label><strong>Título:</strong></label>
              <div class="currentTitle">
                {{ currentContent.title || 'Sin título configurado' }}
              </div>
            </div>
            
            <div class="previewSection">
              <label><strong>Contenido:</strong></label>
              <div class="currentContent">
                <p v-if="currentContent.content" v-html="currentContent.content.replace(/\n/g, '<br>')"></p>
                <p v-else class="adminMuted" style="font-style: italic;">Sin contenido configurado</p>
              </div>
            </div>
          </div>
          
          <div style="margin-top: 2rem;">
            <button @click="startEditing" class="adminBtn adminBtnPrimary" :disabled="loadingContent">
              <i class="fas fa-edit"></i>
              Editar Contenido
            </button>
          </div>
        </div>

        <!-- Vista Previa del Componente -->
        <div class="adminCard adminCard--soft" style="margin: 0; padding: 1.5rem;">
          <h4 style="margin-bottom: 1rem;">
            <i class="fas fa-eye" style="margin-right: 0.5rem;"></i>
            Vista Previa en el Sitio Web
          </h4>
          <div class="websitePreview">
            <!-- Skeleton de la vista previa (el anuncio para lectores de pantalla ya lo da el de arriba) -->
            <SkRegion
              v-if="loadingContent"
              class="bloqueQuienesSomos"
              label=""
              style="background: white; padding: 2rem; border-radius: 4px; border: 1px solid #E8E8E8;"
            >
              <h4 style="margin: 0 0 1rem 0; color: #333;"><SkBlock inline w="min(12rem, 60%)" h="0.8em" strong /></h4>
              <p class="adminMuted" style="margin: 0; line-height: 1.6;"><SkText :lines="3" size="1em" gap="0.6em" /></p>
            </SkRegion>

            <div v-else class="bloqueQuienesSomos" style="background: white; padding: 2rem; border-radius: 4px; border: 1px solid #E8E8E8;">
              <h4 style="margin: 0 0 1rem 0; color: #333;">{{ currentContent.title || 'Sin título' }}</h4>
              <p class="adminMuted" style="margin: 0; line-height: 1.6;" v-if="currentContent.content" v-html="currentContent.content.replace(/\n/g, '<br>')"></p>
              <p v-else class="adminMuted" style="margin: 0; font-style: italic;">Sin contenido configurado</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Formulario de Edición -->
      <div v-else>
        <h4 style="margin-bottom: 1.5rem;">Editar Contenido</h4>
        
        <form @submit.prevent="saveContent">
          <div class="adminFormGroup">
            <label>Título *</label>
            <input 
              v-model="contentForm.title" 
              type="text" 
              placeholder="Ej: Grasse, Nuestra Historia, etc."
              @blur="validateContentForm"
              :disabled="isSaving"
            />
            <div class="error" v-if="formErrors.title">
              <p>{{ formErrors.title }}</p>
            </div>
            <small class="adminHint">
              Título principal que aparecerá en la sección (máximo 100 caracteres)
            </small>
          </div>

          <div class="adminFormGroup">
            <label>Contenido *</label>
            <textarea 
              v-model="contentForm.content" 
              rows="8" 
              placeholder="Escribe aquí el contenido de la sección 'Quienes Somos'. Puedes usar saltos de línea para separar párrafos."
              @blur="validateContentForm"
              :disabled="isSaving"
              style="resize: vertical; min-height: 150px;"
            ></textarea>
            <div class="error" v-if="formErrors.content">
              <p>{{ formErrors.content }}</p>
            </div>
            <small class="adminHint">
              Contenido principal de la sección. Los saltos de línea se convertirán en párrafos (máximo 2000 caracteres)
            </small>
          </div>

          <div class="adminModalActions">
            <button 
              type="button" 
              @click="cancelEditing" 
              class="adminBtn adminBtnSecondary"
              :disabled="isSaving"
            >
              <i class="fas fa-times"></i>
              Cancelar
            </button>
            <button 
              type="submit" 
              class="adminBtn adminBtnPrimary"
              :disabled="isSaving"
            >
              <i class="fas" :class="isSaving ? 'fa-spinner fa-spin' : 'fa-save'"></i>
              {{ isSaving ? 'Guardando...' : 'Guardar Cambios' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Información adicional -->
    <div class="adminCard adminCard--soft" style="margin-top: 2rem; padding: 1.5rem;">
      <h4 style="margin-bottom: 1rem;">
        <i class="fas fa-lightbulb" style="margin-right: 0.5rem;"></i>
        Consejos para un Buen Contenido
      </h4>
      <ul class="adminMuted" style="margin: 0; padding-left: 1.5rem; line-height: 1.8;">
        <li>Mantén el título corto y descriptivo</li>
        <li>Utiliza un lenguaje claro y cercano a tus clientes</li>
        <li>Separa el contenido en párrafos para mejor legibilidad</li>
        <li>Incluye información relevante sobre tu marca, historia o valores</li>
        <li>Evita texto demasiado largo que pueda abrumar al lector</li>
        <li>Revisa la vista previa antes de guardar los cambios</li>
      </ul>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="adminAlert adminAlertError">
      <i class="fas fa-exclamation-triangle"></i>
      {{ error }}
    </div>
  </div>
</template>

<style scoped>
.contentPreview {
  border: 1px solid #E8E8E8;
  border-radius: 8px;
  padding: 1.5rem;
  background: white;
}

.previewSection {
  margin-bottom: 1.5rem;
}

.previewSection:last-child {
  margin-bottom: 0;
}

.previewSection label {
  display: block;
  margin-bottom: 0.5rem;
  color: #6B6B6B;
  font-weight: 500;
}

.currentTitle {
  font-size: 1.25rem;
  font-weight: 600;
  color: #333;
  padding: 0.75rem;
  background: #FAFAFA;
  border-radius: 4px;
  border-left: 3px solid var(--color-accent);
}

.currentContent {
  color: #666;
  line-height: 1.6;
  padding: 1rem;
  background: #FAFAFA;
  border-radius: 4px;
  border-left: 3px solid var(--color-accent);
}

.websitePreview .bloqueQuienesSomos h4 {
  font-family: inherit;
  font-size: 1.5rem;
  font-weight: 600;
}

.websitePreview .bloqueQuienesSomos p {
  font-family: inherit;
  font-size: 1rem;
}

.adminFormGroup textarea {
  font-family: inherit;
  font-size: 0.95rem;
  line-height: 1.5;
}
</style>