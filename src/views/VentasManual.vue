<script setup>
import { reactive, ref, computed, onMounted, watch } from 'vue'
import { useUserStore } from '@/js/stores/userLogged.js'
import { useRouter } from 'vue-router'
import mostrarNotificacion from '@/js/mensajeNotificacionFront.js'

const userStore = useUserStore()
const router = useRouter()

// Estado del formulario - Flujo INDEPENDIENTE:
// 1. Categoría → Producto (independiente)
// 2. Casa → Fragancia (independiente)
// 3. Producto + Fragancia → Variante
const form = reactive({
  category: '',
  product: '',
  house: '',
  gender_filter: '', // Filtro de género para fragancias
  fragrance: '',
  discount: 0,
  final_price_input: '', // Precio final editable
  quantity: 1,
  customer_email: '',
  customer_name: '',
  customer_phone: '',
  customer_address: '',
  payment_method: '',
  payment_responsible: '',
  notes: ''
})

// Datos disponibles
const categories = ref([])
const products = ref([])
const houses = ref([])
const fragrances = ref([])

// Items del carrito de venta
const cartItems = ref([])

// Loading states
const loading = ref(false)
const loadingData = ref(false)

// Información seleccionada
const selectedProduct = ref(null)
const selectedFragrance = ref(null)

// Autocompletado de nombres de clientes
const nombreSugerencias = ref([])
const showNombreSugerencias = ref(false)
const loadingNombres = ref(false)

// Searchable selects para Casa y Fragancia
const houseSearch = ref('')
const fragranceSearch = ref('')
const showHouseDropdown = ref(false)
const showFragranceDropdown = ref(false)

// URL base del microservicio ERP
// En desarrollo: pasa por el proxy de Vite (/api/erp → localhost:3002/api/erp)
// En producción: URL relativa que el servidor web redirige al ERP
const ERP_API_URL = '/api/erp'

// Verificar autenticación y rol al montar
onMounted(async () => {
  console.log('📦 [VENTAS] Componente montado, verificando autenticación...')

  if (userStore.isLoggedIn && userStore.user) {
    console.log('📦 [VENTAS] Usuario autenticado:', { role: userStore.user.role })
  } else {
    await userStore.loadUserFromStorage()
  }

  if (!userStore.isLoggedIn || !userStore.user) {
    mostrarNotificacion('Debes iniciar sesión', 0)
    router.push('/login')
    return
  }

  if (userStore.user.role !== 'comercial' && userStore.user.role !== 'admin') {
    mostrarNotificacion('No tienes permisos para acceder a esta sección', 0)
    router.push('/')
    return
  }

  // Cargar datos iniciales
  await loadCategorias()
  await loadCasas()
})

// Cargar categorías
const loadCategorias = async () => {
  loadingData.value = true
  try {
    const response = await fetch(`${ERP_API_URL}/ventas/categorias`, {
      credentials: 'include'
    })
    const data = await response.json()

    if (data.success) {
      categories.value = data.data.categorias
      console.log('📦 [VENTAS] Categorías cargadas:', categories.value.length)
    }
  } catch (error) {
    console.error('Error cargando categorías:', error)
    mostrarNotificacion('Error al cargar categorías', 0)
  } finally {
    loadingData.value = false
  }
}

// Cargar todas las casas (independiente de categoría)
const loadCasas = async () => {
  try {
    const response = await fetch(`${ERP_API_URL}/ventas/casas`, {
      credentials: 'include'
    })
    const data = await response.json()

    if (data.success) {
      houses.value = data.data.casas
      console.log('📦 [VENTAS] Casas cargadas:', houses.value.length)
    }
  } catch (error) {
    console.error('Error cargando casas:', error)
    mostrarNotificacion('Error al cargar casas', 0)
  }
}

// Watch: cuando se selecciona una categoría, cargar productos
watch(() => form.category, async (newCategory) => {
  console.log('📦 [VENTAS] Categoría seleccionada:', newCategory)

  // Reset selección de producto
  form.product = ''
  products.value = []
  selectedProduct.value = null

  if (!newCategory) return

  loadingData.value = true
  try {
    const response = await fetch(`${ERP_API_URL}/ventas/productos-por-categoria/${newCategory}`, {
      credentials: 'include'
    })
    const data = await response.json()

    if (data.success) {
      products.value = data.data.productos
      console.log('📦 [VENTAS] Productos cargados:', products.value.length)
    } else {
      mostrarNotificacion(data.message || 'Error al cargar productos', 0)
    }
  } catch (error) {
    console.error('Error cargando productos:', error)
    mostrarNotificacion('Error al cargar productos', 0)
  } finally {
    loadingData.value = false
  }
})

