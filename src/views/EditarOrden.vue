<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/js/stores/userLogged.js'
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js'
import SkRegion from '@/components/skeleton/SkRegion.vue'
import SkBlock from '@/components/skeleton/SkBlock.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

// URL base del microservicio ERP
const ERP_API_URL = '/api/erp'

// Estado
const loading = ref(true)
const saving = ref(false)
const orden = ref(null)
const editingItemId = ref(null)

// Datos para edición
const houses = ref([])
const fragrances = ref([])
const categories = ref([])
const products = ref([])

// Searchable selects state
const houseSearch = ref('')
const fragranceSearch = ref('')
const categorySearch = ref('')
const productSearch = ref('')
const showHouseDropdown = ref(false)
const showFragranceDropdown = ref(false)
const showCategoryDropdown = ref(false)
const showProductDropdown = ref(false)

// Selecciones para edición
const selectedHouse = ref(null)
const selectedFragrance = ref(null)
const selectedCategory = ref(null)
const selectedProduct = ref(null)
const editReason = ref('')

// Modal de confirmación de cancelación
const showCancelModal = ref(false)
const cancelReason = ref('')

// Edición de total (solo órdenes manuales)
const editingTotal = ref(false)
const nuevoTotal = ref(0)
const totalEditReason = ref('')

// Verificar si es orden manual (empieza con "ORD-")
const esOrdenManual = computed(() => {
  return orden.value?.order_number?.startsWith('ORD-') || false
})

// Traducir estado a español
const getStatusLabel = (status) => {
  const labels = {
    'pending': 'Pendiente',
    'confirmed': 'Confirmado',
    'processing': 'En Proceso',
    'finished': 'Finalizado',
    'shipped': 'Enviado',
    'delivered': 'Entregado',
    'cancelled': 'Cancelado'
  }
  return labels[status] || status
}

// Cargar orden
const loadOrden = async () => {
  loading.value = true
  try {
    const response = await fetch(`${ERP_API_URL}/ventas/orden/${route.params.orderId}`, {
      credentials: 'include'
    })
    const data = await response.json()

    if (data.success) {
      orden.value = data.data.orden
    } else {
      mostrarNotificacion(data.message || 'Error al cargar la orden', 0)
      router.push('/pedidos-erp')
    }
  } catch (error) {
    console.error('Error cargando orden:', error)
    mostrarNotificacion('Error al cargar la orden', 0)
    router.push('/pedidos-erp')
  } finally {
    loading.value = false
  }
}

// Cargar casas
const loadCasas = async () => {
  try {
    const response = await fetch(`${ERP_API_URL}/ventas/casas`, {
      credentials: 'include'
    })
    const data = await response.json()
    if (data.success) {
      houses.value = data.data.casas
    }
  } catch (error) {
    console.error('Error cargando casas:', error)
  }
}

// Cargar categorías
const loadCategorias = async () => {
  try {
    const response = await fetch(`${ERP_API_URL}/ventas/categorias`, {
      credentials: 'include'
    })
    const data = await response.json()
    if (data.success) {
      categories.value = data.data.categorias
    }
  } catch (error) {
    console.error('Error cargando categorías:', error)
  }
}

// Cargar fragancias por casa
const loadFragancias = async (houseId) => {
  if (!houseId) {
    fragrances.value = []
    return
  }
  try {
    const response = await fetch(`${ERP_API_URL}/ventas/fragancias/${houseId}`, {
      credentials: 'include'
    })
    const data = await response.json()
    if (data.success) {
      fragrances.value = data.data.fragancias
    }
  } catch (error) {
    console.error('Error cargando fragancias:', error)
  }
}

// Cargar productos por categoría
const loadProductos = async (categoryId) => {
  if (!categoryId) {
    products.value = []
    return
  }
  try {
    const response = await fetch(`${ERP_API_URL}/ventas/productos-por-categoria/${categoryId}`, {
      credentials: 'include'
    })
    const data = await response.json()
    if (data.success) {
      products.value = data.data.productos
    }
  } catch (error) {
    console.error('Error cargando productos:', error)
  }
}

// Filtered lists para searchable selects
const filteredHouses = computed(() => {
  if (!houseSearch.value.trim()) return houses.value
  const search = houseSearch.value.toLowerCase()
  return houses.value.filter(h => h.name.toLowerCase().includes(search))
})

const filteredFragrances = computed(() => {
  if (!fragranceSearch.value.trim()) return fragrances.value
  const search = fragranceSearch.value.toLowerCase()
  return fragrances.value.filter(f => f.name.toLowerCase().includes(search))
})

const filteredCategories = computed(() => {
  if (!categorySearch.value.trim()) return categories.value
  const search = categorySearch.value.toLowerCase()
  return categories.value.filter(c => c.name.toLowerCase().includes(search))
})

const filteredProducts = computed(() => {
  if (!productSearch.value.trim()) return products.value
  const search = productSearch.value.toLowerCase()
  return products.value.filter(p => p.name.toLowerCase().includes(search))
})

