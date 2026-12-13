export interface Exercise {
  id: string;
  name: string;
  group: string;
  weights: 0 | 1 | 2;
  perSide: boolean;
  aliases: string;
  cue: string;
  image: string;
}

type Row = [
  id: string,
  name: string,
  group: string,
  weights: 0 | 1 | 2,
  aliases: string,
  cue: string,
  perSide?: boolean,
];

const sheets: Record<string, Row[]> = {
  pecho: [
    [
      'press',
      'Press de banca plano',
      'Pecho',
      2,
      'press pecho normal bench press',
      'Tumbado en banco plano, empuja las dos mancuernas sobre el pecho.',
    ],
    [
      'inclinado',
      'Press de banca inclinado',
      'Pecho',
      2,
      'press inclinado superior',
      'Con el respaldo elevado, empuja las mancuernas sobre la parte alta del pecho.',
    ],
    [
      'declinado',
      'Press de banca declinado',
      'Pecho',
      2,
      'press declinado inferior',
      'La cabeza queda más baja que la cadera al empujar las mancuernas.',
    ],
    [
      'aperturas',
      'Aperturas de pecho',
      'Pecho',
      2,
      'fly pectorales',
      'Abre los brazos en arco y vuelve a juntar las mancuernas sobre el pecho.',
    ],
    [
      'pullover',
      'Pullover con mancuerna',
      'Espalda',
      1,
      'pull-over pull over pecho dorsal',
      'Sujeta una mancuerna con ambas manos y llévala desde detrás de la cabeza hasta encima del pecho.',
    ],
    [
      'suelo',
      'Press de pecho en el suelo',
      'Pecho',
      2,
      'floor press',
      'Tumbado en el suelo, extiende los brazos desde los codos apoyados.',
    ],
  ],
  espalda: [
    [
      'remo1',
      'Remo a una mano',
      'Espalda',
      1,
      'remo unilateral una mancuerna un brazo dorsal',
      'Con la mano libre apoyada, lleva la mancuerna hacia la cadera.',
      true,
    ],
    [
      'remo2',
      'Remo con dos mancuernas',
      'Espalda',
      2,
      'remo inclinado bilateral dorsal',
      'Con el torso inclinado, tira de las dos mancuernas hacia los costados.',
    ],
    [
      'trapecio',
      'Encogimiento de hombros',
      'Espalda',
      2,
      'encogimientos de trapecios shrug',
      'Eleva los hombros con las mancuernas a los lados y los brazos extendidos.',
    ],
    [
      'dominada',
      'Dominadas pronas',
      'Espalda',
      0,
      'pull up barra',
      'Eleva el cuerpo hacia la barra con las palmas hacia delante.',
    ],
    [
      'supina',
      'Dominadas supinas',
      'Espalda',
      0,
      'chin up barra biceps',
      'Eleva el cuerpo con las palmas orientadas hacia ti.',
    ],
    [
      'remo-banco',
      'Remo con pecho apoyado',
      'Espalda',
      2,
      'banco inclinado dorsal',
      'Apoya el pecho en el banco inclinado y eleva ambas mancuernas hacia las costillas.',
    ],
  ],
  hombro: [
    [
      'neutro',
      'Press militar con agarre neutro',
      'Hombros',
      2,
      'press hombro martillo',
      'Empuja las mancuernas sobre la cabeza con las palmas enfrentadas.',
    ],
    [
      'prono',
      'Press militar con agarre prono',
      'Hombros',
      2,
      'press hombro pronacion',
      'Empuja las mancuernas sobre la cabeza con las palmas mirando al frente.',
    ],
    [
      'arnold',
      'Press Arnold',
      'Hombros',
      2,
      'rotacion',
      'Parte con las palmas hacia ti y gira las manos hacia delante al elevar las mancuernas.',
    ],
    [
      'laterales',
      'Elevaciones laterales',
      'Hombros',
      2,
      'deltoides',
      'Eleva las mancuernas hacia los lados a la altura de los hombros.',
    ],
    [
      'frontales',
      'Elevaciones frontales',
      'Hombros',
      2,
      'deltoides',
      'Eleva las dos mancuernas por delante del cuerpo.',
    ],
    [
      'pajaros',
      'Aperturas inversas (pájaros)',
      'Hombros',
      2,
      'elevaciones posteriores pajaro deltoides reverse fly',
      'Con el tronco inclinado hacia delante, abre los brazos hacia los lados.',
    ],
  ],
  brazos: [
    [
      'martillo',
      'Curl de bíceps martillo',
      'Bíceps',
      2,
      'neutro hammer',
      'Flexiona los codos manteniendo las palmas enfrentadas.',
    ],
    [
      'curl',
      'Curl de bíceps supino',
      'Bíceps',
      2,
      'supinacion fijo',
      'Mantén las palmas hacia arriba durante todo el recorrido.',
    ],
    [
      'giro',
      'Curl alterno con rotación',
      'Bíceps',
      1,
      'curl de biceps con giro neutro a supinacion',
      'Alterna los brazos y gira la palma de neutro a supino al subir cada mancuerna.',
      true,
    ],
    [
      'frances',
      'Press francés',
      'Tríceps',
      2,
      'extension tumbado rompecraneos skull crushers',
      'Tumbado en banco, flexiona los codos y vuelve a extender los brazos sobre el pecho.',
    ],
    [
      'extension',
      'Extensión de tríceps sobre la cabeza',
      'Tríceps',
      1,
      'copa dos manos',
      'Sujeta una mancuerna con ambas manos y extiende los codos desde detrás de la cabeza.',
    ],
    [
      'patada',
      'Patada de tríceps',
      'Tríceps',
      1,
      'kickback',
      'Con el torso inclinado y el codo junto al cuerpo, extiende el antebrazo hacia atrás.',
      true,
    ],
  ],
  flexiones: [
    [
      'flexion',
      'Flexiones clásicas',
      'Pecho',
      0,
      'push up lagartijas normales',
      'Apoya las manos a la anchura de los hombros. Baja el pecho y empuja el suelo.',
    ],
    [
      'cerradas',
      'Flexiones cerradas',
      'Pecho',
      0,
      'estrechas triceps',
      'Acerca las manos por dentro de la anchura de los hombros.',
    ],
    [
      'abiertas',
      'Flexiones abiertas',
      'Pecho',
      0,
      'anchas amplias',
      'Separa las manos más allá de la anchura de los hombros.',
    ],
    [
      'diamante',
      'Flexiones diamante',
      'Pecho',
      0,
      'triceps triangulo',
      'Junta los índices y los pulgares formando un rombo bajo el pecho.',
    ],
    [
      'flex-in',
      'Flexiones inclinadas',
      'Pecho',
      0,
      'banco manos elevadas',
      'Apoya las manos en un banco y deja los pies en el suelo.',
    ],
    [
      'flex-de',
      'Flexiones declinadas',
      'Pecho',
      0,
      'banco pies elevados',
      'Eleva los pies en un banco y coloca las manos en el suelo.',
    ],
  ],
  piernas: [
    [
      'sentadilla',
      'Sentadilla libre',
      'Piernas',
      0,
      'squats peso corporal cuadriceps',
      'Flexiona rodillas y caderas y vuelve a ponerte de pie.',
    ],
    [
      'copa',
      'Sentadilla de copa',
      'Piernas',
      1,
      'goblet squat cuadriceps',
      'Sujeta una mancuerna vertical junto al pecho mientras haces la sentadilla.',
    ],
    [
      'pistol',
      'Sentadilla a una pierna',
      'Piernas',
      0,
      'pistol squat pistola',
      'Baja sobre una pierna con la otra extendida hacia delante.',
      true,
    ],
    [
      'bulgara',
      'Sentadilla búlgara',
      'Piernas',
      2,
      'bulgarian split squat gluteos',
      'Apoya el pie trasero en el banco y flexiona la pierna delantera.',
      true,
    ],
    [
      'zancada',
      'Zancadas con mancuernas',
      'Piernas',
      2,
      'lunges desplantes estocadas',
      'Da un paso hacia delante, baja y regresa al punto de partida.',
      true,
    ],
    [
      'squat',
      'Sentadilla con dos mancuernas',
      'Piernas',
      2,
      'squats cuadriceps',
      'Sujeta una mancuerna a cada lado del cuerpo durante la sentadilla.',
    ],
  ],
  posterior: [
    [
      'gemelos',
      'Elevación de gemelos de pie',
      'Gemelos',
      2,
      'elevaciones pantorrillas talones piernas',
      'Eleva ambos talones de pie con las mancuernas a los lados.',
    ],
    [
      'sentado',
      'Elevación de gemelos sentado',
      'Gemelos',
      2,
      'elevaciones pantorrillas talones piernas',
      'Sentado, coloca las mancuernas sobre los muslos y eleva los talones.',
    ],
    [
      'nordico',
      'Curl nórdico',
      'Piernas',
      0,
      'caidas nordicas femoral isquiosurales nordic',
      'De rodillas, con los tobillos sujetos, inclina el cuerpo en bloque hacia delante.',
    ],
    [
      'puente',
      'Puente de glúteos',
      'Glúteos',
      0,
      'puentes cadera glute bridge',
      'Con espalda y pies en el suelo, eleva la cadera.',
    ],
    [
      'puente1',
      'Puente de glúteos a una pierna',
      'Glúteos',
      0,
      'puentes cadera unilateral',
      'Eleva la cadera con un solo pie apoyado en el suelo.',
      true,
    ],
    [
      'hip',
      'Hip thrust con mancuerna',
      'Glúteos',
      1,
      'puente empuje cadera',
      'Apoya la espalda alta en el banco y eleva la cadera con la mancuerna sobre la pelvis.',
    ],
  ],
  extra: [
    [
      'rumano',
      'Peso muerto rumano',
      'Piernas',
      2,
      'isquios gluteos rdl deadlift',
      'Desplaza la cadera hacia atrás y baja las mancuernas junto a las piernas.',
    ],
    [
      'rumano1',
      'Peso muerto a una pierna',
      'Piernas',
      2,
      'rumano isquios gluteos unilateral',
      'Inclina el torso mientras llevas la pierna libre hacia atrás.',
      true,
    ],
    [
      'subida',
      'Subida al cajón',
      'Piernas',
      2,
      'step up banco escalon',
      'Sube al cajón con una mancuerna en cada mano.',
      true,
    ],
    [
      'crunch',
      'Encogimiento abdominal',
      'Abdomen',
      0,
      'crunch abdominales core',
      'Tumbado boca arriba, despega los hombros del suelo.',
    ],
    [
      'ruso',
      'Giros rusos',
      'Abdomen',
      1,
      'russian twist abdominales core',
      'Sentado, rota el tronco llevando la mancuerna a cada lado.',
      true,
    ],
    [
      'concentrado',
      'Curl concentrado',
      'Bíceps',
      1,
      'curl biceps concentracion',
      'Sentado, apoya el brazo por dentro del muslo y flexiona el codo.',
      true,
    ],
  ],
};

export const catalog: Exercise[] = Object.entries(sheets).flatMap(([sheet, rows]) =>
  rows.map(([id, name, group, weights, aliases, cue, perSide = false], i) => ({
    id,
    name,
    group,
    weights,
    aliases,
    cue,
    perSide,
    image: 'images/' + sheet + '-' + i + '.webp',
  })),
);
export const exercises = Object.fromEntries(catalog.map((e) => [e.id, e]));
export const groups = [...new Set(catalog.map((e) => e.group))];
export function equipment(e: Exercise) {
  return e.weights === 2 || e.id === 'giro' ? 'Mancuernas' : e.weights ? 'Mancuerna' : 'Peso corporal';
}
export function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/-/g, ' ');
}
export function matches(e: Exercise, query: string) {
  const keys = normalize([e.name, e.group, e.aliases, equipment(e)].join(' '));
  return normalize(query)
    .trim()
    .split(/\s+/)
    .every((word) => keys.includes(word));
}
