import { en } from './i18n/en.ts';
import { es } from './i18n/es.ts';

type Localized = { en: string; es: string };
type Group = 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'legs' | 'calves' | 'glutes' | 'core';

export interface Exercise {
  id: string;
  name: Localized;
  group: Group;
  weights: 0 | 1 | 2;
  perSide: boolean;
  unit: 'reps' | 'seconds';
  aliases: string;
  cue: Localized;
  image: string;
}

type Row = [
  id: string,
  name: Localized,
  group: Group,
  weights: 0 | 1 | 2,
  aliases: string,
  cue: Localized,
  perSide?: boolean,
  unit?: Exercise['unit'],
];

const sheets: Record<string, Row[]> = {
  pecho: [
    [
      'press',
      { en: 'Flat dumbbell bench press', es: 'Press de banca plano' },
      'chest',
      2,
      'press pecho normal bench press flat press pecs',
      {
        en: 'Lie on a flat bench and press both dumbbells up over your chest.',
        es: 'Tumbado en banco plano, empuja las dos mancuernas sobre el pecho.',
      },
    ],
    [
      'inclinado',
      { en: 'Incline dumbbell bench press', es: 'Press de banca inclinado' },
      'chest',
      2,
      'press inclinado superior upper chest pecs',
      {
        en: 'With the backrest raised, press the dumbbells up over your upper chest.',
        es: 'Con el respaldo elevado, empuja las mancuernas sobre la parte alta del pecho.',
      },
    ],
    [
      'declinado',
      { en: 'Decline dumbbell bench press', es: 'Press de banca declinado' },
      'chest',
      2,
      'press declinado inferior lower chest pecs',
      {
        en: 'Press the dumbbells up with your head lower than your hips.',
        es: 'La cabeza queda más baja que la cadera al empujar las mancuernas.',
      },
    ],
    [
      'aperturas',
      { en: 'Dumbbell chest fly', es: 'Aperturas de pecho' },
      'chest',
      2,
      'fly pectorales flyes pecs',
      {
        en: 'Open your arms in an arc, then bring the dumbbells together over your chest.',
        es: 'Abre los brazos en arco y vuelve a juntar las mancuernas sobre el pecho.',
      },
    ],
    [
      'pullover',
      { en: 'Dumbbell pullover', es: 'Pullover con mancuerna' },
      'back',
      1,
      'pull-over pull over pecho dorsal lats chest',
      {
        en: 'Hold one dumbbell with both hands and bring it from behind your head to above your chest.',
        es: 'Sujeta una mancuerna con ambas manos y llévala desde detrás de la cabeza hasta encima del pecho.',
      },
    ],
    [
      'suelo',
      { en: 'Dumbbell floor press', es: 'Press de pecho en el suelo' },
      'chest',
      2,
      'floor press pecs',
      {
        en: 'Lie on the floor with your elbows resting on it, then straighten your arms.',
        es: 'Tumbado en el suelo, extiende los brazos desde los codos apoyados.',
      },
    ],
  ],
  espalda: [
    [
      'remo1',
      { en: 'Single-arm dumbbell row', es: 'Remo a una mano' },
      'back',
      1,
      'remo unilateral una mancuerna un brazo dorsal one arm unilateral lats',
      {
        en: 'Support yourself with your free hand and pull the dumbbell toward your hip.',
        es: 'Con la mano libre apoyada, lleva la mancuerna hacia la cadera.',
      },
      true,
    ],
    [
      'remo2',
      { en: 'Bent-over dumbbell row', es: 'Remo con dos mancuernas' },
      'back',
      2,
      'remo inclinado bilateral dorsal two arm lats',
      {
        en: 'Lean forward and pull both dumbbells toward your sides.',
        es: 'Con el torso inclinado, tira de las dos mancuernas hacia los costados.',
      },
    ],
    [
      'trapecio',
      { en: 'Dumbbell shrug', es: 'Encogimiento de hombros' },
      'back',
      2,
      'encogimientos de trapecios shrug traps trapezius shrugs',
      {
        en: 'With your arms straight and the dumbbells at your sides, raise your shoulders.',
        es: 'Eleva los hombros con las mancuernas a los lados y los brazos extendidos.',
      },
    ],
    [
      'dominada',
      { en: 'Overhand pull-up', es: 'Dominadas pronas' },
      'back',
      0,
      'pull up barra pullups pull ups pronated bar lats',
      {
        en: 'Pull yourself up toward the bar with your palms facing away from you.',
        es: 'Eleva el cuerpo hacia la barra con las palmas hacia delante.',
      },
    ],
    [
      'supina',
      { en: 'Chin-up', es: 'Dominadas supinas' },
      'back',
      0,
      'chin up barra biceps chinups chin ups underhand supinated pull up',
      {
        en: 'Pull yourself up with your palms facing you.',
        es: 'Eleva el cuerpo con las palmas orientadas hacia ti.',
      },
    ],
    [
      'remo-banco',
      { en: 'Chest-supported row', es: 'Remo con pecho apoyado' },
      'back',
      2,
      'banco inclinado dorsal incline bench lats',
      {
        en: 'Rest your chest on an incline bench and pull both dumbbells toward your ribs.',
        es: 'Apoya el pecho en el banco inclinado y eleva ambas mancuernas hacia las costillas.',
      },
    ],
  ],
  hombro: [
    [
      'neutro',
      { en: 'Neutral-grip shoulder press', es: 'Press militar con agarre neutro' },
      'shoulders',
      2,
      'press hombro martillo military overhead hammer delts',
      {
        en: 'Press the dumbbells overhead with your palms facing each other.',
        es: 'Empuja las mancuernas sobre la cabeza con las palmas enfrentadas.',
      },
    ],
    [
      'prono',
      { en: 'Overhand shoulder press', es: 'Press militar con agarre prono' },
      'shoulders',
      2,
      'press hombro pronacion military overhead pronated delts',
      {
        en: 'Press the dumbbells overhead with your palms facing forward.',
        es: 'Empuja las mancuernas sobre la cabeza con las palmas mirando al frente.',
      },
    ],
    [
      'arnold',
      { en: 'Arnold press', es: 'Press Arnold' },
      'shoulders',
      2,
      'rotacion rotation delts',
      {
        en: 'Start with your palms facing you and turn them forward as you raise the dumbbells.',
        es: 'Parte con las palmas hacia ti y gira las manos hacia delante al elevar las mancuernas.',
      },
    ],
    [
      'laterales',
      { en: 'Lateral raise', es: 'Elevaciones laterales' },
      'shoulders',
      2,
      'deltoides side delts raises',
      {
        en: 'Raise the dumbbells out to your sides to shoulder height.',
        es: 'Eleva las mancuernas hacia los lados a la altura de los hombros.',
      },
    ],
    [
      'frontales',
      { en: 'Front raise', es: 'Elevaciones frontales' },
      'shoulders',
      2,
      'deltoides anterior delts raises',
      { en: 'Raise both dumbbells in front of you.', es: 'Eleva las dos mancuernas por delante del cuerpo.' },
    ],
    [
      'pajaros',
      { en: 'Reverse fly', es: 'Aperturas inversas (pájaros)' },
      'shoulders',
      2,
      'elevaciones posteriores pajaro deltoides reverse fly rear delt flyes bent over',
      {
        en: 'Lean forward and open your arms out to the sides.',
        es: 'Con el tronco inclinado hacia delante, abre los brazos hacia los lados.',
      },
    ],
  ],
  brazos: [
    [
      'martillo',
      { en: 'Hammer curl', es: 'Curl de bíceps martillo' },
      'biceps',
      2,
      'neutro hammer neutral grip',
      {
        en: 'Bend your elbows with your palms facing each other.',
        es: 'Flexiona los codos manteniendo las palmas enfrentadas.',
      },
    ],
    [
      'curl',
      { en: 'Supinated biceps curl', es: 'Curl de bíceps supino' },
      'biceps',
      2,
      'supinacion fijo underhand',
      {
        en: 'Keep your palms facing up throughout the movement.',
        es: 'Mantén las palmas hacia arriba durante todo el recorrido.',
      },
    ],
    [
      'giro',
      { en: 'Alternating curl with rotation', es: 'Curl alterno con rotación' },
      'biceps',
      1,
      'curl de biceps con giro neutro a supinacion supinating twist',
      {
        en: 'Alternate arms, turning each palm from a neutral position to face up as you lift.',
        es: 'Alterna los brazos y gira la palma de neutro a supino al subir cada mancuerna.',
      },
      true,
    ],
    [
      'frances',
      { en: 'Lying triceps extension', es: 'Press francés' },
      'triceps',
      2,
      'extension tumbado rompecraneos skull crushers french press skullcrusher',
      {
        en: 'Lie on a bench, bend your elbows, then straighten your arms over your chest.',
        es: 'Tumbado en banco, flexiona los codos y vuelve a extender los brazos sobre el pecho.',
      },
    ],
    [
      'extension',
      { en: 'Overhead triceps extension', es: 'Extensión de tríceps sobre la cabeza' },
      'triceps',
      1,
      'copa dos manos two hands',
      {
        en: 'Hold one dumbbell with both hands behind your head and straighten your elbows.',
        es: 'Sujeta una mancuerna con ambas manos y extiende los codos desde detrás de la cabeza.',
      },
    ],
    [
      'patada',
      { en: 'Triceps kickback', es: 'Patada de tríceps' },
      'triceps',
      1,
      'kickback one arm',
      {
        en: 'Lean forward with your elbow close to your side and extend your forearm backward.',
        es: 'Con el torso inclinado y el codo junto al cuerpo, extiende el antebrazo hacia atrás.',
      },
      true,
    ],
  ],
  flexiones: [
    [
      'flexion',
      { en: 'Standard push-up', es: 'Flexiones clásicas' },
      'chest',
      0,
      'push up lagartijas normales classic pushups push ups',
      {
        en: 'Place your hands shoulder-width apart. Lower your chest, then push the floor away.',
        es: 'Apoya las manos a la anchura de los hombros. Baja el pecho y empuja el suelo.',
      },
    ],
    [
      'cerradas',
      { en: 'Close-grip push-up', es: 'Flexiones cerradas' },
      'chest',
      0,
      'estrechas triceps narrow pushups push ups triceps',
      {
        en: 'Place your hands closer together than shoulder width.',
        es: 'Acerca las manos por dentro de la anchura de los hombros.',
      },
    ],
    [
      'abiertas',
      { en: 'Wide-grip push-up', es: 'Flexiones abiertas' },
      'chest',
      0,
      'anchas amplias pushups push ups',
      {
        en: 'Place your hands wider than shoulder width.',
        es: 'Separa las manos más allá de la anchura de los hombros.',
      },
    ],
    [
      'diamante',
      { en: 'Diamond push-up', es: 'Flexiones diamante' },
      'chest',
      0,
      'triceps triangulo triangle pushups push ups',
      {
        en: 'Touch your thumbs and index fingers together to form a diamond under your chest.',
        es: 'Junta los índices y los pulgares formando un rombo bajo el pecho.',
      },
    ],
    [
      'flex-in',
      { en: 'Incline push-up', es: 'Flexiones inclinadas' },
      'chest',
      0,
      'banco manos elevadas hands elevated pushups push ups',
      {
        en: 'Place your hands on a bench and keep your feet on the floor.',
        es: 'Apoya las manos en un banco y deja los pies en el suelo.',
      },
    ],
    [
      'flex-de',
      { en: 'Decline push-up', es: 'Flexiones declinadas' },
      'chest',
      0,
      'banco pies elevados feet elevated pushups push ups',
      {
        en: 'Raise your feet onto a bench and place your hands on the floor.',
        es: 'Eleva los pies en un banco y coloca las manos en el suelo.',
      },
    ],
  ],
  piernas: [
    [
      'sentadilla',
      { en: 'Bodyweight squat', es: 'Sentadilla libre' },
      'legs',
      0,
      'squats peso corporal cuadriceps air squat quads',
      {
        en: 'Bend your knees and hips, then stand back up.',
        es: 'Flexiona rodillas y caderas y vuelve a ponerte de pie.',
      },
    ],
    [
      'copa',
      { en: 'Goblet squat', es: 'Sentadilla de copa' },
      'legs',
      1,
      'goblet squat cuadriceps quads',
      {
        en: 'Hold one dumbbell upright against your chest as you squat.',
        es: 'Sujeta una mancuerna vertical junto al pecho mientras haces la sentadilla.',
      },
    ],
    [
      'pistol',
      { en: 'Pistol squat', es: 'Sentadilla a una pierna' },
      'legs',
      0,
      'pistol squat pistola single leg one leg quads',
      {
        en: 'Squat on one leg with the other extended in front of you.',
        es: 'Baja sobre una pierna con la otra extendida hacia delante.',
      },
      true,
    ],
    [
      'bulgara',
      { en: 'Bulgarian split squat', es: 'Sentadilla búlgara' },
      'legs',
      2,
      'bulgarian split squat gluteos glutes quads',
      {
        en: 'Rest your rear foot on a bench and bend your front leg.',
        es: 'Apoya el pie trasero en el banco y flexiona la pierna delantera.',
      },
      true,
    ],
    [
      'zancada',
      { en: 'Dumbbell lunge', es: 'Zancadas con mancuernas' },
      'legs',
      2,
      'lunges desplantes estocadas forward quads',
      {
        en: 'Step forward, lower yourself, then return to the starting position.',
        es: 'Da un paso hacia delante, baja y regresa al punto de partida.',
      },
      true,
    ],
    [
      'squat',
      { en: 'Dumbbell squat', es: 'Sentadilla con dos mancuernas' },
      'legs',
      2,
      'squats cuadriceps quads',
      {
        en: 'Hold a dumbbell at each side as you squat.',
        es: 'Sujeta una mancuerna a cada lado del cuerpo durante la sentadilla.',
      },
    ],
  ],
  posterior: [
    [
      'gemelos',
      { en: 'Standing calf raise', es: 'Elevación de gemelos de pie' },
      'calves',
      2,
      'elevaciones pantorrillas talones piernas legs raises',
      {
        en: 'Stand with the dumbbells at your sides and raise both heels.',
        es: 'Eleva ambos talones de pie con las mancuernas a los lados.',
      },
    ],
    [
      'sentado',
      { en: 'Seated calf raise', es: 'Elevación de gemelos sentado' },
      'calves',
      2,
      'elevaciones pantorrillas talones piernas legs raises',
      {
        en: 'Sit down, rest the dumbbells on your thighs and raise your heels.',
        es: 'Sentado, coloca las mancuernas sobre los muslos y eleva los talones.',
      },
    ],
    [
      'nordico',
      { en: 'Nordic hamstring curl', es: 'Curl nórdico' },
      'legs',
      0,
      'caidas nordicas femoral isquiosurales nordic hamstrings',
      {
        en: 'Kneel with your ankles secured and lean forward, keeping your body in a straight line.',
        es: 'De rodillas, con los tobillos sujetos, inclina el cuerpo en bloque hacia delante.',
      },
    ],
    [
      'puente',
      { en: 'Glute bridge', es: 'Puente de glúteos' },
      'glutes',
      0,
      'puentes cadera glute bridge hip',
      {
        en: 'Lie on your back with your feet flat on the floor and raise your hips.',
        es: 'Con espalda y pies en el suelo, eleva la cadera.',
      },
    ],
    [
      'puente1',
      { en: 'Single-leg glute bridge', es: 'Puente de glúteos a una pierna' },
      'glutes',
      0,
      'puentes cadera unilateral hip one leg',
      {
        en: 'Raise your hips with just one foot on the floor.',
        es: 'Eleva la cadera con un solo pie apoyado en el suelo.',
      },
      true,
    ],
    [
      'hip',
      { en: 'Dumbbell hip thrust', es: 'Hip thrust con mancuerna' },
      'glutes',
      1,
      'puente empuje cadera glute bridge',
      {
        en: 'Rest your upper back on a bench and raise your hips with the dumbbell across your pelvis.',
        es: 'Apoya la espalda alta en el banco y eleva la cadera con la mancuerna sobre la pelvis.',
      },
    ],
  ],
  extra: [
    [
      'rumano',
      { en: 'Romanian deadlift', es: 'Peso muerto rumano' },
      'legs',
      2,
      'isquios gluteos rdl deadlift hamstrings glutes',
      {
        en: 'Push your hips back and lower the dumbbells close to your legs.',
        es: 'Desplaza la cadera hacia atrás y baja las mancuernas junto a las piernas.',
      },
    ],
    [
      'rumano1',
      { en: 'Single-leg deadlift', es: 'Peso muerto a una pierna' },
      'legs',
      2,
      'rumano isquios gluteos unilateral romanian rdl hamstrings glutes one leg',
      {
        en: 'Lean forward as you extend your free leg behind you.',
        es: 'Inclina el torso mientras llevas la pierna libre hacia atrás.',
      },
      true,
    ],
    [
      'subida',
      { en: 'Box step-up', es: 'Subida al cajón' },
      'legs',
      2,
      'step up banco escalon bench stepup',
      {
        en: 'Step onto the box with a dumbbell in each hand.',
        es: 'Sube al cajón con una mancuerna en cada mano.',
      },
      true,
    ],
    [
      'crunch',
      { en: 'Abdominal crunch', es: 'Crunch abdominal' },
      'core',
      0,
      'encogimiento abdominal crunches normales clasicos standard regular',
      {
        en: 'Lie on your back and lift your shoulders off the floor.',
        es: 'Tumbado boca arriba, despega los hombros del suelo.',
      },
    ],
    [
      'ruso',
      { en: 'Russian twist', es: 'Giros rusos' },
      'core',
      1,
      'russian twists oblicuos obliques',
      {
        en: 'Sit down and twist your torso to bring the dumbbell to each side.',
        es: 'Sentado, rota el tronco llevando la mancuerna a cada lado.',
      },
      true,
    ],
    [
      'concentrado',
      { en: 'Concentration curl', es: 'Curl concentrado' },
      'biceps',
      1,
      'curl biceps concentracion single arm',
      {
        en: 'Sit down, brace your upper arm against your inner thigh and bend your elbow.',
        es: 'Sentado, apoya el brazo por dentro del muslo y flexiona el codo.',
      },
      true,
    ],
  ],
  planchas: [
    [
      'plancha',
      { en: 'Forearm plank', es: 'Plancha frontal' },
      'core',
      0,
      'planchas normales clasicas antebrazos codos abdominal isometrica standard elbow planks',
      {
        en: 'Rest on your forearms and toes. Keep your elbows under your shoulders and your body straight.',
        es: 'Apoya los antebrazos y las puntas de los pies. Mantén los codos bajo los hombros y el cuerpo recto.',
      },
      false,
      'seconds',
    ],
    [
      'plancha-lateral',
      { en: 'Side plank', es: 'Plancha lateral' },
      'core',
      0,
      'planchas laterales oblicuos antebrazo side planks obliques',
      {
        en: 'Lie on your side with your elbow under your shoulder. Lift your hips and hold a straight line.',
        es: 'De lado, apoya el codo bajo el hombro. Eleva la cadera y mantén el cuerpo alineado.',
      },
      true,
      'seconds',
    ],
    [
      'plancha-alta',
      { en: 'High plank', es: 'Plancha alta' },
      'core',
      0,
      'planchas altas manos brazos extendidos straight arm planks',
      {
        en: 'Place your palms under your shoulders. Keep your arms straight and your hips in line with your heels and shoulders.',
        es: 'Apoya las manos bajo los hombros. Mantén los brazos extendidos y alinea hombros, cadera y talones.',
      },
      false,
      'seconds',
    ],
    [
      'plancha-inversa',
      { en: 'Reverse plank', es: 'Plancha inversa' },
      'core',
      0,
      'planchas invertidas inversas boca arriba reverse planks',
      {
        en: 'Face up with your weight on your palms and heels. Lift your hips and keep your legs straight.',
        es: 'Boca arriba, apoya las manos y los talones. Eleva la cadera y mantén las piernas estiradas.',
      },
      false,
      'seconds',
    ],
    [
      'barco',
      { en: 'Boat pose', es: 'Barco' },
      'core',
      0,
      'postura del barco barca navasana yoga v sit hold equilibrio',
      {
        en: 'Balance on your sit bones. Lean back, lift both legs into a V and reach forward with both arms.',
        es: 'Sentado, inclina el tronco hacia atrás y eleva las piernas para formar una V. Extiende los brazos al frente.',
      },
      false,
      'seconds',
    ],
    [
      'hollow',
      { en: 'Hollow body hold', es: 'Hollow hold' },
      'core',
      0,
      'hollow body posicion hueca banana barquito isometrico',
      {
        en: 'Press your lower back into the floor. Lift your shoulders and legs slightly and reach overhead.',
        es: 'Mantén la zona lumbar pegada al suelo. Eleva un poco los hombros y las piernas y estira los brazos junto a las orejas.',
      },
      false,
      'seconds',
    ],
  ],
  abdominales: [
    [
      'crunch-lateral',
      { en: 'Side crunch', es: 'Crunch lateral' },
      'core',
      0,
      'crunches laterales encogimientos oblicuos oblique crunches',
      {
        en: 'Lie on your side with your knees bent. Bring your upper ribs toward your hip, then lower slowly.',
        es: 'Túmbate de lado con las rodillas flexionadas. Acerca las costillas a la cadera y baja despacio.',
      },
      true,
    ],
    [
      'crunch-inverso',
      { en: 'Reverse crunch', es: 'Crunch inverso' },
      'core',
      0,
      'crunches inversos invertidos encogimiento inferior reverse crunches',
      {
        en: 'Lie on your back. Draw your bent knees toward your chest, curling your hips off the floor.',
        es: 'Boca arriba, acerca las rodillas flexionadas al pecho y despega ligeramente la cadera del suelo.',
      },
    ],
    [
      'bicicleta',
      { en: 'Bicycle crunch', es: 'Crunch bicicleta' },
      'core',
      0,
      'crunches cruzados oblicuos pedaleo bicycle crunches cross body obliques',
      {
        en: 'Bring one shoulder toward the opposite knee as you extend the other leg. Alternate sides.',
        es: 'Acerca un hombro a la rodilla contraria mientras estiras la otra pierna. Alterna los lados.',
      },
      true,
    ],
    [
      'elevacion-piernas',
      { en: 'Lying leg raise', es: 'Elevaciones de piernas' },
      'core',
      0,
      'elevacion de piernas tumbado suelo inferiores leg raises lifts',
      {
        en: 'Lie on your back and lift both legs together. Lower them slowly, keeping your lower back on the floor.',
        es: 'Boca arriba, eleva las dos piernas juntas. Bájalas despacio sin despegar la zona lumbar del suelo.',
      },
    ],
    [
      'escalador',
      { en: 'Mountain climber', es: 'Escaladores' },
      'core',
      0,
      'escalador rodillas al pecho mountain climbers',
      {
        en: 'From a high plank, alternate bringing each knee toward your chest while keeping your hips level.',
        es: 'Desde la plancha alta, lleva las rodillas al pecho de forma alterna sin balancear la cadera.',
      },
      true,
    ],
    [
      'bird-dog',
      { en: 'Bird dog', es: 'Bird dog' },
      'core',
      0,
      'perro de caza cuadrupedia extension alterna brazo pierna contraria superman bird dogs',
      {
        en: 'On all fours, extend one arm and the opposite leg. Keep your hips level, return and switch sides.',
        es: 'A cuatro patas, extiende un brazo y la pierna contraria sin girar la cadera. Vuelve y cambia de lado.',
      },
      true,
    ],
  ],
};

export const catalog: Exercise[] = Object.entries(sheets).flatMap(([sheet, rows]) =>
  rows.map(([id, name, group, weights, aliases, cue, perSide = false, unit = 'reps'], i) => ({
    id,
    name,
    group,
    weights,
    aliases: group === 'core' ? 'abs abdomen abdominales ' + aliases : aliases,
    cue,
    perSide,
    unit,
    image: 'images/' + sheet + '-' + i + '.webp',
  })),
);
export const exercises = Object.fromEntries(catalog.map((e) => [e.id, e]));
export const groups = [...new Set(catalog.map((e) => e.group))];
export function equipment(e: Exercise) {
  return e.weights === 2 || e.id === 'giro' ? 'dumbbells' : e.weights ? 'dumbbell' : 'bodyweight';
}
export function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/-/g, ' ');
}
export function matches(e: Exercise, query: string) {
  const gear = equipment(e);
  const keys = normalize(
    [e.name.en, e.name.es, en[e.group], es[e.group], e.aliases, en[gear], es[gear]].join(' '),
  );
  return normalize(query)
    .trim()
    .split(/\s+/)
    .every((word) => keys.includes(word));
}