// Watch: cuando se selecciona un producto, guardarlo
watch(() => form.product, (newProductId) => {
  console.log('📦 [VENTAS] Producto seleccionado:', newProductId)

  selectedProduct.value = products.value.find(p => p.id == newProductId) || null

  // El precio viene directamente del producto
  if (selectedProduct.value) {
    console.log('📦 [VENTAS] Producto con precio:', selectedProduct.value.price)
  }
})

// Watch: cuando se selecciona una casa, cargar fragancias
watch(() => form.house, async (newHouse) => {
  console.log('📦 [VENTAS] Casa seleccionada:', newHouse)

  // Reset selección de fragancia y género
  form.fragrance = ''
  form.gender_filter = ''
  fragrances.value = []
  selectedFragrance.value = null
  fragranceSearch.value = ''

  if (!newHouse) {
    console.log('📦 [VENTAS] No hay casa seleccionada, omitiendo carga de fragancias')
    return
  }

  loadingData.value = true
  try {
    const url = `${ERP_API_URL}/ventas/fragancias/${newHouse}`
    console.log('📦 [VENTAS] Llamando a:', url)

    const response = await fetch(url, {
      credentials: 'include'
    })

    console.log('📦 [VENTAS] Response status:', response.status)
    const data = await response.json()
    console.log('📦 [VENTAS] Response data:', data)

    if (data.success) {
      fragrances.value = data.data.fragancias
      console.log('📦 [VENTAS] Fragancias cargadas:', fragrances.value.length)
      console.log('📦 [VENTAS] Fragancias:', fragrances.value)
    } else {
      console.log('📦 [VENTAS] Error en respuesta:', data.message)
      mostrarNotificacion(data.message || 'Error al cargar fragancias', 0)
    }
  } catch (error) {
    console.error('❌ [VENTAS] Error cargando fragancias:', error)
    mostrarNotificacion('Error al cargar fragancias', 0)
  } finally {
    loadingData.value = false
    console.log('📦 [VENTAS] loadingData establecido a false')
  }
})

// Watch: cuando se selecciona una fragancia, guardarla
watch(() => form.fragrance, (newFragranceId) => {
  console.log('📦 [VENTAS] Fragancia seleccionada:', newFragranceId)

  selectedFragrance.value = fragrances.value.find(f => f.id == newFragranceId) || null

  if (selectedFragrance.value) {
    console.log('📦 [VENTAS] Fragancia:', selectedFragrance.value.name)
  }
})

// Watch: cuando cambia el filtro de género, resetear fragancia seleccionada
watch(() => form.gender_filter, () => {
  form.fragrance = ''
  fragranceSearch.value = ''
  selectedFragrance.value = null
})

// Computeds
const availableStock = computed(() => {
  // El stock viene del producto, no de variante
  return selectedProduct.value?.stock || 999 // Stock infinito por defecto
})

const basePrice = computed(() => {
  // El precio viene del producto
  return selectedProduct.value?.price || 0
})

const discountAmount = computed(() => {
  const discount = parseFloat(form.discount || 0)
  return basePrice.value * (discount / 100)
})

const finalPrice = computed(() => {
  return basePrice.value - discountAmount.value
})

// Calcular descuento desde precio final ingresado
const calcularDescuentoDesdePrecioFinal = (precioFinal) => {
  if (!precioFinal || precioFinal === '' || basePrice.value <= 0) {
    return
  }

  const precioFinalNum = parseFloat(precioFinal)

  if (isNaN(precioFinalNum) || precioFinalNum < 0) {
    return
  }

  // Si el precio final es mayor o igual al precio base, descuento es 0
  if (precioFinalNum >= basePrice.value) {
    form.discount = 0
    return
  }

  // Calcular el porcentaje de descuento: ((precioBase - precioFinal) / precioBase) * 100
  const descuento = ((basePrice.value - precioFinalNum) / basePrice.value) * 100

  // Redondear a 2 decimales
  form.discount = Math.round(descuento * 100) / 100
}

// Actualizar campo de precio final cuando cambia el descuento
const actualizarPrecioFinalInput = () => {
  if (basePrice.value > 0) {
    form.final_price_input = finalPrice.value
  }
}

// Fragancias filtradas por género
const filteredFragrances = computed(() => {
  if (!form.gender_filter || form.gender_filter === '') {
    return fragrances.value
  }
  return fragrances.value.filter(f => f.gender === form.gender_filter)
})

// Casas filtradas por búsqueda
const filteredHouses = computed(() => {
  if (!houseSearch.value || houseSearch.value.trim() === '') {
    return houses.value
  }
  const search = houseSearch.value.toLowerCase().trim()
  return houses.value.filter(h => h.name.toLowerCase().includes(search))
})

// Fragancias filtradas por búsqueda (además del filtro de género)
const searchFilteredFragrances = computed(() => {
  let result = filteredFragrances.value
  if (fragranceSearch.value && fragranceSearch.value.trim() !== '') {
    const search = fragranceSearch.value.toLowerCase().trim()
    result = result.filter(f => f.name.toLowerCase().includes(search))
  }
  return result
})

