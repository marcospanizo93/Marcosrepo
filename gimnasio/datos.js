// Biblioteca de ejercicios y programas. Edita aquí para añadir los tuyos.
// Ejercicio: [id, nombre, músculo principal, músculos secundarios, material, subida en kg]
// Material: barra | mancuernas | maquina | polea | corporal | tiempo
const MUSCULOS = ['Pecho', 'Espalda', 'Hombro', 'Bíceps', 'Tríceps', 'Cuádriceps', 'Femoral', 'Glúteo', 'Gemelo', 'Core'];
const MATERIAL = { barra: 'Barra', mancuernas: 'Mancuernas', maquina: 'Máquina', polea: 'Polea', corporal: 'Peso corporal', tiempo: 'Por tiempo' };
const EJERCICIOS = [
  ['banca', 'Press de banca', 'Pecho', ['Tríceps', 'Hombro'], 'barra', 2.5],
  ['banca-inc', 'Press inclinado con barra', 'Pecho', ['Hombro', 'Tríceps'], 'barra', 2.5],
  ['banca-manc', 'Press de banca con mancuernas', 'Pecho', ['Tríceps', 'Hombro'], 'mancuernas', 2],
  ['inc-manc', 'Press inclinado con mancuernas', 'Pecho', ['Hombro', 'Tríceps'], 'mancuernas', 2],
  ['press-maq', 'Press de pecho en máquina', 'Pecho', ['Tríceps', 'Hombro'], 'maquina', 5],
  ['aperturas', 'Cruce de poleas', 'Pecho', [], 'polea', 2.5],
  ['contractora', 'Contractora de pecho', 'Pecho', [], 'maquina', 5],
  ['fondos', 'Fondos en paralelas', 'Pecho', ['Tríceps'], 'corporal', 2.5],
  ['flexiones', 'Flexiones', 'Pecho', ['Tríceps'], 'corporal', 2.5],
  ['dominadas', 'Dominadas', 'Espalda', ['Bíceps'], 'corporal', 2.5],
  ['jalon', 'Jalón al pecho', 'Espalda', ['Bíceps'], 'polea', 5],
  ['remo-barra', 'Remo con barra', 'Espalda', ['Bíceps'], 'barra', 2.5],
  ['remo-manc', 'Remo con mancuerna', 'Espalda', ['Bíceps'], 'mancuernas', 2],
  ['remo-polea', 'Remo sentado en polea', 'Espalda', ['Bíceps'], 'polea', 5],
  ['remo-maq', 'Remo en máquina con apoyo', 'Espalda', ['Bíceps'], 'maquina', 5],
  ['pullover', 'Pullover en polea', 'Espalda', [], 'polea', 2.5],
  ['encogimientos', 'Encogimientos', 'Espalda', [], 'mancuernas', 2],
  ['militar', 'Press militar', 'Hombro', ['Tríceps'], 'barra', 2.5],
  ['hombro-manc', 'Press de hombro con mancuernas', 'Hombro', ['Tríceps'], 'mancuernas', 2],
  ['hombro-maq', 'Press de hombro en máquina', 'Hombro', ['Tríceps'], 'maquina', 5],
  ['laterales', 'Elevaciones laterales', 'Hombro', [], 'mancuernas', 1],
  ['lat-polea', 'Elevación lateral en polea', 'Hombro', [], 'polea', 1.25],
  ['facepull', 'Face pull', 'Hombro', ['Espalda'], 'polea', 2.5],
  ['pajaros', 'Pájaros con mancuernas', 'Hombro', ['Espalda'], 'mancuernas', 1],
  ['curl-barra', 'Curl con barra', 'Bíceps', [], 'barra', 2.5],
  ['curl-manc', 'Curl con mancuernas', 'Bíceps', [], 'mancuernas', 1],
  ['curl-inc', 'Curl inclinado', 'Bíceps', [], 'mancuernas', 1],
  ['martillo', 'Curl martillo', 'Bíceps', [], 'mancuernas', 1],
  ['curl-polea', 'Curl en polea', 'Bíceps', [], 'polea', 2.5],
  ['triceps-polea', 'Extensión de tríceps en polea', 'Tríceps', [], 'polea', 2.5],
  ['triceps-cabeza', 'Extensión sobre la cabeza', 'Tríceps', [], 'polea', 2.5],
  ['frances', 'Press francés', 'Tríceps', [], 'barra', 2.5],
  ['banca-cerrado', 'Press de banca agarre cerrado', 'Tríceps', ['Pecho'], 'barra', 2.5],
  ['sentadilla', 'Sentadilla', 'Cuádriceps', ['Glúteo'], 'barra', 2.5],
  ['frontal', 'Sentadilla frontal', 'Cuádriceps', ['Glúteo'], 'barra', 2.5],
  ['hack', 'Sentadilla hack', 'Cuádriceps', ['Glúteo'], 'maquina', 5],
  ['prensa', 'Prensa de piernas', 'Cuádriceps', ['Glúteo'], 'maquina', 10],
  ['bulgara', 'Sentadilla búlgara', 'Cuádriceps', ['Glúteo'], 'mancuernas', 2],
  ['zancadas', 'Zancadas', 'Cuádriceps', ['Glúteo'], 'mancuernas', 2],
  ['goblet', 'Sentadilla goblet', 'Cuádriceps', ['Glúteo'], 'mancuernas', 2],
  ['ext-cuad', 'Extensión de cuádriceps', 'Cuádriceps', [], 'maquina', 5],
  ['muerto', 'Peso muerto', 'Espalda', ['Femoral', 'Glúteo'], 'barra', 5],
  ['muerto-sumo', 'Peso muerto sumo', 'Glúteo', ['Femoral', 'Cuádriceps', 'Espalda'], 'barra', 5],
  ['rumano', 'Peso muerto rumano', 'Femoral', ['Glúteo'], 'barra', 2.5],
  ['curl-fem', 'Curl femoral sentado', 'Femoral', [], 'maquina', 5],
  ['curl-fem-tumb', 'Curl femoral tumbado', 'Femoral', [], 'maquina', 5],
  ['hip', 'Hip thrust', 'Glúteo', ['Femoral'], 'barra', 5],
  ['patada', 'Patada de glúteo en polea', 'Glúteo', [], 'polea', 2.5],
  ['abductora', 'Abductora', 'Glúteo', [], 'maquina', 5],
  ['gemelo-pie', 'Gemelo de pie', 'Gemelo', [], 'maquina', 5],
  ['gemelo-sent', 'Gemelo sentado', 'Gemelo', [], 'maquina', 5],
  ['crunch', 'Crunch en polea', 'Core', [], 'polea', 2.5],
  ['piernas-colg', 'Elevación de piernas colgado', 'Core', [], 'corporal', 2.5],
  ['rueda', 'Rueda abdominal', 'Core', [], 'corporal', 2.5],
  ['plancha', 'Plancha', 'Core', [], 'tiempo', 2.5],
  ['paseo', 'Paseo del granjero', 'Core', ['Espalda'], 'tiempo', 2]
];

