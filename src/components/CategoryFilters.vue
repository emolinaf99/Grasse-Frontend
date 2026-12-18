<script setup>
// Grupos de filtros como listas de opciones con conteo. Se usa igual en la columna
// de escritorio y en el panel de celular (cada uno con su idPrefix para que los
// radios no se mezclen).
defineProps({
  groups: { type: Array, required: true },   // [{ key, label, options: [{ value, label, count }] }]
  selected: { type: Object, required: true }, // { [key]: value }
  idPrefix: { type: String, default: 'f' },
  size: { type: String, default: 'md' }       // 'md' | 'lg' (táctil)
});
const emit = defineEmits(['select']);
</script>

<template>
  <div class="cf" :class="`cf--${size}`">
    <fieldset v-for="g in groups" :key="g.key" class="cf__group">
      <legend class="cf__legend">{{ g.label }}</legend>
      <label
        v-for="o in g.options"
        :key="o.value"
        class="cf__opt"
        :class="{
          'is-active': selected[g.key] === o.value,
          'is-empty': o.count === 0 && selected[g.key] !== o.value
        }"
      >
        <input
          class="cf__input"
          type="radio"
          :name="`${idPrefix}-${g.key}`"
          :value="o.value"
          :checked="selected[g.key] === o.value"
          :disabled="o.count === 0 && selected[g.key] !== o.value"
          @change="emit('select', g.key, o.value)"
        >
        <span class="cf__mark" aria-hidden="true"></span>
        <span class="cf__text">{{ o.label }}</span>
        <span class="cf__count">{{ o.count }}</span>
      </label>
    </fieldset>
  </div>
</template>

<style scoped>
.cf {
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
  --mark: 16px;
}

.cf--lg {
  --mark: 20px;
  gap: 1.5rem;
}

.cf__group {
  border: 0;
  margin: 0;
  padding: 0;
  min-width: 0;
}

.cf__legend {
  padding: 0;
  margin: 0 0 0.375rem;
  font-size: 0.6875rem;
  font-weight: 400;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--color-medium);
}

.cf__opt {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin: 0 -0.5rem;
  padding: 0.5rem;
  color: var(--color-dark);
  font-size: 0.875rem;
  line-height: 1.3;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.cf--lg .cf__opt {
  padding: 0.75rem 0.5rem;
  font-size: 0.9375rem;
}

.cf__opt:hover {
  background: var(--color-bg);
}

/* El radio nativo queda oculto a la vista pero accesible con teclado y lector.
   main.css oculta todos los radios con display:none, lo que los saca del teclado. */
.cf__input {
  display: inline-block;
  position: absolute;
  opacity: 0;
  width: 1px;
  height: 1px;
  margin: 0;
}

.cf__mark {
  flex: 0 0 auto;
  width: var(--mark);
  height: var(--mark);
  border: 1px solid var(--color-light);
  border-radius: 50%;
  box-sizing: border-box;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.cf__opt.is-active .cf__mark {
  border-color: var(--color-dark);
  box-shadow:
    inset 0 0 0 calc(var(--mark) / 4) var(--color-white),
    inset 0 0 0 var(--mark) var(--color-dark);
}

.cf__input:focus-visible + .cf__mark {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.cf__text {
  flex: 1;
  min-width: 0;
}

.cf__opt.is-active .cf__text {
  font-weight: 500;
}

.cf__count {
  font-size: 0.75rem;
  color: var(--color-medium);
  font-variant-numeric: tabular-nums;
}

.cf__opt.is-empty {
  opacity: 0.45;
  cursor: not-allowed;
}

.cf__opt.is-empty:hover {
  background: none;
}

@media (prefers-reduced-motion: reduce) {
  .cf__opt,
  .cf__mark {
    transition: none;
  }
}
</style>
