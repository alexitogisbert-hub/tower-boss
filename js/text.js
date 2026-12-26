// Idioma. El juego está escrito en español; aquí vive la versión en inglés, con la frase en español como clave.
// Lo decide index.html en la etiqueta <html lang>: español si el móvil está en español, catalán, gallego o euskera; inglés en el resto.
// Los rótulos de la ciudad se quedan en español: son parte del barrio. Para probar: ?lang=en o ?lang=es
export const EN = !!globalThis.document && document.documentElement.lang === 'en';
export const missing = new Set();   // frases sin traducir (lo mira tools/viral.mjs)

const D = {
  /* Negocios */
  'Café': 'Café', 'Hace caja sin parar y el chorro frena a quien pilla.': 'Earns non-stop, and the hot coffee slows whoever it hits.',
  'Gimnasio': 'Gym', 'La torre pega más rápido. Y llueven pesas.': 'The tower hits faster. Also, it rains dumbbells.',
  'Casino': 'Casino', 'Más golpes críticos y una música que atonta.': 'More critical hits and music that stuns.',
  'Banco': 'Bank', 'Los de debajo rinden más. Tira lingotes que explotan.': 'Floors below earn more. Throws exploding gold bars.',
  'Pizzería': 'Pizzeria', 'Lanza pizzas que dan la vuelta y vuelven a pegar.': 'Throws pizzas that come back and hit again.',
  'Heladería': 'Ice Cream', 'Bolazos de helado que dejan tieso a medio grupo.': 'Giant scoops that freeze half the crowd.',
  'Clínica': 'Clinic', 'Te pone una tirita cada pocos segundos.': 'Patches you up every few seconds.',
  'Torre Tesla': 'Tesla Tower', 'Tesla': 'Tesla', 'El calambre salta de uno a otro, hasta cinco.': 'The shock jumps from one to the next, up to five.',
  'Discoteca': 'Disco', 'Láseres girando a tu alrededor toda la noche.': 'Lasers spinning around you all night long.',
  'Hotel': 'Hotel', 'El que más dinero da. Y sí, caen maletas.': 'The top earner. And yes, suitcases fall.',
  'Helipuerto': 'Helipad', 'Drones que te siguen y disparan por su cuenta.': 'Drones that follow you and shoot on their own.',
  'Tienda de Mascotas': 'Pet Shop', 'Mascotas': 'Pets', 'Suelta a los perros y ellos se encargan.': 'Let the dogs out. They handle it.',
  'Fábrica de Cohetes': 'Rocket Factory', 'Cohetes': 'Rockets', 'Cohetes que buscan solos. Y menudo bombazo.': 'Homing rockets. Quite a bang, too.',
  /* Mejoras y portadores */
  'Cimientos': 'Foundations', 'La torre aguanta más meneo': 'The tower can take more wobble',
  'Golpe': 'Punch', 'Pegas más fuerte': 'You hit harder', 'Vida': 'Health', 'Aguantas más golpes': 'You can take more hits',
  'Imán': 'Magnet', 'Recoges desde más lejos': 'You grab cash from further away', 'Ingresos': 'Income', 'Tus pisos ganan más': 'Your floors earn more',
  'Ahorros': 'Savings', 'Empiezas con algo en el bolsillo': 'You start with cash in your pocket', 'Regateo': 'Haggling', 'Te hacen precio en cada piso': 'Every floor costs you less',
  'Velocidad': 'Speed', 'Corres más rápido': 'You run faster', 'Rescate': 'Rescue', 'Más tiempo para recoger lo que se cae': 'More time to pick up what falls',
  'Latigazo': 'Tower whip', 'La torre pega más al dar el latigazo': 'The tower whip hits harder',
  'Repartidor': 'Courier', 'Autónomo: no tiene a quién quejarse.': 'Self-employed: nobody to complain to.', 'Sumo': 'Sumo', 'Desayuna dos veces. Se le nota.': 'Has two breakfasts. It shows.', 'Exoesqueleto': 'Exosuit', 'Ni suda ni pide aumento.': 'Never sweats, never asks for a raise.',
  /* Niveles y jefes */
  'Don Fajardo quiere su parte': 'Don Fajardo wants his cut', 'Llega la inspección': 'The inspectors are here', 'Maletines con muelles': 'Briefcases on springs', 'Bombas con patas': 'Bombs with legs', 'Se levanta viento': 'The wind picks up', 'Carteristas sueltos': 'Pickpockets about', 'Caen cajas fuertes': 'Falling safes', 'Matones bañados en oro': 'Gold-plated goons', 'Dos jefes a la vez': 'Two bosses at once', 'Todo junto y sin descanso': 'Everything at once, no rest',
  'El Barrio': 'The Neighbourhood', 'Distrito Financiero': 'Financial District', 'Avenida Neón': 'Neon Avenue', 'El Oeste': 'The Wild West', 'La Sierra': 'Snowy Peaks', 'La Feria': 'The Funfair', 'El Puerto': 'The Docks', 'Costa Dorada': 'Golden Coast', 'La Luna': 'The Moon', 'Marte': 'Mars', 'De noche': 'By night', 'Al alba': 'At dawn',
  'Don Fajardo': 'Don Fajardo', 'Doña Virtudes': 'Madam Virtue', 'Monopolio S. A.': 'Megacorp Inc.', '¡Jefes a pares!': 'Bosses in pairs!', '{} y {}': '{} and {}', 'El barrio es suyo. Dice él': 'He owns this town. Or so he says', 'Papeles, por favor': 'Papers, please', 'Viene a comprarte': 'Here to buy you out',
  'Nivel {}': 'Level {}', 'Pega a los de verde y pisa los círculos': 'Hit the green guys and step on the circles', 'Oleada {}': 'Wave {}', 'Ya vienen los del bate': 'Here come the bats', 'Ojo, que hay matones': 'Watch out for the big ones', 'Esto se llena': 'It’s getting crowded', 'Aquí no se va nadie a casa': 'Nobody’s going home', 'La última, y sale el jefe': 'Last one, then the boss', 'Nivel {} superado': 'Level {} cleared',
  /* Gritos y números de la partida */
  '¡SE DERRUMBA!': 'IT’S COLLAPSING!', '¡{} PISOS!': '{} FLOORS!', '¡UN PISO!': 'A FLOOR!', 'SUBE {}': 'BOOST {}', 'FALTAN {}': 'NEED {}', '{} NIVEL {}': '{} LEVEL {}', '¡{}!': '{}!', '¡RECUPERADO!': 'GOT IT BACK!', '¡UNO MENOS!': 'ONE DOWN!', '¡EN BANCARROTA!': 'BANKRUPT!', 'ROBADO -{}': 'STOLEN -{}', '¡SE ESCAPA!': 'GOT AWAY!', 'MULTA -{}': 'FINE -{}', '¡SALVADO!': 'SAVED!', '¡FRENA!': 'STOP NOW!', '¡LATIGAZO!': 'TOWER WHIP!', '¡TROPEZÓN!': 'TRIPPED!', '¡VIENTO!': 'WIND!', '¡VICTORIA!': 'VICTORY!',
  /* Torre infinita */
  'Torre infinita': 'Endless tower', 'Supera {} m': 'Beat {} m', 'Si se te cae media torre, se acaba': 'Lose half your tower and it’s over', 'RETO': 'CHALLENGE', 'RÉCORD': 'BEST', '¡RETO SUPERADO!': 'CHALLENGE BEATEN!', '¡NUEVO RÉCORD!': 'NEW BEST!', '¡{} METROS!': '{} METERS!', 'Reto: {} m': 'Challenge: {} m', 'Récord: {} m': 'Best: {} m', 'Siguiente: {} m': 'Next: {} m', 'Sin tope de pisos': 'No floor limit', 'Récord {} m': 'Best {} m',
  '¡Reto superado!': 'Challenge beaten!', 'Te han faltado {} m': '{} m short', '¡Empate!': 'It’s a tie!', 'A {} m de tu récord': '{} m from your best', 'Igualas tu récord': 'You tied your best', 'Tu récord: {} m': 'Your best: {} m', '+{} de capital': '+{} capital', 'Retar a un amigo': 'Challenge a friend', 'Devolver el reto': 'Challenge back', 'Enlace copiado': 'Link copied', 'Menú': 'Menu',
  'He llegado a {} m en Tower Boss. ¿Me superas?': 'I got to {} m in Tower Boss. Can you beat me?', 'Reto superado: {} m en Tower Boss. Te toca.': 'Challenge beaten: {} m in Tower Boss. Your turn.', '¿Me superas?': 'Can you beat me?', 'Hasta aquí llegó la torre': 'And down it came',
  /* Menú */
  'Jugar': 'Play', 'Capital': 'Capital', 'Mejoras': 'Upgrades', 'Negocios': 'Shops', 'Portador': 'Carrier', 'Récord {}': 'Best {}', 'Abrir': 'Open', 'Subir': 'Boost', 'Máximo': 'Maxed', 'En uso': 'In use', 'Usar': 'Use', 'Hasta {} pisos': 'Up to {} floors', '¡Abierto!': 'Open!', '¡Tuyo!': 'Yours!', 'Supera el nivel {} y salen más mejoras': 'Beat level {} to get more upgrades', 'Ajustes': 'Settings', 'Música': 'Music', 'Sonidos': 'Sound effects', 'Nivel anterior': 'Previous level', 'Nivel siguiente': 'Next level', 'Cerrar': 'Close', 'Escena del juego': 'Game scene',
  /* Ayudas */
  'Arrastra el dedo para correr': 'Drag your finger to run', 'Muévete con las flechas o arrastrando el ratón': 'Move with the arrow keys or drag the mouse', 'Golpea y pisa el círculo para construir': 'Hit them and step on the circle to build', '¡Ahora!': 'Now!', 'Suelta las teclas': 'Let go of the keys', 'Suelta el dedo': 'Lift your finger', 'Corre en círculo sin parar': 'Keep running in circles', 'En pausa': 'Paused', 'Toca para seguir': 'Tap to continue',
  /* Resultado */
  '¡Nivel {} superado!': 'Level {} cleared!', 'En bancarrota': 'Bankrupt', 'Valor de tu torre': 'Your tower’s worth', 'Valor al caer': 'Worth when it fell', 'Te quedas': 'You keep', '25 %': '25%', 'Capital permanente': 'Permanent capital', '¡Nuevo récord!': 'New best!', 'Nivel {}: {}': 'Level {}: {}', 'Siguiente nivel': 'Next level', 'Otra más': 'One more', 'Pisos': 'Floors', 'Perdidos': 'Lost', 'Salvados': 'Saved', 'Derribados': 'Knocked out',
  'Sin torre, pero con lo puesto. También vale.': 'No tower, but still standing. That counts.', 'Por una piedra. Una piedra así de pequeña.': 'Because of a rock. A tiny little rock.', 'Entre los dos se han quedado con el solar.': 'The two of them split your plot of land.', '{} se queda con el solar.': '{} takes your plot of land.', 'No dio tiempo ni a colgar el cartel.': 'You didn’t even get to hang the sign.', 'Se te cayeron {} pisos por el camino.': 'You dropped {} floors along the way.', '{} pisos llegaste a llevar. Qué lástima.': 'You had {} floors up there. What a shame.', 'La torre, al suelo. Mañana se abre otra vez.': 'The tower’s down. We reopen tomorrow.',
  /* Arranque */
  'Este navegador no puede mostrar gráficos 3D (WebGL). Prueba con Chrome o Safari actualizados.': 'This browser can’t show 3D graphics (WebGL). Try an up-to-date Chrome or Safari.', 'No se pudo iniciar el juego. Recarga la página para volver a intentarlo.': 'The game couldn’t start. Reload the page to try again.',
  /* Tu ciudad */
  'Tu ciudad': 'Your city', 'Entrar': 'Go in', '{} sin recoger': '{} to collect', 'Hay sitios en venta': 'There are places for sale', '{} de {} zonas': '{} of {} zones',
  'Se vende': 'For sale', 'La Selva': 'The Jungle', 'Don Gorilón': 'Don Gorilla', 'Este árbol es suyo. Y el de al lado': 'This tree is his. So is that one', 'Que no se te suban los monos': "Don't let the monkeys climb you",
  'Aquí mandan dos': 'Two bosses run this place', 'La playa no es pública': 'This beach is not public', 'Han subido los monos': 'The monkeys came up too', 'Todo lo que entra, paga': 'Everything that comes in pays', 'La función acaba mal': 'The show ends badly',
  'Hoy no se duerme': 'No sleep tonight', 'Se acabaron los favores': 'No more favours', 'La última parcela que queda': 'The last plot left', '¡Revancha ganada!': 'Rematch won!', '¡{} es tuya!': '{} is yours!',
  'Esta torre es mejor: se queda en {}': 'This tower is better: it stays in {}', 'En {} sigue tu mejor torre': 'Your best tower is still in {}', '{} sigue siendo tuya': '{} is still yours', 'Tu torre se queda allí y te da dinero': 'Your tower stays there and earns you money',
  'Se abre la valla: ahora el mapa es tuyo': 'The fence comes down: now the map is yours', 'Ver mi ciudad': 'See my city', '¡GIRA!': 'SPIN!', '¡FUERA!': 'OFF!', '¡GIRA Y TÍRALO!': 'SPIN HIM OFF!',
  'Torre nueva': 'New tower', 'Mejor que la que había': 'Better than the old one', 'Tu torre se queda aquí': 'Your tower stays here', 'Y te da dinero aunque no juegues': "And it earns money while you're away", 'La ciudad es tuya': 'The city is yours',
  'Entera. De punta a punta': 'All of it. End to end', 'Ya casi es tuya: queda el jefe': 'Almost yours: just the boss left', '+1 PISO': '+1 FLOOR', 'LLENO': 'FULL', '¡A POR ÉL!': 'GET HIM!',
  'Revancha': 'Rematch', 'SUBIR TORRE': 'RAISE TOWER',
  /* Mapa, asaltos y contratos */
  'Bloqueado': 'Locked', 'En venta': 'For sale', 'Pagado': 'Paid', 'Conquistado': 'Yours', '{} pisos · {} cada 4 h': '{} floors · {} every 4 h', 'Conquista antes {}': 'First win {}', 'Iniciar asalto': 'Start the raid', 'Pagar {}': 'Pay {}', 'Te faltan {}': '{} short', '+1 piso': '+1 floor', 'Cobrar todo {}': 'Collect all {}', 'Pasear': 'Walk', 'Barrios': 'Neighborhoods',
  'Los monos trepan a tu torre: gira y salen volando': 'Monkeys climb your tower: spin and off they fly', 'Nido de carteristas: atrápalos antes de que huyan': 'Pickpocket den: catch them before they run', 'El viento del mar sopla el doble de veces': 'The sea wind blows twice as often',
  'Suelo helado: te cuesta frenar y girar. Y hay monos': 'Icy ground: braking and turning are harder. Also, monkeys', 'Las grúas sueltan carga: caen el doble de cajas': 'The cranes drop cargo: twice the falling safes', 'Bombas con patas por todas partes. También les dan a ellos': 'Bombs on legs everywhere. They hit their own side too',
  'Hora punta: salen un 25 % más rápido y sueltan más dinero': 'Rush hour: they show up 25% faster and drop more cash', 'Zona cara: los pisos cuestan un 25 % más y dan un 40 % más': 'Pricey area: floors cost 25% more and earn 40% more', 'Poca gravedad: tu torre aguanta más y ellos corren más': 'Low gravity: your tower holds better and they run faster', 'Gravedad lunar': 'Moon gravity',
  'Tu torre aguanta el doble': 'Your tower takes twice the shaking', 'Ellos corren un 25 % más': 'They run 25% faster', 'Liquidación total': 'Clearance sale', 'Los pisos cuestan un 30 % menos': 'Floors cost 30% less', 'Pierdes ahora un 40 % de la vida': 'You lose 40% of your health now', 'Overclock': 'Overclock', 'Tu torre ataca un 50 % más rápido': 'Your tower attacks 50% faster',
  'Te quedas sin latigazo': 'No more tower whip', 'Fiebre del oro': 'Gold rush', 'Sueltan el doble de billetes': 'They drop twice the cash', 'Salen un 30 % más rápido': 'They show up 30% faster', 'Torre blindada': 'Armored tower', 'Latigazo el doble de fuerte y 3 s más para rescatar': 'Whip hits twice as hard, and 3 s more to rescue floors', 'Corres un 15 % más lento': 'You run 15% slower',
  'Doble o nada': 'Double or nothing', 'Tus pisos dan el doble de dinero': 'Your floors earn double', 'Cada golpe fuerte te tira un piso más': 'Every heavy hit drops one more floor', 'Préstamo exprés': 'Express loan', 'Te llevas {} ahora mismo': 'You get {} right now', 'El jefe tendrá un 25 % más de vida': 'The boss gets 25% more health', 'Reparación de emergencia': 'Emergency repairs',
  'Vida al máximo y un piso sube de nivel': 'Full health and one floor levels up', 'Los pisos cuestan un 15 % más': 'Floors cost 15% more', 'Elige un contrato': 'Pick a contract', 'Dura hasta el final del asalto': 'Lasts until the raid ends', 'Ahora sale el jefe': 'The boss is next', 'Ronda {} de {}': 'Round {} of {}', '¡RONDA GANADA!': 'ROUND WON!',
  /* Combos, derrape y sorpresas */
  'COMBO {}': 'COMBO {}', 'Choque térmico': 'Thermal shock', 'Los rayos pegan el doble a los helados': 'Lightning hits frozen enemies twice as hard', 'Combo exprés': 'Express combo', 'Café y pizzas salen un 40 % más rápido': 'Coffee and pizzas fly out 40% faster', 'Magnate': 'Tycoon', 'Los dos ganan un 50 % más': 'Both earn 50% more',
  'Con energía': 'Pumped up', 'Las pesas caen de dos en dos': 'Dumbbells drop two at a time', 'La banca gana': 'The house wins', 'Cada lingote es un golpe crítico': 'Every gold bar is a critical hit', 'Noche loca': 'Wild night', 'Láseres y onda llegan más lejos': 'Lasers and shockwave reach further', 'Fuego aéreo': 'Air strike', 'Dos cohetes más en cada salva': 'Two more rockets per volley', 'Veterinario': 'The vet', 'Cada mordisco te cura un poco': 'Every bite heals you a bit',
  '¡DERRAPE!': 'DRIFT!', '¡Derrape!': 'Drift!', 'Unos segundos, los billetes valen el doble': 'For a few seconds, cash is worth double', '¡Llueven billetes!': 'It’s raining cash!', 'Corre a por ellos': 'Go grab it', '¡Furgón blindado!': 'Armored van!', 'Reviéntalo antes de que escape': 'Smash it before it gets away', '¡Apagón!': 'Blackout!', 'A oscuras sueltan el doble': 'In the dark, they drop double', '¡BOTÍN!': 'JACKPOT!',
  /* Objetivo y código de la partida */
  'Siguiente: {}': 'Next: {}', '¡Ya te llega!': 'You can afford it!', 'Exportar progreso': 'Export progress', 'Importar progreso': 'Import progress', 'Exportar': 'Export', 'Importar': 'Import', '¡Copiado!': 'Copied!', 'Volver': 'Back', 'Restaurar': 'Restore', 'Copia este código y guárdalo': 'Copy this code and keep it safe', 'Pega aquí el código que copiaste en el otro móvil': 'Paste the code you copied on your other phone',
  'Partida con {} y nivel {}. Sustituye a la que tienes aquí, con {}': 'Game with {} at level {}. It replaces the one you have here, with {}', 'Este código no vale: está cortado o no es de Tower Boss': 'This code won’t work: it’s cut off or not from Tower Boss',
  'Has caído en la ronda {} de {}. El sitio ya está pagado': 'You fell in round {} of {}. The place is already paid for', 'Volver al mapa': 'Back to the map', 'Otra vez': 'Again',
};
export const t = (s, ...a) => { if (EN && !(s in D)) missing.add(s); let r = EN ? D[s] ?? s : s; for (const v of a) r = r.replace('{}', v); return r; };
// Números sueltos con formato español ("+7,5 %") en el formato del idioma
export const num = s => EN ? s.replace(' %', '%').replace(',', '.') : s;
// Traduce lo que ya viene escrito en la página
export function page(root) {
  if (!EN) return; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, s = n.data.trim(); if (D[s]) n.data = n.data.replace(s, D[s]); }
  for (const e of root.querySelectorAll('[aria-label]')) e.setAttribute('aria-label', t(e.getAttribute('aria-label')));
}
