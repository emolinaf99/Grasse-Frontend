// Revisa y deja lista la foto del perfume original antes de subirla desde el panel.
//  - Acepta JPG, PNG o WebP de hasta 5 MB.
//  - Exige un mínimo de 800 × 1000 px para que se vea nítida en las tarjetas.
//  - Si es más grande que 1200 × 1500 px la reduce y la convierte a WebP (conserva la transparencia),
//    así el catálogo carga rápido aunque la foto original pese varios MB.
// Todo ocurre en el navegador: el servidor solo recibe el archivo final.

export const FRAGRANCE_IMAGE_RULES = {
  types: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 5 * 1024 * 1024,
  minWidth: 800,
  minHeight: 1000,
  maxWidth: 1200,
  maxHeight: 1500
};

export const FRAGRANCE_IMAGE_ACCEPT = FRAGRANCE_IMAGE_RULES.types.join(',');

const formatMegabytes = (bytes) => `${String(Number((bytes / (1024 * 1024)).toFixed(1))).replace('.', ',')} MB`;

export const formatFileSize = (bytes) => {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return formatMegabytes(bytes);
};

const loadImage = (url) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('No se pudo leer la imagen. Prueba con otra foto.'));
    image.src = url;
  });

const canvasToBlob = (canvas, type, quality) =>
  new Promise((resolve) => canvas.toBlob(resolve, type, quality));

// Nombre de archivo limpio con la extensión nueva
const renamed = (name, extension) => {
  const base = (name || 'foto').replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '') || 'foto';
  return `${base}.${extension}`;
};

/**
 * @param {File} file archivo elegido o soltado en el panel
 * @returns {Promise<{ file: File, width: number, height: number, originalSize: number }>}
 * @throws {Error} con un mensaje listo para mostrar al administrador
 */
export const prepareFragranceImage = async (file) => {
  const rules = FRAGRANCE_IMAGE_RULES;

  if (!file || !rules.types.includes(file.type)) {
    throw new Error('Usa una foto JPG, PNG o WebP.');
  }

  if (file.size > rules.maxBytes) {
    throw new Error(`La foto pesa ${formatMegabytes(file.size)}. El máximo es ${formatMegabytes(rules.maxBytes)}.`);
  }

  const sourceUrl = URL.createObjectURL(file);

  try {
    const image = await loadImage(sourceUrl);
    const { naturalWidth: width, naturalHeight: height } = image;

    if (width < rules.minWidth || height < rules.minHeight) {
      throw new Error(
        `La imagen mide ${width} × ${height} px. Usa una de mínimo ${rules.minWidth} × ${rules.minHeight} px para que se vea nítida.`
      );
    }

    // Cabe en los máximos: se sube tal cual, salvo que pese mucho (más de 600 KB), caso en que se intenta aligerar
    const scale = Math.min(1, rules.maxWidth / width, rules.maxHeight / height);
    const needsResize = scale < 1;
    const isHeavy = file.size > 600 * 1024;

    if (!needsResize && !isHeavy) {
      return { file, width, height, originalSize: file.size };
    }

    const targetWidth = Math.round(width * scale);
    const targetHeight = Math.round(height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    canvas.getContext('2d').drawImage(image, 0, 0, targetWidth, targetHeight);

    let blob = await canvasToBlob(canvas, 'image/webp', 0.9);

    // Safari no codifica WebP: en ese caso se conserva el formato original (PNG o JPG)
    if (!blob || blob.type !== 'image/webp') {
      const fallbackType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      blob = await canvasToBlob(canvas, fallbackType, 0.9);
    }

    // Si no se redujo el tamaño de la imagen y el resultado no pesa menos, se deja la original
    if (!blob || (!needsResize && blob.size >= file.size)) {
      return { file, width, height, originalSize: file.size };
    }

    const extension = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg';
    const optimized = new File([blob], renamed(file.name, extension), { type: blob.type });

    return { file: optimized, width: targetWidth, height: targetHeight, originalSize: file.size };
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
};
