<template>
  <div class="category-detail">
    <div class="category-detail__container">
      <!-- Header de la categoría -->
      <div class="category-detail__header">
        <h1 class="category-detail__title">
          <!-- Mientras llega el nombre (las categorías fijas, como "Lo más elegido", ya lo traen) -->
          <SkRegion v-if="loading && !categoryTitle" tag="span" label="">
            <SkBlock inline w="min(18rem, 70vw)" h="0.8em" strong />
          </SkRegion>
          <template v-else>{{ categoryTitle }}</template>
        </h1>
        <p v-if="category?.description" class="category-detail__description">
          {{ category.description }}
        </p>
        <SkRegion v-else-if="loading && !category" tag="p" class="category-detail__description" label="">
          <SkBlock inline w="min(26rem, 80vw)" h="0.8em" />
        </SkRegion>
      </div>

      <!-- Layout principal -->
      <div class="category-detail__layout">
        <!-- Columna de filtros (solo escritorio): mismo ancho y encabezado que la real -->
        <SkRegion v-if="loading" class="filters-sidebar" label="">
          <div class="filters-sidebar__header">
            <span class="filters-sidebar__title">Filtrar</span>
          </div>
          <SkCategoryFilters />
        </SkRegion>

        <!-- Sidebar de filtros (Desktop) -->
        <aside class="filters-sidebar" v-else-if="hasFilters" aria-label="Filtros">
          <div class="filters-sidebar__header">
            <span class="filters-sidebar__title">Filtrar</span>
            <button v-if="activeFiltersCount > 0" type="button" @click="clearFilters" class="filters-sidebar__clear">
              Limpiar todo
            </button>
          </div>

          <CategoryFilters :groups="filterGroups" :selected="selected" id-prefix="side" @select="onSelect" />
        </aside>

        <!-- Contenido principal -->
        <main class="category-detail__main">
          <!-- Barra de resultados (esqueleto): conteo y selector de orden -->
          <SkRegion v-if="loading" class="results-bar" label="">
            <div class="results-bar__row">
              <p class="results-bar__count"><SkBlock inline w="5.25rem" h="0.8em" /></p>
              <div class="results-bar__sort">
                <span class="results-bar__sortlabel">Ordenar por</span>
                <div class="results-bar__skselect"><SkBlock w="100%" h="100%" radius="0" /></div>
              </div>
            </div>
          </SkRegion>

          <!-- Barra de resultados: conteo, orden y filtros activos -->
          <div v-else-if="!error && products.length > 0" class="results-bar">
            <div class="results-bar__row">
              <p class="results-bar__count" aria-live="polite">
                <strong>{{ filteredProducts.length }}</strong> {{ filteredProducts.length === 1 ? 'producto' : 'productos' }}
              </p>
              <div class="results-bar__sort">
                <label for="orden-productos" class="results-bar__sortlabel">Ordenar por</label>
                <select id="orden-productos" v-model="sortBy" class="filter-select">
                  <option v-for="o in sortOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
                </select>
              </div>
            </div>
            <div v-if="activeChips.length" class="results-bar__chips">
              <button
                v-for="c in activeChips"
                :key="c.key"
                type="button"
                class="chip-active"
                :aria-label="`Quitar filtro ${c.label}`"
                @click="onSelect(c.key, '')"
              >
                {{ c.label }} <i class="fa-solid fa-xmark" aria-hidden="true"></i>
              </button>
              <button type="button" class="chip-clear" @click="clearFilters">Limpiar todo</button>
            </div>
          </div>

          <!-- Loading: esqueleto con la misma rejilla y tarjetas que los productos -->
          <SkRegion v-if="loading" class="category-detail__grid" label="Cargando productos">
            <div v-for="n in skeletonCount" :key="n" class="product-card product-card--sk">
              <div class="product-card__image">
                <SkBlock w="100%" h="100%" radius="0" />
              </div>
              <div class="product-card__info">
                <p class="product-card__category"><SkBlock inline w="40%" h="0.8em" /></p>
                <h3 class="product-card__name">
                  <SkBlock inline w="85%" h="0.8em" />
                  <span class="product-card__sk-line2"><br><SkBlock inline w="55%" h="0.8em" /></span>
                </h3>
                <p class="product-card__size"><SkBlock inline w="25%" h="0.8em" /></p>
                <div class="product-card__price">
                  <span class="price-final"><SkBlock inline w="5.5rem" h="0.8em" strong /></span>
                </div>
              </div>
            </div>
          </SkRegion>

          <!-- Error -->
          <div v-else-if="error" class="category-detail__error">
            <p>{{ error }}</p>
          </div>

          <!-- Sin resultados -->
          <div v-else-if="filteredProducts.length === 0" class="category-detail__empty">
            <p>No se encontraron productos.</p>
            <button @click="clearFilters" class="btn-text" v-if="activeFiltersCount > 0">
              Limpiar filtros
            </button>
          </div>

          <!-- Grid de productos -->
          <div v-else class="category-detail__grid">
            <RouterLink
              v-for="(product, index) in sortedProducts"
              :key="product.id"
              :to="`/products/${product.id}`"
              class="product-card"
              :style="{ animationDelay: `${index * 0.03}s` }"
            >
              <div class="product-card__image">
                <img :src="getMainImage(product)" :alt="product.name">
                <span v-if="product.discount_percentage > 0" class="product-card__badge">
                  -{{ Math.floor(product.discount_percentage) }}%
                </span>
              </div>
              <div class="product-card__info">
                <p class="product-card__category">{{ product.category?.name }}</p>
                <h3 class="product-card__name">{{ product.name }}</h3>
                <p v-if="product.volume && product.category?.typeSize?.abbreviation" class="product-card__size">
                  {{ product.volume }} {{ product.category.typeSize.abbreviation }}
                </p>
                <div class="product-card__price">
                  <span v-if="product.discount_percentage > 0" class="price-original">
                    {{ formatPrice(product.price) }}
                  </span>
                  <span class="price-final">{{ formatPrice(product.final_price) }}</span>
                </div>
              </div>
            </RouterLink>
          </div>
        </main>
      </div>

      <!-- Botón flotante de filtros (Mobile/Tablet) -->
      <button
        ref="triggerRef"
        class="filters-trigger"
        @click="openFiltersSheet"
        v-if="!loading && hasFilters"
        aria-haspopup="dialog"
        :aria-expanded="isFiltersOpen"
      >
        <i class="fa-solid fa-sliders"></i>
        <span>Filtrar</span>
        <span v-if="activeFiltersCount > 0" class="filters-trigger__badge">{{ activeFiltersCount }}</span>
      </button>

      <!-- Overlay -->
      <div
        class="filters-overlay"
        :class="{ active: isFiltersOpen }"
        @click="closeFiltersSheet"
      ></div>

      <!-- Bottom Sheet de filtros (Mobile/Tablet) -->
      <div
        v-if="!loading && hasFilters"
        class="filters-bottom-sheet"
        :class="{ active: isFiltersOpen }"
        role="dialog"
        aria-modal="true"
        aria-labelledby="filtros-titulo"
      >
        <div class="filters-sheet-handle"></div>

        <div class="filters-sheet__header">
          <span id="filtros-titulo" class="filters-sheet__title">Filtrar</span>
          <button ref="closeBtnRef" type="button" @click="closeFiltersSheet" class="filters-sheet__close" aria-label="Cerrar filtros">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>

        <div class="filters-sheet__content">
          <CategoryFilters :groups="filterGroups" :selected="selected" id-prefix="sheet" size="lg" @select="onSelect" />
        </div>

        <div class="filters-sheet__footer">
          <button type="button" @click="clearFilters" class="btn-secondary" :disabled="activeFiltersCount === 0">
            Limpiar
          </button>
          <button type="button" @click="closeFiltersSheet" class="btn-primary">
            Ver {{ filteredProducts.length }} {{ filteredProducts.length === 1 ? 'producto' : 'productos' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, onUnmounted, nextTick } from 'vue';
import CategoryFilters from '@/components/CategoryFilters.vue';
import SkRegion from '@/components/skeleton/SkRegion.vue';
import SkBlock from '@/components/skeleton/SkBlock.vue';
import SkCategoryFilters from '@/components/skeleton/SkCategoryFilters.vue';
import { RouterLink } from 'vue-router';
import { useApi } from '@/js/composables/useFetch.js';

const props = defineProps({
  id: {
    type: String,
    required: true
  }
});

const loading = ref(true);
const error = ref(null);
const category = ref(null);
const products = ref([]);
const isFiltersOpen = ref(false);

const selectedGender = ref('');
const selectedPriceRange = ref('');
const sortBy = ref('name-asc');

const triggerRef = ref(null);
const closeBtnRef = ref(null);

// Opciones de filtros
const genderOptions = [
  { value: 'masculino', label: 'Masculino' },
  { value: 'femenino', label: 'Femenino' },
  { value: 'unisex', label: 'Unisex' }
];

// Precios con el mismo formato que las tarjetas (punto de miles)
const priceOptions = [
  { value: '0-50000', label: 'Hasta $50.000' },
  { value: '50000-100000', label: '$50.000 – $100.000' },
  { value: '100000-200000', label: '$100.000 – $200.000' },
  { value: '200000-500000', label: '$200.000 – $500.000' },
  { value: '500000-999999999', label: 'Más de $500.000' }
];

const sortOptions = [
  { value: 'name-asc', label: 'Nombre A-Z' },
  { value: 'name-desc', label: 'Nombre Z-A' },
  { value: 'price-asc', label: 'Menor precio' },
  { value: 'price-desc', label: 'Mayor precio' }
];

const enRango = (p, value) => {
  const [min, max] = value.split('-').map(Number);
  const price = parseFloat(p.final_price || p.price);
  return price >= min && price <= max;
};

// Conteos: cada grupo cuenta contra el otro filtro activo, así nunca se llega a cero resultados
const genderCounts = computed(() => {
  const base = products.value.filter(p => !selectedPriceRange.value || enRango(p, selectedPriceRange.value));
  const c = { '': base.length };
  genderOptions.forEach(o => { c[o.value] = base.filter(p => p.gender === o.value).length; });
  return c;
});

const priceCounts = computed(() => {
  const base = products.value.filter(p => !selectedGender.value || p.gender === selectedGender.value);
  const c = { '': base.length };
  priceOptions.forEach(o => { c[o.value] = base.filter(p => enRango(p, o.value)).length; });
  return c;
});

// Un grupo solo aparece si sirve para filtrar: al menos 2 opciones con productos en toda la categoría
const filterGroups = computed(() => {
  const groups = [];
  const g = genderOptions.filter(o => products.value.some(p => p.gender === o.value));
  if (g.length >= 2) {
    groups.push({
      key: 'gender',
      label: 'Género',
      options: [{ value: '', label: 'Todos', count: genderCounts.value[''] }, ...g.map(o => ({ ...o, count: genderCounts.value[o.value] }))]
    });
  }
  const pr = priceOptions.filter(o => products.value.some(p => enRango(p, o.value)));
  if (pr.length >= 2) {
    groups.push({
      key: 'price',
      label: 'Precio',
      options: [{ value: '', label: 'Todos los precios', count: priceCounts.value[''] }, ...pr.map(o => ({ ...o, count: priceCounts.value[o.value] }))]
    });
  }
  return groups;
});

const hasFilters = computed(() => filterGroups.value.length > 0);
const selected = computed(() => ({ gender: selectedGender.value, price: selectedPriceRange.value }));

const onSelect = (key, value) => {
  if (key === 'gender') selectedGender.value = value;
  else selectedPriceRange.value = value;
};

// Filtros activos, como etiquetas que se pueden quitar una a una
const activeChips = computed(() => {
  const chips = [];
  if (selectedGender.value) {
    chips.push({ key: 'gender', label: genderOptions.find(o => o.value === selectedGender.value)?.label || selectedGender.value });
  }
  if (selectedPriceRange.value) {
    chips.push({ key: 'price', label: priceOptions.find(o => o.value === selectedPriceRange.value)?.label || '' });
  }
  return chips;
});

// Contador de filtros activos
const activeFiltersCount = computed(() => {
  let count = 0;
  if (selectedGender.value) count++;
  if (selectedPriceRange.value) count++;
  return count;
});

// Tarjetas del esqueleto: el backend pagina de 12 en 12; "Lo más elegido" pide solo 4
const skeletonCount = computed(() => ['top', 'new', 'nuevo'].includes(props.id) ? 4 : 12);

// Título de la categoría
const categoryTitle = computed(() => {
  if (props.id === 'top' || props.id === 'new' || props.id === 'nuevo') {
    return 'Lo Más Elegido';
  }
  if (props.id === 'discount' || props.id === 'rebajas' || props.id === 'sale') {
    return 'Descuentos';
  }
  return category.value?.name || '';
});

// Productos filtrados
const filteredProducts = computed(() => {
  let result = products.value;

  if (selectedGender.value) {
    result = result.filter(p => p.gender === selectedGender.value);
  }

  if (selectedPriceRange.value) {
    result = result.filter(p => enRango(p, selectedPriceRange.value));
  }

  return result;
});

// Productos ordenados
const sortedProducts = computed(() => {
  const result = [...filteredProducts.value];

  switch (sortBy.value) {
    case 'name-asc':
      return result.sort((a, b) => a.name.localeCompare(b.name));
    case 'name-desc':
      return result.sort((a, b) => b.name.localeCompare(a.name));
    case 'price-asc':
      return result.sort((a, b) => parseFloat(a.final_price) - parseFloat(b.final_price));
    case 'price-desc':
      return result.sort((a, b) => parseFloat(b.final_price) - parseFloat(a.final_price));
    default:
      return result;
  }
});

// Formatear precio
const formatPrice = (price) => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0
  }).format(price);
};

