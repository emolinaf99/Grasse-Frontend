<script setup>
import { reactive, ref, onMounted } from 'vue'
import { RouterLink, useRouter, useRoute } from 'vue-router'
import { useApi } from '@/js/composables/useFetch.js'
import { validateForm } from '@/js/composables/useValidateForm.js'
import { inputFromPasswordToText } from '@/js/inputFromPasswordToText.js'
import SkRegion from '@/components/skeleton/SkRegion.vue'
import SkBlock from '@/components/skeleton/SkBlock.vue'

const router = useRouter()
const route = useRoute()

const form = reactive({
    newPassword: '',
    confirmPassword: ''
})

const isLoading = ref(false)
const isVerifying = ref(true)
const errors = ref({})
const tokenValid = ref(false)
const tokenError = ref('')
const userEmail = ref('')

// Obtener token de la URL
const token = route.params.token

// Reglas de validación
const validationRules = {
    newPassword: {
        required: true,
        minLength: 6,
        hasNumber: true,
        hasSpecialChar: true
    },
    confirmPassword: {
        required: true,
        match: 'newPassword'
    }
}

const validateFormData = () => {
    errors.value = validateForm(form, validationRules)
    return Object.keys(errors.value).length === 0
}

// Verificar token al cargar la página
onMounted(async () => {
    if (!token) {
        tokenError.value = 'Token no proporcionado'
        isVerifying.value = false
        return
    }

    try {
        const { data, error } = await useApi(`/api/password-reset/verify/${token}`, 'GET')

        if (error.value) {
            tokenError.value = error.value.message || 'Token inválido o expirado'
            tokenValid.value = false
        } else if (data.value && data.value.success) {
            tokenValid.value = true
            userEmail.value = data.value.email
        } else {
            tokenError.value = 'Token inválido o expirado'
            tokenValid.value = false
        }
    } catch (err) {
        tokenError.value = 'Error al verificar el token'
        tokenValid.value = false
    } finally {
        isVerifying.value = false
    }
})

const handleSubmit = async () => {
    // Validar formulario
    if (!validateFormData()) {
        return
    }

    isLoading.value = true
    errors.value = {}

    try {
        const { data, error } = await useApi('/api/password-reset/reset', 'POST', {
            token,
            newPassword: form.newPassword
        })

        if (error.value) {
            errors.value.general = error.value.message || 'Error al restablecer la contraseña'
            return
        }

        if (data.value && data.value.success) {
            // Mostrar mensaje de éxito y redirigir al login
            alert('Contraseña restablecida exitosamente. Ahora puedes iniciar sesión.')
            router.push('/login')
        } else {
            errors.value.general = 'Error al restablecer la contraseña'
        }
    } catch (err) {
        errors.value.general = 'Error de conexión. Por favor intenta de nuevo.'
    } finally {
        isLoading.value = false
    }
}
</script>

