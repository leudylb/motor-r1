/* Videos explicativos (hechos con HyperFrames a partir de los datos de esta guía; fuentes al final de cada video).
   Capítulos en segundos. "rel" enlaza cortes (vista) o secciones de la app. */
window.R1_VIDEOS = [
  { id: 'ciclo', titulo: 'El ciclo de 4 tiempos', desc: 'Admisión, compresión, combustión y escape dentro de un cilindro.', dur: 40,
    caps: [[0, 'La pregunta'], [4.5, 'Admisión'], [10.5, 'Compresión'], [16.5, 'Combustión'], [22.5, 'Escape'], [28.5, 'Vuelta a empezar'], [33, 'Resumen']],
    rel: [['view', 'ciclo', 'Corte: un cilindro, 4 tiempos']],
    texto: ['El pistón baja y aspira aire con gasolina por la válvula de admisión.', 'Las válvulas se cierran y el pistón sube: la mezcla queda 13 veces más apretada (compresión 13,0:1, manual del propietario).', 'Salta la chispa, la mezcla explota y empuja el pistón: es el único tiempo que da fuerza.', 'El pistón sube y saca los gases quemados por la válvula de escape.', 'Los 4 tiempos ocupan 2 vueltas del cigüeñal (720°). A 10 000 rpm son 5000 explosiones por minuto en cada cilindro (calculado: 10 000 ÷ 2).'] },
  { id: 'crossplane', titulo: 'Por qué la R1 suena distinto', desc: 'El cigüeñal crossplane y sus explosiones a intervalos desiguales.', dur: 40,
    caps: [[0, 'La pregunta'], [5, 'Cigüeñal plano'], [14, 'Crossplane'], [22, 'Explosiones desiguales'], [33, 'Resumen']],
    rel: [['view', 'crossplane', 'Corte: crossplane'], ['sec', 'acel', 'Acelerador y sonido']],
    texto: ['Para comparar: un 4 cilindros con cigüeñal plano explota cada 180°, regular como un reloj (comparación general, no es la R1).', 'La R1 gira cada muñequilla 90°: vista desde el extremo, forma una cruz.', 'Las explosiones llegan a 270°, 180°, 90° y 180° (fichas técnicas de Yamaha). Orden 1-3-2-4: confirmado por el manual de servicio 2015.', 'Mismos 4 cilindros, otro ritmo: cambia cuándo explota cada uno, no cuántas veces.'] },
  { id: 'fluidos', titulo: 'Aceite y refrigerante', desc: 'Cómo circulan los dos líquidos que cuidan el motor por dentro.', dur: 40,
    caps: [[0, 'La pregunta'], [5, 'Aceite'], [19, 'Refrigerante'], [33, 'Cuándo cambiarlos']],
    rel: [['view', 'aceite', 'Corte: circuito del aceite'], ['view', 'refrigeracion', 'Corte: refrigeración'], ['sec', 'mant', 'Plan de mantenimiento']],
    texto: ['Aceite: una bomba lo saca del cárter, pasa por el filtro y el enfriador y baña cigüeñal y levas. 3,90 L al cambiarlo; SAE 10W-40, JASO MA.', 'Refrigerante: la bomba de agua lo empuja alrededor de los cilindros, sale caliente y se enfría en el radiador. 2,25 L en el circuito y 0,25 L en el depósito.', 'Aceite cada 10 000 km o 1 año; refrigerante cada 3 años (manual del propietario 2018, págs. 7-7 y 9-1). Recorrido de los circuitos: ilustrativo.'] },
  { id: 'puno', titulo: 'Del puño a la rueda', desc: 'El camino de la fuerza: acelerador, explosión, embrague, caja y cadena.', dur: 44,
    caps: [[0, 'La pregunta'], [5, 'Acelerador electrónico'], [10.5, 'La explosión'], [16, 'Primera reducción'], [22.5, 'La caja'], [29, 'La cadena'], [35.5, 'Ejemplo: 6000 rpm en 1.ª']],
    rel: [['view', 'aire', 'Corte: recorrido del aire'], ['view', 'embrague', 'Corte: embrague'], ['view', 'caja', 'Corte: caja de cambios']],
    texto: ['El puño no tira de un cable: un sensor avisa a la centralita y un motor eléctrico abre las mariposas (YCC-T).', 'Primera reducción: piñón de 41 dientes y campana del embrague de 67: 1,634 vueltas del motor por cada vuelta del embrague.', 'En 1.ª: piñón de 15 y engranaje de 39: 2,6 vueltas por cada vuelta del eje de salida.', 'Cadena: piñón de 16 y corona de 41: 2,563 vueltas por cada vuelta de la rueda.', '6000 rpm en 1.ª → 3672 → 1412 → 551 vueltas por minuto de la rueda ≈ 67 km/h (calculado con el neumático 190/55ZR17, sin deslizamiento).'] }
];
