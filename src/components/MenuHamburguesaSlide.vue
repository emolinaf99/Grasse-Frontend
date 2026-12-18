<script setup>
    import {reactive,ref,onMounted,onBeforeUnmount, watch, computed} from 'vue'
    import { useCategories } from '../js/composables/useCategories.js'
    import { useRoute, useRouter } from 'vue-router'
    import { useUserStore } from '../js/stores/userLogged.js'
    import SkBlock from '../components/skeleton/SkBlock.vue'

    // Usar el composable de categorías
    const { categories, loading, error } = useCategories();
    const route = useRoute();
    const router = useRouter();

    // Usuario store
    const userStore = useUserStore();
    const userLogged = computed(() => userStore.userLogged);

    // Detectar si es un usuario ERP (comercial, produccion, logistica)
    const isERPUser = computed(() => {
        const role = userLogged.value?.role;
        return role === 'comercial' || role === 'produccion' || role === 'logistica';
    });

    // Detectar si es admin
    const isAdmin = computed(() => {
        return userLogged.value?.role === 'admin';
    });

    // Mostrar favoritos, bolsa y pedidos solo para usuarios invitados o usuarios con rol 'cliente'
    const shouldShowCartAndFavorites = computed(() => {
        // Si no hay usuario logueado (invitado), mostrar
        if (!userStore.isLoggedIn) return true;

        // Si hay usuario logueado, solo mostrar si es 'cliente'
        return userLogged.value?.role === 'cliente';
    });

    // Opciones del menú ERP según el rol
    const erpMenuItems = computed(() => {
        const role = userLogged.value?.role;

        if (role === 'comercial') {
            return [
                {
                    path: '/ventas',
                    label: 'Crear Venta',
                    icon: 'fa-cash-register'
                },
                {
                    path: '/pedidos-erp',
                    label: 'Ver Pedidos',
                    icon: 'fa-box'
                },
                {
                    path: '/cuentas-por-cobrar',
                    label: 'Cuentas por Cobrar',
                    icon: 'fa-file-invoice-dollar'
                }
            ];
        }

        if (role === 'produccion') {
            return [
                {
                    path: '/pedidos-erp',
                    label: 'Ver Pedidos',
                    icon: 'fa-box'
                }
            ];
        }

        if (role === 'logistica') {
            return [
                {
                    path: '/logistica',
                    label: 'Fragancias a Comprar',
                    icon: 'fa-shopping-cart'
                },
                {
                    path: '/logistica#envios',
                    label: 'Gestión de Envíos',
                    icon: 'fa-shipping-fast'
                }
            ];
        }

        return [];
    });

    // Enlaces principales del menú de la tienda: los mismos de la barra negra de escritorio
    // (que en tablet y celular no se ve) más las categorías. "Mayoristas" va aparte, como
    // llamado a la acción, así que no se repite si viene como categoría.
    const menuLinks = computed(() => [
        { to: '/category/top', label: 'Lo más elegido' },
        { to: '/category/discount', label: 'Descuentos' },
        ...(categories.value || [])
            .filter(c => !/^mayoristas?$/i.test((c.name || '').trim()))
            .map(c => ({ to: `/category/${c.id}`, label: c.name }))
    ]);

    // Marcadores de las categorías mientras llegan (anchos distintos, como los nombres reales)
    const categoryPlaceholders = ['7rem', '9rem', '6rem', '8rem'];

    // Escape cierra el menú
    const onEscape = (e) => { if (e.key === 'Escape') cerrarSidebar(); };
    onBeforeUnmount(() => document.removeEventListener('keydown', onEscape));

    // Función para cerrar sesión
    const handleLogout = () => {
        userStore.logout();
        router.push('/');
        cerrarSidebar();
    };

    // Función para cerrar el sidebar (accesible desde el template)
    const cerrarSidebar = () => {
        let navBarBurguerMenu = document.querySelector('.site-home')
        let fondoTransparenteOscuro = document.querySelector('.opacity')

        if(navBarBurguerMenu.classList.contains('activeMain')) {
            navBarBurguerMenu.classList.remove('activeMain')
            fondoTransparenteOscuro.style.display = 'none'
        }
    }

    onMounted(() => {

        function abrirYCerrarNavbarBurguerMenu() {
            let navBarBurguerMenu = document.querySelector('.site-home')
            let fondoTransparenteOscuro = document.querySelector('.opacity')

            if(navBarBurguerMenu.classList.contains('activeMain')) {
                navBarBurguerMenu.classList.remove('activeMain')
                fondoTransparenteOscuro.style.display = 'none'
            } else {
                navBarBurguerMenu.classList.add('activeMain')
                fondoTransparenteOscuro.style.display = 'flex'
            }
        }

        // Ejecucion de abrirYCerrarNavbarBurguerMenu()

        let equisBurgerMenu = document.getElementById('equisOculta')
        let fondoTransparenteOscuro = document.querySelector('.opacity')

        document.addEventListener('keydown', onEscape)

        // El evento click ya se maneja en Header.vue
        // Los clicks en RouterLinks ahora se manejan con @click en el template

        equisBurgerMenu.addEventListener('click',() => {
            abrirYCerrarNavbarBurguerMenu()
        })

        fondoTransparenteOscuro.addEventListener('click',(event) => {
            // No ejecutar si estamos en cualquier ruta de admin
            if (window.location.pathname.startsWith('/admin')) {
                return;
            }
            abrirYCerrarNavbarBurguerMenu()
        })

    })