const subtotal = computed(() => {
  return cartItems.value.reduce((sum, item) => sum + item.total_price, 0)
})

const totalItems = computed(() => {
  return cartItems.value.reduce((sum, item) => sum + item.quantity, 0)
})

// Protección contra doble click
const addingToCart = ref(false)

// Agregar al carrito
const addToCart = async () => {
  // Prevenir doble click
  if (addingToCart.value) {
    return
  }

  // Validaciones
  if (!selectedProduct.value) {
    mostrarNotificacion('Selecciona un producto', 0)
    return
  }

  if (!selectedFragrance.value) {
    mostrarNotificacion('Selecciona una fragancia', 0)
    return
  }

  if (form.quantity < 1) {
    mostrarNotificacion('La cantidad debe ser al menos 1', 0)
    return
  }

  addingToCart.value = true

  try {
    // Obtener información completa
    const category = categories.value.find(c => c.id == form.category)
    const house = houses.value.find(h => h.id == form.house)

    // Verificar si ya existe un item con la misma combinación (product_id + fragrance_id)
    // Esto asegura que items con mismo nombre pero diferente género sean tratados como diferentes
    const existingIndex = cartItems.value.findIndex(item =>
      item.product_id === selectedProduct.value.id &&
      item.fragrance_id === selectedFragrance.value.id &&
      item.discount_percentage === parseFloat(form.discount || 0)
    )

    if (existingIndex !== -1) {
      // Si ya existe, incrementar la cantidad
      const existingItem = cartItems.value[existingIndex]
      existingItem.quantity += form.quantity
      existingItem.total_price = existingItem.unit_price * existingItem.quantity
      mostrarNotificacion(`Cantidad actualizada: ${existingItem.fragrance_name} (${existingItem.gender}) x${existingItem.quantity}`, 1)
    } else {
      // Crear item del carrito (sin variant_id, ya que no usamos product_variants)
      const item = {
        product_id: selectedProduct.value.id,
        fragrance_id: selectedFragrance.value.id,
        category_id: category.id,
        category_name: category.name,
        product_name: selectedProduct.value.name,
        volume: `${selectedProduct.value.volume} ${category.TypeVolume?.abbreviation || ''}`,
        house_id: house.id,
        house_name: house.name,
        fragrance_name: selectedFragrance.value.name,
        gender: selectedFragrance.value.gender,
        discount_percentage: parseFloat(form.discount || 0),
        quantity: form.quantity,
        unit_price: finalPrice.value,
        total_price: finalPrice.value * form.quantity
      }

      cartItems.value.push(item)
      mostrarNotificacion(`Agregado: ${item.fragrance_name} (${item.gender})`, 1)
    }

    // Resetear solo fragancia para poder agregar otro del mismo tipo
    form.fragrance = ''
    fragranceSearch.value = ''
    form.discount = 0
    form.final_price_input = ''
    form.quantity = 1
    selectedFragrance.value = null
  } finally {
    // Pequeño delay antes de permitir otro click
    setTimeout(() => {
      addingToCart.value = false
    }, 300)
  }
}

// Quitar del carrito
const removeFromCart = (index) => {
  cartItems.value.splice(index, 1)
  mostrarNotificacion('Producto eliminado de la bolsa', 1)
}

// Limpiar carrito
const clearCart = () => {
  if (confirm('¿Estás seguro de limpiar toda la bolsa?')) {
    cartItems.value = []
    mostrarNotificacion('Bolsa limpiada', 1)
  }
}

// Crear venta
const createSale = async () => {
  if (cartItems.value.length === 0) {
    mostrarNotificacion('Agrega productos a la bolsa', 0)
    return
  }

  if (!form.customer_name) {
    mostrarNotificacion('El nombre del cliente es obligatorio', 0)
    return
  }

  if (!form.customer_phone) {
    mostrarNotificacion('El teléfono del cliente es obligatorio', 0)
    return
  }

  if (!form.customer_address) {
    mostrarNotificacion('La dirección del cliente es obligatoria', 0)
    return
  }

  if (!form.payment_method) {
    mostrarNotificacion('Selecciona un método de pago', 0)
    return
  }

  if (!form.payment_responsible) {
    mostrarNotificacion('Selecciona el responsable de pago', 0)
    return
  }

  loading.value = true
  try {
    const response = await fetch(`${ERP_API_URL}/ventas/crear`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({
        items: cartItems.value.map(item => ({
          product_id: item.product_id,
          fragrance_id: item.fragrance_id,
          quantity: item.quantity,
          discount_percentage: item.discount_percentage
        })),
        customer_email: form.customer_email,
        customer_name: form.customer_name,
        customer_phone: form.customer_phone,
        customer_address: form.customer_address,
        payment_method: form.payment_method,
        payment_responsible: form.payment_responsible || null,
        notes: form.notes
      })
    })

    const data = await response.json()

    if (data.success) {
      mostrarNotificacion(`✓ Venta creada: ${data.data.order.order_number}`, 1)

      // Reset formulario
      cartItems.value = []
      form.category = ''
      form.product = ''
      form.house = ''
      form.gender_filter = ''
      form.fragrance = ''
      form.discount = 0
      form.final_price_input = ''
      form.quantity = 1
      form.customer_email = ''
      form.customer_name = ''
      form.customer_phone = ''
      form.customer_address = ''
      form.payment_method = ''
      form.payment_responsible = ''
      form.notes = ''

      // Reset campos de búsqueda
      houseSearch.value = ''
      fragranceSearch.value = ''

      selectedProduct.value = null
      selectedFragrance.value = null
    } else {
      mostrarNotificacion(data.message || 'Error al crear venta', 0)
    }
  } catch (error) {
    console.error('Error creando venta:', error)
    mostrarNotificacion('Error al crear venta', 0)
  } finally {
    loading.value = false
  }
}

