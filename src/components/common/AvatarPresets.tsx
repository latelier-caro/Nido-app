export interface AvatarPreset {
  id: string;
  label: string;
  type: 'photo' | 'illustration';
  src?: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: '/src/assets/images/avatar_mama_1796229342091.jpg',
    label: 'Retrato mujer',
    type: 'photo',
    src: '/src/assets/images/avatar_mama_1796229342091.jpg',
  },
  {
    id: '/src/assets/images/avatar_papa_1796229342703.jpg',
    label: 'Retrato hombre',
    type: 'photo',
    src: '/src/assets/images/avatar_papa_1796229342703.jpg',
  },
  {
    id: '/src/assets/images/avatar_abuela_1796229343081.jpg',
    label: 'Retrato abuela',
    type: 'photo',
    src: '/src/assets/images/avatar_abuela_1796229343081.jpg',
  },
  {
    id: '/src/assets/images/avatar_mateo_1796229344243.jpg',
    label: 'Retrato niño',
    type: 'photo',
    src: '/src/assets/images/avatar_mateo_1796229344243.jpg',
  },
  { id: 'preset:abuelo', label: 'Avatar Abuelo', type: 'illustration' },
  { id: 'preset:abuela', label: 'Avatar Abuela', type: 'illustration' },
  { id: 'preset:joven_f', label: 'Avatar Chica', type: 'illustration' },
  { id: 'preset:joven_m', label: 'Avatar Chico', type: 'illustration' },
  { id: 'preset:nina', label: 'Avatar Niña', type: 'illustration' },
  { id: 'preset:bebe', label: 'Avatar Bebé', type: 'illustration' },
  { id: 'preset:gato', label: 'Avatar Mascota', type: 'illustration' },
  { id: 'preset:girasol', label: 'Avatar Sol y Flor', type: 'illustration' },
];

