<template>
  <section class="sectionDetailProduct">
    <!-- Loading State -->
    <div v-if="loading" style="text-align: center; padding: 2rem;">
      <div class="spinner"></div>
      <p>Cargando fragancias...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" style="text-align: center; padding: 2rem; color: red;">
      <p>Error: {{ error }}</p>
    </div>

    <!-- Main Content -->
    <div v-else class="contenedorDetalleProducto">

      <!-- Image Gallery Section -->
      <div class="contenedorImagenesWrapper">
        <!-- Thumbnail Navigation -->
        <div class="contenedorImagenesMini" ref="thumbnailContainerRef">
          <img
            v-for="(image, index) in currentImages"
            :key="index"
            :src="image"
            :alt="selectedFragrance?.name || 'Fragancia'"
            :style="{ border: index === selectedImageIndex ? '2px solid #333333' : '0', cursor: 'pointer' }"
            @click="selectImage(index)"
          >
          <div v-if="currentImages.length === 0" style="text-align: center; padding: 1rem; color: #666;">
            Selecciona una fragancia para ver sus imágenes
          </div>
        </div>

        <!-- Main Image: Carousel simple -->
        <div class="sectionSlide" id="sectionSlideDetail">
          <div class="botonesSlide">
            <i class="fa-solid fa-chevron-left scrollIzquierdaDetalle" @click="prevImage"></i>
            <i class="fa-solid fa-chevron-right scrollDerechaDetalle" @click="nextImage"></i>
          </div>
          <div class="contenedorImagenesDetalle">
            <div class="vitrinaSlide" ref="mainImageContainerRef" @scroll="handleMainImageScroll">
              <img
                v-for="(image, index) in infiniteImages"
                :key="`infinite-${index}`"
                :src="image"
                :alt="selectedFragrance?.name || 'Fragancia'"
              >
              <div v-if="infiniteImages.length === 0" class="placeholder-image">
                <i class="fa-solid fa-spray-can-sparkles" style="font-size: 4rem; color: #ccc;"></i>
                <p style="margin-top: 1rem; color: #999;">Selecciona una fragancia para ver sus imágenes</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Product Information Section -->
      <div class="contenedorInfoDetalleProd">
        <h3>{{ fragranceFullName.toUpperCase() }}</h3>

        <!-- Step 1: House Selection -->
        <div class="precioDetalleProd">
          <p class="preDetText"><i class="fa-solid fa-building" style="margin-right: 0.5rem;"></i>Paso 1: Selecciona la marca</p>
          <div class="contColorDet">
            <select
              v-model="selectedHouse"
              class="select-fragrance"
              @change="onHouseChange"
            >
              <option value="">-- Selecciona una marca --</option>
              <option
                v-for="house in houses"
                :key="house.id"
                :value="house.id"
              >
                {{ house.name }}
              </option>
            </select>
          </div>
        </div>

        <!-- Step 2: Fragrance Selection -->
        <div class="precioDetalleProd" v-if="selectedHouse">
          <p class="preDetText"><i class="fa-solid fa-spray-can-sparkles" style="margin-right: 0.5rem;"></i>Paso 2: Selecciona la fragancia</p>
          <div class="contColorDet">
            <select
              v-model="selectedFragranceId"
              class="select-fragrance"
              @change="onFragranceChange"
              :disabled="loadingFragrances"
            >
              <option value="">{{ loadingFragrances ? 'Cargando fragancias...' : '-- Selecciona una fragancia --' }}</option>
              <option
                v-for="fragrance in availableFragrances"
                :key="fragrance.id"
                :value="fragrance.id"
              >
                {{ fragrance.name }}
              </option>
            </select>
          </div>
        </div>

        <!-- Gender Display (Auto-shown after fragrance selection) -->
        <div class="precioDetalleProd" v-if="selectedFragrance">
          <p class="preDetText">Género</p>
          <div class="gender-badge" :class="`gender-${selectedFragrance.gender}`">
            <i
              class="fa-solid"
              :class="{
                'fa-mars': selectedFragrance.gender === 'masculino',
                'fa-venus': selectedFragrance.gender === 'femenino',
                'fa-venus-mars': selectedFragrance.gender === 'unisex'
              }"
              style="margin-right: 0.5rem;"
            ></i>
            {{ formatGender(selectedFragrance.gender) }}
          </div>
        </div>

        <!-- Category Selection -->
        <div class="precioDetalleProd" v-if="selectedFragrance && availableCategories.length > 0">
          <p class="preDetText">Categoría</p>
          <div class="contColorDet">
            <div
              v-for="category in availableCategories"
              :key="category.id"
              class="cuadroTalla"
              :class="{ active: selectedCategory && selectedCategory.id === category.id }"
              :style="{
                border: selectedCategory && selectedCategory.id === category.id ? '2px solid #333' : '1px solid #ddd',
                backgroundColor: selectedCategory && selectedCategory.id === category.id ? '#333' : 'transparent',
                color: selectedCategory && selectedCategory.id === category.id ? 'white' : '#333',
                cursor: 'pointer',
                width: 'auto !important',
                padding: '0.5rem 1rem'
              }"
              @click="selectCategory(category)"
            >
              {{ category.name }}
            </div>
          </div>
        </div>

        <!-- Volume Selection -->
        <div class="precioDetalleProd" v-if="selectedFragrance && selectedCategory && availableVolumes.length > 0">
          <p class="preDetText">Paso 3: Selecciona el tamaño</p>
          <div class="contColorDet">
            <div
              v-for="volume in availableVolumes"
              :key="volume.id"
              class="cuadroTalla"
              :class="{ active: selectedVolume && selectedVolume.id === volume.id }"
              :style="{
                border: selectedVolume && selectedVolume.id === volume.id ? '2px solid #333' : '1px solid #ddd',
                backgroundColor: selectedVolume && selectedVolume.id === volume.id ? '#333' : 'transparent',
                color: selectedVolume && selectedVolume.id === volume.id ? 'white' : '#333',
                cursor: 'pointer',
                width: 'auto !important',
                padding: '0.5rem 1rem'
              }"
              @click="selectVolume(volume)"
            >
              {{ volume.name }}
            </div>
          </div>
        </div>

        <!-- Price Display -->
        <div class="precioDetalleProd" v-if="currentVariant">
          <p class="preDetText">Precio</p>
          <p class="preDet">
            <template v-if="parseFloat(currentVariant.discount_percentage) > 0">
              <span style="text-decoration: line-through; color: #999; font-size: 0.9rem;">
                ${{ Math.floor(parseFloat(currentVariant.price)).toLocaleString('es-CO') }}
              </span>
              <span>
                ${{ Math.floor(parseFloat(currentVariant.final_price)).toLocaleString('es-CO') }}
              </span>
              <span class="discount-badge">
                -{{ Math.floor(parseFloat(currentVariant.discount_percentage)) }}%
              </span>
            </template>
            <template v-else>
              <span>
                ${{ Math.floor(parseFloat(currentVariant.price)).toLocaleString('es-CO') }}
              </span>
            </template>
          </p>
        </div>

        <!-- Add to Cart Section -->
        <div class="precioDetalleProd" v-if="currentVariant">
          <!-- When product is NOT in cart -->
          <div v-if="!isCurrentVariantInCart" class="contColorDet">
            <div class="flechasCantidad">
              <i class="fa-solid fa-chevron-up" @click="changeQuantity(1)" style="cursor: pointer;"></i>
              <i class="fa-solid fa-chevron-down" @click="changeQuantity(-1)" style="cursor: pointer;"></i>
            </div>
            <div class="cuadroColor cuadroCantidad">{{ quantity }}</div>
            <button
              class="btnAddToCartDetail"
              :disabled="currentStock === 0 || cartLoading || !canAddToCart"
              :style="{ opacity: currentStock === 0 || cartLoading || !canAddToCart ? 0.5 : 1 }"
              @click="handleAddToCart"
            >
              <span v-if="cartLoading">
                <i class="fas fa-spinner fa-spin"></i> AGREGANDO...
              </span>
              <span v-else>
                {{ currentStock === 0 ? 'SIN STOCK' : 'AGREGAR A LA BOLSA' }}
              </span>
            </button>
          </div>

          <!-- When product IS in cart -->
          <div v-else class="contColorDet">
            <div class="productInCartContainer">
              <div class="cartIndicator">
                <i class="fa-solid fa-check-circle" style="color: #A58A79; margin-right: 8px;"></i>
                <span style="color: #2C2C2C; font-weight: normal;">YA EN TU BOLSA</span>
              </div>
              <div class="cartQuantityControls">
                <div class="flechasCantidad">
                  <i
                    class="fa-solid fa-chevron-up"
                    @click="changeCartQuantity(1)"
                    :style="{
                      cursor: cartLoading ? 'wait' : 'pointer',
                      opacity: cartLoading || currentVariantQuantityInCart >= currentStock ? 0.5 : 1
                    }"
                    :disabled="cartLoading || currentVariantQuantityInCart >= currentStock"
                  ></i>
                  <i
                    class="fa-solid fa-chevron-down"
                    @click="changeCartQuantity(-1)"
                    :style="{
                      cursor: cartLoading ? 'wait' : 'pointer',
                      opacity: cartLoading ? 0.5 : 1
                    }"
                    :disabled="cartLoading"
                  ></i>
                </div>
                <div class="cuadroColor cuadroCantidad" :style="{ backgroundColor: 'white', color: 'black' }">
                  <span v-if="cartLoading">
                    <i class="fas fa-spinner fa-spin"></i>
                  </span>
                  <span v-else>{{ currentVariantQuantityInCart }}</span>
                </div>
                <div class="cartQuantityLabel">
                  <small style="color: #666;">En tu bolsa</small>
                </div>
              </div>
            </div>
          </div>

          <p v-if="currentStock > 0" class="stock-info">
            Stock disponible: {{ currentStock }} unidades
          </p>
        </div>

        <!-- Add to Favorites -->
        <div class="precioDetalleProd addFavDet" v-if="selectedFragrance">
          <div class="contColorDet">
            <p
              class="addFavText"
              @click="handleFavoriteToggle"
              :class="{
                'favorite-active': isFavorite,
                'loading': favLoading
              }"
              :style="{
                cursor: favLoading ? 'wait' : 'pointer',
                opacity: favLoading ? 0.7 : 1
              }"
            >
              <i
                class="fa-solid fa-heart"
                :style="{
                  color: isFavorite ? '#A58A79' : '#9A9A9A',
                  marginRight: '8px'
                }"
              ></i>
              {{ favLoading ? 'PROCESANDO...' : (isFavorite ? 'EN FAVORITOS' : 'AGREGAR A MIS FAVORITOS') }}
            </p>
          </div>
        </div>

        <!-- Fragrance Notes -->
        <div class="precioDetalleProd" v-if="selectedFragrance && (selectedFragrance.top_notes || selectedFragrance.middle_notes || selectedFragrance.base_notes)">
          <p class="preDetText addFavText"><i class="fa-solid fa-leaf"></i>Notas aromáticas</p>
          <div class="contColorDet" style="flex-direction: column !important; gap: 0.75rem;">
            <div v-if="selectedFragrance.top_notes" class="notes-section">
              <strong style="color: #2C2C2C;">Notas de salida:</strong> {{ selectedFragrance.top_notes }}
            </div>
            <div v-if="selectedFragrance.middle_notes" class="notes-section">
              <strong style="color: #2C2C2C;">Notas de corazón:</strong> {{ selectedFragrance.middle_notes }}
            </div>
            <div v-if="selectedFragrance.base_notes" class="notes-section">
              <strong style="color: #2C2C2C;">Notas de fondo:</strong> {{ selectedFragrance.base_notes }}
            </div>
          </div>
        </div>

        <!-- Description -->
        <div class="precioDetalleProd" v-if="selectedFragrance && selectedFragrance.description">
          <p class="preDetText addFavText"><i class="fa-regular fa-file-lines"></i>Descripción</p>
          <div class="contColorDet">
            <p>{{ selectedFragrance.description }}</p>
          </div>
        </div>

        <!-- Shipping Info -->
        <div class="precioDetalleProd">
          <p class="preDetText addFavText"><i class="fa-solid fa-truck-fast"></i>Envíos a todo Colombia</p>
          <div class="contColorDet" style="flex-direction: column !important;">
            <p>- Ciudades principales de 1 a 4 días hábiles.</p>
            <p>- Resto del país de 3 a 8 días hábiles.</p>
          </div>
        </div>

      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue';