// Buscar nombres de clientes para autocompletado
let nombreSearchTimeout = null
const buscarNombresClientes = async (query) => {
  // Cancelar búsqueda anterior
  if (nombreSearchTimeout) {
    clearTimeout(nombreSearchTimeout)
  }

  if (!query || query.length < 2) {
    nombreSugerencias.value = []
    showNombreSugerencias.value = false
    return
  }

  // Debounce de 300ms
  nombreSearchTimeout = setTimeout(async () => {
    loadingNombres.value = true
    try {
      const response = await fetch(`${ERP_API_URL}/ventas/nombres-clientes?q=${encodeURIComponent(query)}`, {
        credentials: 'include'
      })
      const data = await response.json()

      if (data.success) {
        nombreSugerencias.value = data.data.nombres
        showNombreSugerencias.value = nombreSugerencias.value.length > 0
      }
    } catch (error) {
      console.error('Error buscando nombres:', error)
    } finally {
      loadingNombres.value = false
    }
  }, 300)
}

// Seleccionar nombre de la lista
const seleccionarNombre = (nombre) => {
  form.customer_name = nombre
  showNombreSugerencias.value = false
  nombreSugerencias.value = []
}

// Ocultar sugerencias al hacer click fuera
const ocultarSugerencias = () => {
  // Pequeño delay para permitir el click en la sugerencia
  setTimeout(() => {
    showNombreSugerencias.value = false
  }, 200)
}

// Seleccionar casa desde dropdown
const selectHouse = (house) => {
  form.house = house.id
  houseSearch.value = house.name
  showHouseDropdown.value = false
}

// Seleccionar fragancia desde dropdown
const selectFragrance = (fragrance) => {
  form.fragrance = fragrance.id
  fragranceSearch.value = `${fragrance.name} (${fragrance.gender})`
  showFragranceDropdown.value = false
}

// Limpiar selección de casa
const clearHouseSelection = () => {
  form.house = ''
  houseSearch.value = ''
  showHouseDropdown.value = false
}

// Limpiar selección de fragancia
const clearFragranceSelection = () => {
  form.fragrance = ''
  fragranceSearch.value = ''
  showFragranceDropdown.value = false
}

// Ocultar dropdown de casa
const hideHouseDropdown = () => {
  setTimeout(() => {
    showHouseDropdown.value = false
    // Si no hay selección válida, limpiar el input
    if (!form.house) {
      houseSearch.value = ''
    }
  }, 200)
}

// Ocultar dropdown de fragancia
const hideFragranceDropdown = () => {
  setTimeout(() => {
    showFragranceDropdown.value = false
    // Si no hay selección válida, limpiar el input
    if (!form.fragrance) {
      fragranceSearch.value = ''
    }
  }, 200)
}
</script>