// Obtener imagen principal
const getMainImage = (product) => {
  if (product.main_image) {
    return `/uploads/products/${product.main_image}`;
  }
  return '/img/placeholder.jpg';
};

// Limpiar filtros (el orden no es un filtro: se conserva)
const clearFilters = () => {
  selectedGender.value = '';
  selectedPriceRange.value = '';
};

// Abrir/cerrar bottom sheet
const openFiltersSheet = () => {
  isFiltersOpen.value = true;
  document.body.style.overflow = 'hidden';
  // Los botones flotantes (WhatsApp y subir) taparían "Ver N productos"
  document.body.classList.add('filters-open');
};

const closeFiltersSheet = () => {
  isFiltersOpen.value = false;
  document.body.style.overflow = '';
  document.body.classList.remove('filters-open');
};

// Cargar datos de la categoría
const loadCategoryData = async () => {
  loading.value = true;
  error.value = null;

  try {
    const categoryId = props.id;
    let apiUrl = '';

    if (categoryId === 'top' || categoryId === 'new' || categoryId === 'nuevo') {
      // Asignar categoría ficticia para "Lo Más Elegido"
      category.value = {
        id: 'top',
        name: 'Lo Más Elegido',
        description: 'Los productos más vendidos por nuestros clientes',
        image: null,
        type_size_id: null
      };
      apiUrl = '/api/products/mas-vendidos?limit=4';
    } else if (categoryId === 'discount' || categoryId === 'rebajas' || categoryId === 'sale') {
      // Asignar categoría ficticia para "Descuentos"
      category.value = {
        id: 'discount',
        name: 'Descuentos',
        description: 'Productos con descuentos especiales',
        image: null,
        type_size_id: null
      };
      apiUrl = '/api/products/rebajas';
    } else {
      const { data: catData } = await useApi(`/api/categories/${categoryId}`);
      if (catData.value?.success) {
        const categoryData = catData.value.data?.category || catData.value.data;
        // Extraer solo los campos de categoría (sin fragrances)
        category.value = {
          id: categoryData.id,
          name: categoryData.name,
          description: categoryData.description,
          image: categoryData.image,
          type_size_id: categoryData.type_size_id
        };
      }
      apiUrl = `/api/products?category=${categoryId}`;
    }

    const { data, error: fetchError } = await useApi(apiUrl);

    if (fetchError.value) {
      error.value = fetchError.value;
    } else if (data.value?.success) {
      products.value = data.value.data?.products || [];
    }
  } catch (err) {
    console.error('Error loading category:', err);
    error.value = 'Error al cargar los productos';
  } finally {
    loading.value = false;
  }
};