import { useRoute } from 'vue-router';
import { useHouses } from '@/js/composables/useHouses.js';
import { useFragrances } from '@/js/composables/useFragrances.js';
import { useFavorites } from '@/js/composables/useFavorites.js';
import { useCart } from '@/js/composables/useCart.js';
import { useUserStore } from '@/js/stores/userLogged.js';
import { checkOverflow } from '@/js/overflow.js';
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js';
import Product360Viewer from '@/components/Product360Viewer.vue';

const route = useRoute();
const userStore = useUserStore();

// Composables
const { loading: loadingHouses, getAllHouses } = useHouses();
const {
  loading: loadingFragrances,
  error,
  getFragranceById,
  getFragranceImages,
  getMainImage,
  getAvailableVolumes,
  getAvailableCategories,
  getVariant,
  getAllFragrances
} = useFragrances();
const { loading: favLoading, isProductInFavorites, toggleFavorite } = useFavorites();
const {
  loading: cartLoading,
  addToCart,
  updateCartItem,
  removeFromCart,
  loadCart,
  isFragranceInCart,
  getFragranceQuantityInCart,
  getCartItemIdByVariant
} = useCart();

// State
const houses = ref([]);
const selectedHouse = ref('');
const availableFragrances = ref([]);
const selectedFragranceId = ref('');
const selectedFragrance = ref(null);
const selectedCategory = ref(null);
const selectedVolume = ref(null);
const quantity = ref(1);
const selectedImageIndex = ref(0);
const isFavorite = ref(false);
const loading = ref(true);

