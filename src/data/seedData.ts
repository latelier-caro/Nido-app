import type { FamilyDataset, MemberColorKey } from '../types/family';

export function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(base: Date, days: number): Date {
  const next = new Date(base);
  next.setDate(next.getDate() + days);
  return next;
}

export function getTodayIso(): string {
  return formatIsoDate(new Date());
}

export const MEMBER_COLORS: Record<
  MemberColorKey,
  {
    label: string;
    dot: string;
    softBg: string;
    softText: string;
    ring: string;
  }
> = {
  sage: {
    label: 'Verde Salvia',
    dot: 'bg-[#2D6A4F]',
    softBg: 'bg-[#E8F3ED]',
    softText: 'text-[#1E4B37]',
    ring: 'ring-[#2D6A4F]',
  },
  blue: {
    label: 'Azul Suave',
    dot: 'bg-[#2B5B84]',
    softBg: 'bg-[#EBF3FA]',
    softText: 'text-[#1D4363]',
    ring: 'ring-[#2B5B84]',
  },
  amber: {
    label: 'Ámbar Cálido',
    dot: 'bg-[#B46916]',
    softBg: 'bg-[#FEF4E6]',
    softText: 'text-[#7C460B]',
    ring: 'ring-[#B46916]',
  },
  plum: {
    label: 'Ciruela Suave',
    dot: 'bg-[#6D466B]',
    softBg: 'bg-[#F4EEF4]',
    softText: 'text-[#4E304C]',
    ring: 'ring-[#6D466B]',
  },
  teal: {
    label: 'Verde Agua',
    dot: 'bg-[#1D7874]',
    softBg: 'bg-[#E6F4F3]',
    softText: 'text-[#145552]',
    ring: 'ring-[#1D7874]',
  },
};

