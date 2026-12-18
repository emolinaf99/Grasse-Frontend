<script setup>
import vTableCards from '@/js/directives/tableCards.js';
import { ref, onMounted } from 'vue';
import { useAdminApi } from '@/js/composables/useAdminApi.js';
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js';
import { validateForm } from '@/js/composables/useValidateForm.js';
import SkTable from '@/components/skeleton/SkTable.vue';
import SkAdminInline from '@/components/skeleton/SkAdminInline.vue';

const {
  getAdminProducts,
  getAdminCategories,
  toggleProductStatus,
  createProduct,
  updateProduct,
  deleteProduct,
  loading,
  error
} = useAdminApi();

// State
const products = ref([]);
const categories = ref([]);
const pagination = ref({});
const searchTerm = ref('');
const selectedCategory = ref('all');
const selectedGender = ref('all');
const selectedStatus = ref('all');
const currentPage = ref(1);
const showModal = ref(false);
const modalMode = ref('create');
const selectedProduct = ref(null);
const showDeleteConfirm = ref(false);
const productToDelete = ref(null);

// Primera carga: hasta que llega la lista se ve el skeleton, aunque "loading" aún no haya
// subido o lo baje antes otra petición en paralelo (categorías)
const loaded = ref(false);

// Skeleton de la tabla: mismas columnas que la real (10 filas, como el "limit" de la petición)
const skColumns = [
  { label: 'Imagen', kind: 'media' },
  { label: 'Nombre', kind: 'primary', w: '6.5rem' },
  { label: 'Categoría', kind: 'badge', w: '4.5rem' },
  { label: 'Volumen', kind: 'badge', w: '3.5rem' },
  { label: 'Género', kind: 'badge', w: '4.5rem' },
  { label: 'Precio', w: '4.5rem' },
  { label: 'Descuento', w: '4.5rem' },
  { label: 'Estado', kind: 'badge', w: '4rem' },
  { label: 'Acciones', kind: 'actions', n: 3 }
];

// Estado de validaciones
const formErrors = ref({});

// Estado para manejo de imágenes
const selectedMainImage = ref(null);
const mainImagePreview = ref(null);
const mainImageInputRef = ref(null);

const selectedGalleryImages = ref([]);
const galleryImagesPreviews = ref([]);
const galleryImagesInputRef = ref(null);

// Form data
const productForm = ref({
  name: '',
  description: '',
  price: '',
  discount_percentage: 0,
  gender: 'unisex',
  category_id: '',
  volume: '',
  type_size_id: '',
  fragrance_amount: '',
  is_featured: false,
  is_active: true,
  main_image: null
});

// Unidades de medida (TypeVolume) - se cargarán desde el backend
const typeVolumes = ref([]);

// Reglas de validación para productos
const productValidationRules = {
  name: {
    required: true,
    minLength: 2,
    maxLength: 255
  },
  description: {
    maxLength: 1000
  },
  price: {
    required: true,
    min: 0
  },
  discount_percentage: {
    min: 0,
    max: 100
  },
  category_id: {
    required: true
  },
  volume: {
    min: 0
  }
};

// Computed para mostrar el volumen formateado
const formatVolume = (product) => {
  if (product.volume && product.category?.typeSize) {
    return `${product.volume}${product.category.typeSize.abbreviation}`;
  }
  return 'Sin volumen';
};

// Función de validación
const validateProductForm = () => {
  formErrors.value = validateForm(productForm.value, productValidationRules);
  return Object.keys(formErrors.value).length === 0;
};