// Escape cierra el panel de filtros
const onKeydown = (e) => {
  if (e.key === 'Escape' && isFiltersOpen.value) closeFiltersSheet();
};

// Foco: al abrir va al botón de cerrar; al cerrar vuelve al botón "Filtrar"
watch(isFiltersOpen, async (open) => {
  if (open) {
    await nextTick();
    closeBtnRef.value?.focus();
  } else {
    triggerRef.value?.focus();
  }
});

// Limpiar overflow al desmontar
onUnmounted(() => {
  document.body.style.overflow = '';
  document.body.classList.remove('filters-open');
  document.removeEventListener('keydown', onKeydown);
});

onMounted(() => {
  document.addEventListener('keydown', onKeydown);
  loadCategoryData();
});

// Recargar si cambia la categoría
watch(() => props.id, () => {
  if (props.id) {
    // Activar loading inmediatamente para evitar flash de contenido anterior
    loading.value = true;
    // Resetear datos para evitar que se muestre el contenido anterior
    category.value = null;
    products.value = [];
    clearFilters();
    sortBy.value = 'name-asc';
    closeFiltersSheet();
    loadCategoryData();
  }
});
</script>

<style scoped>
/* Paleta minimalista elegante */
.category-detail {
  --color-dark: #2C2C2C;
  --color-medium: #6B6B6B;
  --color-light: #9A9A9A;
  --color-border: #E8E8E8;
  --color-bg: #FAFAFA;
  --color-white: #FFFFFF;
  --color-accent: #A58A79;
  --color-accent-soft: rgba(165, 138, 121, 0.1);

  min-height: 100vh;
  background: var(--color-white);
  padding-top: 7rem;
}