<template>
  <div class="ventas-manual-container">
    <div class="ventas-header">
      <h1>Crear Venta Manual</h1>
      <p class="subtitle">Selecciona un producto y una fragancia para crear la venta</p>
    </div>

    <div class="ventas-content">
      <!-- Panel de selección -->
      <div class="selection-panel">
        <div class="selection-section">
          <h2>1. Seleccionar Producto</h2>
          <div class="form-group">
            <label>Categoría</label>
            <select v-model="form.category" :disabled="loadingData">
              <option value="">-- Selecciona una categoría --</option>
              <option v-for="cat in categories" :key="cat.id" :value="cat.id">
                {{ cat.name }}
              </option>
            </select>
          </div>

          <div class="form-group" v-if="products.length > 0">
            <label>Producto</label>
            <select v-model="form.product" :disabled="loadingData">
              <option value="">-- Selecciona un producto --</option>
              <option v-for="product in products" :key="product.id" :value="product.id">
                {{ product.name }} - {{ product.volume }} {{ product.Category?.TypeVolume?.abbreviation }}
                ({{ product.gender }})
              </option>
            </select>
          </div>
        </div>

        <div class="selection-section">
          <h2>2. Seleccionar Fragancia</h2>
          <div class="form-group searchable-select">
            <label>Casa/Marca</label>
            <div class="searchable-input-wrapper">
              <input
                type="text"
                v-model="houseSearch"
                @focus="showHouseDropdown = true"
                @blur="hideHouseDropdown"
                @input="form.house = ''; showHouseDropdown = true"
                :disabled="loadingData"
                placeholder="Escribe para buscar una casa..."
                autocomplete="off"
              >
              <button
                v-if="form.house"
                type="button"
                class="clear-selection"
                @mousedown.prevent="clearHouseSelection"
              >×</button>
            </div>
            <div v-if="showHouseDropdown && filteredHouses.length > 0" class="searchable-dropdown">
              <div
                v-for="house in filteredHouses"
                :key="house.id"
                class="dropdown-item"
                :class="{ selected: form.house === house.id }"
                @mousedown.prevent="selectHouse(house)"
              >
                {{ house.name }}
              </div>
            </div>
            <div v-if="showHouseDropdown && houseSearch && filteredHouses.length === 0" class="searchable-dropdown">
              <div class="dropdown-empty">No se encontraron casas</div>
            </div>
          </div>

          <div class="form-group" v-if="form.house">
            <label>Género</label>
            <select v-model="form.gender_filter">
              <option value="">Todos los géneros</option>
              <option value="masculino">Masculino</option>
              <option value="femenino">Femenino</option>
              <option value="unisex">Unisex</option>
              <option value="todos">Todos (cualquier fragancia)</option>
            </select>
          </div>

          <div class="form-group searchable-select" v-if="form.house">
            <label>Referencia/Fragancia</label>
            <div class="searchable-input-wrapper">
              <input
                type="text"
                v-model="fragranceSearch"
                @focus="showFragranceDropdown = true"
                @blur="hideFragranceDropdown"
                @input="form.fragrance = ''; showFragranceDropdown = true"
                :disabled="loadingData || filteredFragrances.length === 0"
                :placeholder="loadingData ? 'Cargando fragancias...' :
                   filteredFragrances.length === 0 ? 'No hay fragancias disponibles' :
                   'Escribe para buscar una fragancia...'"
                autocomplete="off"
              >
              <button
                v-if="form.fragrance"
                type="button"
                class="clear-selection"
                @mousedown.prevent="clearFragranceSelection"
              >×</button>
            </div>
            <div v-if="showFragranceDropdown && searchFilteredFragrances.length > 0" class="searchable-dropdown">
              <div
                v-for="frag in searchFilteredFragrances"
                :key="frag.id"
                class="dropdown-item"
                :class="{ selected: form.fragrance === frag.id }"
                @mousedown.prevent="selectFragrance(frag)"
              >
                {{ frag.name }} <span class="gender-tag">({{ frag.gender }})</span>
              </div>
            </div>
            <div v-if="showFragranceDropdown && fragranceSearch && searchFilteredFragrances.length === 0" class="searchable-dropdown">
              <div class="dropdown-empty">No se encontraron fragancias</div>
            </div>
          </div>
        </div>

        <!-- Información del producto y fragancia -->
        <div v-if="selectedProduct && selectedFragrance" class="variant-info">
          <h3>✓ Combinación Seleccionada</h3>
          <div class="info-grid">
            <div class="info-item">
              <span class="label">Producto:</span>
              <span class="value">
                {{ selectedProduct?.name }} {{ selectedProduct?.volume }} {{
                  categories.find(c => c.id == form.category)?.TypeVolume?.abbreviation || ''
                }}
              </span>
            </div>
            <div class="info-item">
              <span class="label">Fragancia:</span>
              <span class="value">{{ selectedFragrance?.name }}</span>
            </div>
            <div class="info-item">
              <span class="label">Precio base:</span>
              <span class="value">${{ new Intl.NumberFormat('es-CO').format(basePrice) }}</span>
            </div>
            <div class="info-item">
              <span class="label">Stock disponible:</span>
              <span class="value">{{ availableStock === 999 ? 'Disponible' : availableStock + ' unidades' }}</span>
            </div>
          </div>

          <!-- Descuento y cantidad -->
          <div class="action-section">
            <div class="form-group">
              <label>Descuento (%)</label>
              <input
                type="number"
                v-model="form.discount"
                @input="actualizarPrecioFinalInput"
                min="0"
                max="100"
                step="0.1"
              >
            </div>

            <div class="form-group">
              <label>Precio Final ($)</label>
              <input
                type="number"
                v-model="form.final_price_input"
                @input="calcularDescuentoDesdePrecioFinal(form.final_price_input)"
                min="0"
                :max="basePrice"
                step="100"
                placeholder="Ingresa precio final"
              >
            </div>

            <div class="form-group">
              <label>Cantidad</label>
              <input
                type="number"
                v-model="form.quantity"
                min="1"
                :max="availableStock"
              >
            </div>

            <div class="price-summary">
              <div class="price-row" v-if="form.discount > 0">
                <span>Descuento:</span>
                <span>-${{ new Intl.NumberFormat('es-CO').format(discountAmount) }} ({{ form.discount }}%)</span>
              </div>
              <div class="price-row final">
                <span>Precio final:</span>
                <span>${{ new Intl.NumberFormat('es-CO').format(finalPrice) }}</span>
              </div>
              <div class="price-row total">
                <span>Total (x{{ form.quantity }}):</span>
                <span>${{ new Intl.NumberFormat('es-CO').format(finalPrice * form.quantity) }}</span>
              </div>
            </div>

            <button @click="addToCart" :disabled="addingToCart" class="btn-add-to-cart">
              {{ addingToCart ? 'Agregando...' : 'Agregar a la Bolsa' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Bolsa -->
      <div class="cart-panel">
        <div class="cart-header">
          <h2>Bolsa ({{ totalItems }} items)</h2>
          <button v-if="cartItems.length > 0" @click="clearCart" class="btn-clear">
            Limpiar
          </button>
        </div>

        <div v-if="cartItems.length === 0" class="cart-empty">
          <p>La bolsa está vacía</p>
        </div>

        <div v-else class="cart-items">
          <div v-for="(item, index) in cartItems" :key="index" class="cart-item">
            <div class="item-info">
              <h4>{{ item.house_name }} - {{ item.fragrance_name }}</h4>
              <p class="item-details">
                {{ item.product_name }} {{ item.volume }} | {{ item.category_name }}
              </p>
              <p class="item-price">
                {{ item.quantity }}x ${{ new Intl.NumberFormat('es-CO').format(item.unit_price) }}
                <span v-if="item.discount_percentage > 0" class="discount-badge">
                  -{{ Math.round(item.discount_percentage) }}%
                </span>
              </p>
            </div>
            <div class="item-actions">
              <span class="item-total">
                ${{ new Intl.NumberFormat('es-CO').format(item.total_price) }}
              </span>
              <button @click="removeFromCart(index)" class="btn-remove">×</button>
            </div>
          </div>

          <div class="cart-summary">
            <div class="summary-row">
              <span>Subtotal:</span>
              <span>${{ new Intl.NumberFormat('es-CO').format(subtotal) }}</span>
            </div>
          </div>

          <!-- Datos del cliente -->
          <div class="customer-section">
            <h3>Datos del Cliente</h3>
            <div class="form-group">
              <label>Email</label>
              <input type="email" v-model="form.customer_email" placeholder="cliente@ejemplo.com">
            </div>
            <div class="form-group nombre-autocomplete">
              <label>Nombre *</label>
              <input
                type="text"
                v-model="form.customer_name"
                @input="buscarNombresClientes(form.customer_name)"
                @focus="buscarNombresClientes(form.customer_name)"
                @blur="ocultarSugerencias"
                placeholder="Nombre del cliente"
                autocomplete="off"
                required
              >
              <div v-if="showNombreSugerencias" class="nombre-sugerencias-dropdown">
                <div v-if="loadingNombres" class="sugerencia-loading">
                  Buscando...
                </div>
                <div
                  v-else
                  v-for="nombre in nombreSugerencias"
                  :key="nombre"
                  class="sugerencia-item"
                  @mousedown.prevent="seleccionarNombre(nombre)"
                >
                  {{ nombre }}
                </div>
              </div>
            </div>
            <div class="form-group">
              <label>Teléfono *</label>
              <input type="tel" v-model="form.customer_phone" placeholder="300 123 4567" required>
            </div>
            <div class="form-group">
              <label>Dirección *</label>
              <input
                type="text"
                v-model="form.customer_address"
                placeholder="Dirección completa del cliente"
                required
              >
            </div>
            <div class="form-group">
              <label>Método de Pago *</label>
              <select v-model="form.payment_method" required>
                <option value="">-- Seleccione método de pago --</option>
                <option value="efectivo">Efectivo</option>
                <option value="transferencia">Transferencia</option>
                <option value="credito">Deuda/Crédito</option>
                <option value="pse">PSE</option>
                <option value="mercadopago">MercadoPago</option>
              </select>
            </div>
            <div class="form-group">
              <label>Responsable de Pago *</label>
              <select v-model="form.payment_responsible" required>
                <option value="">-- Selecciona responsable --</option>
                <option value="Esteban">Esteban</option>
                <option value="Susana">Susana</option>
                <option value="Javier">Javier</option>
              </select>
            </div>
            <div class="form-group">
              <label>Notas</label>
              <textarea v-model="form.notes" rows="3" placeholder="Notas adicionales..."></textarea>
            </div>
          </div>

          <button @click="createSale" :disabled="loading" class="btn-create-sale">
            {{ loading ? 'Creando...' : 'Crear Venta' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Variables del sistema de diseño minimalista */
:root {
  --color-dark: #2C2C2C;
  --color-medium: #6B6B6B;
  --color-light: #9A9A9A;
  --color-border: #E8E8E8;
  --color-bg: #FAFAFA;
  --color-white: #FFFFFF;
  --color-accent: #A58A79;
  --color-accent-hover: #8B7366;
  --color-success: #6B9B6B;
}

.ventas-manual-container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 2rem;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  animation: fadeInUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) forwards;
  margin-top: 7rem;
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

.ventas-header {
  margin-bottom: 2.5rem;
  border-bottom: 1px solid var(--color-border);
  padding-bottom: 1.5rem;
  animation: fadeInUp 0.5s cubic-bezier(0.4, 0, 0.2, 1) 0.1s forwards;
  opacity: 0;
}

.ventas-header h1 {
  font-size: 2rem;
  font-weight: 300;
  letter-spacing: 0.04em;
  margin: 0 0 0.75rem 0;
  color: var(--color-dark);
}

.subtitle {
  color: var(--color-medium);
  font-size: 0.875rem;
  font-weight: 400;
  letter-spacing: 0.02em;
  margin: 0;
}

.ventas-content {
  display: grid;
  grid-template-columns: 1fr 400px;
  gap: 2rem;
}

.selection-panel,
.cart-panel {
  background: var(--color-white);
  border: 1px solid var(--color-border);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  padding: 2rem;
  border-radius: 8px;
}

.selection-section {
  margin-bottom: 2rem;
  padding-bottom: 2rem;
  border-bottom: 1px solid var(--color-border);
}

.selection-section:last-child {
  border-bottom: none;
  margin-bottom: 0;
}

.selection-section h2 {
  font-size: 0.875rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin: 0 0 1.25rem 0;
  color: var(--color-dark);
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  font-size: 0.75rem;
  font-weight: 400;
  margin-bottom: 0.625rem;
  color: var(--color-medium);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.form-group select,
.form-group input,
.form-group textarea {
  width: 100%;
  padding: 0.625rem 1rem;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  font-size: 0.875rem;
  color: var(--color-dark);
  background: var(--color-white);
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.form-group select:focus,
.form-group input:focus,
.form-group textarea:focus {
  outline: none;
  border-color: var(--color-accent);
  box-shadow: 0 0 0 3px rgba(165, 138, 121, 0.1);
}

.form-group select:disabled {
  background: var(--color-bg);
  color: var(--color-light);
  cursor: not-allowed;
  border-color: var(--color-border);
}

.variant-loading {
  text-align: center;
  padding: 2rem;
  color: #666;
}

.variant-info {
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  padding: 1.5rem;
  margin-top: 1.5rem;
  border-radius: 8px;
}

.variant-info h3 {
  font-size: 0.8125rem;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin: 0 0 1.25rem 0;
  color: var(--color-success);
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.5rem;
  margin-bottom: 1.5rem;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.info-item .label {
  font-size: 0.6875rem;
  color: var(--color-medium);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  font-weight: 400;
}

.info-item .value {
  font-size: 0.9375rem;
  color: var(--color-dark);
  font-weight: 400;
  letter-spacing: 0.01em;
}

.action-section {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
}

.price-summary {
  grid-column: 1 / -1;
  padding: 1.5rem;
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: 6px;
}

.price-row {
  display: flex;
  justify-content: space-between;
  padding: 0.625rem 0;
  font-size: 0.875rem;
  color: var(--color-medium);
}

.price-row.final {
  font-weight: 400;
  color: var(--color-dark);
  font-size: 0.9375rem;
}

.price-row.total {
  border-top: 1px solid var(--color-border);
  margin-top: 0.75rem;
  padding-top: 1rem;
  font-size: 1.125rem;
  font-weight: 300;
  letter-spacing: 0.02em;
  color: var(--color-dark);
}

.btn-add-to-cart {
  grid-column: 1 / -1;
  padding: 0.875rem 1.5rem;
  background: var(--color-dark);
  color: var(--color-white);
  border: none;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 400;
  cursor: pointer;
  transition: opacity 0.2s ease;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.btn-add-to-cart:hover {
  opacity: 0.9;
}

.btn-add-to-cart:disabled {
  background: var(--color-border);
  color: var(--color-light);
  cursor: not-allowed;
  opacity: 1;
}

.cart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #e0e0e0;
}

.cart-header h2 {
  font-size: 1.1rem;
  font-weight: 400;
  margin: 0;
}

.btn-clear {
  padding: 0.5rem 1rem;
  background: transparent;
  border: 1px solid #ddd;
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-clear:hover {
  background: #f5f5f5;
  border-color: #999;
}

.cart-empty {
  text-align: center;
  padding: 3rem;
  color: #999;
}

.cart-items {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.cart-item {
  display: flex;
  justify-content: space-between;
  padding: 1rem;
  background: #f9f9f9;
  border: 1px solid #e0e0e0;
}

.item-info h4 {
  font-size: 0.95rem;
  font-weight: 500;
  margin: 0 0 0.5rem 0;
  color: #1a1a1a;
}

.item-details {
  font-size: 0.85rem;
  color: #666;
  margin: 0 0 0.5rem 0;
}

.item-price {
  font-size: 0.9rem;
  color: #333;
  margin: 0;
}

.discount-badge {
  display: inline-block;
  padding: 0.1rem 0.4rem;
  background: #2c5f2d;
  color: white;
  font-size: 0.75rem;
  border-radius: 2px;
  margin-left: 0.5rem;
}

.item-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.5rem;
}

.item-total {
  font-size: 1rem;
  font-weight: 600;
  color: #1a1a1a;
}

.btn-remove {
  width: 24px;
  height: 24px;
  background: transparent;
  border: 1px solid #ddd;
  font-size: 1.2rem;
  line-height: 1;
  cursor: pointer;
  transition: all 0.2s;
  color: #999;
}

.btn-remove:hover {
  background: #ff4444;
  border-color: #ff4444;
  color: white;
}

.cart-summary {
  padding: 1rem;
  background: #f9f9f9;
  border: 1px solid #e0e0e0;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  font-size: 1.1rem;
  font-weight: 600;
  color: #1a1a1a;
}

.customer-section {
  padding: 1.5rem;
  background: #f9f9f9;
  border: 1px solid #e0e0e0;
}

.customer-section h3 {
  font-size: 1rem;
  font-weight: 500;
  margin: 0 0 1rem 0;
  color: #333;
}

/* Autocomplete de nombres */
.nombre-autocomplete {
  position: relative;
}

.nombre-sugerencias-dropdown {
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
  z-index: 1000;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.sugerencia-item {
  padding: 0.75rem 1rem;
  cursor: pointer;
  font-size: 0.875rem;
  color: var(--color-dark);
  transition: background 0.15s ease;
  border-bottom: 1px solid var(--color-border);
}

.sugerencia-item:last-child {
  border-bottom: none;
}

.sugerencia-item:hover {
  background: var(--color-bg);
  color: var(--color-accent);
}

.sugerencia-loading {
  padding: 0.75rem 1rem;
  text-align: center;
  color: var(--color-light);
  font-size: 0.875rem;
  font-style: italic;
}

/* Searchable Select Styles */
.searchable-select {
  position: relative;
}

.searchable-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.searchable-input-wrapper input {
  width: 100%;
  padding-right: 2.5rem;
}

.clear-selection {
  position: absolute;
  right: 0.5rem;
  width: 24px;
  height: 24px;
  background: var(--color-border);
  border: none;
  border-radius: 50%;
  font-size: 1rem;
  line-height: 1;
  cursor: pointer;
  color: var(--color-medium);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.clear-selection:hover {
  background: var(--color-accent);
  color: var(--color-white);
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
  max-height: 250px;
  overflow-y: auto;
  z-index: 1000;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.dropdown-item {
  padding: 0.75rem 1rem;
  cursor: pointer;
  font-size: 0.875rem;
  color: var(--color-dark);
  transition: background 0.15s ease;
  border-bottom: 1px solid var(--color-border);
}

.dropdown-item:last-child {
  border-bottom: none;
}

.dropdown-item:hover {
  background: var(--color-bg);
}

.dropdown-item.selected {
  background: var(--color-accent);
  color: var(--color-white);
}

.dropdown-item.selected:hover {
  background: var(--color-accent-hover);
}

.dropdown-item .gender-tag {
  color: var(--color-light);
  font-size: 0.8125rem;
}

.dropdown-item.selected .gender-tag {
  color: rgba(255, 255, 255, 0.8);
}

.dropdown-empty {
  padding: 1rem;
  text-align: center;
  color: var(--color-light);
  font-size: 0.875rem;
  font-style: italic;
}

.btn-create-sale {
  width: 100%;
  padding: 1.25rem;
  background: #2c5f2d;
  color: white;
  border: none;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.btn-create-sale:hover:not(:disabled) {
  background: #234d24;
}

.btn-create-sale:disabled {
  background: #999;
  cursor: not-allowed;
}

@media (max-width: 1024px) {
  .ventas-content {
    grid-template-columns: 1fr;
  }

  .cart-panel {
    position: sticky;
    bottom: 0;
  }
}
</style>
