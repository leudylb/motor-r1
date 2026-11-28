/* Averías: síntomas con sus causas posibles (manual de servicio YZF-R1 2015, cap. 9, págs. 9-1 a 9-3) y códigos de
   avería que muestra el tablero (págs. 9-5 a 9-7). Solo motor, transmisión y sistemas que lo hacen funcionar.
   Resumido; el manual avisa de que la lista no cubre todas las causas posibles. Los códigos son de la R1/R1M 2015. */
window.R1_AVERIAS = {
  fuente: ['sm2015'],
  sintomas: [
    { id: 'arranque', t: 'El motor no arranca o cuesta arrancarlo', pag: '9-1',
      piezas: ['f01-19', 'f04-11', 'f03-11', 'f11-30', 'f44-01', 'f18-09'],
      grupos: [
        { g: 'Motor', c: ['Bujía floja, culata o cilindro flojos, junta de culata dañada', 'Holgura o reglaje de válvulas incorrectos, válvula que no sella o agarrotada, muelle de válvula averiado', 'Aros del pistón mal montados, gastados o agarrotados; pistón agarrotado', 'Filtro de aire mal montado u obstruido', 'Cigüeñal agarrotado'] },
        { g: 'Combustible', c: ['Depósito vacío, respiradero del tapón obstruido o gasolina en mal estado', 'Bomba de combustible o su relé averiados', 'Entrada de aire en los cuerpos de mariposa'] },
        { g: 'Eléctrico', c: ['Batería descargada o averiada; fusible fundido o mal puesto', 'Bujías sucias, gastadas, con distancia entre electrodos incorrecta o de grado térmico equivocado', 'Bobinas de encendido rotas o en cortocircuito', 'ECU o sensor de posición del cigüeñal averiados; chaveta del rotor del alternador rota', 'Interruptores (principal, arranque, punto muerto, caballete, embrague) o cableado defectuosos', 'Motor de arranque, su relé o el embrague del arranque averiados'] }
      ] },
    { id: 'ralenti', t: 'El ralentí es irregular o incorrecto', pag: '9-1 y 9-2',
      piezas: ['f04-11', 'f11-30', 'f12-01', 'f01-19'],
      grupos: [
        { g: 'Motor', c: ['Holgura de válvulas incorrecta o piezas del mando de válvulas dañadas', 'Filtro de aire obstruido'] },
        { g: 'Combustible', c: ['Unión de los cuerpos de mariposa dañada o floja', 'Cuerpos de mariposa mal sincronizados o ahogados', 'Juego del puño del acelerador incorrecto', 'Sistema de inducción de aire (AIS) averiado'] },
        { g: 'Eléctrico', c: ['Batería descargada o averiada', 'Bujías en mal estado o mal ajustadas', 'Bobinas de encendido, ECU, sensor del cigüeñal o chaveta del rotor'] }
      ] },
    { id: 'prestaciones', t: 'Le falta fuerza a medio y alto régimen', pag: '9-2',
      piezas: ['f11-30', 'f11-15', 'f12-01'],
      grupos: [
        { g: 'Además de las causas de "no arranca"', c: ['Filtro de aire obstruido', 'Trompetas de largo variable (YCC-I) averiadas', 'Cuerpo de mariposa o acelerador electrónico (YCC-T) averiados', 'Bomba de combustible averiada'] }
      ] },
    { id: 'cambio', t: 'El pedal de cambio no se mueve o cuesta cambiar', pag: '9-2',
      piezas: ['f22-09', 'f21-01', 'f21-03', 'f20-01'],
      grupos: [
        { g: 'Cuesta cambiar', c: ['Mira las causas de "el embrague arrastra"'] },
        { g: 'No se mueve', c: ['Barra de cambio mal ajustada o eje del cambio doblado', 'Objeto extraño en una ranura del tambor, horquilla agarrotada o barra guía doblada', 'Engranaje agarrotado, objeto entre engranajes o caja mal montada'] }
      ] },
    { id: 'saltan', t: 'Las marchas se salen solas', pag: '9-2',
      piezas: ['f21-01', 'f21-03', 'f20-01'],
      grupos: [{ g: 'Causas', c: ['Pedal de cambio mal colocado o palanca de tope que no vuelve bien', 'Horquilla de cambio gastada', 'Juego axial incorrecto o ranura del tambor gastada', 'Garras de los engranajes gastadas'] }] },
    { id: 'patina', t: 'El embrague patina', pag: '9-2',
      piezas: ['f19-05', 'f19-08', 'f19-10'],
      grupos: [
        { g: 'Embrague', c: ['Mal montado o cable mal ajustado (juego libre de la maneta: 10–15 mm)', 'Muelles flojos o cansados (longitud libre mínima 44,99 mm)', 'Discos de fricción o de acero gastados (fricción: mínimo 2,62 mm)'] },
        { g: 'Aceite', c: ['Nivel incorrecto, aceite demasiado fluido o en mal estado'] }
      ] },
    { id: 'arrastra', t: 'El embrague arrastra (la moto empuja con la maneta apretada)', pag: '9-2',
      piezas: ['f19-09', 'f19-08', 'f19-05', 'f19-01'],
      grupos: [
        { g: 'Embrague', c: ['Muelles con tensión desigual', 'Plato de presión o discos deformados, discos de fricción hinchados', 'Barra de empuje doblada, buje roto o manguito de la campana quemado', 'Marcas de montaje no alineadas'] },
        { g: 'Aceite', c: ['Nivel incorrecto, aceite demasiado espeso o en mal estado'] }
      ] },
    { id: 'calienta', t: 'El motor se calienta demasiado', pag: '9-3',
      piezas: ['f07-12', 'f07-21', 'f06-01', 'f07-04', 'f09-01', 'f07-11', 'f07-19'],
      grupos: [
        { g: 'Motor y aceite', c: ['Pasos del refrigerante obstruidos o mucha carbonilla en culata y pistones', 'Nivel, viscosidad o calidad del aceite incorrectos'] },
        { g: 'Refrigeración', c: ['Poco refrigerante', 'Radiador dañado, con fugas o con aletas dobladas; tapón defectuoso', 'Bomba de agua averiada', 'Termostato que se queda cerrado', 'Enfriador de aceite obstruido o dañado', 'Mangueras o tuberías dañadas o mal conectadas'] },
        { g: 'Otros', c: ['Unión de los cuerpos de mariposa floja o filtro de aire obstruido', 'Un freno que arrastra', 'Bujías incorrectas o ECU averiada'] }
      ] },
    { id: 'frio', t: 'El motor no llega a calentarse', pag: '9-3',
      piezas: ['f07-04'],
      grupos: [{ g: 'Causa', c: ['El termostato se queda abierto (debería empezar a abrir a 71 °C)'] }] }
  ],
  codigos: [
    [8, 'Sensor de posición del cambio: circuito abierto o cortocircuito.'],
    [11, 'Sensor de identificación de cilindros: señal anormal.'],
    [12, 'Sensor de posición del cigüeñal: señal anormal.'],
    [13, 'Sensor de presión del aire de admisión: circuito abierto o cortocircuito.'],
    [14, 'Sensor de presión del aire de admisión: tubo obstruido o suelto.'],
    [15, 'Sensor de posición de la mariposa: circuito abierto o cortocircuito.'],
    [17, 'Servomotor de la EXUP: circuito abierto o cortocircuito.'],
    [18, 'Servomotor de la EXUP: atascado.'],
    [19, 'Interruptor del caballete lateral: cable cortado o desconectado.'],
    [20, 'Sensores de presión de admisión y atmosférica: sus voltajes difieren mucho al dar el contacto.'],
    [21, 'Sensor de temperatura del refrigerante: circuito abierto o cortocircuito.'],
    [22, 'Sensor de temperatura del aire de admisión: circuito abierto o cortocircuito.'],
    [23, 'Sensor de presión atmosférica: circuito abierto o cortocircuito.'],
    [24, 'Sensor de oxígeno 1: señal anormal.'],
    [30, 'Cierre detectado: corte de seguridad ligado al ángulo de inclinación (el manual lo comprueba con el código de diagnóstico 17). El motor no arranca.'],
    [33, 'Bobina de encendido del cilindro 1: circuito abierto o cortocircuito.'],
    [34, 'Bobina de encendido del cilindro 2: circuito abierto o cortocircuito.'],
    [35, 'Bobina de encendido del cilindro 3: circuito abierto o cortocircuito.'],
    [36, 'Bobina de encendido del cilindro 4: circuito abierto o cortocircuito.'],
    [39, 'Inyector primario: circuito abierto o cortocircuito.'],
    [40, 'Inyector secundario: circuito abierto o cortocircuito.'],
    [41, 'IMU (unidad de medición inercial): señal anormal.'],
    [42, 'Sensor de la rueda trasera (señal anormal), o interruptor de punto muerto o del embrague (circuito abierto o cortocircuito).'],
    [43, 'Voltaje incorrecto en los inyectores y la bomba de combustible.'],
    [44, 'Error al leer o escribir la memoria EEPROM.'],
    [45, 'Fallo en un circuito interno de la ECU.'],
    [46, 'Voltaje de carga anormal.'],
    [50, 'Memoria de la ECU averiada (el código puede no llegar a verse).'],
    [51, 'Inmovilizador: no hay comunicación entre la llave y la unidad.'],
    [52, 'Inmovilizador: los códigos de la llave y de la unidad no coinciden.'],
    [53, 'Inmovilizador: no hay comunicación entre la ECU y la unidad.'],
    [54, 'Inmovilizador: los códigos entre la ECU y la unidad no coinciden.'],
    [55, 'Inmovilizador: error al registrar el código de una llave.'],
    [56, 'ECU: recibe un código no identificado.'],
    [59, 'Sensor de posición del acelerador (puño): circuito abierto o cortocircuito.'],
    [60, 'Acelerador electrónico YCC-T: avería.'],
    [66, 'Solenoide del amortiguador de dirección: circuito abierto o cortocircuito.'],
    [68, 'Sensor de oxígeno 2: señal anormal.'],
    [69, 'Sensor de la rueda delantera: señal anormal.'],
    [70, 'El motor se paró al ralentí.'],
    [98, 'La ECU no recibe bien las señales de avería de la IMU.'],
    [99, 'No hay intercambio de señales entre la ECU y la IMU.'],
    ['Err', 'La pantalla no se comunica con la ECU (en la herramienta de diagnóstico, código 89).']
  ]
};