.category-detail__container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 2rem 1.25rem;
}

/* Header */
.category-detail__header {
  text-align: center;
  margin-bottom: 3rem;
  padding-bottom: 2rem;
  border-bottom: 1px solid var(--color-border);
}

.category-detail__title {
  font-size: 1.75rem;
  font-weight: 300;
  color: var(--color-dark);
  margin: 0 0 0.5rem 0;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.category-detail__description {
  font-size: 0.9375rem;
  color: var(--color-medium);
  margin: 0;
  font-weight: 300;
}

/* Layout principal */
.category-detail__layout {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

/* Sidebar - Oculto en mobile/tablet */
.filters-sidebar {
  display: none;
}

/* Main content */
.category-detail__main {
  flex: 1;
  min-width: 0;
}

/* Error, Empty states */
.category-detail__error,
.category-detail__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 5rem 2rem;
  text-align: center;
  color: var(--color-medium);
}

.category-detail__empty p {
  font-size: 0.9375rem;
  margin: 0 0 1rem 0;
}

.btn-text {
  background: none;
  border: none;
  color: var(--color-accent);
  font-size: 0.875rem;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* Grid de productos */
.category-detail__grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.25rem;
}

/* Product Card */
.product-card {
  background: var(--color-white);
  text-decoration: none;
  color: inherit;
  animation: fadeIn 0.4s ease-out forwards;
  opacity: 0;
}

@keyframes fadeIn {
  to { opacity: 1; }
}

/* Esqueleto: las tarjetas ya están visibles (la región se encarga de aparecer) */
.product-card--sk {
  animation: none;
  opacity: 1;
}

/* Esqueleto: en las tarjetas angostas del celular el nombre suele ocupar 2 líneas */
@media (min-width: 768px) {
  .product-card__sk-line2 {
    display: none;
  }
}

.product-card__image {
  position: relative;
  aspect-ratio: 3/4;
  overflow: hidden;
  background: var(--color-bg);
}

.product-card__image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s ease;
}

