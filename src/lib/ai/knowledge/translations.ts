import { type KbTranslationMap } from "./entries";

/** Localized answers + intent keywords for every KB entry (es, fr, ar, pt, de). */
export const KB_TRANSLATIONS: KbTranslationMap = {
  "gates-entry": {
    es: {
      answer:
        "Las puertas A a H abren tres horas antes del saque inicial. Tu boleto muestra una puerta recomendada, pero cualquier puerta acepta cualquier boleto — el tablero de filas en vivo de esta app muestra cuál es la más rápida en este momento. Todos los asistentes pasan por un control de seguridad a pie.",
      keywords: [
        "puerta",
        "puertas",
        "entrada",
        "a qué hora abren",
        "ingreso",
        "acceso",
        "control de seguridad",
        "fila más corta",
      ],
    },
    fr: {
      answer:
        "Les portes A à H ouvrent trois heures avant le coup d'envoi. Votre billet indique une porte recommandée, mais n'importe quelle porte accepte n'importe quel billet — le tableau des files en direct de cette application indique laquelle est la plus rapide en ce moment. Tous les visiteurs passent un contrôle de sécurité à pied.",
      keywords: [
        "porte",
        "portes",
        "entrée",
        "heure d'ouverture",
        "accès",
        "contrôle de sécurité",
        "file la plus courte",
        "quelle porte",
      ],
    },
    ar: {
      answer:
        "تفتح البوابات من A إلى H قبل ثلاث ساعات من ضربة البداية. تظهر تذكرتك بوابة موصى بها، لكن أي بوابة تقبل أي تذكرة — يعرض تابلوه الطوابير المباشر في هذا التطبيق أي بوابة هي الأسرع الآن. يخضع جميع الزوار لتفتيش أمني عند الدخول.",
      keywords: [
        "بوابة",
        "بوابات",
        "دخول",
        "مواعيد الفتح",
        "تفتيش أمني",
        "أي بوابة",
        "طابور",
        "أسرع بوابة",
      ],
    },
    pt: {
      answer:
        "Os portões A a H abrem três horas antes do pontapé inicial. Seu bilhete mostra um portão recomendado, mas qualquer portão aceita qualquer bilhete — o painel de filas em tempo real deste app mostra qual está mais rápido agora. Todos os visitantes passam por uma revista de segurança a pé.",
      keywords: [
        "portão",
        "portões",
        "entrada",
        "horário de abertura",
        "acesso",
        "revista",
        "segurança",
        "fila mais rápida",
      ],
    },
    de: {
      answer:
        "Die Tore A bis H öffnen drei Stunden vor dem Anstoß. Ihr Ticket zeigt ein empfohlenes Tor an, aber jedes Tor akzeptiert jedes Ticket — die Live-Warteschlangenanzeige in dieser App zeigt, welches Tor gerade am schnellsten ist. Alle Gäste durchlaufen eine Sicherheitskontrolle zu Fuß.",
      keywords: [
        "tor",
        "tore",
        "eingang",
        "öffnungszeiten",
        "einlass",
        "sicherheitskontrolle",
        "kürzeste warteschlange",
        "welches tor",
      ],
    },
  },
  "bag-policy": {
    es: {
      answer:
        "Se permiten bolsos de hasta 35 × 40 × 15 cm y los bolsos transparentes agilizan el control. Bolsos más grandes, mochilas y maletas no pueden entrar; hay casilleros de pago pagos afuera de las Puertas B y F. Los bolsos médicos y de cuidado infantil siempre se permiten tras inspección.",
      keywords: [
        "bolso",
        "mochila",
        "maleta",
        "cartera",
        "tamaño permitido",
        "bolso transparente",
        "casillero",
        "qué puedo llevar",
      ],
    },
    fr: {
      answer:
        "Les sacs jusqu'à 35 × 40 × 15 cm sont autorisés et les sacs transparents accélèrent le contrôle. Les sacs plus grands, sacs à dos et valises ne peuvent pas entrer ; des casiers payants sont disponibles à l'extérieur des portes B et F. Les sacs médicaux et de puériculture sont toujours autorisés après inspection.",
      keywords: [
        "sac",
        "sac à dos",
        "valise",
        "taille autorisée",
        "sac transparent",
        "casier",
        "que puis-je apporter",
        "bagages",
      ],
    },
    ar: {
      answer:
        "يُسمح بالحقائب بحجم يصل إلى 35 × 40 × 15 سم، وتُسرّع الحقائب الشفافة عملية التفتيش. لا يُسمح بدخول الحقائب الأكبر أو حقائب الظهر أو الأمتعة؛ تتوفر خزائن تخزين مدفوعة خارج البوابتين B و F. تُسمح دائمًا الحقائب الطبية وحقائب رعاية الأطفال بعد التفتيش.",
      keywords: [
        "حقيبة",
        "شنطة",
        "حقيبة ظهر",
        "حجم الحقيبة",
        "حقيبة شفافة",
        "خزانة",
        "ماذا يمكنني أن أحمل",
        "أمتعة",
      ],
    },
    pt: {
      answer:
        "Bolsas de até 35 × 40 × 15 cm são permitidas e bolsas transparentes agilizam a revista. Bolsas maiores, mochilas e malas não podem entrar; há armários pagos do lado de fora dos Portões B e F. Bolsas médicas e de cuidados com bebês são sempre permitidas após inspeção.",
      keywords: [
        "bolsa",
        "mochila",
        "mala",
        "bolsa transparente",
        "tamanho permitido",
        "armário",
        "o que posso levar",
        "guarda-volumes",
      ],
    },
    de: {
      answer:
        "Taschen bis zu 35 × 40 × 15 cm sind erlaubt, durchsichtige Taschen beschleunigen die Kontrolle. Größere Taschen, Rucksäcke und Koffer dürfen nicht mit hinein; kostenpflichtige Schließfächer befinden sich außerhalb der Tore B und F. Medizinische Taschen und Wickeltaschen sind nach Kontrolle immer erlaubt.",
      keywords: [
        "tasche",
        "rucksack",
        "koffer",
        "erlaubte größe",
        "durchsichtige tasche",
        "schließfach",
        "was darf ich mitnehmen",
        "gepäck",
      ],
    },
  },
  "re-entry": {
    es: {
      answer:
        "No hay reingreso general: una vez que sales, tu boleto no puede escanearse otra vez. Existen excepciones para emergencias médicas y familiares — habla con un miembro del personal en la puerta y organizarán un reingreso acompañado.",
      keywords: [
        "reingreso",
        "puedo salir",
        "volver a entrar",
        "salir y regresar",
        "reingresar",
        "salida temporal",
        "emergencia",
      ],
    },
    fr: {
      answer:
        "Il n'y a pas de réadmission générale : une fois sorti, votre billet ne peut plus être scanné. Des exceptions existent pour les urgences médicales et familiales — parlez à un steward à la porte, qui organisera une réadmission accompagnée.",
      keywords: [
        "réadmission",
        "puis-je sortir",
        "revenir",
        "sortir et rentrer",
        "ressortir",
        "sortie temporaire",
        "urgence",
      ],
    },
    ar: {
      answer:
        "لا يوجد سماح عام بالعودة: بعد خروجك، لا يمكن مسح تذكرتك مرة أخرى. توجد استثناءات للحالات الطبية والطوارئ العائلية — تحدث مع أحد المشرفين عند البوابة وسيرتبون لك عودة مصحوبة.",
      keywords: [
        "العودة للدخول",
        "هل أستطيع الخروج",
        "الرجوع",
        "الخروج والعودة",
        "خروج مؤقت",
        "طوارئ",
        "إعادة الدخول",
      ],
    },
    pt: {
      answer:
        "Não há reentrada geral: uma vez que você sai, seu bilhete não pode ser escaneado novamente. Existem exceções para emergências médicas e familiares — fale com um agente no portão e ele organizará uma reentrada acompanhada.",
      keywords: [
        "reentrada",
        "posso sair",
        "voltar a entrar",
        "saída temporária",
        "sair e voltar",
        "emergência",
        "reingresso",
      ],
    },
    de: {
      answer:
        "Es gibt keinen generellen Wiedereinlass: Sobald Sie das Stadion verlassen, kann Ihr Ticket nicht erneut gescannt werden. Ausnahmen gibt es für medizinische und familiäre Notfälle — sprechen Sie einen Ordner am Tor an, der einen begleiteten Wiedereinlass organisiert.",
      keywords: [
        "wiedereinlass",
        "darf ich raus",
        "wieder rein",
        "kurz raus und zurück",
        "notfall",
        "erneuter einlass",
        "stadion verlassen",
      ],
    },
  },
  "prohibited-items": {
    es: {
      answer:
        "Los artículos prohibidos incluyen armas de cualquier tipo, bengalas y fuegos artificiales, drones, botellas de vidrio y latas, coolers rígidos, palos de más de 1 m y banderas mayores de 2 × 1.5 m. Las botellas de agua de plástico selladas de hasta 500 ml y los paraguas pequeños están permitidos.",
      keywords: [
        "prohibido",
        "qué no puedo llevar",
        "está permitido",
        "dron",
        "botella",
        "bandera",
        "sombrilla",
        "paraguas",
        "cooler",
      ],
    },
    fr: {
      answer:
        "Les objets interdits incluent toute arme, les fumigènes et feux d'artifice, les drones, les bouteilles en verre et canettes, les glacières rigides, les mâts de plus de 1 m et les drapeaux de plus de 2 × 1,5 m. Les bouteilles d'eau en plastique scellées jusqu'à 500 ml et les petits parapluies sont autorisés.",
      keywords: [
        "interdit",
        "qu'est-ce que je peux apporter",
        "autorisé",
        "drone",
        "bouteille",
        "drapeau",
        "parapluie",
        "glacière",
      ],
    },
    ar: {
      answer:
        "تشمل الأشياء الممنوعة أي نوع من الأسلحة، والألعاب النارية والمفرقعات، والطائرات المسيّرة، والزجاجات الزجاجية والعلب المعدنية، والصناديق المبردة الصلبة، والأعمدة التي يزيد ارتفاعها عن متر واحد، والأعلام الأكبر من 2 × 1.5 متر. يُسمح بزجاجات المياه البلاستيكية المغلقة حتى 500 مل والمظلات الصغيرة.",
      keywords: [
        "ممنوع",
        "ماذا يمكنني أن أحمل",
        "مسموح",
        "طائرة مسيرة",
        "زجاجة مياه",
        "علم",
        "مظلة",
        "مفرقعات",
      ],
    },
    pt: {
      answer:
        "Itens proibidos incluem armas de qualquer tipo, sinalizadores e fogos de artifício, drones, garrafas de vidro e latas, coolers rígidos, mastros com mais de 1 m e bandeiras maiores que 2 × 1,5 m. Garrafas de água plásticas seladas de até 500 ml e guarda-chuvas pequenos são permitidos.",
      keywords: [
        "proibido",
        "o que posso levar",
        "permitido",
        "drone",
        "garrafa",
        "bandeira",
        "guarda-chuva",
        "cooler",
      ],
    },
    de: {
      answer:
        "Zu den verbotenen Gegenständen zählen Waffen jeder Art, Signalfackeln und Feuerwerk, Drohnen, Glasflaschen und Dosen, harte Kühlboxen, Stöcke über 1 m und Fahnen größer als 2 × 1,5 m. Versiegelte Plastikwasserflaschen bis 500 ml und kleine Schirme sind erlaubt.",
      keywords: [
        "verboten",
        "was darf ich mitnehmen",
        "erlaubt",
        "drohne",
        "flasche",
        "fahne",
        "regenschirm",
        "kühlbox",
      ],
    },
  },
  "tickets-help": {
    es: {
      answer:
        "Los boletos son solo digitales: abre tu billetera de boletos antes de llegar a la puerta y sube el brillo de la pantalla. Si tu teléfono se apaga o un boleto no escanea, el mostrador de Resolución de Boletos en Servicios al Cliente de la Puerta A puede verificar tu identidad y reemitir tu entrada.",
      keywords: [
        "boleto",
        "entrada digital",
        "código qr",
        "se me apagó el celular",
        "no escanea",
        "transferir boleto",
        "taquilla",
        "problema con el boleto",
      ],
    },
    fr: {
      answer:
        "Les billets sont uniquement numériques : ouvrez votre portefeuille de billets avant d'arriver à la porte et augmentez la luminosité de l'écran. Si votre téléphone s'éteint ou qu'un billet ne se scanne pas, le guichet de résolution des billets à l'accueil de la porte A peut vérifier votre identité et réémettre votre entrée.",
      keywords: [
        "billet",
        "billet numérique",
        "code qr",
        "téléphone déchargé",
        "ne scanne pas",
        "transférer billet",
        "guichet",
        "problème de billet",
      ],
    },
    ar: {
      answer:
        "التذاكر رقمية فقط: افتح محفظة تذاكرك قبل الوصول إلى البوابة وارفع سطوع الشاشة. إذا انطفأ هاتفك أو لم تُقرأ التذكرة، يمكن لمكتب حل مشكلات التذاكر في خدمات ضيوف البوابة A التحقق من هويتك وإصدار دخول جديد.",
      keywords: [
        "تذكرة",
        "تذكرة رقمية",
        "رمز الاستجابة السريعة",
        "نفذت بطارية الهاتف",
        "لا تُقرأ التذكرة",
        "تحويل التذكرة",
        "مشكلة في التذكرة",
        "شباك التذاكر",
      ],
    },
    pt: {
      answer:
        "Os bilhetes são somente digitais: abra sua carteira de bilhetes antes de chegar ao portão e aumente o brilho da tela. Se o celular descarregar ou um bilhete não escanear, o balcão de Resolução de Bilhetes na Central de Atendimento do Portão A pode verificar sua identidade e reemitir a entrada.",
      keywords: [
        "bilhete",
        "ingresso digital",
        "código qr",
        "celular descarregou",
        "não escaneia",
        "transferir bilhete",
        "bilheteria",
        "problema com o bilhete",
      ],
    },
    de: {
      answer:
        "Tickets sind ausschließlich digital: Öffnen Sie Ihre Ticket-Wallet, bevor Sie das Tor erreichen, und stellen Sie die Bildschirmhelligkeit hoch. Wenn Ihr Akku leer ist oder ein Ticket nicht gescannt werden kann, kann der Ticket-Lösungsschalter am Gästeservice von Tor A Ihre Identität prüfen und den Einlass neu ausstellen.",
      keywords: [
        "ticket",
        "digitales ticket",
        "qr-code",
        "akku leer",
        "scannt nicht",
        "ticket übertragen",
        "kasse",
        "problem mit ticket",
      ],
    },
  },
  "halal-food": {
    es: {
      answer:
        "Hay comida halal certificada en el puesto Halal Kitchen en cada explanada (Norte, Este, Sur y Oeste). Las opciones más populares son el shawarma de pollo y el wrap de kofta de res; el bowl de falafel también es vegano. La pestaña de Comida de esta app muestra tiempos de recogida en vivo.",
      keywords: [
        "halal",
        "comida halal",
        "shawarma",
        "kofta",
        "musulmán",
        "dónde hay comida halal",
        "puesto halal",
        "sin cerdo",
      ],
    },
    fr: {
      answer:
        "Une nourriture halal certifiée est disponible au stand Halal Kitchen sur chaque esplanade (Nord, Est, Sud et Ouest). Les choix populaires sont le shawarma de poulet et le wrap de kofta de bœuf ; le bol de falafel y est aussi végétalien. L'onglet Restauration de cette application affiche les temps de retrait en direct.",
      keywords: [
        "halal",
        "nourriture halal",
        "chawarma",
        "kofta",
        "musulman",
        "où trouver du halal",
        "stand halal",
        "sans porc",
      ],
    },
    ar: {
      answer:
        "يتوفر طعام حلال معتمد عند كشك Halal Kitchen في كل رواق (الشمال والشرق والجنوب والغرب). من أشهر الأطباق شاورما الدجاج ولفافة كفتة اللحم؛ وطبق الفلافل هناك نباتي صرف أيضًا. تعرض تبويبة الطعام في هذا التطبيق أوقات الاستلام مباشرة.",
      keywords: [
        "حلال",
        "طعام حلال",
        "شاورما",
        "كفتة",
        "أكل حلال",
        "أين يوجد طعام حلال",
        "كشك حلال",
        "بدون خمور",
      ],
    },
    pt: {
      answer:
        "Comida halal certificada está disponível no estande Halal Kitchen em cada praça (Norte, Leste, Sul e Oeste). As opções mais populares são o shawarma de frango e o wrap de kafta de carne; a tigela de falafel ali também é vegana. A aba Comida deste app mostra os horários de retirada em tempo real.",
      keywords: [
        "halal",
        "comida halal",
        "shawarma",
        "kafta",
        "muçulmano",
        "onde tem comida halal",
        "estande halal",
        "sem porco",
      ],
    },
    de: {
      answer:
        "Zertifiziertes Halal-Essen gibt es am Stand Halal Kitchen in jedem Umgang (Nord, Ost, Süd und West). Beliebt sind das Hähnchen-Schawarma und der Rinder-Kofta-Wrap; die Falafel-Bowl dort ist zudem vegan. Der Reiter Essen in dieser App zeigt live Abholzeiten an.",
      keywords: [
        "halal",
        "halal essen",
        "schawarma",
        "kofta",
        "muslimisches essen",
        "wo gibt es halal",
        "halal stand",
        "ohne schweinefleisch",
      ],
    },
  },
  "vegetarian-vegan": {
    es: {
      answer:
        "Cada explanada tiene un Garden Stand con platos principales vegetarianos y veganos — hamburguesas veggie, bowls veganos y jugos frescos — y la mayoría de los puestos de pizza y snacks también ofrecen opciones vegetarianas. Filtra el menú de cualquier puesto por Halal, Vegetariano o Vegano en la pestaña de Comida.",
      keywords: [
        "vegetariano",
        "vegano",
        "sin carne",
        "opciones veganas",
        "plant based",
        "sin gluten",
        "hamburguesa veggie",
        "comida vegetariana",
      ],
    },
    fr: {
      answer:
        "Chaque esplanade possède un Garden Stand avec des plats principaux végétariens et végétaliens — burgers végé, bols végétaliens et jus frais — et la plupart des stands de pizzas et de snacks proposent aussi des options végétariennes. Filtrez le menu de n'importe quel stand par Halal, Végétarien ou Végétalien dans l'onglet Restauration.",
      keywords: [
        "végétarien",
        "végétalien",
        "vegan",
        "sans viande",
        "options végé",
        "sans gluten",
        "burger végétarien",
        "nourriture végétarienne",
      ],
    },
    ar: {
      answer:
        "يوجد في كل رواق كشك Garden Stand يقدّم أطباقًا نباتية ونباتية صرفة رئيسية — برغر نباتي وأطباق نباتية صرفة وعصائر طازجة — وتقدّم معظم أكشاك البيتزا والوجبات الخفيفة خيارات نباتية أيضًا. يمكنك تصفية قائمة أي كشك حسب حلال أو نباتي أو نباتي صرف في تبويبة الطعام.",
      keywords: [
        "نباتي",
        "نباتي صرف",
        "بدون لحم",
        "خيارات نباتية",
        "طعام نباتي",
        "بدون جلوتين",
        "برغر نباتي",
        "فيغن",
      ],
    },
    pt: {
      answer:
        "Cada praça tem um Garden Stand com pratos principais vegetarianos e veganos — hambúrgueres veggie, tigelas veganas e sucos frescos — e a maioria dos estandes de pizza e petiscos também tem opções vegetarianas. Filtre o cardápio de qualquer estande por Halal, Vegetariano ou Vegano na aba Comida.",
      keywords: [
        "vegetariano",
        "vegano",
        "sem carne",
        "opções veganas",
        "comida vegetariana",
        "sem glúten",
        "hambúrguer veggie",
        "plant based",
      ],
    },
    de: {
      answer:
        "Jeder Umgang hat einen Garden Stand mit vegetarischen und veganen Hauptgerichten — Veggie-Burger, vegane Bowls und frische Säfte — und die meisten Pizza- und Snackstände führen ebenfalls vegetarische Optionen. Filtern Sie die Speisekarte jedes Standes im Reiter Essen nach Halal, Vegetarisch oder Vegan.",
      keywords: [
        "vegetarisch",
        "vegan",
        "ohne fleisch",
        "vegane optionen",
        "veggie essen",
        "glutenfrei",
        "veggie burger",
        "pflanzlich",
      ],
    },
  },
  "family-services": {
    es: {
      answer:
        "Los servicios familiares en Servicios al Cliente de la Puerta A incluyen una sala de lactancia, calentado de biberones y guardado de coches de bebé. Recoge ahí una pulsera de identificación infantil gratuita — escribe tu número de teléfono en ella, y cualquier miembro del personal puede reunirte al instante si un niño se pierde.",
      keywords: [
        "familia",
        "niños",
        "bebé",
        "sala de lactancia",
        "coche de bebé",
        "pulsera",
        "niño perdido",
        "guardería",
      ],
    },
    fr: {
      answer:
        "Les services familiaux à l'accueil de la porte A comprennent une salle d'allaitement, le chauffage des biberons et la consigne pour poussettes. Récupérez-y un bracelet d'identification gratuit pour enfant — inscrivez-y votre numéro de téléphone, et n'importe quel steward pourra vous réunir instantanément si un enfant s'égare.",
      keywords: [
        "famille",
        "enfants",
        "bébé",
        "salle d'allaitement",
        "poussette",
        "bracelet",
        "enfant perdu",
        "consigne poussette",
      ],
    },
    ar: {
      answer:
        "تشمل خدمات الأسرة في خدمات ضيوف البوابة A غرفة رضاعة، وتسخين الحليب، وأمانات لعربات الأطفال. اطلب سوارًا مجانيًا لتعريف الطفل من هناك — اكتب رقم هاتفك عليه، ويمكن لأي مشرف إعادتك إلى طفلك فورًا إذا تشتت عنك.",
      keywords: [
        "الأسرة",
        "الأطفال",
        "الرضيع",
        "غرفة رضاعة",
        "عربة الطفل",
        "سوار تعريف",
        "طفل ضائع",
        "رعاية الأطفال",
      ],
    },
    pt: {
      answer:
        "Os serviços familiares na Central de Atendimento do Portão A incluem sala de amamentação, aquecimento de mamadeiras e guarda de carrinhos de bebê. Retire ali uma pulseira de identificação infantil gratuita — escreva seu número de telefone nela, e qualquer agente pode reunir vocês instantaneamente se uma criança se perder.",
      keywords: [
        "família",
        "crianças",
        "bebê",
        "sala de amamentação",
        "carrinho de bebê",
        "pulseira",
        "criança perdida",
        "fraldário",
      ],
    },
    de: {
      answer:
        "Zu den Familienservices am Gästeservice von Tor A gehören ein Stillraum, das Erwärmen von Fläschchen und eine Kinderwagen-Aufbewahrung. Holen Sie sich dort ein kostenloses Kinder-Identifikationsarmband — schreiben Sie Ihre Telefonnummer darauf, und jeder Ordner kann Sie sofort wieder mit Ihrem Kind zusammenführen, falls es sich verläuft.",
      keywords: [
        "familie",
        "kinder",
        "baby",
        "stillraum",
        "kinderwagen",
        "armband",
        "kind verloren",
        "wickelraum",
      ],
    },
  },
  "accessibility-services": {
    es: {
      answer:
        "Las plataformas de asientos accesibles con asientos de acompañante están en todos los lados del estadio, con servicio de ascensores en las cuatro explanadas. Se admiten animales de servicio. Activa la opción sin escalones en la pestaña Navegar de esta app para rutas que evitan las escaleras por completo.",
      keywords: [
        "accesible",
        "discapacidad",
        "silla de ruedas",
        "ascensor",
        "rampa",
        "acompañante",
        "animal de servicio",
        "asiento accesible",
      ],
    },
    fr: {
      answer:
        "Des plateformes de sièges accessibles avec sièges d'accompagnant se trouvent sur tous les côtés du stade, desservies par des ascenseurs dans les quatre esplanades. Les animaux d'assistance sont les bienvenus. Activez l'option sans marches dans l'onglet Itinéraire de cette application pour des trajets évitant totalement les escaliers.",
      keywords: [
        "accessible",
        "handicap",
        "fauteuil roulant",
        "ascenseur",
        "rampe",
        "accompagnant",
        "chien d'assistance",
        "siège accessible",
      ],
    },
    ar: {
      answer:
        "تتوفر منصات مقاعد سهلة الوصول مع مقاعد للمرافقين على جميع جوانب الملعب، وتخدمها مصاعد في الأروقة الأربعة جميعها. الحيوانات المساعدة مرحّب بها. فعّل خيار المسار بلا درجات في تبويبة التنقل في هذا التطبيق للحصول على مسارات تتجنب السلالم تمامًا.",
      keywords: [
        "إعاقة",
        "كرسي متحرك",
        "مصعد",
        "منحدر",
        "مرافق",
        "حيوان مساعد",
        "مقعد سهل الوصول",
        "ذوي الاحتياجات الخاصة",
      ],
    },
    pt: {
      answer:
        "As plataformas de assentos acessíveis com assentos para acompanhante estão em todos os lados do estádio, atendidas por elevadores nas quatro praças. Animais de serviço são bem-vindos. Ative a opção sem degraus na aba Navegar deste app para rotas que evitam escadas completamente.",
      keywords: [
        "acessível",
        "deficiência",
        "cadeira de rodas",
        "elevador",
        "rampa",
        "acompanhante",
        "cão-guia",
        "assento acessível",
      ],
    },
    de: {
      answer:
        "Barrierefreie Sitzplattformen mit Begleitsitzen befinden sich auf allen Seiten des Stadions und sind über Aufzüge in allen vier Umgängen erreichbar. Assistenzhunde sind willkommen. Aktivieren Sie die barrierefreie Option im Reiter Navigation dieser App für Routen, die Treppen vollständig vermeiden.",
      keywords: [
        "barrierefrei",
        "behinderung",
        "rollstuhl",
        "aufzug",
        "rampe",
        "begleitperson",
        "assistenzhund",
        "barrierefreier sitzplatz",
      ],
    },
  },
  "wheelchair-loan": {
    es: {
      answer:
        "Hay préstamos gratuitos de sillas de ruedas y acompañamiento de movilidad en Servicios al Cliente junto a las Puertas A, C, E y G — sin necesidad de reserva, solo una identificación con foto como depósito. Un miembro del personal puede llevarte a tu asiento y recogerte después del silbatazo final si lo deseas.",
      keywords: [
        "silla de ruedas",
        "préstamo",
        "prestar silla",
        "movilidad",
        "asistencia",
        "acompañamiento",
        "dónde pedir silla de ruedas",
      ],
    },
    fr: {
      answer:
        "Des prêts gratuits de fauteuils roulants et un accompagnement mobilité sont disponibles à l'accueil près des portes A, C, E et G — sans réservation, juste une pièce d'identité avec photo en dépôt. Un steward peut vous amener à votre siège et venir vous chercher après le coup de sifflet final si vous le souhaitez.",
      keywords: [
        "fauteuil roulant",
        "prêt",
        "emprunter un fauteuil",
        "mobilité",
        "assistance",
        "accompagnement",
        "où emprunter un fauteuil",
      ],
    },
    ar: {
      answer:
        "تتوفر كراسٍ متحركة مجانية للاستعارة ومرافقون للتنقل عند خدمات الضيوف بجانب البوابات A و C و E و G — دون حجز مسبق، فقط بطاقة هوية بصورة كضمان. يمكن لمشرف مرافقتك إلى مقعدك واستلامك بعد صافرة النهاية إذا رغبت.",
      keywords: [
        "كرسي متحرك",
        "استعارة",
        "استئجار كرسي",
        "مساعدة التنقل",
        "مرافقة",
        "أين أستعير كرسي متحرك",
        "إعاقة حركية",
      ],
    },
    pt: {
      answer:
        "Empréstimos gratuitos de cadeiras de rodas e acompanhamento de mobilidade estão disponíveis na Central de Atendimento perto dos Portões A, C, E e G — sem necessidade de reserva, apenas um documento com foto como depósito. Um agente pode levá-lo até seu assento e buscá-lo depois do apito final, se desejar.",
      keywords: [
        "cadeira de rodas",
        "empréstimo",
        "alugar cadeira",
        "mobilidade",
        "assistência",
        "acompanhamento",
        "onde pegar cadeira de rodas",
      ],
    },
    de: {
      answer:
        "Kostenlose Rollstuhlverleihe und Mobilitätsbegleitung gibt es am Gästeservice neben den Toren A, C, E und G — ohne Reservierung, nur ein Lichtbildausweis als Pfand nötig. Ein Ordner kann Sie auf Wunsch zu Ihrem Sitzplatz bringen und Sie nach dem Abpfiff wieder abholen.",
      keywords: [
        "rollstuhl",
        "leihen",
        "rollstuhl ausleihen",
        "mobilitätshilfe",
        "begleitung",
        "assistenz",
        "wo bekomme ich einen rollstuhl",
      ],
    },
  },
  "sensory-room": {
    es: {
      answer:
        "Una sala sensorial con personal, luz tenue, herramientas calmantes y vista en vivo del partido está en la Explanada Norte junto a Servicios al Cliente de la Puerta A. Hay protectores auditivos gratuitos disponibles ahí y en cada puesto de primeros auxilios. No se necesita cita.",
      keywords: [
        "sala sensorial",
        "autismo",
        "sobreestimulación",
        "ruido",
        "espacio tranquilo",
        "protectores auditivos",
        "sensibilidad al ruido",
        "sala de calma",
      ],
    },
    fr: {
      answer:
        "Une salle sensorielle avec personnel, éclairage tamisé, outils apaisants et vue en direct du match se trouve sur l'esplanade Nord, à côté de l'accueil de la porte A. Des protections auditives gratuites y sont disponibles, ainsi qu'à chaque poste de secours. Aucun rendez-vous nécessaire.",
      keywords: [
        "salle sensorielle",
        "autisme",
        "surstimulation",
        "bruit",
        "espace calme",
        "protections auditives",
        "sensibilité au bruit",
        "salle apaisante",
      ],
    },
    ar: {
      answer:
        "توجد غرفة حسية مزودة بموظفين وإضاءة خافتة وأدوات مهدّئة وعرض مباشر للمباراة على الرواق الشمالي بجانب خدمات ضيوف البوابة A. تتوفر واقيات أذن مجانية هناك وفي كل مركز إسعافات أولية. لا حاجة لموعد مسبق.",
      keywords: [
        "غرفة حسية",
        "توحد",
        "حساسية الضجيج",
        "مكان هادئ",
        "واقيات أذن",
        "غرفة هادئة",
        "تحفيز زائد",
        "غرفة استرخاء",
      ],
    },
    pt: {
      answer:
        "Uma sala sensorial com equipe, iluminação suave, recursos calmantes e vista em tempo real da partida está na Praça Norte, ao lado da Central de Atendimento do Portão A. Protetores de ouvido gratuitos estão disponíveis lá e em todos os postos de primeiros socorros. Não é preciso agendar.",
      keywords: [
        "sala sensorial",
        "autismo",
        "superestimulação",
        "ruído",
        "espaço calmo",
        "protetor de ouvido",
        "sensibilidade a ruído",
        "sala tranquila",
      ],
    },
    de: {
      answer:
        "Ein betreuter Sinnesraum mit gedämpftem Licht, beruhigenden Hilfsmitteln und Live-Blick auf das Spiel befindet sich im Nordumgang neben dem Gästeservice von Tor A. Kostenlose Gehörschutzstöpsel gibt es dort und an jeder Erste-Hilfe-Station. Keine Anmeldung nötig.",
      keywords: [
        "sinnesraum",
        "autismus",
        "reizüberflutung",
        "lärm",
        "ruheraum",
        "gehörschutz",
        "lärmempfindlichkeit",
        "ruhiger raum",
      ],
    },
  },
  "audio-commentary": {
    es: {
      answer:
        "Los auriculares de comentario audiodescriptivo para personas ciegas y con baja visión se prestan gratis en Servicios al Cliente de las Puertas A y E. Todos los mostradores de servicio tienen bucles de inducción — busca el símbolo de oreja.",
      keywords: [
        "audiodescripción",
        "ciego",
        "baja visión",
        "auriculares",
        "sordera",
        "bucle magnético",
        "discapacidad visual",
        "comentario en vivo",
      ],
    },
    fr: {
      answer:
        "Des casques de commentaire audiodescriptif pour les personnes aveugles et malvoyantes sont prêtés gratuitement à l'accueil des portes A et E. Tous les guichets de service disposent de boucles magnétiques — repérez le symbole de l'oreille.",
      keywords: [
        "audiodescription",
        "aveugle",
        "malvoyant",
        "casque audio",
        "malentendant",
        "boucle magnétique",
        "déficience visuelle",
        "commentaire en direct",
      ],
    },
    ar: {
      answer:
        "تُقرَض سماعات التعليق الصوتي الوصفي للمكفوفين وضعاف البصر مجانًا من خدمات ضيوف البوابتين A و E. تتوفر في جميع مكاتب الخدمة حلقات سمعية — ابحث عن رمز الأذن.",
      keywords: [
        "تعليق صوتي وصفي",
        "كفيف",
        "ضعف البصر",
        "سماعات",
        "ضعف السمع",
        "حلقة سمعية",
        "إعاقة بصرية",
        "تعليق مباشر",
      ],
    },
    pt: {
      answer:
        "Fones com narração audiodescritiva para torcedores cegos e com baixa visão são cedidos gratuitamente na Central de Atendimento dos Portões A e E. Todos os balcões de serviço têm loops auditivos — procure pelo símbolo da orelha.",
      keywords: [
        "audiodescrição",
        "cego",
        "baixa visão",
        "fones de ouvido",
        "deficiência auditiva",
        "loop auditivo",
        "deficiência visual",
        "narração em tempo real",
      ],
    },
    de: {
      answer:
        "Audiodeskriptions-Kopfhörer für blinde und sehbehinderte Fans können kostenlos am Gästeservice von Tor A und Tor E ausgeliehen werden. Alle Servicetheken verfügen über Induktionsschleifen — achten Sie auf das Ohrsymbol.",
      keywords: [
        "audiodeskription",
        "blind",
        "sehbehindert",
        "kopfhörer",
        "hörbehinderung",
        "induktionsschleife",
        "sehbehinderung",
        "live kommentar",
      ],
    },
  },
  "prayer-room": {
    es: {
      answer:
        "La sala de oración multiconfesional está en la Explanada Oeste junto a la Puerta G, abierta desde la apertura de puertas hasta una hora después del final del partido, con instalaciones de abluciones al lado. La pestaña Navegar te lleva ahí desde cualquier punto del estadio.",
      keywords: [
        "oración",
        "sala de oración",
        "rezar",
        "mezquita",
        "musulmán",
        "wudu",
        "ablución",
        "dónde puedo orar",
      ],
    },
    fr: {
      answer:
        "La salle de prière multiconfessionnelle se trouve sur l'esplanade Ouest, à côté de la porte G, ouverte de l'ouverture des portes jusqu'à une heure après la fin du match, avec des installations d'ablutions à côté. L'onglet Itinéraire vous y conduit depuis n'importe quel point du stade.",
      keywords: [
        "prière",
        "salle de prière",
        "mosquée",
        "musulman",
        "ablutions",
        "wudu",
        "où puis-je prier",
        "lieu de culte",
      ],
    },
    ar: {
      answer:
        "تقع غرفة الصلاة متعددة الأديان في الرواق الغربي بجانب البوابة G، وهي مفتوحة من وقت فتح البوابات وحتى ساعة بعد نهاية المباراة، مع مرافق للوضوء بجانبها. تأخذك تبويبة التنقل إليها من أي نقطة في الملعب.",
      keywords: ["صلاة", "غرفة صلاة", "مسجد", "وضوء", "أين أصلي", "مكان للصلاة", "قبلة", "مصلى"],
    },
    pt: {
      answer:
        "A sala de oração multirreligiosa está na Praça Oeste, ao lado do Portão G, aberta desde a abertura dos portões até uma hora depois do fim da partida, com instalações para abluções ao lado. A aba Navegar leva você até lá de qualquer ponto do estádio.",
      keywords: [
        "oração",
        "sala de oração",
        "rezar",
        "mesquita",
        "muçulmano",
        "ablução",
        "onde posso orar",
        "local de oração",
      ],
    },
    de: {
      answer:
        "Der multireligiöse Gebetsraum befindet sich im Westumgang neben Tor G, geöffnet vom Öffnen der Tore bis eine Stunde nach Spielende, mit Waschräumen direkt daneben. Der Reiter Navigation führt Sie von jedem Punkt im Stadion dorthin.",
      keywords: [
        "gebet",
        "gebetsraum",
        "beten",
        "moschee",
        "muslimisch",
        "waschraum",
        "wo kann ich beten",
        "andachtsraum",
      ],
    },
  },
  "first-aid": {
    es: {
      answer:
        "Los puestos de primeros auxilios atendidos por paramédicos están en las cuatro explanadas — Norte, Este, Sur y Oeste — marcados con una cruz blanca en el mapa de esta app. En caso de emergencia, avisa al miembro del personal más cercano y la ayuda llegará hasta ti. Puedes traer medicación personal con etiqueta de receta correspondiente.",
      keywords: [
        "primeros auxilios",
        "médico",
        "enfermero",
        "lesión",
        "me siento mal",
        "medicamento",
        "desfibrilador",
        "emergencia médica",
      ],
    },
    fr: {
      answer:
        "Des postes de secours avec du personnel paramédical se trouvent sur les quatre esplanades — Nord, Est, Sud et Ouest — marqués par une croix blanche sur le plan de cette application. En cas d'urgence, alertez le steward le plus proche et l'aide viendra à vous. Vous pouvez apporter des médicaments personnels avec une étiquette de prescription correspondante.",
      keywords: [
        "premiers secours",
        "médecin",
        "infirmier",
        "blessure",
        "je ne me sens pas bien",
        "médicament",
        "défibrillateur",
        "urgence médicale",
      ],
    },
    ar: {
      answer:
        "توجد مراكز إسعافات أولية يعمل فيها مسعفون في الأروقة الأربعة جميعها — الشمالي والشرقي والجنوبي والغربي — ومُعلَّمة بصليب أبيض على خريطة هذا التطبيق. في حالات الطوارئ، أخبر أقرب مشرف وستأتيك المساعدة. يمكنك حمل الأدوية الشخصية إذا كانت مصحوبة بملصق الوصفة الطبية المطابق.",
      keywords: [
        "إسعافات أولية",
        "طبيب",
        "ممرضة",
        "إصابة",
        "أشعر بالمرض",
        "دواء",
        "جهاز صعق كهربائي",
        "طوارئ طبية",
      ],
    },
    pt: {
      answer:
        "Postos de primeiros socorros com paramédicos ficam nas quatro praças — Norte, Leste, Sul e Oeste — marcados com uma cruz branca no mapa deste app. Em emergências, avise o agente mais próximo e a ajuda virá até você. Você pode levar medicação pessoal com rótulo de receita correspondente.",
      keywords: [
        "primeiros socorros",
        "médico",
        "enfermeiro",
        "lesão",
        "estou passando mal",
        "medicamento",
        "desfibrilador",
        "emergência médica",
      ],
    },
    de: {
      answer:
        "Erste-Hilfe-Stationen mit Rettungssanitätern befinden sich in allen vier Umgängen — Nord, Ost, Süd und West — und sind auf der Karte dieser App mit einem weißen Kreuz markiert. Im Notfall benachrichtigen Sie den nächsten Ordner, und Hilfe kommt zu Ihnen. Persönliche Medikamente dürfen mit passendem Rezept-Etikett mitgeführt werden.",
      keywords: [
        "erste hilfe",
        "arzt",
        "sanitäter",
        "verletzung",
        "mir ist schlecht",
        "medikament",
        "defibrillator",
        "medizinischer notfall",
      ],
    },
  },
  transit: {
    es: {
      answer:
        "La estación de tren está junto a la plaza Este, afuera de la Puerta C, con trenes cada 10 minutos durante dos horas después del final del partido. Los autobuses de traslado salen desde la plaza Sur, y la zona de transporte privado está más allá de los estacionamientos del Oeste. Después del partido, espera las multitudes más grandes en la Puerta C — esta app sugiere salidas más tranquilas en tiempo real.",
      keywords: [
        "cómo volver",
        "tren",
        "estación",
        "autobús",
        "transporte",
        "uber",
        "estacionamiento",
        "taxi",
        "cómo llegar a casa",
      ],
    },
    fr: {
      answer:
        "La gare se trouve près de l'esplanade Est, à l'extérieur de la porte C, avec des trains toutes les 10 minutes pendant deux heures après la fin du match. Les navettes partent de l'esplanade Sud, et la zone de VTC se trouve au-delà des parkings Ouest. Après le match, attendez-vous à la plus grande affluence à la porte C — cette application suggère des sorties plus calmes en temps réel.",
      keywords: [
        "comment rentrer",
        "train",
        "gare",
        "bus",
        "transport",
        "vtc",
        "parking",
        "taxi",
        "comment rentrer chez moi",
      ],
    },
    ar: {
      answer:
        "تقع محطة القطار قرب الساحة الشرقية خارج البوابة C، مع قطارات كل 10 دقائق لمدة ساعتين بعد نهاية المباراة. تنطلق الحافلات المكوكية من الساحة الجنوبية، وتقع منطقة النقل الخاص خلف مواقف السيارات الغربية. بعد المباراة، توقع أكبر الازدحام عند البوابة C — يقترح هذا التطبيق مخارج أقل ازدحامًا في الوقت الفعلي.",
      keywords: [
        "كيف أعود",
        "قطار",
        "محطة",
        "حافلة",
        "نقل",
        "أوبر",
        "موقف سيارات",
        "تاكسي",
        "كيف أذهب للبيت",
      ],
    },
    pt: {
      answer:
        "A estação de trem fica na praça Leste, do lado de fora do Portão C, com trens a cada 10 minutos por duas horas depois do fim da partida. Os ônibus de traslado saem da praça Sul, e a zona de transporte por aplicativo fica além dos estacionamentos do Oeste. Depois da partida, espere a maior multidão no Portão C — este app sugere saídas mais tranquilas em tempo real.",
      keywords: [
        "como voltar",
        "trem",
        "estação",
        "ônibus",
        "transporte",
        "uber",
        "estacionamento",
        "táxi",
        "como ir para casa",
      ],
    },
    de: {
      answer:
        "Der Bahnhof liegt am Ostplatz außerhalb von Tor C, mit Zügen alle 10 Minuten für zwei Stunden nach Spielende. Shuttlebusse fahren vom Südplatz ab, und die Mitfahrdienst-Zone liegt hinter den Parkplätzen im Westen. Nach dem Spiel ist am größten Andrang an Tor C zu rechnen — diese App schlägt in Echtzeit ruhigere Ausgänge vor.",
      keywords: [
        "wie komme ich heim",
        "zug",
        "bahnhof",
        "bus",
        "verkehrsmittel",
        "uber",
        "parkplatz",
        "taxi",
        "nach hause kommen",
      ],
    },
  },
  "lost-found": {
    es: {
      answer:
        "Objetos Perdidos está en Servicios al Cliente de la Puerta E durante el evento. Reporta un objeto perdido a cualquier miembro del personal o regístralo después del partido a través del sitio web del recinto; los objetos encontrados se conservan durante 30 días.",
      keywords: [
        "objetos perdidos",
        "perdí mi teléfono",
        "cartera perdida",
        "llaves",
        "objeto extraviado",
        "encontré algo",
        "dónde reportar",
      ],
    },
    fr: {
      answer:
        "Les objets trouvés se trouvent à l'accueil de la porte E pendant l'événement. Signalez un objet perdu à n'importe quel steward ou déclarez-le après le match sur le site web du lieu ; les objets trouvés sont conservés pendant 30 jours.",
      keywords: [
        "objets trouvés",
        "j'ai perdu mon téléphone",
        "portefeuille perdu",
        "clés",
        "objet égaré",
        "j'ai trouvé quelque chose",
        "où déclarer",
      ],
    },
    ar: {
      answer:
        "يقع مكتب المفقودات في خدمات ضيوف البوابة E خلال الفعالية. أبلغ أي مشرف عن العنصر المفقود أو سجّله بعد المباراة عبر موقع المكان؛ تُحفظ العناصر التي يتم العثور عليها لمدة 30 يومًا.",
      keywords: [
        "مفقودات",
        "فقدت هاتفي",
        "محفظة ضائعة",
        "مفاتيح",
        "شيء ضائع",
        "وجدت شيئًا",
        "أين أبلغ",
      ],
    },
    pt: {
      answer:
        "O Achados e Perdidos fica na Central de Atendimento do Portão E durante o evento. Relate um item perdido a qualquer agente ou registre-o após a partida pelo site do estádio; os itens encontrados são guardados por 30 dias.",
      keywords: [
        "achados e perdidos",
        "perdi meu celular",
        "carteira perdida",
        "chaves",
        "item perdido",
        "encontrei algo",
        "onde relatar",
      ],
    },
    de: {
      answer:
        "Das Fundbüro befindet sich während der Veranstaltung am Gästeservice von Tor E. Melden Sie einen verlorenen Gegenstand jedem Ordner oder erfassen Sie ihn nach dem Spiel über die Website der Spielstätte; gefundene Gegenstände werden 30 Tage aufbewahrt.",
      keywords: [
        "fundbüro",
        "handy verloren",
        "geldbeutel verloren",
        "schlüssel",
        "gegenstand verloren",
        "ich habe etwas gefunden",
        "wo melden",
      ],
    },
  },
};
