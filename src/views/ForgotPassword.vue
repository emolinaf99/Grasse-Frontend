<script setup>
import { reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useApi } from '@/js/composables/useFetch.js'
import { validateForm } from '@/js/composables/useValidateForm.js'

const form = reactive({
    email: ''
})

const isLoading = ref(false)
const errors = ref({})
const successMessage = ref('')

// Reglas de validación
const validationRules = {
    email: {
        required: true,
        email: true
    }
}

const validateFormData = () => {
    errors.value = validateForm(form, validationRules)
    return Object.keys(errors.value).length === 0
}

const handleSubmit = async () => {
    // Limpiar mensajes anteriores
    successMessage.value = ''
    errors.value = {}

    // Validar formulario
    if (!validateFormData()) {
        return
    }

    isLoading.value = true

    try {
        const { data, error } = await useApi('/api/password-reset/request', 'POST', {
            email: form.email
        })

        if (error.value) {
            errors.value.general = error.value.message || 'Error al procesar la solicitud'
            return
        }

        if (data.value && data.value.success) {
            successMessage.value = data.value.message
            form.email = '' // Limpiar formulario
        } else {
            errors.value.general = 'Error al enviar el correo de recuperación'
        }
    } catch (err) {
        errors.value.general = 'Error de conexión. Por favor intenta de nuevo.'
    } finally {
        isLoading.value = false
    }
}
</script>

<template>
    <section class="contenedorForgotPassword">
        <div class="bloqueForgotPassword">
            <!-- Icono de cabecera -->
            <div class="iconHeader">
                <i class="fas fa-lock"></i>
            </div>

            <h1>¿Olvidaste tu contraseña?</h1>
            <p class="descripcion">
                No te preocupes, ingresa tu correo electrónico y te enviaremos un enlace para recuperarla.
            </p>

            <!-- Mensaje de éxito -->
            <div v-if="successMessage" class="successMessage">
                <i class="fas fa-check-circle"></i>
                <p>{{ successMessage }}</p>
            </div>

            <!-- Formulario -->
            <div v-if="!successMessage">
                <div class="inputBlock">
                    <label for="email">Correo electrónico</label>
                    <input
                        type="email"
                        id="email"
                        v-model="form.email"
                        :disabled="isLoading"
                        @blur="validateFormData"
                        @keyup.enter="handleSubmit"
                        placeholder="ejemplo@correo.com"
                    >
                    <div class="error" v-if="errors.email">
                        <p>{{ errors.email }}</p>
                    </div>
                </div>

                <div class="error" v-if="errors.general">
                    <p>{{ errors.general }}</p>
                </div>

                <div class="inputBlock">
                    <button @click="handleSubmit" :disabled="isLoading">
                        <i v-if="isLoading" class="fas fa-spinner fa-spin"></i>
                        {{ isLoading ? 'ENVIANDO...' : 'ENVIAR ENLACE DE RECUPERACIÓN' }}
                    </button>
                </div>
            </div>

            <!-- Links de navegación -->
            <div class="linksNavegacion">
                <RouterLink to="/login" class="link">
                    <i class="fas fa-arrow-left"></i>
                    Volver al inicio de sesión
                </RouterLink>
                <RouterLink to="/register" class="link">
                    ¿No tienes cuenta? Regístrate
                </RouterLink>
            </div>
        </div>
    </section>
</template>

<style scoped>
/* Forgot Password - Grasse Elegant Design */

.contenedorForgotPassword {
    /* Paleta minimalista - coherente con Login */
    --color-dark: #2C2C2C;
    --color-medium: #6B6B6B;
    --color-light: #9A9A9A;
    --color-border: #E8E8E8;
    --color-bg: #FAFAFA;
    --color-white: #FFFFFF;
    --color-accent: #A58A79;
    --color-success: #6B9B6B;
    --color-danger: #B56B6B;

    width: 100%;
    display: flex;
    flex-direction: row;
    justify-content: center;
    align-items: center;
    padding: 3rem 1rem;
    margin-top: 6rem;
    font-family: 'Roboto', -apple-system, BlinkMacSystemFont, sans-serif;
    background-color: var(--color-bg);
    min-height: calc(100vh - 6rem);
}