.product-card:hover .product-card__image img {
  transform: scale(1.03);
}

.product-card__badge {
  position: absolute;
  top: 12px;
  left: 12px;
  background: var(--color-dark);
  color: var(--color-white);
  padding: 0.25rem 0.625rem;
  font-size: 0.6875rem;
  font-weight: 400;
  letter-spacing: 0.05em;
}

.product-card__info {
  padding: 1rem 0;
}

.product-card__category {
  font-size: 0.6875rem;
  color: var(--color-light);
  margin: 0 0 0.375rem 0;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.product-card__name {
  font-size: 0.875rem;
  font-weight: 400;
  color: var(--color-dark);
  margin: 0 0 0.375rem 0;
  line-height: 1.4;
}

.product-card__size {
  font-size: 0.75rem;
  color: var(--color-accent);
  margin: 0 0 0.5rem 0;
  font-weight: 400;
  letter-spacing: 0.03em;
}

.product-card__price {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.price-original {
  font-size: 0.75rem;
  color: var(--color-light);
  text-decoration: line-through;
}

.price-final {
  font-size: 0.875rem;
  font-weight: 400;
  color: var(--color-dark);
}

/* Botón flotante de filtros */
.filters-trigger {
  position: fixed;
  bottom: 1.5rem;
  left: 50%;
  transform: translateX(-50%);
  background: var(--color-dark);
  color: var(--color-white);
  border: none;
  padding: 0.75rem 1.5rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8125rem;
  font-weight: 400;
  letter-spacing: 0.05em;
  cursor: pointer;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  z-index: 100;
  transition: opacity 0.2s ease;
}

.filters-trigger:hover {
  opacity: 0.9;
}

.filters-trigger__badge {
  background: var(--color-accent);
  color: var(--color-white);
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.6875rem;
}

/* Overlay */
.filters-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(2px);
  z-index: 200;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.3s ease, visibility 0.3s ease;
}

.filters-overlay.active {
  opacity: 1;
  visibility: visible;
}

/* Bottom Sheet */
.filters-bottom-sheet {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: var(--color-white);
  border-top: 1px solid var(--color-border);
  max-height: 80vh;
  z-index: 201;
  transform: translateY(100%);
  visibility: hidden;
  transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1), visibility 0s linear 0.35s;
  display: flex;
  flex-direction: column;
}

