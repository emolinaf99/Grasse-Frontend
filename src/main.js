
import { createApp } from 'vue'
import { createPinia } from 'pinia';
import App from './App.vue'
import router from './router'
import './assets/css/main.css'
import { registerMotion } from './js/motion/directives.js'

const app = createApp(App)

// Crear una instancia de Pinia
const pinia = createPinia();

// Usar Pinia y el router en la aplicación
app.use(pinia);
app.use(router);
registerMotion(app); // directivas GSAP: v-reveal, v-lines, v-parallax, v-magnetic


app.mount('#app')