.bloqueForgotPassword {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1.5rem;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
    padding: 2.5rem 2rem;
    width: 100%;
    max-width: 400px;
    background: var(--color-white);
    border-radius: 4px;
    border: 1px solid var(--color-border);
}

/* Icono de cabecera - estilo minimalista */
.iconHeader {
    width: 64px;
    height: 64px;
    margin: 0 auto 1rem;
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
}

.iconHeader i {
    font-size: 1.5rem;
    color: var(--color-medium);
}

/* Título - tipografía ligera y elegante */
.bloqueForgotPassword h1 {
    color: var(--color-dark);
    font-size: 1.5rem;
    font-weight: 300;
    margin: 0;
    text-align: center;
    letter-spacing: 0.04em;
}

.descripcion {
    color: var(--color-medium);
    font-size: 0.875rem;
    line-height: 1.6;
    text-align: center;
    margin: 0;
    font-weight: 300;
}

/* Input Block - siguiendo el sistema de Login */
.inputBlock {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    width: 100%;
    gap: 0.5rem;
    margin-bottom: 1.5rem;
}

.inputBlock label {
    font-weight: 400;
    color: var(--color-medium);
    font-size: 0.6875rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
}

.inputBlock input {
    border: 1px solid var(--color-border);
    height: 2.75rem;
    border-radius: 2px;
    padding: 0 1rem;
    width: 100%;
    font-size: 0.9375rem;
    transition: border-color 0.2s ease;
    background: var(--color-white);
    color: var(--color-dark);
}

.inputBlock input:focus {
    outline: none;
    border-color: var(--color-dark);
    background: var(--color-white);
}

.inputBlock input:disabled {
    background: var(--color-bg);
    color: var(--color-light);
    cursor: not-allowed;
    opacity: 0.6;
}

.inputBlock input::placeholder {
    color: var(--color-light);
}

/* Botón - estilo minimalista oscuro */
.inputBlock button {
    width: 100%;
    padding: 0.875rem 1.5rem;
    background: var(--color-dark);
    color: var(--color-white);
    border: none;
    border-radius: 2px;
    font-size: 0.6875rem;
    font-weight: 400;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    cursor: pointer;
    transition: opacity 0.2s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    height: 2.75rem;
}

.inputBlock button:hover:not(:disabled) {
    opacity: 0.9;
}

.inputBlock button:disabled {
    background: var(--color-bg);
    color: var(--color-light);
    cursor: not-allowed;
    opacity: 0.6;
}

/* Mensajes de error - borde lateral sutil */
.error {
    margin-top: 0.25rem;
    width: 100%;
}

.error p {
    color: var(--color-danger);
    font-size: 0.6875rem;
    margin: 0;
    padding: 0.375rem 0;
    padding-left: 0.75rem;
    background: transparent;
    border-left: 2px solid var(--color-danger);
    font-weight: 400;
    letter-spacing: 0.02em;
}

/* Mensaje de éxito - minimalista */
.successMessage {
    background: rgba(107, 155, 107, 0.05);
    border-left: 3px solid var(--color-success);
    padding: 1rem 1rem;
    border-radius: 2px;
    margin-bottom: 0;
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    width: 100%;
}

.successMessage i {
    color: var(--color-success);
    font-size: 1rem;
    margin-top: 2px;
    flex-shrink: 0;
}

.successMessage p {
    color: var(--color-dark);
    font-size: 0.875rem;
    line-height: 1.5;
    margin: 0;
    font-weight: 300;
}

/* Links de navegación - minimalista */
.linksNavegacion {
    padding-top: 1.5rem;
    border-top: 1px solid var(--color-border);
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    width: 100%;
}

.link {
    color: var(--color-medium);
    font-size: 0.75rem;
    text-decoration: none;
    text-align: center;
    transition: color 0.2s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    letter-spacing: 0.02em;
}

.link:hover {
    color: var(--color-accent);
}

.link i {
    font-size: 0.625rem;
}

@media screen and (min-width: 768px) {
    .bloqueForgotPassword {
        padding: 3rem 2.5rem;
    }

    .bloqueForgotPassword h1 {
        font-size: 1.75rem;
    }

    .descripcion {
        font-size: 0.9375rem;
    }
}
</style>
