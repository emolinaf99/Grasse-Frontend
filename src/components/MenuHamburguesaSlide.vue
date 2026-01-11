<script setup>
    import {reactive,ref,onMounted, watch, computed} from 'vue'
    import { useCategories } from '../js/composables/useCategories.js'
    import { useRoute, useRouter } from 'vue-router'
    import { useUserStore } from '../js/stores/userLogged.js'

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
    <div class="site-home" >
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

        <!-- Menú normal para clientes, invitados y administradores -->
        <template v-else>
            <div class="contenedorSiteHome">
                <RouterLink
                    v-for="category in categories"
                    :key="category.id"
                    :to="`/category/${category.id}`"
                    @click="cerrarSidebar"
                >
                    <div class="contItem"><p>{{ category.name }}</p></div>
                </RouterLink>
                <RouterLink to="/wholesale" @click="cerrarSidebar">
                    <div class="contItem"><p>Mayoristas</p></div>
                </RouterLink>
            </div>

            <div class="contenedorSiteHome">
                <!-- Mis Pedidos: solo para clientes -->
                <RouterLink to="/orders" v-if="shouldShowCartAndFavorites && userLogged" @click="cerrarSidebar">
                    <div class="contItem">
                        <i class="fas fa-receipt"></i>
                        <p>Mis Pedidos</p>
                    </div>
                </RouterLink>
                <a href="https://www.instagram.com/perfumesgrassecol/" target="_blank" @click="cerrarSidebar">
                    <div class="contItem">
                        <i class="fa-brands fa-instagram"></i>
                        <p>Síguenos</p>
                    </div>
                </a>
            </div>
        </template>

    </div>
</template>


