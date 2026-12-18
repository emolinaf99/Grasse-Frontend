

<script setup>
    import { reactive, ref, onMounted, computed, watch } from 'vue'
    import { RouterLink, useRouter } from 'vue-router'
    import { validateForm } from '@/js/composables/useValidateForm.js'
    import { useOrder } from '@/js/composables/useOrder.js'
    import { useCart } from '@/js/composables/useCart.js'
    import { useUserStore } from '@/js/stores/userLogged.js'
    import mostrarNotificacion from '@/js/mensajeNotificacionFront.js'
    import colombiaData from '@/data/colombia-locations.json'
    import SkRegion from '@/components/skeleton/SkRegion.vue'
    import SkBlock from '@/components/skeleton/SkBlock.vue'

    // Composables
    const { createOrder, loading: orderLoading } = useOrder()
    const { cartItems, cartTotal, loadCart, clearCart } = useCart()
    const userStore = useUserStore()
    const router = useRouter()

    // Datos de Colombia (departamentos y ciudades)
    const departamentos = ref(colombiaData)
    const availableCities = ref([])
    const availableBillingCities = ref([])

    // Estado del formulario
    const checkoutForm = reactive({
        // Contacto
        email: '',
        newsletter: false,
        
        // Información de envío
        country: 'Colombia',
        firstName: '',
        lastName: '',
        document: '',
        address: '',
        addressDetails: '',
        city: '',
        department: '',
        postalCode: '',
        phone: '',
        saveInfo: false,
        
        // Información de facturación (formulario alternativo)
        billing: {
            country: 'Colombia',
            firstName: '',
            lastName: '',
            document: '',
            address: '',
            addressDetails: '',
            city: '',
            department: '',
            postalCode: '',
            phone: '',
            saveInfo: false
        },
        
        // Opciones seleccionadas
        deliveryMethod: 'envio',
        paymentMethod: 'pse',
        billingAddress: 'same' // 'same' o 'different'
    })

    const errors = ref({})
    const showBillingForm = ref(false)

    // Estados adicionales
    const isAuthenticated = computed(() => userStore.isLoggedIn)
    const isCartEmpty = computed(() => cartItems.value?.length === 0)

    // ¿Ya se sabe si la bolsa tiene productos? Hasta entonces el botón de pagar se ve como skeleton,
    // así no aparece "CARRITO VACÍO" de golpe al abrir /checkouts directamente. Si la bolsa ya está
    // en memoria (se llega desde /bag) no hay espera. El formulario se muestra siempre de inmediato.
    const cartReady = ref(cartItems.value.length > 0)

    // Computed para verificar si se puede proceder con el checkout
    const canProceedToCheckout = computed(() => {
        return !isCartEmpty.value // Solo verificar que el carrito no esté vacío
    })

    // Reglas de validación
    const validationRules = {
        email: { 
            required: true, 
            email: true 
        },
        firstName: { 
            required: true, 
            minLength: 2,
            maxLength: 50
        },
        lastName: { 
            required: true, 
            minLength: 2,
            maxLength: 50
        },
        document: { 
            required: true, 
            numeric: true,
            minLength: 7
        },
        address: { 
            required: true, 
            minLength: 5
        },
        city: { 
            required: true, 
            minLength: 2
        },
        department: { 
            required: true, 
            minLength: 2
        },
        phone: { 
            required: true, 
            minLength: 10
        }
    }

    // Reglas para dirección de facturación diferente
    const billingValidationRules = {
        'billing.firstName': { 
            required: true, 
            minLength: 2,
            maxLength: 50
        },
        'billing.lastName': { 
            required: true, 
            minLength: 2,
            maxLength: 50
        },
        'billing.document': { 
            required: true, 
            numeric: true,
            minLength: 7
        },
        'billing.address': { 
            required: true, 
            minLength: 5
        },
        'billing.city': { 
            required: true, 
            minLength: 2
        },
        'billing.department': { 
            required: true, 
            minLength: 2
        },
        'billing.phone': { 
            required: true, 
            minLength: 10
        }
    }

    const validateFormData = () => {
        let currentRules = { ...validationRules }
        
        // Si se usa dirección de facturación diferente, agregar esas validaciones
        if (checkoutForm.billingAddress === 'different') {
            currentRules = { ...currentRules, ...billingValidationRules }
        }
        
        errors.value = validateForm(checkoutForm, currentRules)
        return Object.keys(errors.value).length === 0
    }

    const handleBillingAddressChange = (value) => {
        checkoutForm.billingAddress = value
        showBillingForm.value = value === 'different'
        
        // Limpiar errores de facturación si se cambia a "misma dirección"
        if (value === 'same') {
            Object.keys(errors.value).forEach(key => {
                if (key.startsWith('billing.')) {
                    delete errors.value[key]
                }
            })
        }
    }

    // Watch para actualizar ciudades disponibles cuando cambia el departamento de envío
    watch(() => checkoutForm.department, (newDepartment) => {
        const dept = departamentos.value.find(d => d.departamento === newDepartment)
        availableCities.value = dept ? dept.ciudades : []

        // Resetear ciudad si no está en la lista de ciudades del nuevo departamento
        if (newDepartment && !availableCities.value.includes(checkoutForm.city)) {
            checkoutForm.city = ''
        }
    })

    // Watch para actualizar ciudades disponibles cuando cambia el departamento de facturación
    watch(() => checkoutForm.billing.department, (newDepartment) => {
        const dept = departamentos.value.find(d => d.departamento === newDepartment)
        availableBillingCities.value = dept ? dept.ciudades : []

        // Resetear ciudad si no está en la lista de ciudades del nuevo departamento
        if (newDepartment && !availableBillingCities.value.includes(checkoutForm.billing.city)) {
            checkoutForm.billing.city = ''
        }
    })

    const handleSubmit = async () => {
        // Verificar carrito
        if (!canProceedToCheckout.value) {
            mostrarNotificacion('Tu bolsa está vacía', 0)
            router.push('/bag')
            return
        }

        // Validar formulario
        if (!validateFormData()) {
            mostrarNotificacion('Por favor corrige los errores en el formulario', 0)
            return
        }

        try {
            console.log('🛒 [CHECKOUT] Procesando checkout...', checkoutForm)

            const orderData = {
                // Contacto
                email: checkoutForm.email,
                newsletter: checkoutForm.newsletter,

                // Información de envío
                country: checkoutForm.country,
                firstName: checkoutForm.firstName,
                lastName: checkoutForm.lastName,
                document: checkoutForm.document,
                address: checkoutForm.address,
                addressDetails: checkoutForm.addressDetails,
                city: checkoutForm.city,
                department: checkoutForm.department,
                postalCode: checkoutForm.postalCode,
                phone: checkoutForm.phone,

                // Información de facturación
                billing: checkoutForm.billingAddress === 'different' ? checkoutForm.billing : null,

                // Opciones
                deliveryMethod: checkoutForm.deliveryMethod,
                paymentMethod: checkoutForm.paymentMethod,
                billingAddress: checkoutForm.billingAddress,

                // Items del carrito (para usuarios invitados)
                items: !isAuthenticated.value ? cartItems.value : undefined
            }

            const result = await createOrder(orderData)

            if (result.success) {
                console.log('🛒 [CHECKOUT] Orden creada:', result.data)

                // NOTA: El carrito NO se limpia aquí.
                // Se limpiará cuando el pago sea confirmado exitosamente en PaymentSuccess.vue

                // Suscribir al newsletter si el usuario marcó el checkbox
                if (checkoutForm.newsletter) {
                    try {
                        console.log('📧 [CHECKOUT] Suscribiendo al newsletter...')

                        const newsletterResponse = await fetch('/api/newsletter/subscribe', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({ email: checkoutForm.email })
                        })

                        const newsletterData = await newsletterResponse.json()

                        if (newsletterResponse.ok) {
                            console.log('📧 [CHECKOUT] Suscripción al newsletter exitosa')
                        } else {
                            console.warn('📧 [CHECKOUT] No se pudo suscribir al newsletter:', newsletterData.message)
                        }
                    } catch (error) {
                        console.error('📧 [CHECKOUT] Error suscribiendo al newsletter:', error)
                        // No interrumpir el flujo de checkout si falla la suscripción
                    }
                }

                // Guardar información de envío si el usuario marcó el checkbox
                if (checkoutForm.saveInfo) {
                    if (isAuthenticated.value) {
                        // Usuario autenticado: Guardar en el backend
                        try {
                            console.log('💾 [CHECKOUT] Guardando información de envío en el backend...')

                            const shippingData = {
                                first_name: checkoutForm.firstName,
                                last_name: checkoutForm.lastName,
                                phone: checkoutForm.phone,
                                document: checkoutForm.document,
                                address: checkoutForm.address,
                                address_details: checkoutForm.addressDetails,
                                city: checkoutForm.city,
                                department: checkoutForm.department,
                                postal_code: checkoutForm.postalCode,
                                country: checkoutForm.country,
                                newsletter: checkoutForm.newsletter  // Guardar preferencia de newsletter
                            }

                            const saveResponse = await fetch('/api/auth/profile', {
                                method: 'PUT',
                                headers: {
                                    'Content-Type': 'application/json'
                                },
                                credentials: 'include',
                                body: JSON.stringify(shippingData)
                            })

                            if (saveResponse.ok) {
                                console.log('💾 [CHECKOUT] Información de envío guardada exitosamente en el backend')
                            } else {
                                console.warn('💾 [CHECKOUT] No se pudo guardar la información de envío')
                            }
                        } catch (error) {
                            console.error('💾 [CHECKOUT] Error guardando información:', error)
                            // No interrumpir el flujo de checkout si falla guardar
                        }
                    } else {
                        // Usuario NO autenticado: Guardar en localStorage
                        try {
                            console.log('💾 [CHECKOUT] Guardando información de envío en localStorage...')

                            const shippingData = {
                                email: checkoutForm.email,
                                firstName: checkoutForm.firstName,
                                lastName: checkoutForm.lastName,
                                phone: checkoutForm.phone,
                                document: checkoutForm.document,
                                address: checkoutForm.address,
                                addressDetails: checkoutForm.addressDetails,
                                city: checkoutForm.city,
                                department: checkoutForm.department,
                                postalCode: checkoutForm.postalCode,
                                country: checkoutForm.country,
                                newsletter: checkoutForm.newsletter  // Guardar preferencia de newsletter
                            }

                            localStorage.setItem('shippingInfo', JSON.stringify(shippingData))
                            console.log('💾 [CHECKOUT] Información de envío guardada exitosamente en localStorage')
                        } catch (error) {
                            console.error('💾 [CHECKOUT] Error guardando información en localStorage:', error)
                            // No interrumpir el flujo de checkout si falla guardar
                        }
                    }
                }

                // Guardar información de facturación si el usuario marcó el checkbox (solo si usa dirección diferente)
                if (checkoutForm.billingAddress === 'different' && checkoutForm.billing.saveInfo) {
                    try {
                        console.log('💾 [CHECKOUT] Guardando información de facturación en localStorage...')

                        const billingData = {
                            firstName: checkoutForm.billing.firstName,
                            lastName: checkoutForm.billing.lastName,
                            phone: checkoutForm.billing.phone,
                            document: checkoutForm.billing.document,
                            address: checkoutForm.billing.address,
                            addressDetails: checkoutForm.billing.addressDetails,
                            city: checkoutForm.billing.city,
                            department: checkoutForm.billing.department,
                            postalCode: checkoutForm.billing.postalCode,
                            country: checkoutForm.billing.country
                        }

                        localStorage.setItem('billingInfo', JSON.stringify(billingData))
                        console.log('💾 [CHECKOUT] Información de facturación guardada exitosamente en localStorage')
                    } catch (error) {
                        console.error('💾 [CHECKOUT] Error guardando información de facturación en localStorage:', error)
                        // No interrumpir el flujo de checkout si falla guardar
                    }
                }

                // Si el método de pago es Mercado Pago, crear preferencia y redirigir
                if (checkoutForm.paymentMethod === 'mercadopago') {
                    try {
                        console.log('💳 [CHECKOUT] Creando preferencia de Mercado Pago...')

                        const response = await fetch('/api/payments/create-preference', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json'
                            },
                            credentials: 'include',
                            body: JSON.stringify({
                                orderId: result.data.order.id
                            })
                        })

                        const preferenceData = await response.json()

                        if (preferenceData.success) {
                            console.log('💳 [CHECKOUT] Preferencia creada:', preferenceData.data)
                            mostrarNotificacion('Redirigiendo a Mercado Pago...', 1)

                            // Redirigir a Mercado Pago
                            window.location.href = preferenceData.data.initPoint
                        } else {
                            throw new Error(preferenceData.message || 'Error creando preferencia de pago')
                        }
                    } catch (error) {
                        console.error('💳 [CHECKOUT] Error con Mercado Pago:', error)
                        mostrarNotificacion('Error al procesar el pago. Intenta nuevamente.', 0)
                    }
                } else {
                    // Para otros métodos de pago, ir a página de órdenes
                    mostrarNotificacion('¡Orden creada exitosamente!', 1)
                    router.push('/orders')
                }
            } else {
                console.error('🛒 [CHECKOUT] Error creando orden:', result)

                // Mostrar errores específicos del backend
                if (result.errors && Array.isArray(result.errors)) {
                    result.errors.forEach(error => {
                        mostrarNotificacion(error.msg || error.message, 0)
                    })
                } else {
                    mostrarNotificacion(result.message || 'Error al procesar la orden', 0)
                }
            }
        } catch (error) {
            console.error('🛒 [CHECKOUT] Error procesando checkout:', error)
            mostrarNotificacion('Error de conexión al procesar la orden', 0)
        }
    }

    onMounted(async () => {
        try {
            // Cargar datos del usuario y carrito
            await userStore.loadUserFromStorage()

            // Cargar carrito (funciona para usuarios autenticados e invitados)
            await loadCart()
        } finally {
            cartReady.value = true
        }

        if (isAuthenticated.value) {
            // Pre-llenar email si el usuario está autenticado
            if (userStore.user?.email) {
                checkoutForm.email = userStore.user.email
            }

            // Cargar información de envío guardada desde el backend
            try {
                const response = await fetch('/api/auth/profile', {
                    method: 'GET',
                    credentials: 'include'
                })

                if (response.ok) {
                    const result = await response.json()
                    const user = result.data?.user

                    if (user) {
                        // Pre-llenar campos con información guardada
                        if (user.email) checkoutForm.email = user.email
                        if (user.newsletter !== undefined) checkoutForm.newsletter = user.newsletter
                        if (user.first_name) checkoutForm.firstName = user.first_name
                        if (user.last_name) checkoutForm.lastName = user.last_name
                        if (user.phone) checkoutForm.phone = user.phone
                        if (user.document) checkoutForm.document = user.document
                        if (user.address) checkoutForm.address = user.address
                        if (user.address_details) checkoutForm.addressDetails = user.address_details
                        if (user.department) {
                            checkoutForm.department = user.department
                            // Inicializar ciudades disponibles cuando se carga el departamento
                            const dept = departamentos.value.find(d => d.departamento === user.department)
                            if (dept) {
                                availableCities.value = dept.ciudades
                            }
                        }
                        if (user.city) checkoutForm.city = user.city
                        if (user.postal_code) checkoutForm.postalCode = user.postal_code
                        if (user.country) checkoutForm.country = user.country

                        console.log('📦 [CHECKOUT] Información de envío cargada desde el perfil del usuario')
                    }
                }
            } catch (error) {
                console.error('📦 [CHECKOUT] Error cargando información de envío:', error)
            }

            // Limpiar localStorage si existe (ya que ahora el usuario está autenticado)
            const savedShippingInfo = localStorage.getItem('shippingInfo')
            if (savedShippingInfo) {
                localStorage.removeItem('shippingInfo')
                console.log('🧹 [CHECKOUT] localStorage de información de envío limpiado (usuario autenticado)')
            }

            const savedBillingInfo = localStorage.getItem('billingInfo')
            if (savedBillingInfo) {
                localStorage.removeItem('billingInfo')
                console.log('🧹 [CHECKOUT] localStorage de información de facturación limpiado (usuario autenticado)')
            }
        } else {
            // Usuario NO autenticado: Cargar información desde localStorage
            try {
                const savedShippingInfo = localStorage.getItem('shippingInfo')
                if (savedShippingInfo) {
                    const shippingData = JSON.parse(savedShippingInfo)

                    // Pre-llenar campos con información guardada del localStorage
                    if (shippingData.email) checkoutForm.email = shippingData.email
                    if (shippingData.firstName) checkoutForm.firstName = shippingData.firstName
                    if (shippingData.lastName) checkoutForm.lastName = shippingData.lastName
                    if (shippingData.phone) checkoutForm.phone = shippingData.phone
                    if (shippingData.document) checkoutForm.document = shippingData.document
                    if (shippingData.address) checkoutForm.address = shippingData.address
                    if (shippingData.addressDetails) checkoutForm.addressDetails = shippingData.addressDetails
                    if (shippingData.department) {
                        checkoutForm.department = shippingData.department
                        // Inicializar ciudades disponibles cuando se carga el departamento
                        const dept = departamentos.value.find(d => d.departamento === shippingData.department)
                        if (dept) {
                            availableCities.value = dept.ciudades
                        }
                    }
                    if (shippingData.city) checkoutForm.city = shippingData.city
                    if (shippingData.postalCode) checkoutForm.postalCode = shippingData.postalCode
                    if (shippingData.country) checkoutForm.country = shippingData.country
                    if (shippingData.newsletter !== undefined) checkoutForm.newsletter = shippingData.newsletter

                    console.log('📦 [CHECKOUT] Información de envío cargada desde localStorage')
                }
            } catch (error) {
                console.error('📦 [CHECKOUT] Error cargando información de envío desde localStorage:', error)
            }

            // Cargar información de facturación desde localStorage
            try {
                const savedBillingInfo = localStorage.getItem('billingInfo')
                if (savedBillingInfo) {
                    const billingData = JSON.parse(savedBillingInfo)

                    // Pre-llenar campos de facturación con información guardada del localStorage
                    if (billingData.firstName) checkoutForm.billing.firstName = billingData.firstName
                    if (billingData.lastName) checkoutForm.billing.lastName = billingData.lastName
                    if (billingData.phone) checkoutForm.billing.phone = billingData.phone
                    if (billingData.document) checkoutForm.billing.document = billingData.document
                    if (billingData.address) checkoutForm.billing.address = billingData.address
                    if (billingData.addressDetails) checkoutForm.billing.addressDetails = billingData.addressDetails
                    if (billingData.department) {
                        checkoutForm.billing.department = billingData.department
                        // Inicializar ciudades disponibles cuando se carga el departamento
                        const dept = departamentos.value.find(d => d.departamento === billingData.department)
                        if (dept) {
                            availableBillingCities.value = dept.ciudades
                        }
                    }
                    if (billingData.city) checkoutForm.billing.city = billingData.city
                    if (billingData.postalCode) checkoutForm.billing.postalCode = billingData.postalCode
                    if (billingData.country) checkoutForm.billing.country = billingData.country

                    console.log('📦 [CHECKOUT] Información de facturación cargada desde localStorage')
                }
            } catch (error) {
                console.error('📦 [CHECKOUT] Error cargando información de facturación desde localStorage:', error)
            }
        }

        // Configurar visibilidad del formulario de facturación
        function visibilityOtherAddressForm() {
            const hiddenBlock = document.querySelector('.contFormHidden');
            if (hiddenBlock) {
                hiddenBlock.classList.toggle('visibleForm');
                hiddenBlock.classList.toggle('hiddenForm');
            }
        }

        let radioDireccionFacturacion = document.getElementsByName('radio-dir')

        radioDireccionFacturacion.forEach(radio => {
            radio.addEventListener('change',() => {
                visibilityOtherAddressForm()
            })
        })
    })
