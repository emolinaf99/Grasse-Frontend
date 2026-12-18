// v-table-cards
//
// Se usa sobre una <table> que está dentro de un contenedor (por ejemplo
// .adminTableWrapper). Cuando la tabla no cabe en el ancho disponible
// (celular, tablet o portátil angosto) le pone el atributo data-cards y el CSS
// del panel muestra cada fila como una tarjeta: no hay que deslizar de lado ni
// queda contenido fuera de pantalla. Si cabe, se queda como tabla.
//
// La tabla SIEMPRE se mide en modo tabla (sin data-cards): el ancho del
// contenedor es distinto en cada modo, y medir con el atributo puesto haría que
// la tabla saltara de un modo al otro. Así el resultado depende solo del
// contenido real y del ancho de la pantalla.

export default {
  // v-table-cards="false" la desactiva (la tabla se queda siempre como tabla)
  mounted(table, binding) {
    if (binding.value === false) return;
    const wrapper = table.parentElement;
    if (!wrapper) return;

    const update = () => {
      table.removeAttribute('data-cards');
      const width = wrapper.clientWidth;
      if (!width) return; // oculto o sin tamaño: no se puede medir
      if (table.scrollWidth > width + 1) table.setAttribute('data-cards', '');
    };

    // Se actualiza antes de pintar el siguiente cuadro, una sola vez por cuadro
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    };

    // Cambia el tamaño de la pantalla (rotar el celular, cambiar el tamaño de la ventana, zoom)
    window.addEventListener('resize', schedule);

    // Cambian las filas (carga de datos, paginación, filtros)
    const body = table.tBodies[0];
    const mutationObserver = new MutationObserver(update);
    if (body) mutationObserver.observe(body, { childList: true });

    // La tipografía web cambia los anchos al terminar de cargar
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(update);

    update();

    table._tableCards = { schedule, mutationObserver, cancel: () => cancelAnimationFrame(frame) };
  },

  unmounted(table) {
    const state = table._tableCards;
    if (!state) return;
    window.removeEventListener('resize', state.schedule);
    state.mutationObserver.disconnect();
    state.cancel();
    delete table._tableCards;
  }
};