// Refs for DOM elements
const mainImageContainerRef = ref(null);
const thumbnailContainerRef = ref(null);

// Computed properties
const availableCategories = computed(() => {
  if (!selectedFragrance.value) return [];
  return getAvailableCategories(selectedFragrance.value);
});

const availableVolumes = computed(() => {
  if (!selectedFragrance.value || !selectedCategory.value) return [];
  return getAvailableVolumes(selectedFragrance.value, selectedCategory.value.id);
});

const currentVariant = computed(() => {
  if (!selectedFragrance.value || !selectedCategory.value || !selectedVolume.value) return null;
  return getVariant(selectedFragrance.value, selectedCategory.value.id, selectedVolume.value.id);
});

const currentStock = computed(() => {
  return currentVariant.value?.stock || 0;
});

// Imagen principal (PNG para 360°)
const mainImage = computed(() => {
  if (!selectedFragrance.value || !selectedFragrance.value.main_image) return null;
  return `/uploads/fragrances/${selectedFragrance.value.main_image}`;
});

// Imágenes de galería (sin la principal)
const galleryImages = computed(() => {
  if (!selectedFragrance.value || !selectedFragrance.value.images) return [];
  return selectedFragrance.value.images
    .filter(img => !img.is_main)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(img => `/uploads/fragrances/${img.image_url}`);
});