export function createSeedFamilyDataset(familyId = 'familia-demo', email = 'familia@nido.casa'): FamilyDataset {
  const scopeId = (rawId: string) =>
    familyId === 'familia-demo' ? rawId : `${familyId}_${rawId}`;

  const mamaId = scopeId('m-mama');
  const papaId = scopeId('m-papa');
  const abuelaId = scopeId('m-abuela');
  const mateoId = scopeId('m-mateo');

  const now = new Date();
  const today = formatIsoDate(now);
  const tomorrow = formatIsoDate(addDays(now, 1));
  const in2Days = formatIsoDate(addDays(now, 2));
  const in3Days = formatIsoDate(addDays(now, 3));
  const in5Days = formatIsoDate(addDays(now, 5));
  const in14Days = formatIsoDate(addDays(now, 14));

  // Fecha de nacimiento de Abuela ajustada para que falten exactamente 5 días para su cumple
  const abuelaBirthdayDate = addDays(now, 5);
  const abuelaBirthIso = `1957-${String(abuelaBirthdayDate.getMonth() + 1).padStart(2, '0')}-${String(
    abuelaBirthdayDate.getDate()
  ).padStart(2, '0')}`;

  return {
    family: {
      id: familyId,
      name: 'Familia García',
      email,
      createdAt: new Date().toISOString(),
    },
    members: [
      {
        id: mamaId,
        familyId,
        name: 'Laura',
        relation: 'Mamá',
        role: 'admin',
        avatarUrl: '/src/assets/images/avatar_mama_1796229342091.jpg',
        color: 'sage',
        largeView: false,
        pinEnabled: true,
        pinCode: '1234',
        birthDate: '1986-04-18',
      },
      {
        id: papaId,
        familyId,
        name: 'Martín',
        relation: 'Papá',
        role: 'admin',
        avatarUrl: '/src/assets/images/avatar_papa_1796229342703.jpg',
        color: 'blue',
        largeView: false,
        pinEnabled: false,
        pinCode: '0000',
        birthDate: '1984-09-10',
      },
      {
        id: abuelaId,
        familyId,
        name: 'Abuela Rosa',
        relation: 'Abuela',
        role: 'admin',
        avatarUrl: '/src/assets/images/avatar_abuela_1796229343081.jpg',
        color: 'amber',
        largeView: true,
        pinEnabled: false,
        pinCode: '0000',
        birthDate: abuelaBirthIso,
      },
      {
        id: mateoId,
        familyId,
        name: 'Mateo',
        relation: 'Hijo',
        role: 'child',
        avatarUrl: '/src/assets/images/avatar_mateo_1796229344243.jpg',
        color: 'teal',
        largeView: false,
        pinEnabled: false,
        pinCode: '0000',
        birthDate: '2015-07-22',
      },
    ],
    availability: [
      {
        id: scopeId('av-mama-today'),
        familyId,
        memberId: mamaId,
        date: today,
        slots: { manana: false, tarde: true, noche: true },
      },
      {
        id: scopeId('av-papa-today'),
        familyId,
        memberId: papaId,
        date: today,
        slots: { manana: true, tarde: false, noche: true },
      },
      {
        id: scopeId('av-abuela-today'),
        familyId,
        memberId: abuelaId,
        date: today,
        slots: { manana: true, tarde: true, noche: false },
      },
      {
        id: scopeId('av-mama-tomorrow'),
        familyId,
        memberId: mamaId,
        date: tomorrow,
        slots: { manana: true, tarde: true, noche: true },
      },
      {
        id: scopeId('av-papa-tomorrow'),
        familyId,
        memberId: papaId,
        date: tomorrow,
        slots: { manana: false, tarde: true, noche: true },
      },
    ],
    transports: [
      {
        id: scopeId('tr-1'),
        familyId,
        title: 'Buscar a Mateo en el colegio',
        forMemberId: mateoId,
        assignedToId: null,
        date: today,
        time: '16:30',
        slot: 'tarde',
        location: 'Escuela San Martín · Av. Libertador 1420',
        notes: 'Salir 15 minutos antes por el tráfico de la tarde.',
        completed: false,
      },
      {
        id: scopeId('tr-2'),
        familyId,
        title: 'Llevar a Mateo a práctica de fútbol',
        forMemberId: mateoId,
        assignedToId: papaId,
        date: today,
        time: '18:15',
        slot: 'noche',
        location: 'Club Deportivo Barrio Norte',
        notes: 'Llevar botella de agua y botines.',
        completed: false,
      },
      {
        id: scopeId('tr-3'),
        familyId,
        title: 'Acompañar a Abuela Rosa al control médico',
        forMemberId: abuelaId,
        assignedToId: mamaId,
        date: tomorrow,
        time: '09:00',
        slot: 'manana',
        location: 'Centro Médico del Parque · Piso 2',
        notes: 'Pasar a buscarla por su casa a las 08:40 hs.',
        completed: false,
      },
      {
        id: scopeId('tr-4'),
        familyId,
        title: 'Buscar torta para el cumple de la Abuela',
        forMemberId: abuelaId,
        assignedToId: null,
        date: in5Days,
        time: '11:30',
        slot: 'manana',
        location: 'Confitería La Dulce · Calle Sarmiento 310',
        notes: 'Pedido a nombre de Laura.',
        completed: false,
      },
    ],
    events: [
      {
        id: scopeId('ev-1'),
        familyId,
        title: 'Reunión de padres de 5.º grado',
        date: today,
        time: '19:00',
        memberId: mateoId,
        category: 'colegio',
        location: 'Aula 5B · Escuela San Martín',
        notes: 'Se entregan boletines del trimestre.',
      },
      {
        id: scopeId('ev-2'),
        familyId,
        title: 'Cena familiar de pastas',
        date: in2Days,
        time: '20:30',
        memberId: mamaId,
        category: 'familia',
        location: 'Casa familiar',
        notes: 'Traer helado de postre.',
      },
      {
        id: scopeId('ev-3'),
        familyId,
        title: 'Clase de cerámica de Abuela Rosa',
        date: in3Days,
        time: '15:00',
        memberId: abuelaId,
        category: 'actividad',
        location: 'Taller Cultural del Barrio',
      },
      {
        id: scopeId('ev-4'),
        familyId,
        title: 'Cumpleaños de Abuela Rosa (¡69 años!)',
        date: in5Days,
        time: '13:00',
        memberId: abuelaId,
        category: 'cumpleanos',
        location: 'Almuerzo en casa con toda la familia',
        notes: 'Recordar sacar muchas fotos en el jardín.',
      },
      {
        id: scopeId('ev-5'),
        familyId,
        title: 'Muestra de fin de año en el club',
        date: in14Days,
        time: '17:00',
        memberId: mateoId,
        category: 'actividad',
        location: 'Polideportivo Municipal',
      },
    ],
    medicalAppointments: [
      {
        id: scopeId('med-1'),
        familyId,
        patientId: abuelaId,
        doctorName: 'Dra. Beatriz Gómez',
        specialty: 'Cardiología · Control anual',
        date: tomorrow,
        time: '09:30',
        address: 'Av. Santa Fe 2840, Consultorio 4',
        companionId: mamaId,
        importantReminder: 'Ir en ayunas y llevar la lista actual de medicamentos.',
      },
      {
        id: scopeId('med-2'),
        familyId,
        patientId: mateoId,
        doctorName: 'Dr. Nicolás Pereyra',
        specialty: 'Pediatría · Apto físico escolar',
        date: in3Days,
        time: '10:45',
        address: 'Calle Córdoba 1150, Planta Baja',
        companionId: papaId,
        importantReminder: 'Llevar libreta de vacunación y ficha del club.',
      },
    ],
    shoppingList: [
      {
        id: scopeId('shop-1'),
        familyId,
        name: 'Leche descremada (2 litros)',
        checked: false,
        addedById: mamaId,
        createdAt: new Date().toISOString(),
      },
      {
        id: scopeId('shop-2'),
        familyId,
        name: 'Pan integral recién horneado',
        checked: false,
        addedById: abuelaId,
        createdAt: new Date().toISOString(),
      },
      {
        id: scopeId('shop-3'),
        familyId,
        name: 'Manzanas rojas y bananas',
        checked: false,
        addedById: mateoId,
        createdAt: new Date().toISOString(),
      },
      {
        id: scopeId('shop-4'),
        familyId,
        name: 'Queso cremoso para las pastas',
        checked: true,
        addedById: papaId,
        createdAt: new Date().toISOString(),
      },
    ],
    giftList: [
      {
        id: scopeId('gift-1'),
        familyId,
        recipientId: abuelaId,
        title: 'Bufanda de lana suave color crema',
        occasion: 'Cumpleaños de Abuela',
        budget: 28000,
        status: 'comprado',
        buyerId: mamaId,
        addedById: mamaId,
        notes: 'Ya está envuelta en el placard del estudio.',
      },
      {
        id: scopeId('gift-2'),
        familyId,
        recipientId: abuelaId,
        title: 'Álbum impreso con fotos del último viaje',
        occasion: 'Cumpleaños de Abuela',
        budget: 22000,
        status: 'idea',
        buyerId: null,
        addedById: papaId,
      },
      {
        id: scopeId('gift-3'),
        familyId,
        recipientId: mateoId,
        title: 'Pelota de fútbol número 4 oficial',
        occasion: 'Navidad',
        budget: 35000,
        status: 'comprado',
        buyerId: papaId,
        addedById: mateoId,
        notes: 'Mateo no debe ver que ya fue comprada.',
      },
      {
        id: scopeId('gift-4'),
        familyId,
        recipientId: mateoId,
        title: 'Libro de aventuras espaciales ilustrado',
        occasion: 'Navidad',
        budget: 18500,
        status: 'idea',
        buyerId: null,
        addedById: mateoId,
      },
      {
        id: scopeId('gift-5'),
        familyId,
        recipientId: mamaId,
        title: 'Tetera de cerámica artesanal',
        occasion: 'Navidad',
        budget: 31000,
        status: 'idea',
        buyerId: null,
        addedById: abuelaId,
      },
    ],
    tasks: [
      {
        id: scopeId('task-1'),
        familyId,
        title: 'Sacar la bolsa de residuos reciclables',
        frequency: 'diaria',
        assignedToId: mateoId,
        completed: false,
        dueLabel: 'Hoy antes de las 20:00 hs',
      },
      {
        id: scopeId('task-2'),
        familyId,
        title: 'Regar las plantas del balcón',
        frequency: 'diaria',
        assignedToId: abuelaId,
        completed: true,
        dueLabel: 'Hoy por la mañana',
      },
      {
        id: scopeId('task-3'),
        familyId,
        title: 'Pagar factura de luz e internet',
        frequency: 'semanal',
        assignedToId: papaId,
        completed: false,
        dueLabel: 'Esta semana',
      },
      {
        id: scopeId('task-4'),
        familyId,
        title: 'Ordenar la mochila y uniforme del colegio',
        frequency: 'diaria',
        assignedToId: mateoId,
        completed: false,
        dueLabel: 'Hoy por la noche',
      },
      {
        id: scopeId('task-5'),
        familyId,
        title: 'Preparar viandas escolares para mañana',
        frequency: 'diaria',
        assignedToId: mamaId,
        completed: false,
        dueLabel: 'Hoy a la noche',
      },
    ],
    santaDraw: null,
  };
}