// Methods
const loadProducts = async () => {
  const params = {
    page: currentPage.value,
    limit: 10,
    search: searchTerm.value,
    sortBy: 'created_at',
    sortOrder: 'DESC'
  };

  // Solo agregar filtros si tienen valor válido
  if (selectedCategory.value && selectedCategory.value !== 'all') {
    params.category = selectedCategory.value;
  }

  if (selectedGender.value && selectedGender.value !== 'all') {
    params.gender = selectedGender.value;
  }

  if (selectedStatus.value && selectedStatus.value !== 'all') {
    params.status = selectedStatus.value;
  }

  console.log('🎯 AdminProducts - Sending params:', params);
  console.log('🎯 AdminProducts - Selected filters:', {
    category: selectedCategory.value,
    gender: selectedGender.value,
    status: selectedStatus.value
  });

  const result = await getAdminProducts(params);
  loaded.value = true;

  console.log('🎯 AdminProducts - Result:', result);

  if (result) {
    products.value = result.data;
    pagination.value = result.pagination;
  }
};

const loadCategories = async () => {
  const result = await getAdminCategories({ limit: 100 });
  if (result) {
    categories.value = result.data;
  }
};

const loadTypeVolumes = async () => {
  try {
    const response = await fetch('/api/admin/type-volumes', {
      credentials: 'include'
    });
    const result = await response.json();
    if (result.success) {
      typeVolumes.value = result.data;
    }
  } catch (error) {
    console.error('Error cargando unidades de medida:', error);
  }
};

const searchProducts = () => {
  currentPage.value = 1;
  loadProducts();
};

const resetFilters = () => {
  searchTerm.value = '';
  selectedCategory.value = 'all';
  selectedGender.value = 'all';
  selectedStatus.value = 'all';
  currentPage.value = 1;
  loadProducts();
};

const changePage = (page) => {
  currentPage.value = page;
  loadProducts();
};

const openModal = (mode, product = null) => {
  modalMode.value = mode;
  selectedProduct.value = product;

  if (mode === 'create') {
    resetForm();
  } else if (mode === 'edit' && product) {
    populateForm(product);
  }

  showModal.value = true;
};

const closeModal = () => {
  showModal.value = false;
  selectedProduct.value = null;
  resetForm();
};