// Para mantener compatibilidad con thumbnails: todas las imágenes
const currentImages = computed(() => {
  const images = [];
  if (mainImage.value) images.push(mainImage.value);
  images.push(...galleryImages.value);
  return images;
});

const infiniteImages = computed(() => {
  const images = currentImages.value;
  if (images.length <= 1) return images;

  const copies = 5;
  const result = [];

  for (let i = 0; i < copies; i++) {
    result.push(...images);
  }

  result.push(...images);

  for (let i = 0; i < copies; i++) {
    result.push(...images);
  }

  return result;
});

const canAddToCart = computed(() => {
  return selectedHouse.value &&
         selectedFragrance.value &&
         selectedCategory.value &&
         selectedVolume.value &&
         currentVariant.value &&
         currentStock.value > 0;
});

const isCurrentVariantInCart = computed(() => {
  if (!currentVariant.value) return false;
  return !!isFragranceInCart(currentVariant.value.id);
});

const currentVariantQuantityInCart = computed(() => {
  if (!currentVariant.value) return 0;
  return getFragranceQuantityInCart(currentVariant.value.id);
});

const currentVariantCartItemId = computed(() => {
  if (!currentVariant.value) return null;
  return getCartItemIdByVariant(currentVariant.value.id);
});

// Nombre completo de la fragancia con volumen y unidad de medida
const fragranceFullName = computed(() => {
  if (!selectedFragrance.value) return 'SELECCIONA UNA FRAGANCIA';

  let fullName = selectedFragrance.value.name || '';

  // Si se ha seleccionado un volumen y categoría, agregarlo al nombre
  if (currentVariant.value && selectedCategory.value?.typeSize?.abbreviation) {
    const volume = Math.floor(parseFloat(currentVariant.value.volume));
    const unit = selectedCategory.value.typeSize.abbreviation.toUpperCase();
    fullName += ` - ${volume}${unit}`;
  }

  return fullName;
});

