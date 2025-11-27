
<script setup>
    import {reactive,ref,onMounted, watch, computed, nextTick} from 'vue'
    import { RouterLink, RouterView, useRoute} from 'vue-router'
    import {scrollearConClick} from '/src/js/scrollWithClick'
    import { useApi } from '/src/js/composables/useFetch.js'
    import { checkOverflow } from '/src/js/overflow.js'

    // Props para recibir el ID del producto actual (cuando esté en ProductDetail)
    const props = defineProps({
        currentProductId: {
            type: [String, Number],
            default: null
        }
    })

    const route = useRoute()
    const titulo = route.name === 'FragranceDetail' || route.name === 'ProductDetail' ? 'TAMBIÉN TE PUEDE INTERESAR' : 'LO MÁS ELEGIDO'
    
    const products = ref([])
    const loading = ref(true)
    const error = ref(null)
    
    // Computed para determinar si se debe mostrar la sección
    const shouldShowSection = computed(() => {
        return !loading.value && !error.value && products.value.length > 0
    })

    const fetchProducts = async () => {
        try {
            // Usar endpoint de productos nuevos/destacados
            let apiUrl = '/api/products/nuevo'
            let excludeProductId = null

            // Si estamos en ProductDetail, excluir el producto actual
            if (route.name === 'ProductDetail' || route.name === 'FragranceDetail') {
                excludeProductId = props.currentProductId
                console.log('🔍 Frontend - Current product ID to exclude:', excludeProductId)
            }

            const params = new URLSearchParams()
            if (excludeProductId) {
                params.append('exclude', excludeProductId)
            }
            params.append('limit', '8')

            const finalUrl = params.toString() ? `${apiUrl}?${params}` : apiUrl
            console.log('🔍 Frontend - Final URL:', finalUrl)

            const { data, error: fetchError } = await useApi(finalUrl)
            if (fetchError.value) {
                error.value = fetchError.value
            } else if (data.value && data.value.success) {
                products.value = data.value.data.products || []
            }
        } catch (err) {
            error.value = err.message
        } finally {
            loading.value = false
        }
    }

    const formatPrice = (price) => {
        return new Intl.NumberFormat('es-CO', {
            style: 'currency',
            currency: 'COP',
            minimumFractionDigits: 0
        }).format(price)
    }

    const getDiscountedPrice = (product) => {
        // Para fragancias, usar min_price que ya viene calculado desde el backend
        if (product.discount_percentage > 0) {
            const price = product.min_price || product.price || 0
            const discountedPrice = price - (price * product.discount_percentage / 100)
            return discountedPrice
        }
        return product.min_price || product.price || 0
    }

    const getMainImage = (product) => {
        // Para productos, usar el campo main_image
        if (product.main_image) {
            return `/uploads/products/${product.main_image}`
        }
        return '/img/placeholder.jpg'
    }

    // Watcher para recargar productos cuando cambie el currentProductId
    watch(() => props.currentProductId, () => {
        if (route.name === 'FragranceDetail') {
            fetchProducts()
        }
    })

    onMounted(async () => {
        await fetchProducts()

        // Esperar a que Vue actualice el DOM después de cargar los productos
        await nextTick()

        let contenedorScrollNuevos = document.querySelector('.vitrinaSlideNuevos')
        let itemIntoScroll = document.querySelector('.cajaElemento')

        let scrollDerechaNuevo = document.querySelector('.scrollDerechaNuevo')
        let scrollIzquierdaNuevo = document.querySelector('.scrollIzquierdaNuevo')

        if (scrollDerechaNuevo && scrollIzquierdaNuevo) {
            scrollDerechaNuevo.addEventListener('click',() => {
                scrollearConClick(contenedorScrollNuevos,itemIntoScroll,0)
            })

            scrollIzquierdaNuevo.addEventListener('click',() => {
                scrollearConClick(contenedorScrollNuevos,itemIntoScroll,1)
            })
        }

        checkOverflow(contenedorScrollNuevos, scrollIzquierdaNuevo, scrollDerechaNuevo, products.value.length)
        window.addEventListener('resize', () => checkOverflow(contenedorScrollNuevos, scrollIzquierdaNuevo, scrollDerechaNuevo, products.value.length))
    })

    // Watch para actualizar overflow cuando cambie la cantidad de productos
    watch(() => products.value.length, async () => {
        await nextTick() // Esperar a que el DOM se actualice
        const contenedorScrollNuevos = document.querySelector('.vitrinaSlideNuevos')
        const scrollIzquierdaNuevo = document.querySelector('.scrollIzquierdaNuevo')
        const scrollDerechaNuevo = document.querySelector('.scrollDerechaNuevo')
        if (contenedorScrollNuevos) {
            checkOverflow(contenedorScrollNuevos, scrollIzquierdaNuevo, scrollDerechaNuevo, products.value.length)
        }
    })

    // Watch para recargar productos cuando cambia la ruta
    watch(() => route.params.id, async (newId, oldId) => {
        if (newId !== oldId && route.name === 'FragranceDetail') {
            loading.value = true
            await fetchProducts()
        }
    })
</script>

<template>
    <section v-if="shouldShowSection" class="seccionElementos">
        <h4>{{titulo}}</h4>
        <div class="sectionSlide">
            <div class="botonesSlide">
                <i class="fa-solid fa-chevron-left scrollIzquierdaNuevo"></i>
                <i class="fa-solid fa-chevron-right scrollDerechaNuevo"></i>
            </div>
            <div class="vitrinaSlide vitrinaSlideNuevos">
                <RouterLink
                    v-for="product in products"
                    :key="product.id"
                    :to="`/products/${product.id}`"
                    class="cajaElemento"
                >
                    <img :src="getMainImage(product)" :alt="product.name">
                    <div class="itemData">
                        <div class="nameItem">{{ product.name }}</div>
                        <div class="categoryItem" v-if="product.category">{{ product.category.name }} - {{ product.volume?.name }}</div>
                        <div class="priceItem">
                            <span v-if="product.discount_percentage > 0" class="original-price">{{ formatPrice(product.price) }}</span>
                            <span class="discounted-price">{{ formatPrice(product.final_price) }}</span>
                            <span v-if="product.discount_percentage > 0" class="discount-badge">-{{ Math.floor(product.discount_percentage) }}%</span>
                        </div>
                    </div>
                </RouterLink>
            </div>
        </div>
        
    </section>
    
</template>