</script>

<template>
    <section class="contenedorTotalCheckout">
        <div class="contenedorCheckout">
            <div class="infoContCheckout">
                <div class="blockCheckout">
                    <label class="labelCheckout" for="">Contacto</label>
                    <input class="inputCheckout" type="email" v-model="checkoutForm.email" placeholder="Correo Electronico" @blur="validateFormData">
                    <div class="error" v-if="errors.email">
                        <p>{{ errors.email }}</p>
                    </div>
                    <div class="checkCO">
                        <input type="checkbox" v-model="checkoutForm.newsletter" id="newsletter" name="newsletter">
                        <label for="newsletter"></label>
                        <p>Enviarme novedades y ofertas por correo electrónico</p>
                    </div>
                    <RouterLink to="/login" v-if="!isAuthenticated">Iniciar sesión</RouterLink>
                </div>
                <div class="blockCheckout" style="gap: 0;">
                    <label class="labelCheckout" for="" style="margin-bottom: 0.3rem;">Entrega</label>
                    <div class="buttonCO selectedOption" >
                        <div class="blockIntoButton">
                            <input type="radio" checked id="radio1" name="radio-group">
                            <label for="radio1"></label>
                            <p>Envío a tu dirección</p>
                        </div>
                        <i class="fa-solid fa-truck-fast"></i>
                    </div>
                    
                    
                </div>
                <div class="blockCheckout">
                    
                    <select class="inputCheckout" v-model="checkoutForm.country">
                        <option value="Colombia">Colombia</option>
                    </select>
                    <div class="contRowFormCheckout">
                        <div>
                            <input class="inputCheckout" type="text" v-model="checkoutForm.firstName" placeholder="Nombre" @blur="validateFormData">
                            <div class="error" v-if="errors.firstName">
                                <p>{{ errors.firstName }}</p>
                            </div>
                        </div>
                        <div>
                            <input class="inputCheckout" type="text" v-model="checkoutForm.lastName" placeholder="Apellidos" @blur="validateFormData">
                            <div class="error" v-if="errors.lastName">
                                <p>{{ errors.lastName }}</p>
                            </div>
                        </div>
                    </div>
                    
                    <input class="inputCheckout" type="text" v-model="checkoutForm.document" placeholder="No. Documento" @blur="validateFormData">
                    <div class="error" v-if="errors.document">
                        <p>{{ errors.document }}</p>
                    </div>
                    <input class="inputCheckout" type="text" v-model="checkoutForm.address" placeholder="Direccion" @blur="validateFormData">
                    <div class="error" v-if="errors.address">
                        <p>{{ errors.address }}</p>
                    </div>
                    <input class="inputCheckout" type="text" v-model="checkoutForm.addressDetails" placeholder="Casa, Apartamento, Local, Barrio, etc...">
                    <div class="contRowFormCheckout">
                        <div>
                            <select class="inputCheckout" v-model="checkoutForm.department" @blur="validateFormData">
                                <option value="" disabled selected>Selecciona Departamento</option>
                                <option v-for="dept in departamentos" :key="dept.id" :value="dept.departamento">
                                    {{ dept.departamento }}
                                </option>
                            </select>
                            <div class="error" v-if="errors.department">
                                <p>{{ errors.department }}</p>
                            </div>
                        </div>
                        <div>
                            <select class="inputCheckout" v-model="checkoutForm.city" @blur="validateFormData" :disabled="!checkoutForm.department">
                                <option value="" disabled selected>Selecciona Municipio o Ciudad</option>
                                <option v-for="city in availableCities" :key="city" :value="city">
                                    {{ city }}
                                </option>
                            </select>
                            <div class="error" v-if="errors.city">
                                <p>{{ errors.city }}</p>
                            </div>
                        </div>
                        <div>
                            <input class="inputCheckout" type="text" v-model="checkoutForm.postalCode" placeholder="Codigo postal (opcional)">
                        </div>
                    </div>
                    
                    <input class="inputCheckout" type="text" v-model="checkoutForm.phone" placeholder="Teléfono" @blur="validateFormData">
                    <div class="error" v-if="errors.phone">
                        <p>{{ errors.phone }}</p>
                    </div>
                    <div class="checkCO">
                        <input type="checkbox" v-model="checkoutForm.saveInfo" id="saveInfo" name="saveInfo">
                        <label for="saveInfo"></label>
                        <p>Guardar mi información y consultar más rápidamente la próxima vez</p>
                    </div>
                </div>
                <div class="blockCheckout" style="gap: 0;">
                    <label class="labelCheckout" for="" style="margin-bottom: 0.3rem;">Pago</label>
                    <p class="pPago">Todas las transaciones son seguras y están encriptadas</p>
                    <div class="buttonCO" :class="{ selectedOption: checkoutForm.paymentMethod === 'pse' }">
                        <div class="blockIntoButton">
                            <input type="radio"
                                   v-model="checkoutForm.paymentMethod"
                                   value="pse"
                                   id="radiopay1"
                                   name="pay">
                            <label for="radiopay1"></label>
                            <p>Paga a Crédito o Débito con PSE</p>
                        </div>
                        <div class="blockIntoButton">
                            <img src="/img/pseLogo.png" alt="">
                        </div>

                    </div>
                    <div class="buttonCO" :class="{ selectedOption: checkoutForm.paymentMethod === 'mercadopago' }" style="border-top: 0;">
                        <div class="blockIntoButton">
                            <input type="radio"
                                   v-model="checkoutForm.paymentMethod"
                                   value="mercadopago"
                                   id="radiopay2"
                                   name="pay">
                            <label for="radiopay2"></label>
                            <p>Mercado Pago</p>
                        </div>
                        <div class="blockIntoButton">
                            <img src="/img/mercadoPagoLogo.png" alt="">
                        </div>
                    </div>

                    <div class="buttonCO" :class="{ selectedOption: checkoutForm.paymentMethod === 'wompi' }" style="border-top: 0;">
                        <div class="blockIntoButton">
                            <input type="radio"
                                   v-model="checkoutForm.paymentMethod"
                                   value="wompi"
                                   id="radiopay4"
                                   name="pay">
                            <label for="radiopay4"></label>
                            <p>Pago a Crédito, Nequi o Daviplata con Wompi</p>
                        </div>
                        <div class="blockIntoButton">
                            <img src="/img/wompiLogo.png" alt="">
                        </div>
                    </div>
                </div>
                <div class="blockCheckout" style="gap: 0;">
                    <label class="labelCheckout" for="" style="margin-bottom: 0.3rem;">Entrega</label>
                    <div class="buttonCO selectedOption" >
                        <div class="blockIntoButton">
                            <input type="radio" :checked="checkoutForm.billingAddress === 'same'" 
                                   @change="handleBillingAddressChange('same')" 
                                   id="radio1Dir" name="radio-dir" value="same">
                            <label for="radio1Dir"></label>
                            <p>La misma dirección de envío</p>
                        </div>
                       
                    </div>
                    <div class="buttonCO optMismaDireccion">
                        <div class="blockIntoButton">
                            <input type="radio" :checked="checkoutForm.billingAddress === 'different'" 
                                   @change="handleBillingAddressChange('different')" 
                                   id="radio2Dir" name="radio-dir" value="different">
                            <label for="radio2Dir"></label>
                            <p>Usar una dirección de facturación distinta</p>
                        </div>
                        
                    </div>
                    <div class="contFormHidden hiddenForm">
                        
                        <div class="blockCheckout formOtherAddress">
                        
                            <select class="inputCheckout" v-model="checkoutForm.billing.country">
                                <option value="Colombia">Colombia</option>
                            </select>
                            <div class="contRowFormCheckout">
                                <div>
                                    <input class="inputCheckout" type="text" v-model="checkoutForm.billing.firstName" placeholder="Nombre" @blur="validateFormData">
                                    <div class="error" v-if="errors['billing.firstName']">
                                        <p>{{ errors['billing.firstName'] }}</p>
                                    </div>
                                </div>
                                <div>
                                    <input class="inputCheckout" type="text" v-model="checkoutForm.billing.lastName" placeholder="Apellidos" @blur="validateFormData">
                                    <div class="error" v-if="errors['billing.lastName']">
                                        <p>{{ errors['billing.lastName'] }}</p>
                                    </div>
                                </div>
                            </div>
                            
                            <input class="inputCheckout" type="text" v-model="checkoutForm.billing.document" placeholder="No. Documento" @blur="validateFormData">
                            <div class="error" v-if="errors['billing.document']">
                                <p>{{ errors['billing.document'] }}</p>
                            </div>
                            <input class="inputCheckout" type="text" v-model="checkoutForm.billing.address" placeholder="Direccion" @blur="validateFormData">
                            <div class="error" v-if="errors['billing.address']">
                                <p>{{ errors['billing.address'] }}</p>
                            </div>
                            <input class="inputCheckout" type="text" v-model="checkoutForm.billing.addressDetails" placeholder="Casa, Apartamento, Local, Barrio, etc...">
                            <div class="contRowFormCheckout">
                                <div>
                                    <select class="inputCheckout" v-model="checkoutForm.billing.department" @blur="validateFormData">
                                        <option value="" disabled selected>Selecciona Departamento</option>
                                        <option v-for="dept in departamentos" :key="dept.id" :value="dept.departamento">
                                            {{ dept.departamento }}
                                        </option>
                                    </select>
                                    <div class="error" v-if="errors['billing.department']">
                                        <p>{{ errors['billing.department'] }}</p>
                                    </div>
                                </div>
                                <div>
                                    <select class="inputCheckout" v-model="checkoutForm.billing.city" @blur="validateFormData" :disabled="!checkoutForm.billing.department">
                                        <option value="" disabled selected>Selecciona Municipio o Ciudad</option>
                                        <option v-for="city in availableBillingCities" :key="city" :value="city">
                                            {{ city }}
                                        </option>
                                    </select>
                                    <div class="error" v-if="errors['billing.city']">
                                        <p>{{ errors['billing.city'] }}</p>
                                    </div>
                                </div>
                                <div>
                                    <input class="inputCheckout" type="text" v-model="checkoutForm.billing.postalCode" placeholder="Codigo postal (opcional)">
                                </div>
                            </div>
                           
                            <input class="inputCheckout" type="text" v-model="checkoutForm.billing.phone" placeholder="Teléfono" @blur="validateFormData">
                            <div class="error" v-if="errors['billing.phone']">
                                <p>{{ errors['billing.phone'] }}</p>
                            </div>
                            <div class="checkCO">
                                <input type="checkbox" v-model="checkoutForm.billing.saveInfo" id="saveBillingInfo" name="saveBillingInfo">
                                <label for="saveBillingInfo"></label>
                                <p>Guardar mi información y consultar más rápidamente la próxima vez</p>
                            </div>
                        </div>
                    </div>
                    
                    
                </div>
                <div class="blockCheckout">
                    <div class="error" v-if="errors.general">
                        <p>{{ errors.general }}</p>
                    </div>
                    <!-- Skeleton del botón (mismo alto) hasta saber si la bolsa tiene productos -->
                    <SkRegion v-if="!cartReady" label="Cargando tu bolsa" style="margin-top: 1rem;">
                        <SkBlock w="100%" h="2.93rem" radius="2px" strong />
                    </SkRegion>
                    <button
                        v-else
                        class="btnCheckout"
                        @click="handleSubmit"
                        :disabled="orderLoading || !canProceedToCheckout"
                    >
                        <span v-if="orderLoading">
                            <i class="fas fa-spinner fa-spin"></i>
                            PROCESANDO...
                        </span>
                        <span v-else-if="isCartEmpty">
                            CARRITO VACÍO
                        </span>
                        <span v-else>
                            FINALIZAR COMPRA
                        </span>
                    </button>
                </div>

            </div>
        </div>
        
    </section>
