<script setup>
    import {reactive,ref,onMounted, watch, computed, nextTick} from 'vue'
    import { RouterLink, RouterView, useRoute, useRouter} from 'vue-router'
    import MenuHamburguesaSlide from '../components/MenuHamburguesaSlide.vue'
    import { useUserStore } from '../js/stores/userLogged.js';
    import { useCategories } from '../js/composables/useCategories.js';
    import SkBlock from '../components/skeleton/SkBlock.vue';
    
    const userStore = useUserStore();
    const userLogged = computed(() => userStore.userLogged);
    const isLoggedIn = computed(() => userStore.isLoggedIn);
    const isAdmin = computed(() => userStore.getUserRole === 'admin');
    const isERPUser = computed(() => {
        const role = userStore.getUserRole;
        return role === 'comercial' || role === 'produccion' || role === 'logistica';
    });
    const route = useRoute()
    const router = useRouter()

    // Detectar si estamos en la ruta de admin (incluye todas las subrutas)
    const isAdminRoute = computed(() => route.path.startsWith('/admin'));

    // Mostrar favoritos y bolsa solo para usuarios invitados o usuarios con rol 'cliente'
    const shouldShowCartAndFavorites = computed(() => {
        // Si no hay usuario logueado (invitado), mostrar
        if (!isLoggedIn.value) return true;

        // Si hay usuario logueado, solo mostrar si es 'cliente'
        return userLogged.value?.role === 'cliente';
    });

    // Usar el composable de categorías
    const { categories, loading, error } = useCategories();

    // Marcadores de las categorías mientras llegan (anchos distintos, como los nombres reales)
    const categoryPlaceholders = ['5.5rem', '7.5rem', '6rem', '6.5rem'];

    // El usuario ya se carga desde App.vue

    const handleLogout = () => {
        userStore.logout();
        router.push('/');
    };

    // Función para manejar el clic del burger menu
    const handleBurgerClick = (event) => {
        if (isAdminRoute.value) {
            // Si estamos en admin, abrir adminSidebar
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();

            if (window.adminPanelToggleSidebar) {
                window.adminPanelToggleSidebar();
            }
            return false;
        } else {
            // Para usuarios ERP o clientes/invitados, abrir site-home
            event.preventDefault();
            event.stopPropagation();

            const siteHome = document.querySelector('.site-home');
            const opacity = document.querySelector('.opacity');

            if (siteHome && opacity) {
                if (siteHome.classList.contains('activeMain')) {
                    siteHome.classList.remove('activeMain');
                    opacity.style.display = 'none';
                } else {
                    siteHome.classList.add('activeMain');
                    opacity.style.display = 'flex';
                }
            }
        }
    };

    
</script>

<template>

    <div class="opacity"></div>
    <div class="opacityVentanas"></div>

    <section class="s2Header" id="mayoristaMovile">
        <RouterLink to="/wholesale"><div class="itemSecondNavbar">¿Quieres ser mayorista?</div></RouterLink>

    </section>
    <section class="s1Header">
        <!-- Burger menu en su propio contenedor -->
        <div class="burger-menu-container">
            <i class="fa-solid fa-bars" id="burgerMenuIcon" @click="handleBurgerClick"></i>
        </div>

        <!-- Logo en su propio contenedor -->
        <div class="logo-container">
            <RouterLink to="/" aria-label="Grasse, inicio"><img class="logoApp" src="/img/logo-grasse-header.svg" alt="Grasse"></RouterLink>
        </div>

        <!-- Navbar -->
        <div class="navbar">
            <RouterLink to="/wholesale"><button class="botonHeader">Mayoristas</button></RouterLink>
            
            <!-- Si no está logueado -->
            <RouterLink to="/login" v-if="!isLoggedIn">
                <img src="/img/userIcon.png" alt="Login">
            </RouterLink>
            
            <!-- Si está logueado -->
            <div v-else class="user-menu">
                <span class="user-name">{{ userLogged?.first_name || userLogged?.email }}</span>
                
            </div>

            <!-- Admin Panel Link (solo para administradores) -->
            <RouterLink to="/admin" v-if="isAdmin" title="Panel de Administración" style="display: flex; align-items: center; padding: 5px; background: #333; border-radius: 3px; color: white; text-decoration: none; cursor: pointer;">
                <i class="fas fa-cog" style="font-size: 16px;"></i>
            </RouterLink>

            <!-- Favoritos y Bolsa: solo para invitados o clientes -->
            <RouterLink to="/wishlist" v-if="shouldShowCartAndFavorites"><img src="/img/heartIcon.png" title="Favoritos"></RouterLink>
            <RouterLink to="/bag" v-if="shouldShowCartAndFavorites"><img src="/img/shoppingBag.png" title="Bolsa de compras"></RouterLink>

            <!-- Mis Pedidos: solo para clientes logueados -->
            <RouterLink to="/orders" v-if="userLogged && userLogged.role === 'cliente'" title="Mis Pedidos">
                <i class="fas fa-receipt" style="font-size: 18px; color: #333;"></i>
            </RouterLink>
            <div class="logout-btn" v-if="userLogged"><img @click="handleLogout" src="/img/logout.png" title="Cerrar sesión"></div>
            
        </div>
    </section>
    <section class="contenedorSectionTwo">
        <section class="s2Header" id="navbarCategorias" :aria-busy="loading">
            <RouterLink to="/category/top">
                <div class="itemSecondNavbar">LO MÁS ELEGIDO</div>
            </RouterLink>
            <RouterLink to="/category/discount">
                <div class="itemSecondNavbar">DESCUENTOS</div>
            </RouterLink>
            <!-- Marcadores mientras llegan las categorías: la barra está centrada y, sin ellos,
                 "Lo más elegido" y "Descuentos" se correrían al llegar el resto -->
            <template v-if="loading">
                <div
                    v-for="(w, i) in categoryPlaceholders"
                    :key="`sk-${i}`"
                    class="itemSecondNavbar itemSecondNavbar--sk sk-region"
                    aria-hidden="true"
                >
                    <SkBlock inline :w="w" h="0.8em" />
                </div>
            </template>
            <RouterLink
                v-for="category in categories"
                :key="category.id"
                :to="`/category/${category.id}`"
            >
                <div class="itemSecondNavbar">{{ category.name.toUpperCase() }}</div>
            </RouterLink>
        </section>
    </section>
    
    
    <MenuHamburguesaSlide></MenuHamburguesaSlide>
    
    <!-- Notificaciones -->
    <div class="notificacionContainer">
        <p></p>
    </div>
</template>

<style scoped>
/* Los marcadores van sobre la barra oscura: tonos claros translúcidos en vez de los grises del esqueleto */
.itemSecondNavbar--sk {
    --sk-base: rgba(255, 255, 255, 0.14);
    --sk-shine: rgba(255, 255, 255, 0.16);
}
</style>
