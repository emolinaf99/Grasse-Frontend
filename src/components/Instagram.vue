
<script setup>
    import { onMounted } from 'vue';

    onMounted(() => {

        // cargamos el script de instagram y lo agregamos al body
        const script = document.createElement('script');
        script.src = 'https://static.elfsight.com/platform/platform.js';
        script.defer = true;
        script.setAttribute('data-use-service-core', '');

        document.body.appendChild(script);
    });

</script>

<template>
    
    <div class="elfsight-app-f1fd211d-6edf-475a-9e67-587e8ca1d833" data-elfsight-app-lazy></div>
    
</template>