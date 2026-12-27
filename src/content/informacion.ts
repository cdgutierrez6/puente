/**
 * Contenido informativo y humanista de Puente (es-CO). Fuente: workflow de investigación
 * (web-design-pro-2026 + copywriter + datos verificados). 123-first, sin PII, veraz.
 *
 * Líneas de emergencia: solo las nacionales VERIFICADAS y consistentes. El 123 es la línea
 * única; se omiten números en disputa. UNGRD figura como línea de INFORMACIÓN, no de rescate.
 */

export interface LineaEmergencia {
  nombre: string;
  numero: string;
  descripcion: string;
  esEmergencia: boolean; // true = rescate/vida; false = info/coordinación
}

export const LINEAS_EMERGENCIA: LineaEmergencia[] = [
  { nombre: "Emergencias (línea única)", numero: "123", descripcion: "Policía, Bomberos, ambulancias y Defensa Civil. Gratuita, 24/7. Llama PRIMERO si hay riesgo para la vida.", esEmergencia: true },
  { nombre: "Bomberos", numero: "119", descripcion: "Incendios, rescate en estructuras colapsadas, personas atrapadas, fugas de gas.", esEmergencia: true },
  { nombre: "Cruz Roja Colombiana", numero: "132", descripcion: "Primeros auxilios, atención prehospitalaria y reconexión de familiares.", esEmergencia: true },
  { nombre: "Defensa Civil", numero: "144", descripcion: "Búsqueda y rescate, evacuación y albergues temporales.", esEmergencia: true },
  { nombre: "ICBF (niñez)", numero: "141", descripcion: "Protección de niñas, niños y adolescentes separados, no acompañados o en riesgo.", esEmergencia: true },
  { nombre: "UNGRD (información)", numero: "018000113200", descripcion: "Coordinación nacional del riesgo. NO es rescate directo: para emergencias, 123.", esEmergencia: false },
];

export interface Recurso {
  titulo: string;
  items: string[];
}

export const RECURSOS: Recurso[] = [
  {
    titulo: "Línea 123 — Emergencias (llama primero)",
    items: [
      "Línea única nacional de emergencias, gratuita y disponible 24/7 desde fijo o celular.",
      "Es el primer número al que debes llamar si hay riesgo para la vida: personas atrapadas, heridos graves, incendio, colapso o fuga de gas.",
      "La central enruta tu llamada al servicio que corresponda: Policía, Bomberos, ambulancia o Defensa Civil, según tu ubicación.",
      "Puente NO reemplaza al 123. Usa esta plataforma para coordinar ayuda no urgente; para una emergencia inmediata, llama al 123.",
    ],
  },
  {
    titulo: "Bomberos — 119",
    items: [
      "Control de incendios, rescate en estructuras colapsadas y personas atrapadas bajo escombros (clave tras un sismo).",
      "Atención de fugas de gas, materiales peligrosos y riesgo eléctrico.",
      "Disponible 24 horas; también puedes acceder marcando 123.",
      "No intentes remover escombros pesados por tu cuenta: reporta la ubicación exacta y espera al personal capacitado.",
    ],
  },
  {
    titulo: "Cruz Roja Colombiana — 132",
    items: [
      "Primeros auxilios, atención prehospitalaria y apoyo humanitario en desastres, 24 horas.",
      "Restablecimiento del Contacto entre Familiares: ayuda a localizar y reconectar a personas separadas por la emergencia.",
      "Línea nacional gratuita adicional: 01 8000 110002.",
      "Apoyo psicosocial y acompañamiento a las familias afectadas.",
    ],
  },
  {
    titulo: "Defensa Civil — 144",
    items: [
      "Búsqueda y rescate, evacuación y respuesta en desastres naturales, 24 horas.",
      "Apoyo en la gestión y operación de albergues temporales y puntos de atención.",
      "Brigadas comunitarias para atención en terreno tras sismos, deslizamientos e inundaciones.",
      "También coordina a través del 123.",
    ],
  },
  {
    titulo: "ICBF — 141 (niñez y adolescencia)",
    items: [
      "Protección de niños, niñas y adolescentes.",
      "Reporta menores no acompañados, separados de su familia o en riesgo tras la emergencia.",
      "Atiende casos de maltrato, abuso o vulneración de derechos de menores de edad.",
      "Línea gratuita nacional adicional: 01 8000 918080.",
    ],
  },
  {
    titulo: "Servicio Geológico Colombiano (SGC) — información sísmica",
    items: [
      "Opera la Red Sismológica Nacional: es la fuente oficial sobre el sismo y sus réplicas.",
      "Consulta magnitud, epicentro y réplicas en sismo.sgc.gov.co antes de compartir información.",
      "No es una línea de emergencia: sirve para verificar datos y no propagar rumores.",
      "Ayuda a entender si es seguro reingresar y a anticipar réplicas.",
    ],
  },
];

export interface Faq {
  q: string;
  a: string;
}