<template>
    <section class="contenedorResetPassword">
        <div class="bloqueResetPassword">
            <!-- Skeleton mientras se verifica el enlace. Imita el formulario de nueva contraseña (el caso
                 normal); los textos no se dejan fijos porque, si el enlace no sirve, se muestra otra tarjeta.
                 Ancho completo: el contenedor padre ajusta su ancho al contenido y los % se colapsarían. -->
            <SkRegion v-if="isVerifying" label="Verificando el enlace de recuperación" style="width: 100%;">
                <div aria-hidden="true">
                    <div class="iconHeader">
                        <SkBlock circle w="100%" h="100%" />
                    </div>

                    <h1><SkBlock inline w="min(15rem, 85%)" h="0.8em" strong /></h1>
                    <p class="descripcion">
                        <span style="display: block;"><SkBlock inline w="100%" h="0.8em" /><br><SkBlock inline w="60%" h="0.8em" /></span>
                    </p>

                    <div class="inputBlock">
                        <label><SkBlock inline w="7.5rem" h="0.8em" /></label>
                        <SkBlock w="100%" h="2.75rem" />
                    </div>

                    <div class="inputBlock">
                        <label><SkBlock inline w="8.5rem" h="0.8em" /></label>
                        <SkBlock w="100%" h="2.75rem" />
                    </div>

                    <div class="passwordRequirements">
                        <p><SkBlock inline w="55%" h="0.8em" strong /></p>
                        <ul>
                            <li><SkBlock inline w="40%" h="0.8em" /></li>
                            <li><SkBlock inline w="35%" h="0.8em" /></li>
                            <li><SkBlock inline w="65%" h="0.8em" /></li>
                        </ul>
                    </div>

                    <div class="inputBlock">
                        <SkBlock w="100%" h="2.75rem" radius="2px" strong />
                    </div>

                    <div class="linksNavegacion">
                        <div class="link"><SkBlock w="11rem" h="0.86rem" /></div>
                    </div>
                </div>
            </SkRegion>

            <!-- Token inválido o expirado -->
            <div v-else-if="!tokenValid" class="errorState">
                <div class="iconHeader error">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <h1>Enlace inválido o expirado</h1>
                <p class="descripcion">{{ tokenError }}</p>
                <div class="linksNavegacion">
                    <RouterLink to="/forgot-password" class="btnPrimary">
                        Solicitar nuevo enlace
                    </RouterLink>
                    <RouterLink to="/login" class="link">
                        Volver al inicio de sesión
                    </RouterLink>
                </div>
            </div>

            <!-- Formulario de cambio de contraseña -->
            <div v-else>
                <div class="iconHeader">
                    <i class="fas fa-key"></i>
                </div>

                <h1>Crear nueva contraseña</h1>
                <p class="descripcion">
                    Ingresa tu nueva contraseña para la cuenta asociada a <strong>{{ userEmail }}</strong>
                </p>

                <div class="inputBlock" style="position: relative;">
                    <label for="newPassword">Nueva contraseña</label>
                    <input
                        type="password"
                        id="newPassword"
                        v-model="form.newPassword"
                        :disabled="isLoading"
                        @blur="validateFormData"
                        placeholder="Mínimo 6 caracteres"
                    >
                    <span class="passwordEye">
                        <i
                            class="fa fa-eye-slash"
                            @click="inputFromPasswordToText($event.target)"
                        ></i>
                    </span>
                    <div class="error" v-if="errors.newPassword">
                        <p>{{ errors.newPassword }}</p>
                    </div>
                </div>

                <div class="inputBlock" style="position: relative;">
                    <label for="confirmPassword">Confirmar contraseña</label>
                    <input
                        type="password"
                        id="confirmPassword"
                        v-model="form.confirmPassword"
                        :disabled="isLoading"
                        @blur="validateFormData"
                        @keyup.enter="handleSubmit"
                        placeholder="Repite tu contraseña"
                    >
                    <span class="passwordEye">
                        <i
                            class="fa fa-eye-slash"
                            @click="inputFromPasswordToText($event.target)"
                        ></i>
                    </span>
                    <div class="error" v-if="errors.confirmPassword">
                        <p>{{ errors.confirmPassword }}</p>
                    </div>
                </div>

                <div class="passwordRequirements">
                    <p><strong>La contraseña debe contener:</strong></p>
                    <ul>
                        <li>Al menos 6 caracteres</li>
                        <li>Al menos un número</li>
                        <li>Al menos un carácter especial (!@#$%^&*)</li>
                    </ul>
                </div>

                <div class="error" v-if="errors.general">
                    <p>{{ errors.general }}</p>
                </div>

                <div class="inputBlock">
                    <button @click="handleSubmit" :disabled="isLoading">
                        <i v-if="isLoading" class="fas fa-spinner fa-spin"></i>
                        {{ isLoading ? 'RESTABLECIENDO...' : 'RESTABLECER CONTRASEÑA' }}
                    </button>
                </div>

                <div class="linksNavegacion">
                    <RouterLink to="/login" class="link">
                        <i class="fas fa-arrow-left"></i>
                        Volver al inicio de sesión
                    </RouterLink>
                </div>
            </div>
        </div>
    </section>
</template>

<style scoped>
/* Reset Password - Grasse Elegant Design */

.contenedorResetPassword {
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

.bloqueResetPassword {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1.5rem;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
    padding: 2.5rem 2rem;
    width: 100%;
    max-width: 440px;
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

.iconHeader.error {
    background: rgba(181, 107, 107, 0.05);
    border-color: var(--color-danger);
}

.iconHeader i {
    font-size: 1.5rem;
    color: var(--color-medium);
}

.iconHeader.error i {
    color: var(--color-danger);
}

/* Título - tipografía ligera y elegante */
.bloqueResetPassword h1 {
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
    padding-right: 3rem;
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

.passwordEye {
    position: absolute;
    right: 0.875rem;
    top: 2.5rem;
    cursor: pointer;
    color: var(--color-light);
    transition: color 0.2s ease;
    font-size: 0.875rem;
}

.passwordEye:hover {
    color: var(--color-dark);
}

/* Requisitos de contraseña - minimalista */
.passwordRequirements {
    background: rgba(165, 138, 121, 0.05);
    border-left: 3px solid var(--color-accent);
    padding: 1rem 1rem;
    border-radius: 2px;
    margin-bottom: 1.5rem;
    width: 100%;
}

.passwordRequirements p {
    color: var(--color-dark);
    font-size: 0.75rem;
    font-weight: 400;
    margin: 0 0 0.5rem 0;
    text-transform: uppercase;
    letter-spacing: 0.04em;
}

.passwordRequirements ul {
    margin: 0;
    padding-left: 1.25rem;
}

.passwordRequirements li {
    color: var(--color-medium);
    font-size: 0.75rem;
    line-height: 1.8;
    font-weight: 300;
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

.btnPrimary {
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
    text-decoration: none;
    text-align: center;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 2.75rem;
}

.btnPrimary:hover {
    opacity: 0.9;
}

.errorState {
    text-align: center;
}

@media screen and (min-width: 768px) {
    .bloqueResetPassword {
        padding: 3rem 2.5rem;
    }

    .bloqueResetPassword h1 {
        font-size: 1.75rem;
    }

    .descripcion {
        font-size: 0.9375rem;
    }
}
</style>