// Iniciar edición de un item
const startEdit = (item) => {
  editingItemId.value = item.id
  selectedHouse.value = null
  selectedFragrance.value = null
  selectedCategory.value = null
  selectedProduct.value = null
  houseSearch.value = ''
  fragranceSearch.value = ''
  categorySearch.value = ''
  productSearch.value = ''
  editReason.value = ''
}

// Cancelar edición
const cancelEdit = () => {
  editingItemId.value = null
  selectedHouse.value = null
  selectedFragrance.value = null
  selectedCategory.value = null
  selectedProduct.value = null
}

// Seleccionar casa
const selectHouse = async (house) => {
  selectedHouse.value = house
  houseSearch.value = house.name
  showHouseDropdown.value = false
  selectedFragrance.value = null
  fragranceSearch.value = ''
  await loadFragancias(house.id)
}

// Seleccionar fragancia
const selectFragrance = (fragrance) => {
  selectedFragrance.value = fragrance
  fragranceSearch.value = `${fragrance.name} (${fragrance.gender})`
  showFragranceDropdown.value = false
}

// Seleccionar categoría
const selectCategory = async (category) => {
  selectedCategory.value = category
  categorySearch.value = category.name
  showCategoryDropdown.value = false
  selectedProduct.value = null
  productSearch.value = ''
  await loadProductos(category.id)
}

// Seleccionar producto
const selectProduct = (product) => {
  selectedProduct.value = product
  productSearch.value = `${product.name} - ${product.volume}${product.Category?.typeSize?.abbreviation || ''}`
  showProductDropdown.value = false
}