</template>

<style>
/* ========================================
   CHECKBOXES - Override global styles from main.css
   ======================================== */

.checkCO {
  display: flex !important;
  align-items: flex-start !important;
  gap: 0.75rem !important;
  margin: 0.5rem 0 !important;
}

/* Ocultar el checkbox nativo */
.checkCO input[type="checkbox"] {
  position: absolute !important;
  opacity: 0 !important;
  width: 0 !important;
  height: 0 !important;
  pointer-events: none !important;
  display: block !important;
}

/* Label como checkbox visual - RESET de estilos globales */
.checkCO input[type="checkbox"] + label {
  display: inline-block !important;
  width: 20px !important;
  height: 20px !important;
  min-width: 20px !important;
  min-height: 20px !important;
  max-width: 20px !important;
  max-height: 20px !important;
  padding: 0 !important;
  padding-left: 0 !important;
  margin: 0 !important;
  border: 2px solid #E8E8E8 !important;
  border-radius: 3px !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
  position: relative !important;
  background: #FFFFFF !important;
  transition: all 0.2s ease !important;
  box-sizing: border-box !important;
  line-height: normal !important;
}

/* Eliminar pseudo-elementos globales */
.checkCO input[type="checkbox"] + label::before {
  display: none !important;
  content: none !important;
}