</script>

<template>
    <!-- Menu hamburguesa -->
    <div class="site-home" :class="{ 'site-home--tienda': !isERPUser }">
        <i class="fa-solid fa-xmark equis" id="equisOculta"></i>

        <!-- Menú para usuarios ERP (ventas, produccion, logistica) -->
        <template v-if="isERPUser">
            <div class="contenedorSiteHome">
                <div class="contItem" style="background: #333; color: white; font-weight: bold; text-align: center;">
                    <p>{{
                        userLogged?.role === 'comercial' ? 'Panel Comercial' :
                        userLogged?.role === 'produccion' ? 'Panel de Producción' :
                        'Panel de Logística'
                    }}</p>
                </div>
                <RouterLink
                    v-for="item in erpMenuItems"
                    :key="item.path"
                    :to="item.path"
                    @click="cerrarSidebar"
                >
                    <div class="contItem">
                        <i class="fas" :class="item.icon"></i>
                        <p>{{ item.label }}</p>
                    </div>
                </RouterLink>
            </div>

            <div class="contenedorSiteHome">
                <div class="contItem" @click="handleLogout" style="cursor: pointer; color: #dc3545;">
                    <i class="fas fa-sign-out-alt"></i>
                    <p>Cerrar Sesión</p>
                </div>
            </div>
        </template>

        <!-- Menú de la tienda para clientes, invitados y administradores -->
        <template v-else>
            <div class="smTienda">
                <div class="smHead smIn" style="--i:0">
                    <RouterLink to="/" class="smBrand" aria-label="Grasse, inicio" @click="cerrarSidebar">
                        <img class="smLogo" src="/img/logo-grasse-header.svg" alt="Grasse">
                    </RouterLink>
                    <button type="button" class="smClose" aria-label="Cerrar menú" @click="cerrarSidebar">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <div class="smBody">
                    <nav class="smSection" aria-label="Tienda" :aria-busy="loading">
                        <p class="smLabel smIn" style="--i:1">Tienda</p>
                        <RouterLink
                            v-for="(item, i) in menuLinks"
                            :key="item.to"
                            :to="item.to"
                            class="smLink smIn"
                            :style="{ '--i': i + 2 }"
                            @click="cerrarSidebar"
                        >
                            <span>{{ item.label }}</span>
                            <i class="fa-solid fa-arrow-right-long"></i>
                        </RouterLink>
                        <!-- Marcadores mientras llegan las categorías: el resto del menú no se corre si se abre antes -->
                        <template v-if="loading">
                            <div
                                v-for="(w, i) in categoryPlaceholders"
                                :key="`sk-${i}`"
                                class="smLink smIn"
                                :style="{ '--i': menuLinks.length + i + 2, pointerEvents: 'none' }"
                                aria-hidden="true"
                            >
                                <span><SkBlock inline :w="w" h="0.8em" /></span>
                            </div>
                        </template>
                    </nav>

                    <RouterLink to="/wholesale" class="smCta smIn" :style="{ '--i': menuLinks.length + 2 }" @click="cerrarSidebar">
                        <span>¿Quieres ser mayorista?</span>
                        <i class="fa-solid fa-arrow-right-long"></i>
                    </RouterLink>

                    <!-- Cuenta: iniciar sesión para invitados, mis pedidos solo para clientes -->
                    <div class="smSection" v-if="!userStore.isLoggedIn || (shouldShowCartAndFavorites && userLogged)">
                        <p class="smLabel smIn" :style="{ '--i': menuLinks.length + 3 }">Cuenta</p>
                        <RouterLink v-if="!userStore.isLoggedIn" to="/login" class="smLink smLink--sm smIn" :style="{ '--i': menuLinks.length + 4 }" @click="cerrarSidebar">
                            <span>Iniciar sesión</span>
                            <i class="fa-solid fa-arrow-right-long"></i>
                        </RouterLink>
                        <RouterLink v-else to="/orders" class="smLink smLink--sm smIn" :style="{ '--i': menuLinks.length + 4 }" @click="cerrarSidebar">
                            <span>Mis pedidos</span>
                            <i class="fa-solid fa-arrow-right-long"></i>
                        </RouterLink>
                    </div>

                    <div class="smFoot smIn" :style="{ '--i': menuLinks.length + 5 }">
                        <p class="smLabel">Síguenos</p>
                        <a class="smSocial" href="https://www.instagram.com/perfumesgrassecol/" target="_blank" rel="noopener" @click="cerrarSidebar">
                            <i class="fa-brands fa-instagram"></i><span>Instagram</span>
                        </a>
                        <a class="smSocial" href="https://wa.link/i4oajy" target="_blank" rel="noopener" @click="cerrarSidebar">
                            <i class="fa-brands fa-whatsapp"></i><span>WhatsApp</span>
                        </a>
                    </div>
                </div>
            </div>
        </template>

    </div>
</template>


