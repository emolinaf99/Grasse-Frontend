// Foto del perfume original en el que se inspira una fragancia (la sube el administrador).
// El servidor guarda la ruta pública (/uploads/fragrances/archivo.webp); también se aceptan
// URLs completas y, por compatibilidad, un nombre de archivo suelto.
export const fragranceImageUrl = (fragrance) => {
  const image = fragrance?.image;

  if (!image || typeof image !== 'string') return null;
  if (/^(https?:)?\/\//.test(image) || image.startsWith('/')) return image;

  return `/uploads/fragrances/${image}`;
};

const GENDER_LABELS = {
  masculino: 'Masculino',
  femenino: 'Femenino',
  unisex: 'Unisex',
  todos: 'Todos'
};

export const genderLabel = (gender) => GENDER_LABELS[gender] || '';

// Letra de la insignia redonda: M, F o U (unisex y "todos" comparten la U, como en el resto del sitio)
export const genderLetter = (gender) => {
  if (gender === 'masculino') return 'M';
  if (gender === 'femenino') return 'F';
  return 'U';
};

// Texto alternativo de la foto: dice qué perfume se ve, no solo "imagen"
export const fragranceImageAlt = (name, houseName) => {
  if (!name) return 'Frasco del perfume original';
  return houseName
    ? `Frasco del perfume original ${name} de ${houseName}`
    : `Frasco del perfume original ${name}`;
};