.checkCO input[type="checkbox"] + label:hover {
  border-color: #2C2C2C !important;
}

/* Checkbox marcado - fondo negro */
.checkCO input[type="checkbox"]:checked + label {
  background: #2C2C2C !important;
  border-color: #2C2C2C !important;
}

.checkCO input[type="checkbox"]:checked + label::before {
  display: none !important;
  content: none !important;
}

/* Checkmark blanco */
.checkCO input[type="checkbox"]:checked + label::after {
  content: '' !important;
  display: block !important;
  position: absolute !important;
  top: 2px !important;
  left: 5px !important;
  width: 5px !important;
  height: 10px !important;
  border: solid #FFFFFF !important;
  border-width: 0 2px 2px 0 !important;
  transform: rotate(45deg) !important;
  background: transparent !important;
  border-radius: 0 !important;
}

.checkCO p {
  font-size: 0.8125rem !important;
  color: #6B6B6B !important;
  margin: 0 !important;
  line-height: 1.5 !important;
  flex: 1 !important;
  padding-top: 1px !important;
  padding-left: 0 !important;
}

/* ========================================
   RADIO BUTTON OPTIONS - Override global styles from main.css
   ======================================== */

.blockIntoButton {
  display: flex !important;
  align-items: center !important;
  gap: 0.75rem !important;
}

