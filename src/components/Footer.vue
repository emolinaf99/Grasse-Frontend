<script setup>
    import {reactive,ref,onMounted} from 'vue'

    onMounted(() => {
        function scrollAlInicioDeLaPagina() {
            window.scrollTo({
                top: 0,
                behavior: 'smooth' // Opcional: agrega un desplazamiento suave
            });
        }

        let btnScrollToTop = document.querySelector('.btnUpScroll')

        btnScrollToTop.addEventListener('click',() => {
            scrollAlInicioDeLaPagina()
        })
    })

</script>

<template>

    <div class="contenedorFooter">

        <div class="columnasFooter">
            <!-- Columna 1: Sobre Nosotros -->
            <div class="columnaFooter">
                <img class="logoFooter" src="/img/logo-grasse-footer.svg" alt="Grasse">
                <ul class="listaColumna">
                    <li class="itemListaColumna">Fragancias de alta calidad inspiradas en las mejores casas de perfumería del mundo.</li>
                </ul>
            </div>

            <!-- Columna 2: Enlaces Rápidos -->
            <div class="columnaFooter">
                <h3>EXPLORAR</h3>
                <ul class="listaColumna">
                    <li class="itemListaColumna"><RouterLink to="/category/top">Lo Más Elegido</RouterLink></li>
                    <li class="itemListaColumna"><RouterLink to="/category/discount">Descuentos</RouterLink></li>
                    <li class="itemListaColumna"><RouterLink to="/fragrances">Fragancias</RouterLink></li>
                    <li class="itemListaColumna"><RouterLink to="/wholesale">Mayoristas</RouterLink></li>
                </ul>
            </div>

            <!-- Columna 3: Contacto -->
            <div class="columnaFooter">
                <h3>CONTÁCTANOS</h3>
                <ul class="listaColumna">
                    <li class="itemListaColumna">
                        <a href="https://www.instagram.com/perfumesgrassecol/" target="_blank" rel="noopener" aria-label="Instagram">
                            <i class="fa-brands fa-instagram"></i>
                        </a>
                        <a href="https://wa.link/i4oajy" target="_blank" rel="noopener" aria-label="Contactar por WhatsApp">
                            <i class="fa-brands fa-whatsapp"></i>
                        </a>
                    </li>
                    <li class="itemListaColumna">(300) 827 0041</li>
                    <li class="itemListaColumna">contacto@grasse.com</li>
                </ul>
            </div>
        </div>

        <!-- Footer Bottom -->
        <div class="footer-bottom">
            <p>&copy; {{ new Date().getFullYear() }} Grasse. Todos los derechos reservados.</p>
            <p>Diseñado en Colombia</p>
        </div>

    </div>

    <div class="blockeAbsolut">
        <a class="wpp" href="https://wa.link/i4oajy" target="_blank" rel="noopener" aria-label="Contactar por WhatsApp">

            <i class="fa-brands fa-whatsapp"></i>
        </a>
        <button class="btnUpScroll" aria-label="Volver arriba">
            <i class="fa-solid fa-chevron-up"></i>
        </button>
    </div>

</template>