.filters-bottom-sheet.active {
  transform: translateY(0);
  visibility: visible;
  transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1), visibility 0s;
}

.filters-sheet-handle {
  width: 36px;
  height: 4px;
  background: var(--color-border);
  border-radius: 2px;
  margin: 10px auto 0;
  flex-shrink: 0;
}

.filters-sheet__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.filters-sheet__title {
  font-size: 0.8125rem;
  font-weight: 400;
  color: var(--color-dark);
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.filters-sheet__close {
  width: 44px;
  height: 44px;
  margin-right: -0.5rem;
  border-radius: 50%;
  border: none;
  background: transparent;
  color: var(--color-medium);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: color 0.2s ease;
}

.filters-sheet__close:hover {
  color: var(--color-dark);
}

.filters-sheet__content {
  padding: 1rem 1.5rem 1.25rem;
  overflow-y: auto;
  flex: 1;
}

.filters-sheet__footer {
  display: flex;
  gap: 0.75rem;
  padding: 1rem 1.5rem;
  border-top: 1px solid var(--color-border);
  background: var(--color-white);
  flex-shrink: 0;
}

/* Select de orden */
.filter-select {
  width: 100%;
  padding: 0.625rem 2rem 0.625rem 0.75rem;
  border: 1px solid var(--color-border);
  background: var(--color-white);
  color: var(--color-dark);
  font-size: 0.8125rem;
  cursor: pointer;
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 10 10'%3E%3Cpath fill='%236B6B6B' d='M5 7L0 2h10z'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.75rem center;
  transition: border-color 0.2s ease;
}

.filter-select:focus {
  outline: none;
  border-color: var(--color-dark);
}

/* Botones footer bottom sheet */
.btn-secondary {
  flex: 1;
  padding: 0.75rem 1rem;
  border: 1px solid var(--color-border);
  background: transparent;
  color: var(--color-dark);
  font-size: 0.8125rem;
  font-weight: 400;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-secondary:hover {
  border-color: var(--color-dark);
}

.btn-primary {
  flex: 2;
  padding: 0.75rem 1rem;
  border: none;
  background: var(--color-dark);
  color: var(--color-white);
  font-size: 0.8125rem;
  font-weight: 400;
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.btn-primary:hover {
  opacity: 0.9;
}

/* Tablet */
@media (min-width: 768px) {
  .category-detail__container {
    padding: 2.5rem 2rem;
  }

  .category-detail__title {
    font-size: 2rem;
  }

  .category-detail__grid {
    grid-template-columns: repeat(3, 1fr);
    gap: 1.5rem;
  }

  .product-card__name {
    font-size: 0.9375rem;
  }
}

/* Desktop */
@media (min-width: 1280px) {
  .category-detail {
    padding-top: 8rem;
  }

  .category-detail__container {
    padding: 3rem;
  }

  .category-detail__header {
    margin-bottom: 3rem;
  }

  .category-detail__title {
    font-size: 2.25rem;
  }

  /* Layout con sidebar */
  .category-detail__layout {
    flex-direction: row;
    gap: 3rem;
  }

  /* Mostrar sidebar en desktop */
  .filters-sidebar {
    display: flex;
    flex-direction: column;
    width: 240px;
    flex-shrink: 0;
    position: sticky;
    top: 9rem;
    height: fit-content;
    max-height: calc(100vh - 10rem);
  }

  .filters-sidebar__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 1.5rem;
    border-bottom: 1px solid var(--color-border);
    margin-bottom: 1.5rem;
  }

  .filters-sidebar__title {
    font-size: 0.6875rem;
    font-weight: 400;
    color: var(--color-dark);
    text-transform: uppercase;
    letter-spacing: 0.12em;
  }

  .filters-sidebar__clear {
    background: none;
    border: none;
    color: var(--color-dark);
    font-size: 0.75rem;
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  /* Ocultar botón flotante y bottom sheet en desktop */
  .filters-trigger,
  .filters-overlay,
  .filters-bottom-sheet {
    display: none;
  }

  /* Grid de productos */
  .category-detail__grid {
    grid-template-columns: repeat(3, 1fr);
    gap: 2rem;
  }
}

/* Desktop grande */
@media (min-width: 1536px) {
  .category-detail__grid {
    grid-template-columns: repeat(4, 1fr);
  }
}

/* Barra de resultados: conteo, orden y filtros activos */
.results-bar {
  margin-bottom: 1.5rem;
}

.results-bar__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.results-bar__count {
  margin: 0;
  font-size: 0.875rem;
  color: var(--color-medium);
}

.results-bar__count strong {
  color: var(--color-dark);
  font-weight: 500;
}

.results-bar__sort {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.results-bar__sortlabel {
  font-size: 0.6875rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--color-medium);
  white-space: nowrap;
}

.results-bar .filter-select {
  width: auto;
  min-width: 10.5rem;
}

/* Esqueleto del selector de orden: mismo ancho mínimo y alto que .filter-select */
.results-bar__skselect {
  width: 10.5rem;
  height: 2.3rem;
}

.results-bar__chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-top: 1rem;
}

.chip-active {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 0.75rem;
  border: 1px solid var(--color-dark);
  background: var(--color-white);
  color: var(--color-dark);
  font-size: 0.8125rem;
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.chip-active i {
  font-size: 0.6875rem;
}

.chip-active:hover,
.chip-active:focus-visible {
  background: var(--color-dark);
  color: var(--color-white);
}

.chip-clear {
  background: none;
  border: none;
  padding: 0.375rem 0.25rem;
  font-size: 0.8125rem;
  color: var(--color-dark);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.btn-secondary:disabled {
  opacity: 0.4;
  cursor: default;
}

.btn-secondary:disabled:hover {
  border-color: var(--color-border);
}

/* main.css quita el outline de botones y enlaces: se devuelve un foco visible al teclado */
.filters-sidebar__clear:focus-visible,
.chip-clear:focus-visible,
.chip-active:focus-visible,
.filters-trigger:focus-visible,
.filters-sheet__close:focus-visible,
.btn-primary:focus-visible,
.btn-secondary:focus-visible,
.btn-text:focus-visible,
.filter-select:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

@media (max-width: 767px) {
  .results-bar__sortlabel {
    display: none;
  }

  .results-bar .filter-select {
    min-width: 9.5rem;
  }

  .results-bar__skselect {
    width: 9.5rem;
  }
}

/* En pantallas bajas los filtros no se quedan fijos: se ven completos al hacer scroll */
@media (min-width: 1280px) and (max-height: 640px) {
  .filters-sidebar {
    position: static;
    max-height: none;
  }
}

/* Accesibilidad - Reducir movimiento */
@media (prefers-reduced-motion: reduce) {
  .product-card,
  .filters-bottom-sheet,
  .filters-overlay {
    animation: none;
    transition: none;
  }

  .product-card {
    opacity: 1;
  }
}
</style>