export function PresetAvatarSvg({
  presetId,
  className = 'w-full h-full',
}: {
  presetId: string;
  className?: string;
}) {
  switch (presetId) {
    case 'preset:abuelo':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <rect width="100" height="100" fill="#EBF3FA" />
          <circle cx="50" cy="46" r="24" fill="#F2C8A4" />
          <path d="M26 42c2-15 46-15 48 0-4-9-14-14-24-14s-20 5-24 14z" fill="#D5D9DF" />
          <path d="M28 88c2-16 14-24 22-24s20 8 22 24" fill="#2B5B84" />
          <circle cx="41" cy="45" r="3" fill="#1C2522" />
          <circle cx="59" cy="45" r="3" fill="#1C2522" />
          <circle cx="41" cy="45" r="6.5" fill="none" stroke="#4B5853" strokeWidth="2.2" />
          <circle cx="59" cy="45" r="6.5" fill="none" stroke="#4B5853" strokeWidth="2.2" />
          <line x1="47.5" y1="45" x2="52.5" y2="45" stroke="#4B5853" strokeWidth="2.2" />
          <path d="M40 56c4 4 16 4 20 0" fill="none" stroke="#9B6B4F" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'preset:abuela':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <rect width="100" height="100" fill="#FEF4E6" />
          <circle cx="50" cy="24" r="11" fill="#D7DCE2" />
          <circle cx="50" cy="48" r="23" fill="#F3CBA9" />
          <path d="M26 45c2-16 46-16 48 0-5-8-14-12-24-12s-19 4-24 12z" fill="#E1E5EA" />
          <path d="M26 90c3-16 14-24 24-24s21 8 24 24" fill="#6D466B" />
          <circle cx="42" cy="47" r="2.8" fill="#1C2522" />
          <circle cx="58" cy="47" r="2.8" fill="#1C2522" />
          <path d="M42 56c4 4 12 4 16 0" fill="none" stroke="#8C4A3A" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'preset:joven_f':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <rect width="100" height="100" fill="#E8F3ED" />
          <path d="M23 58c0-22 12-36 27-36s27 14 27 36v18H23V58z" fill="#4A3228" />
          <circle cx="50" cy="48" r="21" fill="#EAB892" />
          <path d="M29 44c5-10 20-16 42-6-3-10-12-16-21-16-12 0-19 9-21 22z" fill="#4A3228" />
          <path d="M27 90c2-15 13-23 23-23s21 8 23 23" fill="#2D6A4F" />
          <circle cx="42" cy="47" r="2.8" fill="#1C2522" />
          <circle cx="58" cy="47" r="2.8" fill="#1C2522" />
          <path d="M43 56c4 4 10 4 14 0" fill="none" stroke="#8C4A3A" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'preset:joven_m':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <rect width="100" height="100" fill="#E6F4F3" />
          <circle cx="50" cy="48" r="22" fill="#E8B890" />
          <path d="M28 43c2-16 14-23 24-23 12 0 21 8 20 22-7-8-18-10-28-6-7 2-12 5-16 7z" fill="#3B2B23" />
          <path d="M27 90c2-15 13-23 23-23s21 8 23 23" fill="#1D7874" />
          <circle cx="42" cy="48" r="2.8" fill="#1C2522" />
          <circle cx="58" cy="48" r="2.8" fill="#1C2522" />
          <path d="M43 57c4 4 10 4 14 0" fill="none" stroke="#7A4435" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'preset:nina':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <rect width="100" height="100" fill="#F4EEF4" />
          <circle cx="26" cy="36" r="10" fill="#5A392B" />
          <circle cx="74" cy="36" r="10" fill="#5A392B" />
          <circle cx="50" cy="49" r="21" fill="#F4CBA8" />
          <path d="M29 44c4-14 38-14 42 0-6-7-14-10-21-10s-15 3-21 10z" fill="#5A392B" />
          <path d="M28 90c2-14 13-22 22-22s20 8 22 22" fill="#B46916" />
          <circle cx="42" cy="49" r="2.8" fill="#1C2522" />
          <circle cx="58" cy="49" r="2.8" fill="#1C2522" />
          <path d="M43 57c4 4 10 4 14 0" fill="none" stroke="#9C4D3E" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'preset:bebe':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <rect width="100" height="100" fill="#FEF4E6" />
          <circle cx="50" cy="51" r="22" fill="#FAD7BA" />
          <path d="M46 29c2-6 9-7 11-2 2-3 7-1 6 4" fill="none" stroke="#8C6239" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M28 90c3-13 13-20 22-20s19 7 22 20" fill="#2B5B84" />
          <circle cx="42" cy="50" r="3" fill="#1C2522" />
          <circle cx="58" cy="50" r="3" fill="#1C2522" />
          <circle cx="36" cy="55" r="3.5" fill="#F29F8D" opacity="0.7" />
          <circle cx="64" cy="55" r="3.5" fill="#F29F8D" opacity="0.7" />
          <path d="M44 59c4 3 8 3 12 0" fill="none" stroke="#8C4A3A" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'preset:gato':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <rect width="100" height="100" fill="#E8F3ED" />
          <polygon points="27,48 31,20 48,36" fill="#D98B48" />
          <polygon points="73,48 69,20 52,36" fill="#D98B48" />
          <circle cx="50" cy="54" r="25" fill="#E59C5A" />
          <ellipse cx="50" cy="60" rx="12" ry="9" fill="#FFF3E6" />
          <circle cx="41" cy="50" r="3.2" fill="#1C2522" />
          <circle cx="59" cy="50" r="3.2" fill="#1C2522" />
          <polygon points="47,57 53,57 50,61" fill="#B45B4D" />
          <path d="M44 64c3 3 9 3 12 0" fill="none" stroke="#5E3507" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'preset:girasol':
    default:
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <rect width="100" height="100" fill="#EBF3FA" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <ellipse
              key={deg}
              cx="50"
              cy="24"
              rx="7"
              ry="15"
              fill="#E9B44C"
              transform={`rotate(${deg} 50 50)`}
            />
          ))}
          <circle cx="50" cy="50" r="18" fill="#5E3A22" />
          <circle cx="44" cy="48" r="2.5" fill="#FEF4E6" />
          <circle cx="56" cy="48" r="2.5" fill="#FEF4E6" />
          <path d="M43 55c4 4 10 4 14 0" fill="none" stroke="#FEF4E6" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
  }
}

export async function compressGalleryImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Por favor elegí un archivo de imagen válido (JPG, PNG o WebP).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No pudimos leer la imagen seleccionada.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('La imagen no pudo procesarse.'));
    image.src = dataUrl;
  });

  const targetSize = 220;
  const canvas = document.createElement('canvas');
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Tu navegador no permite procesar imágenes.');
  }

  // Recorte cuadrado centrado
  const minSide = Math.min(img.width, img.height);
  const sx = (img.width - minSide) / 2;
  const sy = (img.height - minSide) / 2;
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);

  return canvas.toDataURL('image/jpeg', 0.78);
}