export const FAQ: Faq[] = [
  { q: "Acabo de registrar mi solicitud, ¿qué pasa ahora y en cuánto me contactan?", a: "Tu solicitud entra al panel de coordinación, donde un voluntario o entidad verificada puede tomarla y comunicarse contigo. No hay un tiempo garantizado, porque depende de la disponibilidad y la prioridad de cada caso. Por eso, si tu situación pone en riesgo la vida en este momento, no esperes: llama YA al 123." },
  { q: "Estoy en una emergencia que amenaza mi vida ahora mismo, ¿uso la plataforma o llamo?", a: "Llama de inmediato al 123 (o a Bomberos 119, Cruz Roja 132 o Defensa Civil 144). Puente es una herramienta de coordinación de ayuda, no un servicio de rescate y no reemplaza a la línea de emergencias. Registra tu caso aquí solo después de haber pedido ayuda por el 123 si el peligro es inmediato." },
  { q: "¿Quién puede ver mi nombre, teléfono y ubicación?", a: "Solo un coordinador verificado que tome tu caso puede ver tu contacto, y cada acceso queda registrado y auditado (quién lo vio, cuándo y por qué). Tus datos personales nunca son públicos, no se venden y no se usan para un fin distinto a coordinar tu ayuda." },
  { q: "¿Mi dirección exacta va a aparecer en el mapa público?", a: "No. El mapa público muestra zonas aproximadas y agregadas, nunca tu dirección exacta ni tu identidad. Se diseñó con anonimización (k-anonimato) para que sea mucho más difícil ubicarte o identificarte a partir del mapa." },
  { q: "Soy voluntario, ¿cómo empiezo a ayudar de forma segura?", a: "Ingresa al panel de coordinación, toma un caso y comunícate por los canales indicados. No te presentes por tu cuenta a zonas de colapso ni intentes rescates sin entrenamiento: eso puede ponerte en riesgo y estorbar a los equipos. Coordina siempre con las autoridades (Defensa Civil, Bomberos, Cruz Roja)." },
  { q: "Hay personas atrapadas bajo escombros, ¿qué hago mientras llega la ayuda?", a: "Llama de inmediato al 119 o al 123. No remuevas escombros pesados ni columnas: puedes provocar un derrumbe. Habla con la persona para tranquilizarla, pídele que haga ruido (golpear una tubería) para ubicarla, marca el sitio y no enciendas fuego ni interruptores por posible fuga de gas." },
  { q: "¿Es seguro volver a mi casa después del sismo?", a: "No reingreses hasta que alguien capacitado revise la estructura. Ten cuidado con grietas grandes en muros o columnas, paredes inclinadas, techos vencidos y olor a gas. Ante la duda, quédate afuera y espera réplicas; consulta el SGC (sismo.sgc.gov.co)." },
  { q: "Perdí contacto con un familiar, ¿cómo lo busco?", a: "Para adultos, comunícate con la Cruz Roja Colombiana (132), que tiene un programa de Restablecimiento del Contacto entre Familiares. Si es un niño, niña o adolescente separado o no acompañado, reporta al ICBF (141). Registra nombre, edad, rasgos y última ubicación conocida ante las autoridades." },
  { q: "¿Cómo sé si una alerta o mensaje que circula es verdad?", a: "Confía solo en fuentes oficiales: UNGRD, el SGC para temas sísmicos, y la Alcaldía o Gobernación para albergues y ayudas. No reenvíes audios o cadenas sin fuente: los rumores saturan las líneas y generan pánico. Si dudas, no lo compartas." },
  { q: "Quiero donar o llevar ayuda, ¿cómo lo hago sin estorbar?", a: "Canaliza tu aporte a través de organizaciones oficiales (Cruz Roja, entidades coordinadas por la UNGRD) o de los puntos de acopio que anuncien las autoridades. Evita presentarte sin coordinación a la zona afectada. Los aportes en dinero y las necesidades verificadas suelen ser más útiles que la ropa o los alimentos enviados sin pedir." },
];

export interface GuiaSeguridad {
  categoria: string;
  consejos: string[];
}

/**
 * La guía de abajo se escribió antes de la revisión por expertos y nadie la ha firmado. Se muestra (no se
 * borra contenido), pero SIEMPRE dicho: /recursos y /recursos/sismo leen esta misma frase para que no se
 * contradigan (lo vigila `app/(public)/__tests__/pais-y-firma.test.ts`).
 */
export const AVISO_GUIA_SIN_FIRMA =
  "La guía de seguridad ante un sismo de Puente todavía no tiene la revisión ni la firma de un experto.";