const resetForm = () => {
  productForm.value = {
    name: '',
    description: '',
    price: '',
    discount_percentage: 0,
    gender: 'unisex',
    category_id: '',
    volume: '',
    type_size_id: '',
    fragrance_amount: '',
    is_featured: false,
    is_active: true,
    main_image: null
  };
  formErrors.value = {};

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

const populateForm = (product) => {
  productForm.value = {
    name: product.name || '',
    description: product.description || '',
    price: product.price || '',
    discount_percentage: product.discount_percentage || 0,
    gender: product.gender || 'unisex',
    category_id: product.category_id || '',
    volume: product.volume || '',
    type_size_id: product.type_size_id || '',
    fragrance_amount: product.fragrance_amount || '',
    is_featured: product.is_featured !== false,
    is_active: product.is_active !== false,
    main_image: product.main_image || null
  };

  // Mostrar imagen principal existente
  if (product.main_image) {
    mainImagePreview.value = `/uploads/products/${product.main_image}`;
  } else {
    mainImagePreview.value = null;
  }

  // Cargar imágenes de galería si existen
  if (product.images && product.images.length > 0) {
    galleryImagesPreviews.value = product.images
      .filter(img => !img.is_main)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(img => `/uploads/products/${img.image_url}`);
  } else {
    galleryImagesPreviews.value = [];
  }

  selectedMainImage.value = null;
  selectedGalleryImages.value = [];

  if (mainImageInputRef.value) {
    mainImageInputRef.value.value = '';
  }
  if (galleryImagesInputRef.value) {
    galleryImagesInputRef.value.value = '';
  }
};

// Manejo de imagen principal
const handleMainImageSelect = (event) => {
  const file = event.target.files[0];
  if (file) {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      mostrarNotificacion('Solo se permiten archivos de imagen (JPEG, PNG, WebP)', 0);
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      mostrarNotificacion('El archivo es demasiado grande. Máximo 5MB', 0);
      event.target.value = '';
      return;
    }

    selectedMainImage.value = file;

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
  productForm.value.main_image = null;
  if (mainImageInputRef.value) {
    mainImageInputRef.value.value = '';
  }
};

// Manejo de imágenes de galería
const handleGalleryImagesSelect = (event) => {
  const files = Array.from(event.target.files);

  if (files.length > 4) {
    mostrarNotificacion('Máximo 4 imágenes en la galería', 0);
    return;
  }

  const validFiles = [];
  for (const file of files) {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      mostrarNotificacion('Todos los archivos deben ser imágenes', 0);
      continue;
    }

    if (file.size > 5 * 1024 * 1024) {
      mostrarNotificacion(`${file.name} supera los 5MB`, 0);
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

const handleSubmit = async () => {
  // Validar formulario antes de enviar
  if (!validateProductForm()) {
    mostrarNotificacion('Por favor corrige los errores en el formulario', 0);
    return;
  }

  // Crear FormData para enviar archivos
  const formData = new FormData();
  formData.append('name', productForm.value.name);
  formData.append('description', productForm.value.description || '');
  formData.append('price', productForm.value.price);
  formData.append('discount_percentage', productForm.value.discount_percentage);
  formData.append('gender', productForm.value.gender);
  formData.append('category_id', productForm.value.category_id);
  formData.append('volume', productForm.value.volume || '');
  formData.append('type_size_id', productForm.value.type_size_id || '');
  formData.append('fragrance_amount', productForm.value.fragrance_amount || '');
  formData.append('is_featured', productForm.value.is_featured);
  formData.append('is_active', productForm.value.is_active);

  // Agregar imagen principal
  if (selectedMainImage.value) {
    formData.append('main_image', selectedMainImage.value);
  }

  // Agregar imágenes de galería
  if (selectedGalleryImages.value.length > 0) {
    selectedGalleryImages.value.forEach((file) => {
      formData.append('gallery_images', file);
    });
  }

  let result;
  if (modalMode.value === 'create') {
    result = await createProduct(formData);
  } else if (modalMode.value === 'edit') {
    result = await updateProduct(selectedProduct.value.id, formData);
  }

  if (result) {
    const successMessage = modalMode.value === 'create' ? 'Producto creado exitosamente' : 'Producto actualizado exitosamente';
    mostrarNotificacion(successMessage, 1);
    closeModal();
    loadProducts();
  } else {
    mostrarNotificacion(error.value || 'Error al procesar el producto', 0);
  }
};

const handleToggleStatus = async (product) => {
  const result = await toggleProductStatus(product.id);
  if (result) {
    const statusMessage = result.data.is_active ? 'Producto activado exitosamente' : 'Producto desactivado exitosamente';
    mostrarNotificacion(statusMessage, 1);
    loadProducts();
  } else {
    mostrarNotificacion(error.value || 'Error al cambiar el estado del producto', 0);
  }
};

const confirmDelete = (product) => {
  productToDelete.value = product;
  showDeleteConfirm.value = true;
};

const handleDelete = async () => {
  if (productToDelete.value) {
    const result = await deleteProduct(productToDelete.value.id);
    if (result) {
      showDeleteConfirm.value = false;
      mostrarNotificacion('Producto eliminado exitosamente', 1);
      productToDelete.value = null;
      loadProducts();
    } else {
      mostrarNotificacion(error.value || 'Error al eliminar el producto', 0);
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

const formatPrice = (price) => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0
  }).format(price);
};

// Lifecycle
onMounted(() => {
  loadProducts();
  loadCategories();
  loadTypeVolumes();
});
</script>

<template>
  <div class="adminProducts">
    <!-- Header Actions -->
    <div class="adminCard">
      <div class="adminCardHeader">
        <h3>
          <i class="fas fa-box" style="margin-right: 0.5rem;"></i>
          Gestión de Productos
        </h3>
        <button @click="openModal('create')" class="adminBtn adminBtnPrimary">
          <i class="fas fa-plus"></i>
          Nuevo Producto
        </button>
      </div>

      <!-- Search and Filters -->
      <div class="adminSearchBar">
        <input
          v-model="searchTerm"
          @input="searchProducts"
          type="text"
          placeholder="Buscar productos por nombre o descripción..."
        />

        <select v-model="selectedCategory" @change="searchProducts">
          <option value="all">Todas las categorías</option>
          <option v-for="category in categories" :key="category.id" :value="category.id">
            {{ category.name }}
          </option>
        </select>

        <select v-model="selectedGender" @change="searchProducts">
          <option value="all">Todos los géneros</option>
          <option value="masculino">Masculino</option>
          <option value="femenino">Femenino</option>
          <option value="unisex">Unisex</option>
          <option value="todos">Todos (cualquier fragancia)</option>
        </select>

        <select v-model="selectedStatus" @change="searchProducts">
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
        <template v-else>Mostrando {{ products.length }} de {{ pagination.totalItems || 0 }} productos</template>
      </p>
    </div>

    <!-- Loading: skeleton con las columnas de la tabla -->
    <div v-if="loading || !loaded" class="adminCard">
      <SkTable :columns="skColumns" :rows="10" label="Cargando productos" />
    </div>

    <!-- Products Table -->
    <div v-else-if="products.length > 0" class="adminCard">
      <div class="adminTableWrapper">
        <table class="adminTable" v-table-cards>
        <thead>
          <tr>
            <th>Imagen</th>
            <th>Nombre</th>
            <th>Categoría</th>
            <th>Volumen</th>
            <th>Género</th>
            <th>Precio</th>
            <th>Descuento</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="product in products" :key="product.id">
            <td class="adminCell--media" data-label="Imagen">
              <div style="width: 60px; height: 60px; overflow: hidden; border-radius: 4px; background: #FAFAFA;">
                <img
                  v-if="product.main_image"
                  :src="`/uploads/products/${product.main_image}`"
                  :alt="product.name"
                  style="width: 100%; height: 100%; object-fit: cover;"
                />
                <div v-else style="display: flex; align-items: center; justify-content: center; height: 100%; color: #C9C5BD;">
                  <i class="fas fa-image" style="font-size: 1.5rem;"></i>
                </div>
              </div>
            </td>
            <td class="adminCell--primary" data-label="Nombre">
              <strong>{{ product.name }}</strong>
              <div v-if="product.is_featured" style="margin-top: 0.25rem;">
                <span class="adminBadge adminBadge--warning">
                  <i class="fas fa-star"></i> Destacado
                </span>
              </div>
            </td>
            <td data-label="Categoría">
              <span v-if="product.category" class="adminBadge adminBadge--info">
                {{ product.category.name }}
              </span>
            </td>
            <td data-label="Volumen">
              <span class="adminBadge adminBadge--neutral">
                {{ formatVolume(product) }}
              </span>
            </td>
            <td data-label="Género">
              <span class="adminBadge adminBadge--neutral adminBadge--cap">
                {{ product.gender }}
              </span>
            </td>
            <td data-label="Precio">
              <div>
                <strong>{{ formatPrice(product.price) }}</strong>
              </div>
              <div v-if="product.discount_percentage > 0" class="adminTextSuccess" style="font-size: 0.8rem;">
                Final: {{ formatPrice(product.final_price) }}
              </div>
            </td>
            <td data-label="Descuento">
              <span v-if="product.discount_percentage > 0" class="adminBadge adminBadge--success">
                -{{ product.discount_percentage }}%
              </span>
              <span v-else class="adminFaint">Sin descuento</span>
            </td>
            <td data-label="Estado">
              <span class="adminBadge" :class="product.is_active ? 'adminBadge--success' : 'adminBadge--neutral'">
                {{ product.is_active ? 'Activo' : 'Inactivo' }}
              </span>
            </td>
            <td class="adminCell--actions" data-label="Acciones">
              <div class="adminTableActions">
                <button
                  @click="openModal('edit', product)"
                  class="adminBtn adminBtnWarning adminBtnSmall"
                  title="Editar"
                >
                  <i class="fas fa-edit"></i>
                </button>

                <button
                  @click="handleToggleStatus(product)"
                  :class="[
                    'adminBtn', 'adminBtnSmall',
                    product.is_active ? 'adminBtnDanger' : 'adminBtnSuccess'
                  ]"
                  :title="product.is_active ? 'Desactivar' : 'Activar'"
                >
                  <i :class="product.is_active ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
                </button>

                <button
                  @click="confirmDelete(product)"
                  class="adminBtn adminBtnDanger adminBtnSmall"
                  title="Eliminar"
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
      <i class="fas fa-box adminEmpty__icon"></i>
      <h3>No hay productos</h3>
      <p>
        {{ searchTerm || selectedStatus !== 'all' || selectedCategory !== 'all' || selectedGender !== 'all'
           ? 'No se encontraron productos con los filtros aplicados.'
           : 'Comienza creando tu primer producto.' }}
      </p>
      <button @click="openModal('create')" class="adminBtn adminBtnPrimary">
        <i class="fas fa-plus"></i>
        Crear Producto
      </button>
    </div>

    <!-- Product Modal -->
    <div v-if="showModal" class="adminModal" @click.self="closeModal">
      <div class="adminModalContent" style="max-width: 700px;">
        <div class="adminModalHeader">
          <h3>
            <i class="fas" :class="modalMode === 'create' ? 'fa-plus' : 'fa-edit'"></i>
            {{ modalMode === 'create' ? 'Nuevo Producto' : 'Editar Producto' }}
          </h3>
          <button @click="closeModal" class="adminCloseBtn">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <form @submit.prevent="handleSubmit">
          <div class="adminFormGroup">
            <label>Nombre del Producto *</label>
            <input v-model="productForm.name" type="text" placeholder="Ej: Perfume 100ml Masculino" @blur="validateProductForm" />
            <div class="error" v-if="formErrors.name">
              <p>{{ formErrors.name }}</p>
            </div>
          </div>

          <div class="adminFormGroup">
            <label>Descripción</label>
            <textarea v-model="productForm.description" rows="3" placeholder="Descripción del producto" @blur="validateProductForm"></textarea>
            <div class="error" v-if="formErrors.description">
              <p>{{ formErrors.description }}</p>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
            <div class="adminFormGroup">
              <label>Categoría *</label>
              <select v-model="productForm.category_id" @change="validateProductForm">
                <option value="">Selecciona una categoría</option>
                <option v-for="category in categories" :key="category.id" :value="category.id">
                  {{ category.name }}
                </option>
              </select>
              <div class="error" v-if="formErrors.category_id">
                <p>{{ formErrors.category_id }}</p>
              </div>
            </div>

            <div class="adminFormGroup">
              <label>Género *</label>
              <select v-model="productForm.gender">
                <option value="masculino">Masculino</option>
                <option value="femenino">Femenino</option>
                <option value="unisex">Unisex</option>
                <option value="todos">Todos (cualquier fragancia)</option>
              </select>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
            <div class="adminFormGroup">
              <label>Cantidad</label>
              <input
                v-model="productForm.volume"
                type="number"
                step="0.01"
                min="0"
                placeholder="Ej: 100, 280, 30"
                @blur="validateProductForm"
              />
              <div class="error" v-if="formErrors.volume">
                <p>{{ formErrors.volume }}</p>
              </div>
              <small class="adminHint">
                Cantidad numérica del producto
              </small>
            </div>

            <div class="adminFormGroup">
              <label>Unidad de Medida</label>
              <select v-model="productForm.type_size_id">
                <option value="">Seleccione una unidad</option>
                <option v-for="typeVolume in typeVolumes" :key="typeVolume.id" :value="typeVolume.id">
                  {{ typeVolume.description }} ({{ typeVolume.abbreviation }})
                </option>
              </select>
              <small class="adminHint">
                Unidad de medida del producto
              </small>
            </div>
          </div>

          <div class="adminFormGroup">
            <label>Cantidad de Fragancia (gramos)</label>
            <input
              v-model="productForm.fragrance_amount"
              type="number"
              step="0.01"
              min="0"
              placeholder="Ej: 90, 75, 45"
            />
            <small class="adminHint">
              Cantidad de fragancia en gramos necesaria para elaborar este producto
            </small>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
            <div class="adminFormGroup">
              <label>Precio *</label>
              <input
                v-model="productForm.price"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                @blur="validateProductForm"
              />
              <div class="error" v-if="formErrors.price">
                <p>{{ formErrors.price }}</p>
              </div>
            </div>

            <div class="adminFormGroup">
              <label>Descuento (%)</label>
              <input
                v-model="productForm.discount_percentage"
                type="number"
                step="0.01"
                min="0"
                max="100"
                placeholder="0"
                @blur="validateProductForm"
              />
              <div class="error" v-if="formErrors.discount_percentage">
                <p>{{ formErrors.discount_percentage }}</p>
              </div>
            </div>
          </div>

          <!-- Imagen Principal -->
          <div class="adminFormGroup">
            <label class="labelWithIcon">
              <span>Imagen Principal *</span>
              <span class="labelHint">Imagen destacada del producto</span>
            </label>

            <input
              ref="mainImageInputRef"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              @change="handleMainImageSelect"
              class="fileInput"
              id="mainImage"
            />

            <div v-if="mainImagePreview" class="imagePreviewContainer mainImagePreview">
              <img :src="mainImagePreview" alt="Main Preview" class="imagePreview" />
              <button type="button" @click="removeMainImage" class="btnRemoveImage">
                <i class="fa-solid fa-times"></i>
              </button>
            </div>

            <label v-if="!mainImagePreview" for="mainImage" class="fileInputLabel">
              <i class="fas fa-cloud-upload-alt"></i>
              Seleccionar imagen principal
            </label>
          </div>

          <!-- Galería de Imágenes -->
          <div class="adminFormGroup">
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
              id="galleryImages"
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

            <label v-if="galleryImagesPreviews.length === 0" for="galleryImages" class="fileInputLabel">
              <i class="fas fa-cloud-upload-alt"></i>
              Seleccionar imágenes de galería
            </label>
          </div>

          <div style="margin: 1.5rem 0; display: flex; gap: 2rem;">
            <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
              <input v-model="productForm.is_featured" type="checkbox" />
              Producto destacado
            </label>

            <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
              <input v-model="productForm.is_active" type="checkbox" />
              Producto activo
            </label>
          </div>

          <div class="adminModalActions">
            <button type="button" @click="closeModal" class="adminBtn adminBtnSecondary">
              <i class="fas fa-times"></i>
              Cancelar
            </button>
            <button type="submit" class="adminBtn adminBtnPrimary" :disabled="loading">
              <i class="fas" :class="modalMode === 'create' ? 'fa-plus' : 'fa-save'"></i>
              {{ loading ? 'Guardando...' : (modalMode === 'create' ? 'Crear Producto' : 'Actualizar Producto') }}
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
          <p>¿Estás seguro de que deseas eliminar el producto <strong>{{ productToDelete?.name }}</strong>?</p>

          <div class="adminAlert adminAlertError adminAlert--inline">
            <div style="display: flex; align-items: center; margin-bottom: 0.5rem;">
              <i class="fas fa-exclamation-triangle" style="margin-right: 0.5rem;"></i>
              <strong>Advertencia</strong>
            </div>
            <p style="margin: 0; font-size: 0.9rem;">
              Esta acción no se puede deshacer. El producto será eliminado permanentemente.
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
            :disabled="loading"
          >
            <i class="fas fa-trash"></i>
            {{ loading ? 'Eliminando...' : 'Eliminar Producto' }}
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

<style scoped>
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
</style>
