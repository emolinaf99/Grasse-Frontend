<script setup>
    import { ref, onMounted, computed, watch } from 'vue'
    import Nuevo from '../components/Nuevo.vue'
    import { useProducts } from '../js/composables/useProducts.js'
    import { useFavorites } from '../js/composables/useFavorites.js'
    import { useCart } from '../js/composables/useCart.js'
    import { useUserStore } from '../js/stores/userLogged.js'
    import mostrarNotificacion from '../js/mensajeNotificacionFront.js'
    import SkRegion from '../components/skeleton/SkRegion.vue'
    import SkBlock from '../components/skeleton/SkBlock.vue'
    import SkText from '../components/skeleton/SkText.vue'
    import FragranceMedia from '../components/FragranceMedia.vue'
    import { fragranceImageUrl, fragranceImageAlt, genderLabel } from '../js/utils/fragranceImage.js'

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

    // Carga inicial de la página (sesión, carrito, producto y casas): el esqueleto se ve desde el
    // primer cuadro. `loading` del composable no sirve para esto: arranca en false (parpadearía
    // "Producto no encontrado") y también sube al elegir casa, y ahí no se debe reemplazar la ficha.
    const pageLoading = ref(true);

    // Estado reactivo
    const product = ref(null);
    const houses = ref([]);
    const fragrances = ref([]);
    const selectedHouse = ref(null);
    const selectedFragrance = ref(null);
    const quantity = ref(1);
    const isFavoriteState = ref(false);

    // Estado para autocompletado de Casa
    const houseSearchQuery = ref('');
    const showHouseDropdown = ref(false);
    const houseInputRef = ref(null);

    // Estado para autocompletado de Referencia
    const fragranceSearchQuery = ref('');
    const showFragranceDropdown = ref(false);
    const fragranceInputRef = ref(null);

    // Estado para control de imágenes
    const selectedImageIndex = ref(0);

    // Foto del perfume original en el que se inspira la referencia elegida (tarjeta "Inspirado en")
    const selectedFragranceImage = computed(() => fragranceImageUrl(selectedFragrance.value));

    // Computed properties
    // Imagen principal (PNG para 360°)
    const mainImage = computed(() => {
        if (!product.value || !product.value.main_image) return null;
        return `/uploads/products/${product.value.main_image}`;
    });

    // Imágenes de galería (sin la principal)
    const galleryImages = computed(() => {
        if (!product.value || !product.value.images) return [];
        return product.value.images
            .filter(img => !img.is_main)
            .sort((a, b) => a.sort_order - b.sort_order)
            .map(img => `/uploads/products/${img.image_url}`);
    });

    // Para mantener compatibilidad: todas las imágenes
    const currentImages = computed(() => {
        const images = [];
        if (mainImage.value) images.push(mainImage.value);
        images.push(...galleryImages.value);
        return images;
    });

    // Imagen actualmente seleccionada
    const currentImage = computed(() => {
        return currentImages.value[selectedImageIndex.value] || mainImage.value || '/placeholder-product.png';
    });

    // Fallback para compatibilidad
    const productImage = computed(() => {
        return currentImage.value;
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

    // Total (precio * cantidad)
    const totalPrice = computed(() => {
        return finalPrice.value * quantity.value;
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

    // Nombre completo del producto con volumen y unidad de medida
    const productFullName = computed(() => {
        if (!product.value) return '';

        let fullName = product.value.name || '';

        // Si tiene volumen y unidad de medida, agregarlos
        if (product.value.volume && product.value.category?.typeSize?.abbreviation) {
            const volume = Math.floor(parseFloat(product.value.volume));
            const unit = product.value.category.typeSize.abbreviation.toUpperCase();
            fullName += ` - ${volume}${unit}`;
        }

        return fullName;
    });

    // Filtrar casas basado en búsqueda
    const filteredHouses = computed(() => {
        if (!houseSearchQuery.value) {
            return houses.value;
        }
        const query = houseSearchQuery.value.toLowerCase();
        return houses.value.filter(house =>
            house.name.toLowerCase().includes(query)
        );
    });

    // Filtrar fragancias basado en búsqueda
    const filteredFragrances = computed(() => {
        if (!fragranceSearchQuery.value) {
            return fragrances.value;
        }
        const query = fragranceSearchQuery.value.toLowerCase();
        return fragrances.value.filter(fragrance =>
            fragrance.name.toLowerCase().includes(query)
        );
    });

    // Funciones para autocompletado de Casa
    const selectHouse = (house) => {
        selectedHouse.value = house;
        houseSearchQuery.value = house.name;
        showHouseDropdown.value = false;
        fragranceSearchQuery.value = ''; // Limpiar búsqueda de fragancias
        handleHouseChange();
    };

    const handleHouseInput = () => {
        showHouseDropdown.value = true;
        // Si el texto no coincide exactamente con una casa, limpiar selección
        const exactMatch = houses.value.find(h => h.name.toLowerCase() === houseSearchQuery.value.toLowerCase());
        if (!exactMatch) {
            selectedHouse.value = null;
            selectedFragrance.value = null;
            fragrances.value = [];
        }
    };

    const handleHouseFocus = () => {
        showHouseDropdown.value = true;
    };

    const handleHouseBlur = () => {
        // Pequeño delay para permitir click en opción
        setTimeout(() => {
            showHouseDropdown.value = false;
            // Si hay texto pero no hay selección, restaurar última selección válida
            if (selectedHouse.value) {
                houseSearchQuery.value = selectedHouse.value.name;
            } else {
                houseSearchQuery.value = '';
            }
        }, 200);
    };

    const clearHouseSelection = () => {
        selectedHouse.value = null;
        houseSearchQuery.value = '';
        selectedFragrance.value = null;
        fragranceSearchQuery.value = '';
        fragrances.value = [];
        showHouseDropdown.value = false;
    };

    // Funciones para autocompletado de Referencia
    const selectFragrance = (fragrance) => {
        selectedFragrance.value = fragrance;
        fragranceSearchQuery.value = fragrance.name;
        showFragranceDropdown.value = false;
    };

    const handleFragranceInput = () => {
        showFragranceDropdown.value = true;
        // Si el texto no coincide exactamente con una fragancia, limpiar selección
        const exactMatch = fragrances.value.find(f => f.name.toLowerCase() === fragranceSearchQuery.value.toLowerCase());
        if (!exactMatch) {
            selectedFragrance.value = null;
        }
    };

    const handleFragranceFocus = () => {
        showFragranceDropdown.value = true;
    };

    const handleFragranceBlur = () => {
        // Pequeño delay para permitir click en opción
        setTimeout(() => {
            showFragranceDropdown.value = false;
            // Si hay texto pero no hay selección, restaurar última selección válida
            if (selectedFragrance.value) {
                fragranceSearchQuery.value = selectedFragrance.value.name;
            } else {
                fragranceSearchQuery.value = '';
            }
        }, 200);
    };

    const clearFragranceSelection = () => {
        selectedFragrance.value = null;
        fragranceSearchQuery.value = '';
        showFragranceDropdown.value = false;
    };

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
        fragranceSearchQuery.value = '';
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
        try {
            await userStore.loadUserFromStorage();

            if (userStore.isLoggedIn) {
                await loadCart();
            }

            await loadProduct();
        } finally {
            pageLoading.value = false;
        }
    });
</script>

<template>
    <section class="sectionDetailProduct">
        <!-- Loading State: esqueleto con la misma tarjeta, galería y panel que el producto -->
        <SkRegion v-if="pageLoading" class="contenedorDetalleProducto" label="Cargando producto">

            <!-- Galería: imagen principal y miniaturas -->
            <div class="contenedorImagenesWrapper skGaleria">
                <div class="contenedorImagenesDetalle">
                    <div class="vitrinaSlide">
                        <div class="skImagenPrincipal">
                            <SkBlock ratio="1 / 1" radius="0" />
                        </div>
                    </div>

                    <div class="thumbnailsContainer skThumbs">
                        <div v-for="n in 4" :key="n" class="thumbnail">
                            <SkBlock w="100%" h="100%" radius="0" />
                        </div>
                    </div>
                </div>
            </div>

            <!-- Información: los textos fijos son reales, solo lo que viene de la API son bloques -->
            <div class="contenedorInfoDetalleProd">
                <h3>
                    <SkBlock inline w="min(24rem, 90%)" h="0.8em" strong />
                    <span class="skTitulo2"><br><SkBlock inline w="55%" h="0.8em" strong /></span>
                </h3>

                <div class="precioDetalleProd">
                    <p class="preDetText">Para</p>
                    <p class="preDet"><span><SkBlock inline w="6rem" h="0.8em" /></span></p>
                </div>

                <div class="precioDetalleProd">
                    <p class="preDetText">Precio</p>
                    <p class="preDet"><span><SkBlock inline w="9rem" h="0.8em" strong /></span></p>
                </div>

                <div class="precioDetalleProd">
                    <p class="preDetText">Selecciona Casa/Marca</p>
                    <div class="contColorDet">
                        <SkBlock w="100%" h="2.75rem" radius="8px" />
                    </div>
                </div>

                <div class="precioDetalleProd">
                    <p class="preDetText addFavText"><i class="fa-regular fa-file-lines"></i>Descripción</p>
                    <div class="contColorDet">
                        <SkText :lines="4" size="0.9rem" gap="0.6rem" last="60%" />
                    </div>
                </div>

                <!-- Envíos y nota: texto fijo (igual que en el producto cargado) -->
                <div class="precioDetalleProd">
                    <p class="preDetText addFavText"><i class="fa-solid fa-truck-fast"></i>Envíos a todo Colombia</p>
                    <div class="contColorDet" style="flex-direction: column !important;">
                        <p>- Ciudades principales de 1 a 4 días hábiles.</p>
                        <p>- Resto del país de 3 a 8 días hábiles.</p>
                    </div>
                </div>

                <div class="precioDetalleProd" style="background-color: #f8f9fa; padding: 1rem; border-radius: 8px;">
                    <p style="color: #666; font-size: 0.9rem;">
                        <i class="fa-solid fa-info-circle" style="margin-right: 8px;"></i>
                        Todos nuestros productos son elaborados bajo pedido para garantizar la máxima frescura.
                    </p>
                </div>
            </div>
        </SkRegion>

        <!-- Error State -->
        <div v-else-if="error" style="text-align: center; padding: 2rem; color: red;">
            <p>Error: {{ error }}</p>
        </div>

        <!-- Product Content -->
        <div v-else-if="product && product.name" class="contenedorDetalleProducto">

            <!-- Imagen del Producto -->
            <div class="contenedorImagenesWrapper">
                <div class="contenedorImagenesDetalle">
                    <!-- Imagen estática simple -->
                    <div class="vitrinaSlide">
                        <img :src="currentImage" :alt="product.name || 'Producto'" />
                    </div>

                    <!-- Thumbnails para navegación entre imágenes (si hay más de una) -->
                    <div v-if="currentImages.length > 1" class="thumbnailsContainer">
                        <div
                            v-for="(img, index) in currentImages"
                            :key="index"
                            class="thumbnail"
                            :class="{ active: selectedImageIndex === index }"
                            @click="selectedImageIndex = index"
                        >
                            <img :src="img" :alt="`Imagen ${index + 1}`" />
                        </div>
                    </div>
                </div>
            </div>

            <!-- Información del Producto -->
            <div class="contenedorInfoDetalleProd">
                <h3>{{ productFullName ? productFullName.toUpperCase() : 'Cargando...' }}</h3>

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

                <!-- Selector de Casa con Autocompletado -->
                <div class="precioDetalleProd">
                    <p class="preDetText">Selecciona Casa/Marca</p>
                    <div class="contColorDet autocompleteContainer">
                        <div class="autocompleteWrapper">
                            <input
                                ref="houseInputRef"
                                v-model="houseSearchQuery"
                                type="text"
                                class="selectPerfume autocompleteInput"
                                placeholder="Buscar casa/marca..."
                                :disabled="loading"
                                @input="handleHouseInput"
                                @focus="handleHouseFocus"
                                @blur="handleHouseBlur"
                                autocomplete="off"
                            />
                            <button
                                v-if="selectedHouse"
                                @click="clearHouseSelection"
                                class="autocompleteClearBtn"
                                type="button"
                            >
                                <i class="fa-solid fa-times"></i>
                            </button>
                            <i class="fa-solid fa-chevron-down autocompleteIcon"></i>
                        </div>

                        <!-- Dropdown de opciones -->
                        <div v-if="showHouseDropdown && filteredHouses.length > 0" class="autocompleteDropdown">
                            <div
                                v-for="house in filteredHouses"
                                :key="house.id"
                                class="autocompleteOption"
                                :class="{ selected: selectedHouse?.id === house.id }"
                                @mousedown.prevent="selectHouse(house)"
                            >
                                {{ house.name }}
                            </div>
                        </div>

                        <!-- Mensaje si no hay resultados -->
                        <div v-if="showHouseDropdown && filteredHouses.length === 0 && houseSearchQuery" class="autocompleteDropdown">
                            <div class="autocompleteNoResults">
                                No se encontraron resultados para "{{ houseSearchQuery }}"
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Selector de Referencia con Autocompletado -->
                <div class="precioDetalleProd" v-if="selectedHouse">
                    <p class="preDetText">Selecciona Referencia</p>
                    <div class="contColorDet autocompleteContainer">
                        <!-- Mientras llegan las referencias de la casa (evita el "No hay referencias disponibles" del vacío) -->
                        <SkRegion v-if="loading" label="Cargando referencias" style="width: 100%;">
                            <SkBlock w="100%" h="2.75rem" radius="8px" />
                        </SkRegion>
                        <div v-else class="autocompleteWrapper">
                            <input
                                ref="fragranceInputRef"
                                v-model="fragranceSearchQuery"
                                type="text"
                                class="selectPerfume autocompleteInput"
                                :placeholder="fragrances.length === 0 ? 'No hay referencias disponibles' : 'Buscar referencia...'"
                                :disabled="loading || fragrances.length === 0"
                                @input="handleFragranceInput"
                                @focus="handleFragranceFocus"
                                @blur="handleFragranceBlur"
                                autocomplete="off"
                            />
                            <button
                                v-if="selectedFragrance"
                                @click="clearFragranceSelection"
                                class="autocompleteClearBtn"
                                type="button"
                            >
                                <i class="fa-solid fa-times"></i>
                            </button>
                            <i class="fa-solid fa-chevron-down autocompleteIcon"></i>
                        </div>

                        <!-- Dropdown de opciones -->
                        <div v-if="showFragranceDropdown && filteredFragrances.length > 0" class="autocompleteDropdown">
                            <div
                                v-for="fragrance in filteredFragrances"
                                :key="fragrance.id"
                                class="autocompleteOption autocompleteOption--fragrance"
                                :class="{ selected: selectedFragrance?.id === fragrance.id }"
                                @mousedown.prevent="selectFragrance(fragrance)"
                            >
                                <span class="fragranceOptionThumb">
                                    <FragranceMedia :src="fragranceImageUrl(fragrance)" />
                                </span>
                                <span class="fragranceOptionText">
                                    <span class="fragranceOptionName">{{ fragrance.name }}</span>
                                    <span class="fragranceOptionGender">{{ genderLabel(fragrance.gender) }}</span>
                                </span>
                                <i
                                    v-if="selectedFragrance?.id === fragrance.id"
                                    class="fa-solid fa-check fragranceOptionCheck"
                                    aria-label="Seleccionada"
                                ></i>
                            </div>
                        </div>

                        <!-- Mensaje si no hay resultados -->
                        <div v-if="showFragranceDropdown && filteredFragrances.length === 0 && fragranceSearchQuery && fragrances.length > 0" class="autocompleteDropdown">
                            <div class="autocompleteNoResults">
                                No se encontraron resultados para "{{ fragranceSearchQuery }}"
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Perfume original en el que se inspira la referencia elegida -->
                <div class="precioDetalleProd" v-if="selectedFragrance">
                    <p class="preDetText">Inspirado en</p>
                    <div class="inspiredCard">
                        <div class="inspiredCard__media">
                            <FragranceMedia
                                :src="selectedFragranceImage"
                                :alt="fragranceImageAlt(selectedFragrance.name, selectedHouse?.name)"
                            />
                        </div>
                        <div class="inspiredCard__body">
                            <span class="inspiredCard__eyebrow">Perfume original</span>
                            <span v-if="selectedHouse" class="inspiredCard__house">{{ selectedHouse.name }}</span>
                            <span class="inspiredCard__name">{{ selectedFragrance.name }}</span>
                            <span
                                v-if="selectedFragrance.gender"
                                class="inspiredCard__gender"
                                :class="`inspiredCard__gender--${selectedFragrance.gender}`"
                            >{{ genderLabel(selectedFragrance.gender) }}</span>
                            <RouterLink
                                v-if="selectedHouse"
                                :to="{ name: 'FragrancesCatalog', query: { house: selectedHouse.id } }"
                                class="inspiredCard__more"
                            >
                                Ver más de {{ selectedHouse.name }}
                                <i class="fa-solid fa-arrow-right"></i>
                            </RouterLink>
                        </div>
                    </div>
                    <p v-if="selectedFragranceImage" class="inspiredNote">
                        Imagen de referencia del perfume original. Grasse es una marca independiente y no está afiliada a {{ selectedHouse?.name }}.
                    </p>
                </div>

                <!-- Cantidad y Agregar al Carrito -->
                <div class="precioDetalleProd" v-if="selectedFragrance">
                    <!-- Cuando el producto NO está en el carrito -->
                    <div v-if="!isCurrentSelectionInCart" class="contColorDet cartActionContainer">
                        <div class="quantitySelector">
                            <div class="flechasCantidad">
                                <i class="fa-solid fa-chevron-up" @click="changeQuantity(1)" style="cursor: pointer;"></i>
                                <i class="fa-solid fa-chevron-down" @click="changeQuantity(-1)" style="cursor: pointer;"></i>
                            </div>
                            <div class="cuadroColor cuadroCantidad">{{ quantity }}</div>
                        </div>

                        <div class="totalAndButton">
                            <div class="totalPriceDisplay">
                                <span class="totalLabel">Total:</span>
                                <span class="totalAmount">${{ formatPrice(totalPrice) }}</span>
                            </div>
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
                        <p class="productDescription">{{ product.description || 'Sin descripción disponible' }}</p>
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
    border-color: #2C2C2C;
    box-shadow: none;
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

/* Thumbnails Container */
.thumbnailsContainer {
    display: grid;
    grid-template-columns: 25% 25% 25% 25%;
    gap: 8px;
    margin-top: 12px;
    overflow-x: auto;
    padding: 4px 0;
}

.thumbnail {
    position: relative;
    width: 80px;
    height: 80px;
    border-radius: 4px;
    overflow: hidden;
    cursor: pointer;
    border: 2px solid transparent;
    transition: all 0.3s ease;
    flex-shrink: 0;
}

.thumbnail:hover {
    border-color: #2C2C2C;
    transform: scale(1.05);
}

.thumbnail.active {
    border-color: #2C2C2C;
}

.thumbnail img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

/* En celular las miniaturas se reparten el ancho de la tarjeta: 4 columnas iguales y cuadradas
   (hasta 80px). Con "25% 25% 25% 25%" más la separación, y miniaturas fijas de 80px, la galería
   medía 344px y se salía de la tarjeta en pantallas de 390px o menos (en 360px la página
   completa se ensanchaba). El skeleton usa las mismas clases, así que también cuadra. */
@media screen and (max-width: 767px) {
    .skGaleria {
        width: 100%;
    }

    .thumbnailsContainer {
        grid-template-columns: repeat(4, minmax(0, 1fr));
    }

    .thumbnailsContainer .thumbnail {
        width: min(80px, 100%);
        height: auto;
        aspect-ratio: 1 / 1;
    }
}

/* Esqueleto de la imagen principal: mismo ancho que la imagen real en cada tamaño de pantalla */
.skImagenPrincipal {
    width: 100%;
    flex-shrink: 0;
}

@media screen and (min-width: 768px) {
    .skImagenPrincipal {
        width: 500px;
        max-width: 100%;
    }

    /* Esqueleto del nombre: en celular (28px) el título suele ocupar 2 líneas */
    .skTitulo2 {
        display: none;
    }
}

@media screen and (min-width: 1024px) {
    .skImagenPrincipal {
        width: 400px;
    }
}

/* Autocomplete Styles */
.autocompleteContainer {
    position: relative;
}

.autocompleteWrapper {
    position: relative;
    display: flex;
    align-items: center;
    width: 100%;
}

.autocompleteInput {
    padding-right: 70px !important; /* Espacio para iconos */
}

.autocompleteIcon {
    position: absolute;
    right: 16px;
    color: #333;
    pointer-events: none;
    font-size: 0.875rem;
}

.autocompleteClearBtn {
    position: absolute;
    right: 40px;
    background: none;
    border: none;
    color: #999;
    cursor: pointer;
    padding: 4px 8px;
    font-size: 0.875rem;
    transition: color 0.2s ease;
    z-index: 1;
}

.autocompleteClearBtn:hover {
    color: #333;
}

.autocompleteDropdown {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    margin-top: 4px;
    background: white;
    border: 1px solid #ddd;
    border-radius: 8px;
    max-height: 250px;
    overflow-y: auto;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    z-index: 1000;
}

.autocompleteOption {
    padding: 12px 16px;
    cursor: pointer;
    transition: background-color 0.2s ease;
    border-bottom: 1px solid #f5f5f5;
}

.autocompleteOption:last-child {
    border-bottom: none;
}

.autocompleteOption:hover {
    background-color: #f8f8f8;
}

.autocompleteOption.selected {
    background-color: #2C2C2C;
    color: white;
}

.autocompleteNoResults {
    padding: 16px;
    text-align: center;
    color: #999;
    font-size: 0.9rem;
}

/* Opciones de referencia: miniatura de la foto del perfume original, nombre y género */
.autocompleteOption--fragrance {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 8px 14px;
}

.autocompleteOption--fragrance.selected {
    background-color: #FAFAFA;
    color: #2C2C2C;
}

.fragranceOptionThumb {
    flex: 0 0 44px;
    height: 55px;
    border-radius: 2px;
    overflow: hidden;
}

.fragranceOptionText {
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex: 1;
    min-width: 0;
}

.fragranceOptionName {
    font-size: 1rem;
    overflow-wrap: anywhere;
}

.fragranceOptionGender {
    font-size: 0.75rem;
    color: #6B6B6B;
}

.fragranceOptionCheck {
    flex: none;
    font-size: 0.875rem;
    color: #2C2C2C;
}

/* Tarjeta "Inspirado en": el perfume original que reproduce la referencia elegida */
.inspiredCard {
    display: flex;
    align-items: center;
    gap: 1.25rem;
    width: 100%;
    box-sizing: border-box;
    padding: 0.75rem;
    background: #FFFFFF;
    border: 1px solid #E8E8E8;
    border-radius: 4px;
}

.inspiredCard__media {
    flex: 0 0 112px;
    aspect-ratio: 4 / 5;
    border-radius: 2px;
    overflow: hidden;
}

.inspiredCard__body {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    min-width: 0;
}

.inspiredCard__eyebrow {
    font-size: 0.6875rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #7D6455;
}

.inspiredCard__house {
    font-size: 0.8125rem;
    font-weight: 500;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #2C2C2C;
    overflow-wrap: anywhere;
}

.inspiredCard__name {
    font-size: 1.625rem;
    font-weight: 300;
    line-height: 1.15;
    color: #2C2C2C;
    overflow-wrap: anywhere;
}

.inspiredCard__gender {
    align-self: flex-start;
    margin-top: 0.25rem;
    padding: 0.3rem 0.625rem;
    border-radius: 2px;
    font-size: 0.6875rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #FFFFFF;
    background: #8A7061;
}

.inspiredCard__gender--masculino {
    background: #5B4537;
}

.inspiredCard__gender--femenino {
    background: #9A6A5D;
}

.inspiredCard__more {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    margin-top: 0.5rem;
    padding-bottom: 2px;
    font-size: 0.75rem;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #2C2C2C;
    text-decoration: none;
    border-bottom: 1px solid #2C2C2C;
}

.inspiredCard__more i {
    font-size: 0.6875rem;
}

.inspiredNote {
    margin: 0.5rem 0 0;
    font-size: 0.75rem;
    line-height: 1.5;
    color: #6B6B6B;
}

/* Scrollbar personalizado para dropdown */
.autocompleteDropdown::-webkit-scrollbar {
    width: 6px;
}

.autocompleteDropdown::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 8px;
}

.autocompleteDropdown::-webkit-scrollbar-thumb {
    background: #ccc;
    border-radius: 8px;
}

.autocompleteDropdown::-webkit-scrollbar-thumb:hover {
    background: #999;
}

/* Cart Action Container - Total + Button Layout */
.cartActionContainer {
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: 100%;
}

.quantitySelector {
    display: flex;
    align-items: center;
    gap: 12px;
}

.totalAndButton {
    display: flex;
    align-items: center;
    gap: 16px;
    width: 100%;
}

.totalPriceDisplay {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    min-width: 120px;
}

.totalLabel {
    font-size: 0.75rem;
    color: #666;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    font-weight: 300;
    margin-bottom: 4px;
}

.totalAmount {
    font-size: 1.5rem;
    font-weight: 400;
    color: #2C2C2C;
    letter-spacing: -0.02em;
}

.btnAddToCartDetail {
    flex: 1;
    min-width: 200px;
}

/* Responsive */
/* @media screen and (max-width: 768px) {
    .totalAndButton {
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
    }

    .totalPriceDisplay {
        align-items: center;
        width: 100%;
        padding: 12px;
        background: #f8f8f8;
        border-radius: 8px;
    }

    .btnAddToCartDetail {
        width: 100%;
        min-width: unset;
    }
} */

/* En pantallas grandes, alinear horizontalmente */
@media screen and (min-width: 768px) {
    .cartActionContainer {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
    }

    .quantitySelector {
        flex-shrink: 0;
    }

    .thumbnailsContainer {
        display: flex;
        flex-direction: column;
        width: 100px;
        align-items: center;
        gap: 8px;
        margin-top: 12px;
        overflow-x: auto;
        padding: 4px 0;
    }

    .totalAndButton {
        flex: 1;
        justify-content: flex-end;
    }
}
</style>