/* Ocultar el radio nativo */
.blockIntoButton input[type="radio"] {
  position: absolute !important;
  opacity: 0 !important;
  width: 0 !important;
  height: 0 !important;
  pointer-events: none !important;
  display: block !important;
}

/* Label como radio visual - RESET de estilos globales */
.blockIntoButton input[type="radio"] + label {
  display: inline-block !important;
  width: 20px !important;
  height: 20px !important;
  min-width: 20px !important;
  min-height: 20px !important;
  max-width: 20px !important;
  max-height: 20px !important;
  padding: 0 !important;
  padding-left: 0 !important;
  margin: 0 !important;
  border: 2px solid #E8E8E8 !important;
  border-radius: 50% !important;
  cursor: pointer !important;
  position: relative !important;
  background: #FFFFFF !important;
  transition: all 0.2s ease !important;
  flex-shrink: 0 !important;
  box-sizing: border-box !important;
  line-height: normal !important;
}

/* Eliminar pseudo-elementos globales */
.blockIntoButton input[type="radio"] + label::before {
  display: none !important;
  content: none !important;
}

.blockIntoButton input[type="radio"] + label:hover {
  border-color: #2C2C2C !important;
}

/* Radio marcado - borde negro con fondo blanco */
.blockIntoButton input[type="radio"]:checked + label {
  border-color: #2C2C2C !important;
  background: #FFFFFF !important;
}

.blockIntoButton input[type="radio"]:checked + label::before {
  display: none !important;
  content: none !important;
}

/* Círculo negro interior cuando está seleccionado */
.blockIntoButton input[type="radio"]:checked + label::after {
  content: '' !important;
  display: block !important;
  position: absolute !important;
  top: 50% !important;
  left: 50% !important;
  transform: translate(-50%, -50%) !important;
  width: 10px !important;
  height: 10px !important;
  border-radius: 50% !important;
  background: #2C2C2C !important;
  border: none !important;
}

.blockIntoButton p {
  font-size: 0.875rem !important;
  color: #2C2C2C !important;
  margin: 0 !important;
  font-weight: 400 !important;
  padding-left: 0 !important;
  line-height: 1.4 !important;
}

.blockIntoButton i {
  font-size: 1.125rem;
  color: #A58A79;
}

.blockIntoButton img {
  height: 28px;
  width: auto;
  object-fit: contain;
}
</style>