// Methods
const loadHouses = async () => {
  const result = await getAllHouses();
  if (result) {
    houses.value = result;
  }
};

const onHouseChange = async () => {
  // Reset selections
  selectedFragranceId.value = '';
  selectedFragrance.value = null;
  selectedCategory.value = null;
  selectedVolume.value = null;
  selectedImageIndex.value = 0;

  if (!selectedHouse.value) {
    availableFragrances.value = [];
    return;
  }

  // Load fragrances for selected house
  const result = await getAllFragrances({ house: selectedHouse.value });
  if (result) {
    availableFragrances.value = result;
  }
};

const onFragranceChange = async () => {
  if (!selectedFragranceId.value) {
    selectedFragrance.value = null;
    selectedCategory.value = null;
    selectedVolume.value = null;
    return;
  }

  // Load full fragrance details
  const fragranceData = await getFragranceById(selectedFragranceId.value);
  if (fragranceData) {
    selectedFragrance.value = fragranceData;
    selectedImageIndex.value = 0;

    // Auto-select first category if only one available
    const categories = getAvailableCategories(fragranceData);
    if (categories.length === 1) {
      selectedCategory.value = categories[0];
    }

    // Check favorite status
    await checkFavoriteStatus();

    // Initialize carousel
    nextTick(() => {
      initInfiniteCarousel();
    });
  }
};

const selectCategory = (category) => {
  selectedCategory.value = category;
  selectedVolume.value = null; // Reset volume when category changes
};

const selectVolume = (volume) => {
  selectedVolume.value = volume;
};

const checkFavoriteStatus = async () => {
  if (!selectedFragranceId.value) {
    isFavorite.value = false;
    return;
  }

  try {
    isFavorite.value = await isProductInFavorites(selectedFragranceId.value);
  } catch (err) {
    console.error('Error checking favorite status:', err);
    isFavorite.value = false;
  }
};

const handleFavoriteToggle = async () => {
  if (!selectedFragranceId.value) return;

  try {
    const success = await toggleFavorite(selectedFragranceId.value);
    if (success) {
      isFavorite.value = !isFavorite.value;
    }
  } catch (err) {
    console.error('Error toggling favorite:', err);
    mostrarNotificacion('Error al actualizar favoritos', 0);
  }
};

const selectImage = (index) => {
  if (currentImages.value.length === 0) return;

  let normalizedIndex = index;
  if (index < 0) {
    normalizedIndex = currentImages.value.length - 1;
  } else if (index >= currentImages.value.length) {
    normalizedIndex = 0;
  }

  selectedImageIndex.value = normalizedIndex;

  nextTick(() => {
    const container = mainImageContainerRef.value;
    if (container) {
      const imageElements = Array.from(container.children).filter(c => c.tagName === 'IMG');
      const targetImageCopies = [];

      imageElements.forEach((img, index) => {
        if (index % currentImages.value.length === normalizedIndex) {
          targetImageCopies.push({
            index: index,
            element: img,
            left: img.offsetLeft
          });
        }
      });

      const currentScrollLeft = container.scrollLeft;
      let closestCopy = targetImageCopies[0];
      let minDistance = Math.abs(currentScrollLeft - closestCopy.left);

      targetImageCopies.forEach(copy => {
        const distance = Math.abs(currentScrollLeft - copy.left);
        if (distance < minDistance) {
          minDistance = distance;
          closestCopy = copy;
        }
      });

      if (closestCopy) {
        container.scrollTo({
          left: closestCopy.left,
          behavior: 'smooth'
        });
      }
    }

    const thumbContainer = thumbnailContainerRef.value;
    if (thumbContainer && thumbContainer.children[normalizedIndex]) {
      const thumbEl = thumbContainer.children[normalizedIndex];
      thumbEl.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'nearest'
      });
    }
  });
};

const nextImage = () => {
  const nextIndex = (selectedImageIndex.value + 1) % currentImages.value.length;
  selectImage(nextIndex);
};

const prevImage = () => {
  const prevIndex = selectedImageIndex.value === 0
    ? currentImages.value.length - 1
    : selectedImageIndex.value - 1;
  selectImage(prevIndex);
};