// Programa: días con [ejercicio, series, reps mínimas, reps máximas, descanso en segundos]
const PROGRAMAS = [
  { id: 'full', nombre: 'Cuerpo completo', dias: 3, para: 'Para empezar o si tienes poco tiempo. Cada músculo, tres veces por semana.', rutinas: [
    ['Cuerpo completo A', [['sentadilla', 3, 6, 8, 180], ['banca', 3, 6, 8, 180], ['remo-polea', 3, 8, 12, 120], ['curl-fem', 2, 10, 15, 90], ['laterales', 3, 12, 20, 60]]],
    ['Cuerpo completo B', [['rumano', 3, 6, 10, 180], ['militar', 3, 6, 8, 150], ['jalon', 3, 8, 12, 120], ['prensa', 3, 10, 15, 120], ['curl-manc', 2, 10, 15, 60]]],
    ['Cuerpo completo C', [['bulgara', 3, 8, 12, 120], ['inc-manc', 3, 8, 12, 120], ['remo-barra', 3, 6, 10, 150], ['triceps-polea', 3, 10, 15, 60], ['gemelo-pie', 3, 10, 15, 60]]]] },
  { id: 'tp', nombre: 'Torso y pierna', dias: 4, para: 'El equilibrio más usado para ganar músculo y fuerza a la vez.', rutinas: [
    ['Torso A', [['banca', 4, 5, 8, 180], ['remo-barra', 4, 6, 10, 150], ['hombro-manc', 3, 8, 12, 120], ['jalon', 3, 8, 12, 120], ['curl-barra', 3, 8, 12, 75], ['triceps-polea', 3, 10, 15, 75]]],
    ['Pierna A', [['sentadilla', 4, 5, 8, 180], ['rumano', 3, 6, 10, 180], ['ext-cuad', 3, 10, 15, 90], ['curl-fem', 3, 10, 15, 90], ['gemelo-pie', 4, 8, 15, 60]]],
    ['Torso B', [['dominadas', 4, 5, 10, 150], ['inc-manc', 4, 8, 12, 120], ['remo-polea', 3, 8, 12, 120], ['laterales', 4, 12, 20, 60], ['martillo', 3, 10, 15, 60], ['triceps-cabeza', 3, 10, 15, 60]]],
    ['Pierna B', [['muerto', 3, 3, 6, 210], ['prensa', 4, 8, 12, 150], ['curl-fem-tumb', 3, 8, 12, 90], ['hip', 3, 8, 12, 120], ['crunch', 3, 10, 15, 60]]]] },
  { id: 'ppl', nombre: 'Empuje, tirón y pierna', dias: 6, para: 'Mucho volumen repartido. Haz la vuelta dos veces por semana, o una si vas tres días.', rutinas: [
    ['Empuje', [['banca', 4, 5, 8, 180], ['militar', 3, 6, 10, 150], ['inc-manc', 3, 8, 12, 120], ['laterales', 4, 12, 20, 60], ['triceps-polea', 3, 10, 15, 60]]],
    ['Tirón', [['dominadas', 4, 5, 10, 150], ['remo-barra', 3, 6, 10, 150], ['remo-polea', 3, 10, 12, 120], ['facepull', 3, 12, 20, 60], ['curl-inc', 3, 8, 12, 60]]],
    ['Pierna', [['sentadilla', 4, 5, 8, 180], ['rumano', 3, 6, 10, 180], ['prensa', 3, 10, 15, 120], ['curl-fem', 3, 10, 15, 90], ['gemelo-pie', 4, 8, 15, 60]]]] },
  { id: '5x5', nombre: 'Fuerza 5×5', dias: 3, para: 'Pocos ejercicios y pesados. Alterna los dos días y sube peso cada vez que completes las series.', rutinas: [
    ['5×5 A', [['sentadilla', 5, 5, 5, 180], ['banca', 5, 5, 5, 180], ['remo-barra', 5, 5, 5, 180]]],
    ['5×5 B', [['sentadilla', 5, 5, 5, 180], ['militar', 5, 5, 5, 180], ['muerto', 1, 5, 5, 240]]]] }
];
if (typeof module !== 'undefined') module.exports = { MUSCULOS, MATERIAL, EJERCICIOS, PROGRAMAS };
