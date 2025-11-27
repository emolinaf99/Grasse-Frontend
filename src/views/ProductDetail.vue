<script setup>
    import { ref, onMounted, computed, watch } from 'vue'
    import Nuevo from '../components/Nuevo.vue'
    import { useProducts } from '../js/composables/useProducts.js'
    import { useFavorites } from '../js/composables/useFavorites.js'
    import { useCart } from '../js/composables/useCart.js'
    import { useUserStore } from '../js/stores/userLogged.js'
    import mostrarNotificacion from '../js/mensajeNotificacionFront.js'

    /**
     * ProductDetail - Tienda de Perfumes
     *
     * Flujo del usuario:
     * 1. Ve el producto base (Perfume 100ml Masculino)
     * 2. Selecciona Casa (Dior, Chanel) en un dropdown
     * 3. Selecciona Referencia (Sauvage, Good Girl) filtrada por Casa
     * 4. Agrega al carrito o favoritos
     *
     * - Precio FIJO por producto (no cambia con la referencia)
     * - Stock INFINITO (todo es bajo pedido)
     */

    const props = defineProps({
        id: String
    })

    // Composables
    const {
        loading,
        error,
        getProductById,
        getHouses,
        getFragrancesByHouse,
        getProductImage,
        formatPrice
    } = useProducts();

    const {
        loading: favLoading,
        isFavorite,
        toggleFavorite
    } = useFavorites();

    const {
        loading: cartLoading,
        addToCart,
        updateCartItem,
        removeFromCart,
        loadCart,
        isInCart,
        getQuantityInCart,
        getCartItemId
    } = useCart();

    const userStore = useUserStore();

    // Estado reactivo
    const product = ref(null);
    const houses = ref([]);
    const fragrances = ref([]);
    const selectedHouse = ref(null);
    const selectedFragrance = ref(null);
    const quantity = ref(1);
    const isFavoriteState = ref(false);

    // Computed properties
    const productImage = computed(() => {
        return product.value ? getProductImage(product.value) : '/placeholder-product.png';
    });

    const hasDiscount = computed(() => {
        return product.value && parseFloat(product.value.discount_percentage) > 0;
    });

    const finalPrice = computed(() => {
        if (!product.value) return 0;
        if (hasDiscount.value) {
            return product.value.final_price ||
                (parseFloat(product.value.price) * (1 - parseFloat(product.value.discount_percentage) / 100));
        }
        return parseFloat(product.value.price);
    });

    // Verificar si la selección actual está en el carrito
    const isCurrentSelectionInCart = computed(() => {
        if (!product.value || !selectedFragrance.value) return false;
        return !!isInCart(product.value.id, selectedFragrance.value.id);
    });

    // Obtener cantidad actual en el carrito
    const currentQuantityInCart = computed(() => {
        if (!product.value || !selectedFragrance.value) return 0;
        return getQuantityInCart(product.value.id, selectedFragrance.value.id);
    });

    // Obtener ID del item en el carrito
    const currentCartItemId = computed(() => {
        if (!product.value || !selectedFragrance.value) return null;
        return getCartItemId(product.value.id, selectedFragrance.value.id);
    });

    // Métodos
    const loadProduct = async () => {
        if (!props.id) {
            console.error('No product ID provided');
            return;
        }

        try {
            const productData = await getProductById(props.id);

            if (productData) {
                product.value = productData;
                console.log('Product loaded:', productData);

                // Cargar casas disponibles
                await loadHouses();
            } else {
                console.error('Product not found');
            }
        } catch (err) {
            console.error('Error loading product:', err);
        }
    };

    const loadHouses = async () => {
        try {
            const housesData = await getHouses();
            houses.value = housesData || [];
            console.log('Houses loaded:', houses.value.length);
        } catch (err) {
            console.error('Error loading houses:', err);
        }
    };

    const handleHouseChange = async () => {
        // Reset fragrance selection when house changes
        selectedFragrance.value = null;
        fragrances.value = [];

        if (selectedHouse.value) {
            try {
                // Filtrar fragancias por el género del producto
                const gender = product.value?.gender || null;
                const fragrancesData = await getFragrancesByHouse(selectedHouse.value.id, gender);
                fragrances.value = fragrancesData || [];
                console.log('Fragrances loaded for house:', fragrances.value.length);
            } catch (err) {
                console.error('Error loading fragrances:', err);
            }
        }
    };

    const checkFavoriteStatus = async () => {
        if (!product.value || !selectedFragrance.value) {
            isFavoriteState.value = false;
            return;
        }

        try {
            isFavoriteState.value = await isFavorite(product.value.id, selectedFragrance.value.id);
        } catch (err) {
            console.error('Error checking favorite status:', err);
            isFavoriteState.value = false;
        }
    };

    const handleFavoriteToggle = async () => {
        if (!product.value) return;

        // Verificar que se haya seleccionado una referencia
        if (!selectedFragrance.value) {
            mostrarNotificacion('Por favor selecciona una referencia', 0);
            return;
        }

        try {
            const success = await toggleFavorite(
                product.value.id,
                selectedFragrance.value.id,
                {
                    product_name: product.value.name,
                    fragrance_name: selectedFragrance.value.name,
                    house_name: selectedHouse.value?.name,
                    price: product.value.price,
                    final_price: finalPrice.value,
                    image: product.value.main_image
                }
            );

            if (success) {
                isFavoriteState.value = !isFavoriteState.value;
                mostrarNotificacion(
                    isFavoriteState.value ? 'Agregado a favoritos' : 'Eliminado de favoritos',
                    1
                );
            }
        } catch (err) {
            console.error('Error toggling favorite:', err);
            mostrarNotificacion('Error al actualizar favoritos', 0);
        }
    };

    const changeQuantity = (delta) => {
        const newQuantity = quantity.value + delta;
        if (newQuantity >= 1) {
            quantity.value = newQuantity;
        }
    };

    const handleAddToCart = async () => {
        // Verificar que se haya seleccionado casa y referencia
        if (!selectedHouse.value) {
            mostrarNotificacion('Por favor selecciona una casa', 0);
            return;
        }

        if (!selectedFragrance.value) {
            mostrarNotificacion('Por favor selecciona una referencia', 0);
            return;
        }

        try {
            const result = await addToCart({
                product_id: parseInt(product.value.id),
                fragrance_id: selectedFragrance.value.id,
                quantity: quantity.value,
                // Datos adicionales para localStorage (invitados)
                product: {
                    id: product.value.id,
                    name: product.value.name,
                    main_image: product.value.main_image,
                    gender: product.value.gender,
                    category: product.value.category,
                    volume: product.value.volume
                },
                fragrance: {
                    id: selectedFragrance.value.id,
                    name: selectedFragrance.value.name,
                    house: selectedHouse.value
                },
                price: product.value.price,
                final_price: finalPrice.value
            });

            if (result.success) {
                mostrarNotificacion(result.message, 1);
                quantity.value = 1;
            } else {
                mostrarNotificacion(result.message, 0);
            }
        } catch (error) {
            console.error('Error adding to cart:', error);
            mostrarNotificacion('Error al agregar producto al carrito', 0);
        }
    };

    const changeCartQuantity = async (delta) => {
        if (!currentCartItemId.value) return;

        const newQuantity = currentQuantityInCart.value + delta;

        if (newQuantity <= 0) {
            try {
                const result = await removeFromCart(currentCartItemId.value);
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

        try {
            const result = await updateCartItem(currentCartItemId.value, newQuantity);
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

    // Watchers
    watch(selectedHouse, () => {
        handleHouseChange();
    });

    watch(selectedFragrance, () => {
        checkFavoriteStatus();
    });

    onMounted(async () => {
        await userStore.loadUserFromStorage();

        if (userStore.isLoggedIn) {
            await loadCart();
        }

        await loadProduct();
    });
</script>

<template>
    <section class="sectionDetailProduct">
        <!-- Loading State -->
        <div v-if="loading" style="text-align: center; padding: 2rem;">
            <p>Cargando producto...</p>
        </div>

        <!-- Error State -->
        <div v-else-if="error" style="text-align: center; padding: 2rem; color: red;">
            <p>Error: {{ error }}</p>
        </div>

        <!-- Product Content -->
        <div v-else-if="product && product.name" class="contenedorDetalleProducto">

            <!-- Imagen del Producto -->
            <div class="contenedorImagenesWrapper">
                <div class="contenedorImagenesDetalle">
                    <div class="vitrinaSlide">
                        <img :src="productImage" :alt="product.name || 'Producto'" />
                    </div>
                </div>
            </div>

            <!-- Información del Producto -->
            <div class="contenedorInfoDetalleProd">
                <h3>{{ product.name ? product.name.toUpperCase() : 'Cargando...' }}</h3>

                <!-- Género del producto -->
                <div class="precioDetalleProd" v-if="product.gender">
                    <p class="preDetText">Para</p>
                    <p class="preDet" style="text-transform: capitalize;">{{ product.gender }}</p>
                </div>

                <!-- Precio -->
                <div class="precioDetalleProd">
                    <p class="preDetText">Precio</p>
                    <p class="preDet">
                        <template v-if="hasDiscount">
                            <span style="text-decoration: line-through; color: #999; font-size: 0.9rem;">
                                ${{ formatPrice(product.price) }}
                            </span>
                            <span>
                                ${{ formatPrice(finalPrice) }}
                            </span>
                            <span style="color: #28a745; font-size: 0.8rem; margin-left: 0.5rem;">
                                (-{{ Math.floor(parseFloat(product.discount_percentage)) }}%)
                            </span>
                        </template>
                        <template v-else-if="product.price && parseFloat(product.price) > 0">
                            <span>${{ formatPrice(product.price) }}</span>
                        </template>
                        <span v-else>Precio no disponible</span>
                    </p>
                </div>

                <!-- Selector de Casa -->
                <div class="precioDetalleProd">
                    <p class="preDetText">Selecciona Casa/Marca</p>
                    <div class="contColorDet">
                        <select
                            v-model="selectedHouse"
                            class="selectPerfume"
                            :disabled="loading"
                        >
                            <option :value="null" disabled>-- Selecciona una casa/marca --</option>
                            <option
                                v-for="house in houses"
                                :key="house.id"
                                :value="house"
                            >
                                {{ house.name }}
                            </option>
                        </select>
                    </div>
                </div>

                <!-- Selector de Referencia (filtrado por Casa) -->
                <div class="precioDetalleProd" v-if="selectedHouse">
                    <p class="preDetText">Selecciona Referencia</p>
                    <div class="contColorDet">
                        <select
                            v-model="selectedFragrance"
                            class="selectPerfume"
                            :disabled="loading || fragrances.length === 0"
                        >
                            <option :value="null" disabled>
                                {{ fragrances.length === 0 ? 'No hay referencias disponibles' : '-- Selecciona una referencia --' }}
                            </option>
                            <option
                                v-for="fragrance in fragrances"
                                :key="fragrance.id"
                                :value="fragrance"
                            >
                                {{ fragrance.name }}
                            </option>
                        </select>
                    </div>
                </div>

                <!-- Cantidad y Agregar al Carrito -->
                <div class="precioDetalleProd" v-if="selectedFragrance">
                    <!-- Cuando el producto NO está en el carrito -->
                    <div v-if="!isCurrentSelectionInCart" class="contColorDet">
                        <div class="flechasCantidad">
                            <i class="fa-solid fa-chevron-up" @click="changeQuantity(1)" style="cursor: pointer;"></i>
                            <i class="fa-solid fa-chevron-down" @click="changeQuantity(-1)" style="cursor: pointer;"></i>
                        </div>
                        <div class="cuadroColor cuadroCantidad">{{ quantity }}</div>
                        <button
                            class="btnAddToCartDetail"
                            :disabled="cartLoading"
                            :style="{ opacity: cartLoading ? 0.5 : 1 }"
                            @click="handleAddToCart"
                        >
                            <span v-if="cartLoading">
                                <i class="fas fa-spinner fa-spin"></i> AGREGANDO...
                            </span>
                            <span v-else>
                                AGREGAR A LA BOLSA
                            </span>
                        </button>
                    </div>

                    <!-- Cuando el producto YA está en el carrito -->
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
                                            opacity: cartLoading ? 0.5 : 1
                                        }"
                                        :disabled="cartLoading"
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
                                    <span v-else>{{ currentQuantityInCart }}</span>
                                </div>
                                <div class="cartQuantityLabel">
                                    <small style="color: #666;">En tu bolsa</small>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Agregar a Favoritos -->
                <div class="precioDetalleProd addFavDet" v-if="selectedFragrance">
                    <div class="contColorDet">
                        <p
                            class="addFavText"
                            @click="handleFavoriteToggle"
                            :class="{
                                'favorite-active': isFavoriteState,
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
                                    color: isFavoriteState ? '#A58A79' : '#9A9A9A',
                                    marginRight: '8px'
                                }"
                            ></i>
                            {{ favLoading ? 'PROCESANDO...' : (isFavoriteState ? 'EN FAVORITOS' : 'AGREGAR A MIS FAVORITOS') }}
                        </p>
                    </div>
                </div>

                <!-- Descripción -->
                <div class="precioDetalleProd">
                    <p class="preDetText addFavText"><i class="fa-regular fa-file-lines"></i>Descripción</p>
                    <div class="contColorDet">
                        <p>{{ product.description || 'Sin descripción disponible' }}</p>
                    </div>
                </div>

                <!-- Envíos -->
                <div class="precioDetalleProd">
                    <p class="preDetText addFavText"><i class="fa-solid fa-truck-fast"></i>Envíos a todo Colombia</p>
                    <div class="contColorDet" style="flex-direction: column !important;">
                        <p>- Ciudades principales de 1 a 4 días hábiles.</p>
                        <p>- Resto del país de 3 a 8 días hábiles.</p>
                    </div>
                </div>

                <!-- Nota: Producto bajo pedido -->
                <div class="precioDetalleProd" style="background-color: #f8f9fa; padding: 1rem; border-radius: 8px;">
                    <p style="color: #666; font-size: 0.9rem;">
                        <i class="fa-solid fa-info-circle" style="margin-right: 8px;"></i>
                        Todos nuestros productos son elaborados bajo pedido para garantizar la máxima frescura.
                    </p>
                </div>

            </div>
        </div>

        <!-- Estado cuando no hay producto -->
        <div v-else style="text-align: center; padding: 2rem;">
            <p>Producto no encontrado</p>
        </div>
    </section>

    <Nuevo :current-product-id="props.id"></Nuevo>
</template>

<style scoped>
.selectPerfume {
    width: 100%;
    padding: 12px 16px;
    font-size: 1rem;
    border: 1px solid #ddd;
    border-radius: 8px;
    background-color: white;
    cursor: pointer;
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='%23333' viewBox='0 0 16 16'%3E%3Cpath d='M7.247 11.14L2.451 5.658C1.885 5.013 2.345 4 3.204 4h9.592a1 1 0 0 1 .753 1.659l-4.796 5.48a1 1 0 0 1-1.506 0z'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 16px center;
    padding-right: 40px;
}

.selectPerfume:focus {
    outline: none;
    border-color: #f06baa;
    box-shadow: 0 0 0 2px rgba(240, 107, 170, 0.2);
}

.selectPerfume:disabled {
    background-color: #f5f5f5;
    cursor: not-allowed;
    opacity: 0.7;
}

.productInCartContainer {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    width: 100%;
}

.cartIndicator {
    display: flex;
    align-items: center;
}

.cartQuantityControls {
    display: flex;
    align-items: center;
    gap: 1rem;
}

.cartQuantityLabel {
    margin-left: 0.5rem;
}
</style>