const changeQuantity = (delta) => {
  const newQuantity = quantity.value + delta;
  if (newQuantity >= 1 && newQuantity <= currentStock.value) {
    quantity.value = newQuantity;
  }
};

const handleAddToCart = async () => {
  if (!canAddToCart.value) {
    mostrarNotificacion('Por favor completa todos los pasos', 0);
    return;
  }

  if (quantity.value > currentStock.value) {
    mostrarNotificacion(`Solo hay ${currentStock.value} unidades disponibles`, 0);
    return;
  }

  try {
    const result = await addToCart({
      variant_id: currentVariant.value.id,
      quantity: quantity.value
    });

    if (result.success) {
      mostrarNotificacion(result.message, 1);
      quantity.value = 1;
    } else {
      if (result.status === 403 || result.status === 401) {
        mostrarNotificacion(result.message, 0);
        setTimeout(() => {
          window.location.href = '/login';
        }, 2000);
      } else {
        mostrarNotificacion(result.message, 0);
      }
    }
  } catch (error) {
    console.error('Error adding to cart:', error);
    mostrarNotificacion('Error al agregar al carrito', 0);
  }
};

const changeCartQuantity = async (delta) => {
  if (!currentVariantCartItemId.value) return;

  const newQuantity = currentVariantQuantityInCart.value + delta;

  if (newQuantity <= 0) {
    try {
      const result = await removeFromCart(currentVariantCartItemId.value);
      if (result.success) {
        mostrarNotificacion('Producto eliminado del carrito', 1);
      } else {
        mostrarNotificacion(result.message, 0);
      }
    } catch (error) {
      console.error('Error removing from cart:', error);
      mostrarNotificacion('Error al eliminar del carrito', 0);
    }
    return;
  }

  if (newQuantity > currentStock.value) {
    mostrarNotificacion(`Solo hay ${currentStock.value} unidades disponibles`, 0);
    return;
  }

  try {
    const result = await updateCartItem(currentVariantCartItemId.value, newQuantity);
    if (result.success) {
      mostrarNotificacion('Cantidad actualizada', 1);
    } else {
      mostrarNotificacion(result.message, 0);
    }
  } catch (error) {
    console.error('Error updating cart quantity:', error);
    mostrarNotificacion('Error al actualizar cantidad', 0);
  }
};

const formatGender = (gender) => {
  const genders = {
    'masculino': 'Masculino',
    'femenino': 'Femenino',
    'unisex': 'Unisex'
  };
  return genders[gender] || gender;
};

let scrollTimeout = null;

const handleMainImageScroll = () => {
  if (scrollTimeout) clearTimeout(scrollTimeout);

  scrollTimeout = setTimeout(() => {
    const container = mainImageContainerRef.value;
    if (!container || container.children.length === 0) return;

    const imageElements = Array.from(container.children).filter(c => c.tagName === 'IMG');
    if (imageElements.length === 0) return;

    if (currentImages.value.length > 1) {
      const copies = 5;
      const originalLength = currentImages.value.length;
      const centerStart = copies * originalLength;

      const containerCenter = container.scrollLeft + container.clientWidth / 2;
      let currentVisualIndex = -1;
      let minDistance = Infinity;

      imageElements.forEach((img, index) => {
        const imgCenter = img.offsetLeft + img.offsetWidth / 2;
        const distance = Math.abs(imgCenter - containerCenter);

        if (distance < minDistance) {
          minDistance = distance;
          currentVisualIndex = index;
        }
      });

      if (currentVisualIndex < 2 * originalLength) {
        const equivalentCenterIndex = centerStart + (currentVisualIndex % originalLength);
        if (imageElements[equivalentCenterIndex]) {
          container.scrollTo({
            left: imageElements[equivalentCenterIndex].offsetLeft,
            behavior: 'auto'
          });
          return;
        }
      }

      if (currentVisualIndex >= (copies + 1 + 2) * originalLength) {
        const equivalentCenterIndex = centerStart + (currentVisualIndex % originalLength);
        if (imageElements[equivalentCenterIndex]) {
          container.scrollTo({
            left: imageElements[equivalentCenterIndex].offsetLeft,
            behavior: 'auto'
          });
          return;
        }
      }
    }

    const containerLeft = container.scrollLeft;
    const containerRight = containerLeft + container.clientWidth;
    let bestIndex = -1;
    let bestVisibility = 0;

    imageElements.forEach((img, index) => {
      const imgLeft = img.offsetLeft;
      const imgRight = img.offsetLeft + img.offsetWidth;

      const visibleLeft = Math.max(containerLeft, imgLeft);
      const visibleRight = Math.min(containerRight, imgRight);
      const visibleWidth = Math.max(0, visibleRight - visibleLeft);
      const visibilityPercentage = visibleWidth / img.offsetWidth;

      if (visibilityPercentage > 0.4) {
        if (visibilityPercentage > bestVisibility + 0.2 ||
            (bestIndex === -1 && visibilityPercentage > 0.5)) {
          bestVisibility = visibilityPercentage;
          bestIndex = index;
        }
      }
    });

    if (bestIndex !== -1) {
      let realIndex = bestIndex % currentImages.value.length;

      if (realIndex < 0) realIndex = 0;
      if (realIndex >= currentImages.value.length) realIndex = currentImages.value.length - 1;

      if (selectedImageIndex.value !== realIndex) {
        selectedImageIndex.value = realIndex;

        const thumbContainer = thumbnailContainerRef.value;
        if (thumbContainer && thumbContainer.children[realIndex]) {
          const thumbEl = thumbContainer.children[realIndex];
          thumbEl.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest',
            inline: 'nearest'
          });
        }
      }
    }
  }, 50);
};