export const GUIA_SEGURIDAD: GuiaSeguridad[] = [
  { categoria: "Durante y justo después del sismo", consejos: ["Si sientes el temblor: agáchate, cúbrete la cabeza y el cuello bajo una mesa firme y agárrate hasta que pase.", "Aléjate de ventanas, vidrios, muebles altos y fachadas; nunca uses el ascensor.", "Si estás en cama, quédate y protege tu cabeza con una almohada; si estás afuera, ve a un espacio abierto lejos de postes y muros.", "Después, mantén la calma y prepárate para las réplicas: pueden ser tan fuertes como el sismo inicial."] },
  { categoria: "Rescate y personas atrapadas", consejos: ["Llama de inmediato al 119 o al 123 y da la ubicación exacta.", "No muevas escombros pesados ni intentes rescates sin entrenamiento: puedes causar un nuevo colapso.", "Si hay alguien atrapado, pídele que golpee una tubería o haga ruido en vez de gritar, para no agotarse.", "No enciendas fósforos, encendedores ni interruptores por posible fuga de gas; señaliza el punto donde hay personas."] },
  { categoria: "Atención médica y primeros auxilios", consejos: ["Controla las hemorragias haciendo presión directa sobre la herida con un paño limpio.", "No muevas a una persona con posible lesión de columna o cuello, salvo peligro inmediato (fuego, derrumbe).", "Prioriza a heridos graves, niños, personas mayores, embarazadas y personas con discapacidad.", "Ante lesiones serias, llama a Cruz Roja (132) o al 123."] },
  { categoria: "Agua y alimentos", consejos: ["Si dudas de la calidad del agua, hiérvela a fuego fuerte 1 minuto (3 minutos si estás a más de 2.000 m de altura, como Manizales o Bogotá).", "Si no puedes hervir, agrega 2 gotas de blanqueador de cloro sin aroma (5%) por litro de agua clara —el doble si está turbia—, mezcla y espera 30 minutos.", "No consumas alimentos que hayan estado en contacto con escombros, polvo o agua contaminada.", "Raciona el agua y los alimentos y da prioridad a niños, enfermos y personas mayores; lávate las manos antes de comer o cocinar."] },
  { categoria: "Refugio y albergue", consejos: ["No reingreses a edificios dañados hasta que sean revisados por personal capacitado.", "Ubica los albergues oficiales anunciados por la Alcaldía, la Defensa Civil o la UNGRD.", "Mantén al grupo familiar unido y define un punto de encuentro conocido por todos.", "Protégete del frío y la lluvia; lleva documentos, medicamentos y abrigo si debes evacuar."] },
  { categoria: "Gas, electricidad y estructura", consejos: ["Si hueles gas, cierra la llave, no enciendas nada, abre ventanas y sal del lugar.", "Si hay riesgo de cortocircuito o cables caídos, corta la electricidad desde el tablero y no toques los cables.", "Revisa muros y columnas: grietas grandes, paredes inclinadas o techos vencidos indican peligro de colapso.", "Ante cualquier daño estructural serio, evacúa y no vuelvas a entrar."] },
  { categoria: "Niños, personas mayores y con discapacidad", consejos: ["No los dejes solos; asígnales un adulto responsable en todo momento.", "Escribe el nombre y un teléfono de contacto y ponlo en el bolsillo o mochila de los niños pequeños.", "Para menores separados o no acompañados, reporta al ICBF (141) lo antes posible.", "Ten a mano medicamentos, ayudas técnicas (audífonos, gafas, sillas) y una linterna."] },
  { categoria: "Salud mental y apoyo emocional", consejos: ["Sentir miedo, insomnio, llanto o confusión es una reacción normal ante un evento así.", "Mantén rutinas simples (comer, dormir, hidratarte) y habla de lo que sientes con alguien de confianza.", "A los niños, explícales con calma qué pasó y mantenlos cerca; el juego y el contacto los tranquilizan.", "Si la angustia te impide funcionar, pide apoyo psicosocial a la Cruz Roja o a la Secretaría de Salud local."] },
  { categoria: "Comunicación e información", consejos: ["Usa mensajes de texto o de datos en lugar de llamadas: las redes se saturan en emergencias.", "Ahorra batería: baja el brillo, activa el modo de ahorro y evita usos innecesarios.", "Sigue solo fuentes oficiales (UNGRD, SGC, Alcaldía) y no reenvíes rumores.", "Acuerda un punto de encuentro familiar y un contacto fuera de la ciudad al que todos puedan reportarse."] },
];

export const TRANSPARENCIA =
  "Puente es una herramienta de coordinación de ayuda, no un servicio de emergencias. No reemplaza a la Línea 123: si hay riesgo para la vida, llama primero al 123 (o a Bomberos 119, Cruz Roja 132 o Defensa Civil 144).\n\n" +
  "Los datos personales de las víctimas —nombre, teléfono, ubicación y necesidad— se recogen con un único fin: coordinar la ayuda. Se almacenan de forma segregada, nunca se publican, no se venden y no se usan para ningún otro propósito. El mapa público y el índice de vulnerabilidad por zona se construyen SOLO con datos agregados de fuentes públicas oficiales (DANE, Servicio Geológico Colombiano y UNGRD); jamás con perfiles de personas ni con rastreo de individuos.\n\n" +
  "El contacto de una víctima solo se revela a coordinadores verificados que toman su caso, y cada acceso queda auditado: se registra quién lo vio, cuándo y con qué propósito. Tratamos la información conforme a la Ley 1581 de 2012 y el Decreto 1377 de 2013 (habeas data), bajo los principios de finalidad, minimización y seguridad. Como titular, puedes conocer, actualizar, rectificar o solicitar la supresión de tus datos en cualquier momento.";
