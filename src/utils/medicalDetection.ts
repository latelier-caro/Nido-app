const MEDICAL_KEYWORDS = [
  'turno',
  'turnos',
  'medico',
  'medica',
  'medicos',
  'medicas',
  'doctor',
  'doctora',
  'dr',
  'dra',
  'pediatra',
  'pediatria',
  'dentista',
  'odontologo',
  'odontologa',
  'odontologia',
  'oculista',
  'oftalmologo',
  'oftalmologa',
  'oftalmologia',
  'kinesiologia',
  'kinesiologo',
  'kinesiologa',
  'analisis',
  'laboratorio',
  'ecografia',
  'radiografia',
  'vacuna',
  'vacunas',
  'vacunacion',
  'hospital',
  'clinica',
  'sanatorio',
  'consulta',
  'guardia',
  'receta',
  'veterinario',
  'veterinaria',
  'cardiologia',
  'cardiologo',
  'cardiologa',
  'dermatologia',
  'dermatologo',
  'dermatologa',
  'traumatologia',
  'traumatologo',
  'traumatologa',
  'fonoaudiologia',
  'fonoaudiologa',
  'psicologo',
  'psicologa',
  'psicologia',
  'nutricionista',
  'neurologo',
  'neurologa',
  'neurologia',
  'chequeo',
  'consultorio',
];

const MEDICAL_REGEX = new RegExp(
  `\\b(?:${MEDICAL_KEYWORDS.join('|')})\\b`,
  'i'
);

export function normalizeMedicalSearchText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function isMedicalEventText(
  title: string,
  description?: string | null
): boolean {
  const combined = `${title || ''} ${description || ''}`.trim();
  if (!combined) return false;
  return MEDICAL_REGEX.test(normalizeMedicalSearchText(combined));
}

export function extractDoctorName(
  title: string,
  description?: string | null
): string | null {
  const combined = `${title} ${description || ''}`.trim();
  const match = combined.match(
    /\b(?:dr\.?|dra\.?|doctor|doctora)\s+([a-záéíóúñ]+(?:\s+[a-záéíóúñ]+){0,2})/i
  );
  if (!match) return null;
  const full = match[0].replace(/\s+/g, ' ').trim();
  return full.slice(0, 120) || null;
}