const initInfiniteCarousel = () => {
  nextTick(() => {
    const container = mainImageContainerRef.value;
    if (container && currentImages.value.length > 1) {
      const copies = 5;
      const originalLength = currentImages.value.length;
      const centerStartIndex = copies * originalLength;
      const imageElements = Array.from(container.children).filter(c => c.tagName === 'IMG');

      if (imageElements[centerStartIndex]) {
        container.scrollTo({
          left: imageElements[centerStartIndex].offsetLeft,
          behavior: 'auto'
        });
      }
    }
  });
};

onMounted(async () => {
  loading.value = true;

  await userStore.loadUserFromStorage();

  if (userStore.isLoggedIn) {
    await loadCart();
  }

  await loadHouses();

  loading.value = false;

  nextTick(() => {
    const mainImageContainer = mainImageContainerRef.value;
    const leftButton = document.querySelector('.scrollIzquierdaDetalle');
    const rightButton = document.querySelector('.scrollDerechaDetalle');

    checkOverflow(mainImageContainer, leftButton, rightButton);
    window.addEventListener('resize', () => checkOverflow(mainImageContainer, leftButton, rightButton));
  });
});

watch(currentImages, () => {
  nextTick(() => {
    const mainImageContainer = mainImageContainerRef.value;
    const leftButton = document.querySelector('.scrollIzquierdaDetalle');
    const rightButton = document.querySelector('.scrollDerechaDetalle');

    checkOverflow(mainImageContainer, leftButton, rightButton);
    initInfiniteCarousel();
  });
});
</script>

<style scoped>
@import '../assets/css/views/ProductDetail.css';

/* Visor 360° Container */
.viewer360Container {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  background: #FAFAFA;
  border-radius: 4px;
}

.select-fragrance {
  width: 100%;
  padding: 0.75rem 1rem;
  border: 2px solid #e0e0e0;
  border-radius: 10px;
  font-size: 1rem;
  font-family: 'Roboto', sans-serif;
  background: white;
  cursor: pointer;
  transition: all 0.3s ease;
  color: #333;
}

.select-fragrance:focus {
  outline: none;
  border-color: #2C2C2C;
  box-shadow: none;
}

.select-fragrance:disabled {
  background: #f5f5f5;
  cursor: not-allowed;
  opacity: 0.7;
}

.gender-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.625rem 1.25rem;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.9375rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.gender-masculino {
  background: #2C2C2C;
  color: white;
}

.gender-femenino {
  background: #A58A79;
  color: white;
}

.gender-unisex {
  background: #6B6B6B;
  color: white;
}

.notes-section {
  font-size: 0.9375rem;
  line-height: 1.6;
  color: #666;
}

.notes-section strong {
  display: block;
  margin-bottom: 0.25rem;
  font-size: 0.8125rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.placeholder-image {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  background: linear-gradient(135deg, #f5f5f5 0%, #e0e0e0 100%);
  border-radius: 12px;
}

.spinner {
  width: 50px;
  height: 50px;
  border: 3px solid #E8E8E8;
  border-top: 3px solid #2C2C2C;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style>