// Guardar cambios de un item
const saveItemChanges = async (item) => {
  if (!selectedFragrance.value && !selectedProduct.value) {
    mostrarNotificacion('Selecciona una nueva fragancia o producto', 0)
    return
  }

  if (!editReason.value.trim()) {
    mostrarNotificacion('Indica el motivo del cambio', 0)
    return
  }

  saving.value = true
  try {
    const body = {
      reason: editReason.value
    }

    if (selectedFragrance.value) {
      body.new_fragrance_id = selectedFragrance.value.id
    }

    if (selectedProduct.value) {
      body.new_product_id = selectedProduct.value.id
    }

    const response = await fetch(`${ERP_API_URL}/ventas/orden/${orden.value.id}/item/${item.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body)
    })

    const data = await response.json()

    if (data.success) {
      mostrarNotificacion('Item actualizado correctamente', 1)
      cancelEdit()
      await loadOrden() // Recargar la orden
    } else {
      // Si requiere cancelación por precio diferente
      if (data.requiere_cancelacion) {
        mostrarNotificacion(data.message, 0)
        showCancelModal.value = true
      } else {
        mostrarNotificacion(data.message || 'Error al actualizar', 0)
      }
    }
  } catch (error) {
    console.error('Error actualizando item:', error)
    mostrarNotificacion('Error al actualizar el item', 0)
  } finally {
    saving.value = false
  }
}

// Cancelar orden
const cancelarOrden = async () => {
  if (!cancelReason.value.trim()) {
    mostrarNotificacion('Indica el motivo de la cancelación', 0)
    return
  }

  saving.value = true
  try {
    const response = await fetch(`${ERP_API_URL}/ventas/orden/${orden.value.id}/cancelar`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ reason: cancelReason.value })
    })

    const data = await response.json()

    if (data.success) {
      mostrarNotificacion('Orden cancelada correctamente', 1)
      router.push('/pedidos-erp')
    } else {
      mostrarNotificacion(data.message || 'Error al cancelar', 0)
    }
  } catch (error) {
    console.error('Error cancelando orden:', error)
    mostrarNotificacion('Error al cancelar la orden', 0)
  } finally {
    saving.value = false
    showCancelModal.value = false
  }
}

// Iniciar edición del total
const startEditTotal = () => {
  nuevoTotal.value = parseFloat(orden.value.total) || 0
  totalEditReason.value = ''
  editingTotal.value = true
}

// Cancelar edición del total
const cancelEditTotal = () => {
  editingTotal.value = false
  nuevoTotal.value = 0
  totalEditReason.value = ''
}

// Guardar nuevo total
const saveTotal = async () => {
  if (nuevoTotal.value < 0) {
    mostrarNotificacion('El total no puede ser negativo', 0)
    return
  }

  if (!totalEditReason.value.trim()) {
    mostrarNotificacion('Indica el motivo del cambio de total', 0)
    return
  }

  saving.value = true
  try {
    const response = await fetch(`${ERP_API_URL}/ventas/orden/${orden.value.id}/total`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        nuevo_total: nuevoTotal.value,
        reason: totalEditReason.value
      })
    })

    const data = await response.json()

    if (data.success) {
      mostrarNotificacion('Total actualizado correctamente', 1)
      cancelEditTotal()
      await loadOrden() // Recargar la orden
    } else {
      mostrarNotificacion(data.message || 'Error al actualizar el total', 0)
    }
  } catch (error) {
    console.error('Error actualizando total:', error)
    mostrarNotificacion('Error al actualizar el total', 0)
  } finally {
    saving.value = false
  }
}

// Ocultar dropdowns
const hideDropdown = (type) => {
  setTimeout(() => {
    if (type === 'house') showHouseDropdown.value = false
    if (type === 'fragrance') showFragranceDropdown.value = false
    if (type === 'category') showCategoryDropdown.value = false
    if (type === 'product') showProductDropdown.value = false
  }, 200)
}

// Formatear precio
const formatPrice = (price) => {
  return new Intl.NumberFormat('es-CO').format(price)
}

// Formatear fecha (convierte UTC del servidor a hora local del navegador)
const formatDate = (date) => {
  if (!date) return 'Fecha no disponible'

  let d = new Date(date)

  // Si la fecha no tiene zona horaria (no termina en Z), agregarla para interpretarla como UTC
  if (typeof date === 'string' && !date.endsWith('Z') && !date.includes('+')) {
    d = new Date(date + 'Z')
  }

  if (isNaN(d.getTime())) return 'Fecha no disponible'

  // toLocaleString convierte automáticamente a la zona horaria del navegador
  return d.toLocaleString('es-CO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  })
}

// Al montar
onMounted(async () => {
  if (!userStore.isLoggedIn) {
    await userStore.loadUserFromStorage()
  }

  if (!userStore.isLoggedIn || !['comercial', 'admin'].includes(userStore.user?.role)) {
    mostrarNotificacion('No tienes permisos para editar órdenes', 0)
    router.push('/')
    return
  }

  await Promise.all([
    loadOrden(),
    loadCasas(),
    loadCategorias()
  ])
})
</script>

<template>
  <div class="editarOrdenView">
    <div class="page-header">
      <button class="btn-back" @click="router.push('/pedidos-erp')">
        <i class="fa-solid fa-arrow-left"></i>
        Volver
      </button>
      <h1>Editar Orden</h1>
    </div>

    <!-- Skeleton: misma ficha de la orden, items y botón de cancelar que el contenido real.
         Los títulos y etiquetas son texto fijo; solo lo que viene de la orden son bloques -->
    <SkRegion v-if="loading" label="Cargando la orden">
      <div class="orden-info">
        <div class="info-row">
          <span class="info-label">Número de Orden</span>
          <span class="info-value order-number"><SkBlock inline w="7.5rem" h="0.8em" strong /></span>
        </div>
        <div class="info-row">
          <span class="info-label">Estado</span>
          <SkBlock w="6.25rem" h="1.65rem" radius="4px" />
        </div>
        <div class="info-row">
          <span class="info-label">Cliente</span>
          <span class="info-value"><SkBlock inline w="8rem" h="0.8em" /></span>
        </div>
        <div class="info-row">
          <span class="info-label">Fecha</span>
          <span class="info-value"><SkBlock inline w="9rem" h="0.8em" /></span>
        </div>
        <div class="info-row total-row">
          <span class="info-label">Total</span>
          <div class="total-editable">
            <span class="info-value price"><SkBlock inline w="6rem" h="0.8em" strong /></span>
          </div>
        </div>
      </div>

      <div class="items-section">
        <h2>Items de la Orden</h2>
        <p class="section-note">
          Puedes cambiar la fragancia o el producto de cada item.
          <strong>Solo se permite cambiar si el precio es el mismo.</strong>
        </p>

        <div class="items-list">
          <div v-for="n in 2" :key="n" class="item-card">
            <div class="item-view">
              <div class="item-details">
                <span class="house-tag"><SkBlock inline w="4.5rem" h="0.7em" /></span>
                <h3><SkBlock inline w="min(15rem, 70vw)" h="0.8em" strong /></h3>
                <p class="item-meta"><SkBlock inline w="min(17rem, 75vw)" h="0.8em" /></p>
                <p class="item-price"><SkBlock inline w="min(13rem, 65vw)" h="0.8em" /></p>
              </div>
              <SkBlock w="6.5rem" h="2.1rem" radius="6px" strong />
            </div>
          </div>
        </div>
      </div>

      <div class="cancel-order-section">
        <p class="cancel-note">
          Si el cambio no es posible (precio diferente), puedes cancelar la orden completa.
        </p>
        <SkBlock w="16rem" h="2.5rem" radius="6px" style="margin: 0 auto;" />
      </div>
    </SkRegion>

    <!-- Contenido -->
    <template v-else-if="orden">
      <!-- Info de la orden -->
      <div class="orden-info">
        <div class="info-row">
          <span class="info-label">Número de Orden</span>
          <span class="info-value order-number">{{ orden.order_number }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Estado</span>
          <span class="status-badge" :class="orden.status">{{ getStatusLabel(orden.status) }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Cliente</span>
          <span class="info-value">{{ orden.shipping_address?.name || 'N/A' }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Fecha</span>
          <span class="info-value">{{ formatDate(orden.createdAt || orden.created_at) }}</span>
        </div>
        <div class="info-row total-row">
          <span class="info-label">Total</span>
          <div class="total-editable">
            <span class="info-value price">${{ formatPrice(orden.total) }}</span>
            <button
              v-if="esOrdenManual && !['cancelled', 'delivered'].includes(orden.status)"
              class="btn-edit-total"
              @click="startEditTotal"
              title="Editar total"
            >
              <i class="fa-solid fa-pen"></i>
            </button>
          </div>
        </div>
      </div>

      <!-- Edición de Total (solo órdenes manuales) -->
      <div v-if="editingTotal && esOrdenManual" class="edit-total-section">
        <div class="edit-total-card">
          <div class="edit-total-header">
            <h3>Modificar Total de la Orden</h3>
            <button class="btn-close-edit" @click="cancelEditTotal">
              <i class="fa-solid fa-times"></i>
            </button>
          </div>

          <div class="edit-total-content">
            <div class="current-total-info">
              <span class="label">Total actual:</span>
              <span class="value">${{ formatPrice(orden.total) }}</span>
            </div>

            <div class="form-group">
              <label>Nuevo Total *</label>
              <div class="input-currency">
                <span class="currency-symbol">$</span>
                <input
                  type="number"
                  v-model.number="nuevoTotal"
                  min="0"
                  step="100"
                  placeholder="0"
                />
              </div>
            </div>

            <div class="form-group">
              <label>Motivo del cambio *</label>
              <textarea
                v-model="totalEditReason"
                rows="2"
                placeholder="Ej: Descuento aplicado, error en el cálculo, etc."
                required
              ></textarea>
            </div>

            <div v-if="nuevoTotal !== parseFloat(orden.total)" class="total-diff">
              <span v-if="nuevoTotal > parseFloat(orden.total)" class="diff-increase">
                <i class="fa-solid fa-arrow-up"></i>
                Aumento: ${{ formatPrice(nuevoTotal - parseFloat(orden.total)) }}
              </span>
              <span v-else class="diff-decrease">
                <i class="fa-solid fa-arrow-down"></i>
                Descuento: ${{ formatPrice(parseFloat(orden.total) - nuevoTotal) }}
              </span>
            </div>

            <div class="edit-total-actions">
              <button class="btn-secondary" @click="cancelEditTotal">Cancelar</button>
              <button
                class="btn-primary"
                @click="saveTotal"
                :disabled="saving || nuevoTotal === parseFloat(orden.total)"
              >
                {{ saving ? 'Guardando...' : 'Guardar Cambios' }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Items de la orden -->
      <div class="items-section">
        <h2>Items de la Orden</h2>
        <p class="section-note">
          Puedes cambiar la fragancia o el producto de cada item.
          <strong>Solo se permite cambiar si el precio es el mismo.</strong>
        </p>

        <div class="items-list">
          <div
            v-for="item in orden.items"
            :key="item.id"
            class="item-card"
            :class="{ editing: editingItemId === item.id }"
          >
            <!-- Vista normal del item -->
            <div v-if="editingItemId !== item.id" class="item-view">
              <div class="item-details">
                <span class="house-tag">{{ item.house_name }}</span>
                <h3>{{ item.fragrance_name }}</h3>
                <p class="item-meta">
                  {{ item.category }} | {{ item.volume }} | {{ item.gender }}
                </p>
                <p class="item-price">
                  {{ item.quantity }}x ${{ formatPrice(item.unit_price) }} =
                  <strong>${{ formatPrice(item.total_price) }}</strong>
                </p>
              </div>
              <button class="btn-edit" @click="startEdit(item)">
                <i class="fa-solid fa-pen"></i>
                Editar
              </button>
            </div>

            <!-- Modo edición del item -->
            <div v-else class="item-edit">
              <div class="edit-header">
                <h3>Editando Item</h3>
                <button class="btn-close-edit" @click="cancelEdit">
                  <i class="fa-solid fa-times"></i>
                </button>
              </div>

              <div class="current-info">
                <span class="current-label">Actual:</span>
                <strong>{{ item.house_name }} - {{ item.fragrance_name }}</strong>
                <span class="current-details">({{ item.category }} {{ item.volume }}) - ${{ formatPrice(item.unit_price) }}</span>
              </div>

              <!-- Cambiar Fragancia -->
              <div class="edit-section">
                <h4>Cambiar Fragancia</h4>
                <div class="form-row">
                  <div class="form-group searchable-select">
                    <label>Casa/Marca</label>
                    <div class="searchable-input-wrapper">
                      <input
                        type="text"
                        v-model="houseSearch"
                        @focus="showHouseDropdown = true"
                        @blur="hideDropdown('house')"
                        placeholder="Buscar casa..."
                        autocomplete="off"
                      >
                    </div>
                    <div v-if="showHouseDropdown && filteredHouses.length > 0" class="searchable-dropdown">
                      <div
                        v-for="house in filteredHouses"
                        :key="house.id"
                        class="dropdown-item"
                        @mousedown.prevent="selectHouse(house)"
                      >
                        {{ house.name }}
                      </div>
                    </div>
                  </div>

                  <div class="form-group searchable-select" v-if="selectedHouse">
                    <label>Fragancia</label>
                    <div class="searchable-input-wrapper">
                      <input
                        type="text"
                        v-model="fragranceSearch"
                        @focus="showFragranceDropdown = true"
                        @blur="hideDropdown('fragrance')"
                        placeholder="Buscar fragancia..."
                        autocomplete="off"
                      >
                    </div>
                    <div v-if="showFragranceDropdown && filteredFragrances.length > 0" class="searchable-dropdown">
                      <div
                        v-for="frag in filteredFragrances"
                        :key="frag.id"
                        class="dropdown-item"
                        @mousedown.prevent="selectFragrance(frag)"
                      >
                        {{ frag.name }} <span class="gender-tag">({{ frag.gender }})</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Cambiar Producto -->
              <div class="edit-section">
                <h4>Cambiar Producto <span class="price-note">(mismo precio: ${{ formatPrice(item.unit_price) }})</span></h4>
                <div class="form-row">
                  <div class="form-group searchable-select">
                    <label>Categoría</label>
                    <div class="searchable-input-wrapper">
                      <input
                        type="text"
                        v-model="categorySearch"
                        @focus="showCategoryDropdown = true"
                        @blur="hideDropdown('category')"
                        placeholder="Buscar categoría..."
                        autocomplete="off"
                      >
                    </div>
                    <div v-if="showCategoryDropdown && filteredCategories.length > 0" class="searchable-dropdown">
                      <div
                        v-for="cat in filteredCategories"
                        :key="cat.id"
                        class="dropdown-item"
                        @mousedown.prevent="selectCategory(cat)"
                      >
                        {{ cat.name }}
                      </div>
                    </div>
                  </div>

                  <div class="form-group searchable-select" v-if="selectedCategory">
                    <label>Producto</label>
                    <div class="searchable-input-wrapper">
                      <input
                        type="text"
                        v-model="productSearch"
                        @focus="showProductDropdown = true"
                        @blur="hideDropdown('product')"
                        placeholder="Buscar producto..."
                        autocomplete="off"
                      >
                    </div>
                    <div v-if="showProductDropdown && filteredProducts.length > 0" class="searchable-dropdown">
                      <div
                        v-for="prod in filteredProducts"
                        :key="prod.id"
                        class="dropdown-item"
                        :class="{ 'price-different': parseFloat(prod.price) !== parseFloat(item.unit_price) }"
                        @mousedown.prevent="selectProduct(prod)"
                      >
                        {{ prod.name }} - {{ prod.volume }}{{ prod.Category?.typeSize?.abbreviation || '' }}
                        <span class="product-price">${{ formatPrice(prod.price) }}</span>
                        <span v-if="parseFloat(prod.price) !== parseFloat(item.unit_price)" class="price-warning">
                          (precio diferente)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Motivo del cambio -->
              <div class="form-group">
                <label>Motivo del cambio *</label>
                <textarea
                  v-model="editReason"
                  rows="2"
                  placeholder="Ej: Cliente solicitó cambio por fragancia agotada"
                  required
                ></textarea>
              </div>

              <!-- Resumen de cambios -->
              <div v-if="selectedFragrance || selectedProduct" class="changes-summary">
                <h4>Cambios a aplicar:</h4>
                <ul>
                  <li v-if="selectedFragrance">
                    Fragancia: {{ item.fragrance_name }} → <strong>{{ selectedFragrance.name }}</strong>
                  </li>
                  <li v-if="selectedProduct">
                    Producto: {{ item.volume }} → <strong>{{ selectedProduct.volume }}{{ selectedProduct.Category?.typeSize?.abbreviation || '' }}</strong>
                    <span v-if="parseFloat(selectedProduct.price) !== parseFloat(item.unit_price)" class="price-warning">
                      (Precio diferente: ${{ formatPrice(selectedProduct.price) }})
                    </span>
                  </li>
                </ul>
              </div>

              <!-- Botones de acción -->
              <div class="edit-actions">
                <button class="btn-secondary" @click="cancelEdit">Cancelar</button>
                <button
                  class="btn-primary"
                  @click="saveItemChanges(item)"
                  :disabled="saving || (!selectedFragrance && !selectedProduct)"
                >
                  {{ saving ? 'Guardando...' : 'Guardar Cambios' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Botón de cancelar orden -->
      <div class="cancel-order-section">
        <p class="cancel-note">
          Si el cambio no es posible (precio diferente), puedes cancelar la orden completa.
        </p>
        <button class="btn-cancel-order" @click="showCancelModal = true">
          <i class="fa-solid fa-ban"></i>
          Cancelar Orden Completa
        </button>
      </div>
    </template>

    <!-- Modal de cancelación -->
    <div v-if="showCancelModal" class="modal-overlay" @click.self="showCancelModal = false">
      <div class="modal-content">
        <h2>Cancelar Orden</h2>
        <p>¿Estás seguro de que deseas cancelar la orden <strong>{{ orden?.order_number }}</strong>?</p>
        <p class="warning-text">Esta acción no se puede deshacer.</p>

        <div class="form-group">
          <label>Motivo de la cancelación *</label>
          <textarea
            v-model="cancelReason"
            rows="3"
            placeholder="Ej: Cliente solicitó cancelación, producto no disponible, etc."
            required
          ></textarea>
        </div>

        <div class="modal-actions">
          <button class="btn-secondary" @click="showCancelModal = false">Volver</button>
          <button
            class="btn-danger"
            @click="cancelarOrden"
            :disabled="saving || !cancelReason.trim()"
          >
            {{ saving ? 'Cancelando...' : 'Confirmar Cancelación' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Variables del Sistema de Diseño Minimalista */
.editarOrdenView {
  --color-dark: #2C2C2C;
  --color-medium: #6B6B6B;
  --color-light: #9A9A9A;
  --color-border: #E8E8E8;
  --color-bg: #FAFAFA;
  --color-white: #FFFFFF;
  --color-accent: #A58A79;
  --color-accent-hover: #8B7366;
  --color-success: #7A9B7A;
  --color-danger: #C75B5B;
  --color-warning: #B68778;
  --color-info: #8B6855;

  max-width: 900px;
  margin: 0 auto;
  padding: 2rem;
  margin-top: 7rem;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  animation: fadeInUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) forwards;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Header */
.page-header {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  margin-bottom: 2.5rem;
  padding-bottom: 1.5rem;
  border-bottom: 1px solid var(--color-border);
}

.btn-back {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1.25rem;
  background: transparent;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  font-size: 0.8125rem;
  font-weight: 400;
  color: var(--color-medium);
  cursor: pointer;
  transition: all 0.2s ease;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.btn-back:hover {
  border-color: var(--color-dark);
  color: var(--color-dark);
}

.page-header h1 {
  font-size: 1.75rem;
  font-weight: 300;
  letter-spacing: 0.04em;
  color: var(--color-dark);
  margin: 0;
}

/* Info de la orden */
.orden-info {
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 1.5rem 2rem;
  margin-bottom: 2.5rem;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 1.5rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.info-row {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.info-label {
  font-size: 0.6875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--color-light);
}

.info-value {
  font-size: 0.9375rem;
  font-weight: 400;
  color: var(--color-dark);
  letter-spacing: 0.01em;
}

.info-value.order-number {
  font-family: 'SF Mono', 'Consolas', monospace;
  font-size: 0.875rem;
}

.info-value.price {
  font-size: 1.125rem;
  font-weight: 300;
  color: var(--color-dark);
}

/* Status Badge */
.status-badge {
  display: inline-block;
  padding: 0.375rem 0.875rem;
  border-radius: 4px;
  font-size: 0.6875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  border: 1px solid;
  width: fit-content;
}

.status-badge.confirmed {
  background: rgba(165, 138, 121, 0.08);
  color: var(--color-accent);
  border-color: rgba(165, 138, 121, 0.2);
}

.status-badge.processing {
  background: rgba(44, 44, 44, 0.08);
  color: var(--color-dark);
  border-color: rgba(44, 44, 44, 0.2);
}

.status-badge.finished {
  background: rgba(122, 155, 122, 0.08);
  color: var(--color-success);
  border-color: rgba(122, 155, 122, 0.2);
}

.status-badge.cancelled {
  background: rgba(199, 91, 91, 0.08);
  color: var(--color-danger);
  border-color: rgba(199, 91, 91, 0.2);
}

/* Total Editable */
.total-row .total-editable {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.btn-edit-total {
  width: 28px;
  height: 28px;
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: 50%;
  color: var(--color-medium);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.6875rem;
  transition: all 0.2s ease;
}

.btn-edit-total:hover {
  background: var(--color-accent);
  border-color: var(--color-accent);
  color: var(--color-white);
}

/* Edit Total Section */
.edit-total-section {
  margin-bottom: 2rem;
  animation: fadeInUp 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.edit-total-card {
  background: var(--color-white);
  border: 1px solid var(--color-accent);
  border-radius: 8px;
  padding: 1.5rem;
  box-shadow: 0 4px 16px rgba(165, 138, 121, 0.12);
}

.edit-total-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--color-border);
}

.edit-total-header h3 {
  font-size: 0.875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-accent);
  margin: 0;
}

.edit-total-content {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.current-total-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.875rem 1rem;
  background: var(--color-bg);
  border-radius: 6px;
  border-left: 3px solid var(--color-accent);
}

.current-total-info .label {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-light);
}

.current-total-info .value {
  font-size: 1.125rem;
  font-weight: 400;
  color: var(--color-dark);
}

.input-currency {
  display: flex;
  align-items: center;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  overflow: hidden;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.input-currency:focus-within {
  border-color: var(--color-accent);
  box-shadow: 0 0 0 3px rgba(165, 138, 121, 0.1);
}

.currency-symbol {
  padding: 0.75rem 1rem;
  background: var(--color-bg);
  color: var(--color-medium);
  font-size: 0.9375rem;
  font-weight: 400;
  border-right: 1px solid var(--color-border);
}

.input-currency input {
  flex: 1;
  padding: 0.75rem 1rem;
  border: none;
  font-size: 1.125rem;
  color: var(--color-dark);
  background: var(--color-white);
}

.input-currency input:focus {
  outline: none;
}

.input-currency input::placeholder {
  color: var(--color-light);
}

.total-diff {
  padding: 0.75rem 1rem;
  border-radius: 6px;
  font-size: 0.8125rem;
  font-weight: 400;
}

.total-diff .diff-increase {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--color-warning);
  background: rgba(182, 135, 120, 0.1);
  padding: 0.5rem 0.75rem;
  border-radius: 4px;
}

.total-diff .diff-decrease {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--color-success);
  background: rgba(122, 155, 122, 0.1);
  padding: 0.5rem 0.75rem;
  border-radius: 4px;
}

.edit-total-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 0.5rem;
  padding-top: 1rem;
  border-top: 1px solid var(--color-border);
}

/* Items Section */
.items-section h2 {
  font-size: 1.125rem;
  font-weight: 300;
  letter-spacing: 0.04em;
  color: var(--color-dark);
  margin: 0 0 0.5rem 0;
}

.section-note {
  font-size: 0.8125rem;
  color: var(--color-medium);
  margin-bottom: 1.5rem;
  line-height: 1.5;
}

.section-note strong {
  color: var(--color-dark);
}

.items-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

/* Item Card */
.item-card {
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 1.5rem;
  transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.item-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.item-card.editing {
  border-color: var(--color-accent);
  box-shadow: 0 4px 16px rgba(165, 138, 121, 0.12);
}

.item-view {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.item-details {
  flex: 1;
}

.house-tag {
  display: inline-block;
  font-size: 0.625rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--color-accent);
  background: rgba(165, 138, 121, 0.08);
  padding: 0.25rem 0.625rem;
  border-radius: 4px;
  margin-bottom: 0.5rem;
}

.item-details h3 {
  font-size: 1rem;
  font-weight: 400;
  color: var(--color-dark);
  margin: 0 0 0.5rem 0;
  letter-spacing: 0.01em;
}

.item-meta {
  font-size: 0.8125rem;
  color: var(--color-medium);
  margin: 0 0 0.75rem 0;
}

.item-price {
  font-size: 0.9375rem;
  color: var(--color-dark);
  margin: 0;
}

.item-price strong {
  font-weight: 500;
}

.btn-edit {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1.25rem;
  background: var(--color-dark);
  color: var(--color-white);
  border: none;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.btn-edit:hover {
  opacity: 0.9;
}

/* Item Edit Mode */
.item-edit {
  animation: fadeInUp 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.edit-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.edit-header h3 {
  font-size: 0.875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-accent);
  margin: 0;
}

.btn-close-edit {
  width: 32px;
  height: 32px;
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: 50%;
  color: var(--color-medium);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.btn-close-edit:hover {
  background: var(--color-border);
  color: var(--color-dark);
}

.current-info {
  font-size: 0.8125rem;
  color: var(--color-medium);
  margin-bottom: 1.5rem;
  padding: 1rem;
  background: var(--color-bg);
  border-radius: 6px;
  border-left: 3px solid var(--color-accent);
}

.current-label {
  display: block;
  font-size: 0.625rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--color-light);
  margin-bottom: 0.375rem;
}

.current-info strong {
  color: var(--color-dark);
}

.current-details {
  display: block;
  margin-top: 0.25rem;
}

/* Edit Section */
.edit-section {
  margin-bottom: 1.5rem;
  padding-bottom: 1.5rem;
  border-bottom: 1px solid var(--color-border);
}

.edit-section:last-of-type {
  border-bottom: none;
}

.edit-section h4 {
  font-size: 0.75rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-dark);
  margin: 0 0 1rem 0;
}

.price-note {
  font-weight: 400;
  color: var(--color-accent);
  text-transform: none;
  letter-spacing: 0;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

/* Form Group */
.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.form-group label {
  font-size: 0.6875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--color-medium);
}

.form-group input,
.form-group textarea {
  padding: 0.75rem 1rem;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  font-size: 0.875rem;
  color: var(--color-dark);
  background: var(--color-white);
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.form-group input:focus,
.form-group textarea:focus {
  outline: none;
  border-color: var(--color-accent);
  box-shadow: 0 0 0 3px rgba(165, 138, 121, 0.1);
}

.form-group input::placeholder,
.form-group textarea::placeholder {
  color: var(--color-light);
}

/* Searchable Select */
.searchable-select {
  position: relative;
}

.searchable-input-wrapper {
  position: relative;
}

.searchable-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-top: none;
  border-radius: 0 0 6px 6px;
  max-height: 200px;
  overflow-y: auto;
  z-index: 100;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.dropdown-item {
  padding: 0.75rem 1rem;
  cursor: pointer;
  font-size: 0.875rem;
  color: var(--color-dark);
  border-bottom: 1px solid var(--color-border);
  transition: background 0.15s ease;
}

.dropdown-item:last-child {
  border-bottom: none;
}

.dropdown-item:hover {
  background: var(--color-bg);
}

.dropdown-item.price-different {
  background: rgba(182, 135, 120, 0.08);
}

.gender-tag {
  color: var(--color-light);
  font-size: 0.75rem;
}

.product-price {
  float: right;
  font-weight: 400;
  color: var(--color-accent);
}

.price-warning {
  display: block;
  font-size: 0.6875rem;
  color: var(--color-warning);
  margin-top: 0.25rem;
}

/* Changes Summary */
.changes-summary {
  background: rgba(122, 155, 122, 0.08);
  border: 1px solid rgba(122, 155, 122, 0.2);
  border-radius: 6px;
  padding: 1rem 1.25rem;
  margin-bottom: 1.5rem;
}

.changes-summary h4 {
  font-size: 0.6875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--color-success);
  margin: 0 0 0.75rem 0;
}

.changes-summary ul {
  margin: 0;
  padding-left: 1.25rem;
}

.changes-summary li {
  font-size: 0.8125rem;
  color: var(--color-dark);
  margin-bottom: 0.25rem;
  line-height: 1.5;
}

/* Edit Actions */
.edit-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--color-border);
}

/* Buttons */
.btn-primary {
  padding: 0.75rem 1.5rem;
  background: var(--color-dark);
  color: var(--color-white);
  border: none;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.btn-primary:hover:not(:disabled) {
  opacity: 0.9;
}

.btn-primary:disabled {
  background: var(--color-border);
  color: var(--color-light);
  cursor: not-allowed;
}

.btn-secondary {
  padding: 0.75rem 1.5rem;
  background: transparent;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-medium);
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-secondary:hover {
  border-color: var(--color-dark);
  color: var(--color-dark);
}

.btn-danger {
  padding: 0.75rem 1.5rem;
  background: var(--color-danger);
  color: var(--color-white);
  border: none;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.btn-danger:hover:not(:disabled) {
  opacity: 0.9;
}

.btn-danger:disabled {
  background: var(--color-border);
  color: var(--color-light);
  cursor: not-allowed;
}

/* Cancel Order Section */
.cancel-order-section {
  margin-top: 3rem;
  padding-top: 2rem;
  border-top: 1px solid var(--color-border);
  text-align: center;
}

.cancel-note {
  font-size: 0.8125rem;
  color: var(--color-medium);
  margin-bottom: 1rem;
}

.btn-cancel-order {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  background: transparent;
  border: 1px solid var(--color-danger);
  color: var(--color-danger);
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-cancel-order:hover {
  background: var(--color-danger);
  color: var(--color-white);
}

/* Modal */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.2s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.modal-content {
  background: var(--color-white);
  border-radius: 8px;
  padding: 2rem;
  max-width: 480px;
  width: 90%;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  animation: scaleIn 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

@keyframes scaleIn {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.modal-content h2 {
  font-size: 1.125rem;
  font-weight: 400;
  letter-spacing: 0.02em;
  color: var(--color-dark);
  margin: 0 0 1rem 0;
}

.modal-content p {
  font-size: 0.875rem;
  color: var(--color-medium);
  line-height: 1.5;
  margin-bottom: 0.5rem;
}

.warning-text {
  color: var(--color-danger);
  font-size: 0.8125rem;
  margin-bottom: 1.5rem;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 1.5rem;
}

/* Responsive */
@media (max-width: 768px) {
  .editarOrdenView {
    padding: 1rem;
    margin-top: 5rem;
  }

  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .page-header h1 {
    font-size: 1.5rem;
  }

  .orden-info {
    grid-template-columns: 1fr 1fr;
    padding: 1.25rem;
  }

  .form-row {
    grid-template-columns: 1fr;
  }

  .item-view {
    flex-direction: column;
    gap: 1rem;
  }

  .btn-edit {
    width: 100%;
    justify-content: center;
  }

  /* El botón del skeleton también ocupa todo el ancho */
  .item-view > .sk {
    width: 100%;
  }

  .edit-actions {
    flex-direction: column;
  }

  .edit-actions button {
    width: 100%;
  }

  .modal-content {
    padding: 1.5rem;
  }

  .modal-actions {
    flex-direction: column;
  }

  .modal-actions button {
    width: 100%;
  }
}
</style>
