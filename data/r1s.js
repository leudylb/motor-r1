/* Diferencias de la YZF-R1S (EE. UU./Canadá, solo 2016-2018) frente a la R1.
   Materiales: prensa. Números de pieza: catálogos de concesionario de Partzilla (tienda, "Otro").
   No hay R1S 2019 (no figura en el catálogo de EE. UU. ni en yamahapubs.com). */
window.R1_R1S = {
  anoModelo: 2017, // año de la moto del usuario (YZFR1SH)
  general: [
    { texto: 'La R1S solo se vendió en 2016, 2017 y 2018 (códigos YZFR1SG, YZFR1SH, YZFR1SJ). No existe R1S 2019.', fuente: ['o-partzilla', 'y-pubs-r1s'] },
    { texto: 'Mismo calibre × carrera (79,0 × 50,9 mm) y compresión 13,0:1 que la R1.', fuente: ['p-mo-r1s2018'] },
    { texto: 'Corte de encendido más bajo: medido a unas 12 200 rpm (otras pruebas dicen 12 000-12 650). Yamaha no publicó potencia ni par de la R1S.', fuente: ['p-cw-sibling2016', 'p-autotrader-r1s', 'p-motorcyclist-r1s', 'p-cn-r1s'] },
    { texto: 'Cambio rápido (QSS): no viene de serie; era opcional. No se encontró si el opcional sube y baja o solo sube.', fuente: ['p-motorcyclist-r1s', 'p-cw-sibling2016'] },
    { texto: 'ECU (centralita) distinta de la de la R1.', fuente: ['o-partzilla'] }
  ],
  partes: {
    'f03-01': [{ texto: 'Cigüeñal distinto (n.º B60-11400-00-00; la R1 2016 usa 2CR-11400-10-00). La prensa explica que se rebalanceó porque las bielas de acero pesan más.', anos: '2016-2018', fuente: ['o-partzilla', 'p-cn-r1s'] }],
    'f03-02': [{ texto: 'Bielas de ACERO (partidas por fractura), no de titanio. N.º B60-11650-00-00 (la R1 usa 2CR-11650-00-00).', anos: '2016-2018', fuente: ['p-cn-r1s', 'p-cw-sibling2016', 'o-partzilla'] }],
    'f03-03': [{ texto: 'Pernos de biela distintos: n.º 5VY-11654-01-00 (R1: 2CR-11654-00-00). El torque de la ficha es de la R1: confirma en el manual de servicio de la R1S.', anos: '2016-2018', fuente: ['o-partzilla'] }],
    'f03-10': [{ texto: 'Mismo pistón que la R1 de EE. UU. 2016-2018 (n.º 2CR-11631-10-00). Ojo: el catálogo 2015 trae 2CR-11631-00, la versión anterior a 2016.', anos: '2016-2018', fuente: ['o-partzilla', 'y-kit2020'] }],
    'f03-11': [{ texto: 'Mismos aros que la R1 de EE. UU. 2016-2018 (n.º 2CR-11603-10-00).', anos: '2016-2018', fuente: ['o-partzilla'] }],
    'f03-12': [{ texto: 'Mismo bulón que la R1 (n.º 2CR-11633-00-00).', anos: '2016-2018', fuente: ['o-partzilla'] }],
    'f04-01': [{ texto: 'Misma válvula de admisión que la R1 (n.º 2CR-12111-01-00).', anos: '2016-2018', fuente: ['o-partzilla'] }],
    'f04-02': [{ texto: 'Misma válvula de escape que la R1 (n.º 2CR-12121-00-00).', anos: '2016-2018', fuente: ['o-partzilla'] }],
    'f04-03': [{ texto: 'Muelles de ACERO distintos: dos muelles separados, interior (B60-12113-00-00) y exterior (B60-12114-00-00), con asiento B60-12116-00-00, en lugar del conjunto de la R1.', anos: '2016-2018', fuente: ['p-cn-r1s', 'o-partzilla'] }],
    'f04-04': [{ texto: 'Ver "Muelle de válvula 1": la R1S usa muelles interior y exterior B60-12113 / B60-12114.', anos: '2016-2018', fuente: ['o-partzilla'] }],
    'f04-05': [{ texto: 'Mismo platillo que la R1 2015-2016 (n.º 2CR-12117-00).', anos: '2016-2018', fuente: ['o-partzilla'] }],
    'f04-06': [{ texto: 'Mismo platillo que la R1 2015-2016 (n.º 2CR-12127-00).', anos: '2016-2018', fuente: ['o-partzilla'] }],
    'f04-13': [{ texto: 'Eje de balancines distinto: n.º B60-12146-00-00 (R1: 2CR-12146-00-00).', anos: '2016-2018', fuente: ['o-partzilla'] }],
    'f05-01': [{ texto: 'Árbol de levas n.º 2CR-12170-00-00, el mismo número que el catálogo 2015 (la R1 de EE. UU. 2016 usa una versión -01).', anos: '2016-2018', fuente: ['o-partzilla'] }],
    'f05-02': [{ texto: 'Árbol de levas n.º 2CR-12180-00-00, el mismo número que el catálogo 2015.', anos: '2016-2018', fuente: ['o-partzilla'] }],
    'f05-04': [{ texto: 'Tensor n.º 2CR-12210-01-00 en 2017-2018 (la R1 de esos años usa BX4-12210-00-00).', anos: '2017-2018', fuente: ['o-partzilla'] }],
    'f16-01': [{ texto: 'En 2016 el cárter de la R1S tiene otro número (2CR-15100-19-00; R1: 2CR-15100-18-00). En 2017-2018 es el mismo.', anos: '2016', fuente: ['o-partzilla'] }],
    'f10-06': [{ texto: 'Cárter de aceite de ALUMINIO (la R1 lo lleva de magnesio). N.º B60-13400-00-00 "strainer cover assy".', anos: '2016-2018', fuente: ['p-cn-r1s', 'p-motorcyclist-r1s', 'o-partzilla'] }],
    'f10-12': [{ texto: 'Los pernos del cárter de aceite son de otro tipo (cabeza hexagonal hueca, n.º 90110-063xx; la R1 usa 90109-06300). Confirma su torque en el manual de servicio de la R1S.', anos: '2016-2018', fuente: ['o-partzilla'] }],
    'f17-12': [{ texto: 'Tapa del cárter 2 de aluminio (la R1 la lleva de magnesio). En 2017: n.º B60-15421-10-00 (en 2016 era B60-15421-00-00).', anos: '2016-2018', fuente: ['p-motorcyclist-r1s', 'o-partzilla'] }],
    'f17-22': [{ texto: 'Tapa de la bomba de aceite distinta. En 2017: n.º B60-15416-10-00 (en 2016 era B60-15416-00-00). Tornillos de tapa de acero.', anos: '2016-2018', fuente: ['p-motorcyclist-r1s', 'o-partzilla'] }],
    'f15-01': [{ texto: 'Colector de escape de ACERO INOXIDABLE (la R1 lo lleva de titanio); el silenciador sigue siendo de titanio. N.º B60-14602-00-00.', anos: '2016-2018', fuente: ['p-autotrader-r1s', 'p-cn-r1s', 'o-partzilla'] }],
    'f22-29': [{ texto: 'Varilla del cambio distinta: n.º 5LV-18115-10-00 (sin el sensor del cambio rápido). La caja, el embrague, la transmisión primaria y el piñón de salida coinciden con la R1 en los catálogos de concesionario.', anos: '2016-2018', fuente: ['o-partzilla'] }],
    'f20-01': [{ texto: 'La caja y sus engranajes son los mismos que en la R1 (catálogos de concesionario). Las relaciones del manual de la R1S no se pudieron consultar.', anos: '2016-2018', fuente: ['o-partzilla'] }],
    'f22-27': [{ texto: 'La R1S no trae de serie el sensor del cambio rápido: el cambio rápido era opcional.', anos: '2016-2018', fuente: ['o-partzilla', 'p-motorcyclist-r1s'] }]
  }
};
