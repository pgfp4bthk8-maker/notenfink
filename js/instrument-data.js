// „Mein Instrument“ (seit 0.99.0): Teile, Zusammenbauen und Pflege je Instrument – nur Texte und Stellen im Bild.
// parts: [Name, x, y, Text]; x/y im Raster 0–100 der Zeichnung aus inst-icons.js.
// build: Schritte in der richtigen Reihenfolge, [Schritt, warum]; care: [Kennung, wann, Aufgabe, so geht es, 'e' = mit Erwachsenen].
// wann: 'mal' nach jedem Spielen, 'woche', 'monat', 'halb' (alle paar Monate), 'jahr'. Kennungen nie umbenennen (gespeichert).

const MP = (x, y, more = '') => ['Mundstück', x, y, `Hier legst du die Lippen an und lässt sie schwingen. Das Mundstück steckt nur, es wird nie festgeschlagen.${more}`];
const BELL = (x, y) => ['Schallbecher', x, y, 'Der weite Trichter am Ende. Hier kommt der Ton heraus. Das Blech ist dünn: Stell das Instrument nie auf den Rand.'];
const WATER = (x, y) => ['Wasserklappe', x, y, 'In deinem Atem ist Feuchtigkeit, sie wird im Rohr zu Wasser. Klappe drücken, Luft durchblasen, schon ist es draußen.'];
const PISTONS = (x, y) => ['Ventile', x, y, 'Drückst du ein Ventil, läuft die Luft einen Umweg. Das Rohr wird länger und der Ton tiefer. Drück immer schnell und ganz nach unten.'];
const SLIDE = (x, y) => ['Stimmzug', x, y, 'Damit stimmst du. Rausziehen macht das Rohr länger und den Ton tiefer, reinschieben macht ihn höher.'];

const BRASS_BUILD = (name) => [
  ['Koffer flach auf den Boden oder Tisch legen und öffnen', 'So kann nichts herausfallen. Achte darauf, dass der Deckel oben ist.'],
  [`${name} an den Ventilen herausnehmen`, 'Die Ventile sind stabil. Am Schallbecher oder an dünnen Rohren bitte nicht ziehen.'],
  ['Mundstück gerade einstecken', 'Nur mit zwei Fingern, ohne Kraft.'],
  ['Mundstück ein kleines Stück drehen', 'Damit sitzt es fest. Nie mit der Hand draufschlagen, sonst klemmt es.'],
  ['Warme Luft durchblasen und alle Ventile drücken', 'So wird das Instrument warm und du merkst, ob etwas hakt.'],
  ['Stimmen', 'Erst mit warmem Instrument stimmt die Tonhöhe.'],
];
const wipe = ['abwischen', 'mal', 'Mit einem weichen Tuch abwischen', 'Schweiß von den Händen macht das Metall stumpf. Ein trockenes Tuch reicht, keine Putzmittel.'];
const water = ['wasser', 'mal', 'Wasser auslassen', 'Wasserklappe öffnen und Luft durchblasen, ohne dass ein Ton kommt. Hat ein Zug keine Klappe, zieh ihn kurz heraus.'];
const mouth = ['mundstueck', 'woche', 'Mundstück waschen', 'Lauwarmes Wasser, ein Tropfen Spülmittel und die kleine Mundstück-Bürste. Gut abspülen und trocknen.'];
const shop = ['werkstatt', 'jahr', 'In die Werkstatt bringen', 'Dort wird alles gründlich gereinigt und geprüft. Beulen und klemmende Teile nie selbst reparieren.', 'e'];
const slides = ['zuege', 'monat', 'Stimmzüge fetten', 'Zug herausziehen, altes Fett abwischen, ganz dünn Zugfett auftragen und mehrmals hin und her schieben. Bei Ventil-Zügen dabei das Ventil drücken.', 'e'];
const PISTON_CARE = [water, wipe,
  ['ventile', 'woche', 'Ventile ölen', 'Deckel oben aufschrauben, Ventil halb herausziehen, ein paar Tropfen Ventilöl darauf, gerade zurück, bis es einrastet. Immer nur ein Ventil nach dem anderen, sonst vertauschst du sie.', 'e'],
  mouth, slides,
  ['baden', 'halb', 'Mit lauwarmem Wasser durchspülen', 'Ventile und Züge herausnehmen, lauwarm spülen (heißes Wasser schadet dem Lack), trocknen, neu ölen und fetten.', 'e'], shop];
const ROTARY_CARE = [water, wipe, mouth,
  ['drehventile', 'monat', 'Drehventile ölen', 'Ein Tropfen Öl an die Lager und Gelenke der Hebel. Lass dir von der Lehrkraft zeigen, wohin genau. Drehventile nie selbst aufschrauben.', 'e'],
  slides, shop];
const PISTON_NEVER = 'Hat dein Instrument Drehventile mit Hebeln statt Drücker? Dann frag deine Lehrkraft, wo das Öl hinkommt. Diese Ventile baut nur die Werkstatt aus.';

const pistons = (name, pts, never = PISTON_NEVER) => ({ parts: pts, build: BRASS_BUILD(name), care: PISTON_CARE, never: `Klemmt das Mundstück? Nicht mit der Zange ziehen, dafür gibt es in der Werkstatt ein Werkzeug. ${never}` });
const rotary = (name, pts) => ({ parts: pts, build: BRASS_BUILD(name), care: ROTARY_CARE, never: 'Klemmt das Mundstück? Nicht mit der Zange ziehen, dafür gibt es in der Werkstatt ein Werkzeug. Hat dein Instrument Drücker statt Hebel? Dann kommt das Öl direkt auf die Ventile, lass es dir zeigen.' });

const REED = (x, y) => ['Blatt', x, y, 'Ein dünnes Stück Schilfrohr. Es schwingt, wenn du bläst, und macht den Ton. Die Spitze ist sehr empfindlich.'];
const reedCare = ['blatt', 'mal', 'Blatt abnehmen und trocknen', 'Mit den Fingern vorsichtig abstreifen und flach in den Blatt-Halter legen. Auf dem Mundstück wird es wellig.'];
const newReed = ['blattneu', 'monat', 'Blatt prüfen und wechseln', 'Hat es eine Ecke ab, ist es dunkel oder klingt es matt? Dann ein neues nehmen. Am besten spielst du zwei oder drei abwechselnd.'];
const cork = (where) => ['kork', 'monat', `Kork fetten (${where})`, 'Ganz wenig Korkfett mit dem Finger verteilen, wenn es beim Zusammenstecken schwer geht.'];
const reedMouth = ['mundstueck', 'woche', 'Mundstück ausspülen', 'Nur lauwarmes Wasser, heißes verzieht das Material. Mit einem weichen Tuch trocknen, nicht mit der Bürste kratzen.'];
const padsCare = ['polster', 'mal', 'Feuchte Polster trocknen', 'Klebt oder schmatzt eine Klappe, leg ein Stück saugfähiges Papier darunter, drück kurz zu und lass wieder los. Nicht ziehen.'];
const REED2 = (x, y) => ['Rohr', x, y, 'Zwei dünne Blätter aus Schilf, die aufeinander liegen. Sie schwingen gegeneinander, wenn du bläst. Die Lippen halten es ganz sanft.'];
const reedSoak = ['Rohr ein paar Minuten in Wasser stellen', 'Ein trockenes Rohr schwingt nicht und bricht leicht. Ein kleines Glas mit etwas Wasser reicht.'];
const reed2Care = ['rohr', 'mal', 'Rohr abnehmen und trocknen', 'Das Wasser vorsichtig herausblasen und das Rohr in sein Kästchen mit Luftlöchern stecken. In einer dichten Dose schimmelt es.'];
const newReed2 = ['rohrneu', 'monat', 'Rohre prüfen', 'Ist die Spitze beschädigt oder geht der Ton schwer los? Dann ein anderes nehmen. Hab immer mindestens zwei gute dabei.'];
const woodShop = ['werkstatt', 'jahr', 'In die Werkstatt bringen', 'Dort werden Polster und Klappen geprüft. Verbogene Klappen nie selbst zurückbiegen.', 'e'];
const sax = (dx) => ({
  parts: [['Mundstück', 19 + dx, 18, 'Sitzt auf dem Kork des S-Bogens. Wie weit du es aufsteckst, entscheidet über die Stimmung: weiter drauf klingt höher.'], REED(12 + dx, 25),
    ['S-Bogen', 36 + dx, 13, 'Das gebogene Stück oben. Die Klappe darauf verbiegt leicht: Fass den Bogen nie an der Klappe an.'],
    ['Klappen', 46 + dx, 51, 'Sie schließen die Löcher, an die deine Finger nicht heranreichen. Unter jeder sitzt ein weiches Polster.'],
    ['Schallbecher', 80, 46, 'Hier kommen die tiefen Töne heraus. Die hohen kommen schon aus den offenen Klappen weiter oben.'],
    ['Knie', 57, 88, 'Der Bogen unten. Hier sammelt sich das Wasser: Zum Ausleeren den S-Bogen abnehmen und das Saxofon umdrehen.']],
  build: [['Gurt umhängen', 'Zuerst der Gurt, dann ist das Saxofon gleich gesichert.'], ['Blatt im Mund anfeuchten', 'Ein trockenes Blatt schwingt nicht richtig.'],
    ['Saxofon am Schallbecher aus dem Koffer heben und einhängen', 'Nicht an den Klappen anfassen, sie verbiegen.'], ['S-Bogen aufsetzen und festschrauben', 'Mit leichtem Drehen, die Schraube nur handfest.'],
    ['Mundstück auf den Kork schieben', 'Mit kleinen Drehungen, nicht drücken.'], ['Blatt auflegen und mit der Blattschraube befestigen', 'Die Blattspitze liegt genau am Rand des Mundstücks. Jetzt geht es los.']],
  care: [reedCare, ['durchziehen', 'mal', 'Trocken durchziehen', 'Den Wischer mit dem Gewicht in den Schallbecher werfen, umdrehen und langsam durchziehen. Den S-Bogen extra auswischen.'], padsCare, wipe, reedMouth, newReed, cork('S-Bogen'), woodShop],
  never: 'Leg das Saxofon nie auf die Klappen und lehn es nicht an die Wand. Ein Ständer ist sicher.' });

const STRING_WASH = ['haende', 'mal', 'Saiten abwischen', 'Ein trockenes Tuch unter und über die Saiten ziehen. Mit sauberen Händen gespielt, klingen sie viel länger hell.'];
const AIR = ['luft', 'woche', 'Platz prüfen', 'Nicht an die Heizung, nicht in die Sonne, nicht ins Auto. Holz mag keine trockene Luft. Im Winter hilft ein Befeuchter im Koffer.'];
const guitar = (western) => ({
  parts: [['Kopf', 78, 13, 'Hier enden die Saiten. Die Schrift darauf verrät oft, wer die Gitarre gebaut hat.'], ['Stimmwirbel', 89, 20, 'Zu jeder Saite gehört ein Wirbel. Straffer macht den Ton höher, lockerer tiefer.'],
    ['Griffbrett mit Bünden', 64, 39, 'Die Metallstäbchen heißen Bünde. Drück die Saite kurz vor dem Bund, dann schnarrt nichts.'],
    ['Schallloch', 44, 62, 'Die Luft im Bauch der Gitarre schwingt mit. Durch das Loch kommt der Ton heraus.'], ['Steg', western ? 31 : 32, western ? 80 : 79, western ? 'Hier sitzen die Saiten mit kleinen Stiften fest. Der Steg überträgt ihr Schwingen auf die Decke.' : 'Hier sind die Saiten festgeknotet. Der Steg überträgt ihr Schwingen auf die Decke.'],
    ['Decke', western ? 22 : 24, western ? 66 : 65, 'Das dünne Holz vorn. Es macht aus dem leisen Saitenton einen lauten Klang.']].concat(western ? [['Schlagbrett', 47, 74, 'Schützt das Holz vor Kratzern vom Plektrum.'], ['Plektrum', 80, 82, 'Das kleine Plättchen zum Anschlagen. Dünne sind leichter für den Anfang.']] : []),
  build: [['Hände waschen', 'Fett und Krümel machen die Saiten schnell stumpf.'], ['Koffer flach hinlegen und öffnen', 'Der Deckel gehört nach oben.'], ['Gitarre am Hals herausheben, andere Hand am Korpus', 'So stößt der Kopf nirgends an.'],
    western ? ['Gurt befestigen oder gut hinsetzen', 'Die Gitarre soll ruhig liegen, ohne dass die Greifhand sie hält.'] : ['Fußbank aufstellen und gut hinsetzen', 'Der linke Fuß steht höher, dann kommt der Hals in die richtige Lage (Linkshänder andersherum).'],
    ['Alle sechs Saiten stimmen', 'Holz und Saiten bewegen sich jeden Tag ein wenig, deshalb jedes Mal.'], western ? ['Plektrum nehmen und einen Akkord anschlagen', 'Klingt er sauber? Dann kann es losgehen.'] : ['Langsam einen Akkord zupfen', 'Klingt jede Saite klar? Dann kann es losgehen.']],
  care: [STRING_WASH, AIR, ['schrauben', 'monat', 'Auf Klappern und Risse achten', 'Klopf sanft auf die Decke und hör hin. Klappert etwas, sag deinen Eltern oder der Lehrkraft Bescheid.'],
    ['saiten', 'halb', 'Neue Saiten aufziehen', `Immer eine nach der anderen wechseln. ${western ? 'Stahlsaiten stehen unter viel Spannung: Nur mit Erwachsenen, Gesicht weg von der Saite.' : 'Auf die Konzertgitarre gehören nur Nylonsaiten, Stahlsaiten würden sie beschädigen.'}`, 'e'],
    ['werkstatt', 'jahr', 'Durchsehen lassen', 'Hals, Bünde und Saitenlage prüfen lassen. Liegen die Saiten zu hoch, wird das Greifen unnötig schwer.', 'e']],
  never: 'Lehn die Gitarre nicht an die Wand oder den Stuhl, sie rutscht weg. Ein Ständer oder der Koffer ist sicher.' });

export const INFO = {
  trompete: pistons('Trompete', [MP(7, 54), BELL(95, 37), PISTONS(44, 27), SLIDE(68, 59), WATER(56, 70),
    ['Ventilzüge', 31, 66, 'Jedes Ventil hat einen eigenen kleinen Umweg. Am dritten ist oft ein Ring, mit dem du tiefe Töne sauber ziehst.']]),
  fluegelhorn: pistons('Flügelhorn', [MP(7, 53), BELL(95, 37), PISTONS(43, 27), ['Mundrohr', 21, 51, 'Beim Flügelhorn stimmst du hier: Das ganze Mundrohr lässt sich herausziehen (tiefer) und hineinschieben (höher). Oft hält es eine kleine Schraube.'], WATER(48, 76)]),
  tuba: pistons('Tuba', [MP(6, 25), BELL(68, 7), PISTONS(45, 38), ['Stimmzug', 47, 79, 'Damit stimmst du. Rausziehen macht den Ton tiefer, reinschieben höher.'], ['Hauptrohr', 69, 74, 'Ausgerollt ist eine Tuba in B über fünf Meter lang. Deshalb klingt sie so tief und braucht so viel Luft.'], WATER(42, 92)]),
  euphonium: pistons('Euphonium', [MP(24, 23), BELL(66, 8), PISTONS(42, 30), SLIDE(13, 61), WATER(50, 92)]),
  ventilposaune: pistons('Ventilposaune', [MP(20, 77), BELL(86, 30), PISTONS(44, 45), SLIDE(6, 54), WATER(95, 58)]),
  tenorhorn: rotary('Tenorhorn', [MP(18, 9), BELL(77, 13), ['Hebel', 20, 37, 'Mit drei Fingern drückst du die Hebel. Sie drehen die Ventile.'], ['Drehventile', 46, 46, 'In jeder Dose dreht sich ein kleiner Zylinder und schickt die Luft auf einen Umweg. So wird der Ton tiefer.'], SLIDE(20, 62), WATER(36, 91)]),
  waldhorn: { ...rotary('Waldhorn', [MP(5, 13), ['Schallbecher', 93, 70, 'Hier steckt deine rechte Hand. Sie formt den Klang und hilft beim Stimmen. Das Blech ist sehr dünn.'],
    ['Hebel', 41, 31, 'Die linke Hand drückt die Hebel. Das ist beim Waldhorn anders als bei der Trompete.'], ['Drehventile', 45, 52, 'In jeder Dose dreht sich ein kleiner Zylinder und schickt die Luft auf einen Umweg.'], SLIDE(15, 66),
    ['Rohr', 62, 22, 'Ausgerollt ist das Rohr eines Waldhorns in F fast vier Meter lang.']]) },
  posaune: { parts: [MP(18, 78), BELL(87, 31), ['Zug', 92, 58, 'Der lange, bewegliche Teil. Weiter draußen heißt längeres Rohr und tieferer Ton. Es gibt sieben Züge (Stellungen).'],
      ['Stimmzug', 6, 54, 'Der Bogen hinter deinem Kopf. Rausziehen macht den Ton tiefer, reinschieben höher.'], ['Strebe', 33, 72, 'Daran hältst und bewegst du den Zug: locker mit den Fingern, nicht mit der Faust.'], WATER(74, 69)],
    build: [['Koffer flach hinlegen und öffnen', 'Der Zug ist dünn und verbiegt leicht. Nimm immer nur ein Teil heraus.'], ['Prüfen, dass der Zug verriegelt ist', 'Sonst rutscht er heraus und bekommt Beulen.'],
      ['Zug senkrecht auf den Gummifuß stellen', 'So stehen beide Rohre oben frei.'], ['Schallstück aufstecken und festschrauben', 'Etwa im rechten Winkel zum Zug, sodass deine linke Hand gut hineinpasst.'],
      ['Mundstück gerade einstecken und leicht drehen', 'Nie festschlagen.'], ['Zug entriegeln und langsam bewegen', 'Gleitet er leicht? Dann kann es losgehen.']],
    care: [water, wipe, ['zug', 'woche', 'Zug ölen oder cremen', 'Innenzug abwischen, Zugöl oder ein wenig Zugcreme auftragen, mit Wasser besprühen und hin und her bewegen.', 'e'], mouth,
      ['stimmzug', 'monat', 'Stimmzug fetten', 'Herausziehen, abwischen, dünn Zugfett auftragen. Für den langen Zug ist Fett zu zäh, dort gehört nur Öl oder Creme hin.', 'e'],
      ['baden', 'halb', 'Mit lauwarmem Wasser durchspülen', 'Alle Teile einzeln spülen, mit der langen Bürste durchziehen, trocknen und neu schmieren.', 'e'], shop],
    never: 'Leg die Posaune nie so hin, dass jemand auf den Zug tritt. Schon eine kleine Delle bremst ihn.' },
  jagdhorn: { parts: [MP(86, 28), BELL(94, 70), ['Rohr', 17, 36, 'Ohne Ventile und ohne Zug: Alle Töne machst du nur mit Lippen und Luft. Das sind die Naturtöne.'],
      ['Wicklung', 12, 52, 'Das Leder schützt das Blech vor Schweiß und hält die Hand warm.'], ['Trageriemen', 44, 15, 'Die Hornfessel. Damit hängst du das Horn beim Gehen um.']],
    build: [['Horn am Rohr aus der Tasche nehmen', 'Nicht am Schallbecher ziehen.'], ['Trageriemen umhängen', 'So kann das Horn nicht herunterfallen.'], ['Mundstück einstecken und leicht drehen', 'Nie festschlagen.'],
      ['Warme Luft durchblasen', 'Draußen ist das Horn kalt und klingt zuerst zu tief.'], ['Einen langen Ton blasen', 'Sitzt der Ansatz, kommen die Signale von selbst.']],
    care: [['wasser', 'mal', 'Wasser ausschütteln', 'Mundstück abnehmen und das Horn langsam drehen, bis das Wasser herausläuft. Eine Wasserklappe hat es meist nicht.'], wipe, mouth,
      ['leder', 'halb', 'Leder pflegen', 'Mit etwas Lederfett einreiben, damit es nicht rissig wird.', 'e'], shop],
    never: 'Nach Regen nicht nass in die Tasche packen: erst abtrocknen und auslüften lassen.' },
  klarinette: { parts: [['Mundstück', 21, 21, 'Hier bläst du hinein. Es hat unten eine Öffnung, auf der das Blatt liegt.'], REED(13, 31), ['Birne', 30, 35, 'Das kurze, bauchige Stück. Ziehst du sie ein wenig heraus, klingt die Klarinette tiefer. So stimmst du.'],
      ['Oberstück', 43, 45, 'Hier spielt die linke Hand. Hinten sitzt die Überblasklappe für die hohen Töne.'], ['Unterstück', 65, 62, 'Hier spielt die rechte Hand. Der Daumen trägt am Halter hinten das Gewicht.'],
      ['Schallbecher', 86, 77, 'Er hilft vor allem den tiefsten Tönen. Die meisten Töne kommen aus den Löchern.']],
    build: [['Blatt im Mund anfeuchten', 'Ein trockenes Blatt schwingt nicht richtig.'], ['Schallbecher auf das Unterstück drehen', 'Immer mit kleinen Drehungen, nie mit Druck auf die Klappen.'],
      ['Ober- und Unterstück zusammenstecken', 'Dabei die Ringe am Oberstück drücken, damit die Verbindungsklappe oben ist und nicht verbiegt.'], ['Birne aufsetzen', 'Ganz zusammenschieben, zum Stimmen ziehst du sie später etwas heraus.'],
      ['Mundstück aufsetzen', 'Die flache Seite zeigt nach hinten, genau über die Überblasklappe.'], ['Blatt auflegen und mit der Blattschraube befestigen', 'Zuletzt, weil die Spitze so empfindlich ist.']],
    care: [reedCare, ['durchziehen', 'mal', 'Mit dem Tuch durchziehen', 'Jedes Teil trocken durchziehen, das Gewicht zuerst. Auch die Zapfen abwischen, dort steht gern Wasser.'], padsCare, reedMouth, newReed, cork('Zapfen'), woodShop],
    never: 'Lass eine Holzklarinette nie in der Sonne oder an der Heizung liegen. Sie kann reißen.' },
  querfloete: { parts: [['Mundlochplatte', 22, 65, 'Du bläst nicht hinein, sondern über das Loch. An der Kante teilt sich die Luft, so entsteht der Ton.'], ['Kopfstück', 35, 57, 'Ziehst du es ein wenig heraus, klingt die Flöte tiefer. So stimmst du.'],
      ['Klappen', 61, 40, 'Sie schließen die Löcher. Unter jeder sitzt ein dünnes Polster, das Feuchtigkeit nicht mag.'], ['Mittelstück', 51, 53, 'Der längste Teil, hier liegen fast alle Finger.'], ['Fußstück', 83, 27, 'Das kurze Ende für die tiefsten Töne. Hier arbeitet der rechte kleine Finger.']],
    build: [['Koffer flach hinlegen und öffnen', 'Achte darauf, dass das Schild oben ist.'], ['Mittelstück oben am glatten Ende nehmen', 'Nie fest um die Klappen greifen.'], ['Fußstück vorsichtig anstecken', 'Mit kleinen Drehungen. Die Stange liegt in einer Linie mit der Mitte der letzten Klappen.'],
      ['Kopfstück anstecken', 'Auch hier nur drehen, nicht kippen.'], ['Mundloch in eine Linie mit den Klappen drehen', 'Schau wie über ein Lineal darüber. Dann liegt die Flöte gut am Kinn.']],
    care: [['durchwischen', 'mal', 'Innen trocken wischen', 'Ein dünnes Tuch in den Wischerstab fädeln und drehend durch jedes Teil ziehen.'], padsCare, wipe,
      ['zapfen', 'woche', 'Steckverbindungen sauber wischen', 'Nur mit einem trockenen Tuch. Fett braucht die Querflöte hier nicht, es sammelt Schmutz.'], ['mundloch', 'woche', 'Mundlochplatte säubern', 'Mit einem leicht feuchten Tuch abwischen und trocknen.'], woodShop],
    never: 'Kein Silberputzmittel und kein Silbertauchbad: Das zerstört die Polster. Und nicht an der kleinen Kappe am Kopfende drehen, sie hält den Stimmkork.' },
  altsaxofon: sax(0), tenorsaxofon: sax(0),
  oboe: { parts: [REED2(14, 21), ['Oberstück', 37, 41, 'Hier spielt die linke Hand. Die kleinen Oktavklappen helfen bei den hohen Tönen.'], ['Unterstück', 62, 60, 'Hier spielt die rechte Hand. Der Daumen trägt am Halter hinten das Gewicht.'],
      ['Klappen', 46, 48, 'Viele kleine Klappen hängen zusammen: Ein Finger bewegt oft zwei. Deshalb nie fest um die Mechanik greifen.'], ['Schallbecher', 84, 76, 'Das runde Ende. Er gehört vor allem zu den tiefsten Tönen.']],
    build: [reedSoak, ['Schallbecher auf das Unterstück stecken', 'Mit kleinen Drehungen, nicht kippen.'], ['Ober- und Unterstück zusammenstecken', 'Langsam drehen und die kleinen Verbindungshebel genau übereinander bringen. Sie verbiegen leicht.'],
      ['Warme Luft durchblasen', 'Eine kalte Oboe aus Holz langsam in den Händen anwärmen, dann reißt sie nicht.'], ['Rohr ganz hineinstecken', 'Zuletzt und nur am Kork anfassen, die Spitze ist sehr empfindlich.']],
    care: [reed2Care, ['durchziehen', 'mal', 'Trocken durchziehen', 'Ein dünnes Tuch für Oboen langsam durchziehen. Bleibt es stecken, nicht ziehen, sondern Hilfe holen.'], padsCare, wipe, newReed2, cork('Zapfen'), woodShop],
    never: 'Eine neue Holzoboe nie lange am Stück spielen und nie kalt kräftig anblasen. Sie kann reißen. Und an den kleinen Schrauben dreht nur die Werkstatt.' },
  fagott: { parts: [REED2(15, 26), ['S-Bogen', 33, 35, 'Das dünne, gebogene Metallrohr. Es hat ein winziges Loch, das der linke Daumen mit der Pianoklappe schließt.'], ['Flügel', 48, 50, 'Das kurze Stück neben dem langen Rohr. Hier liegen die drei Finger der linken Hand.'],
      ['Bassröhre', 57, 42, 'Das lange Rohr nach oben. Hier arbeitet vor allem der linke Daumen.'], ['Stiefel', 53, 80, 'Hier macht das Rohr einen Knick und läuft wieder nach oben. Unten sammelt sich das Wasser.'], ['Schallstück', 57, 9, 'Das obere Ende. Hier kommen die tiefsten Töne heraus.']],
    build: [reedSoak, ['Sitzgurt auf den Stuhl legen', 'Auf ihm hängt das Gewicht, nicht an deinen Händen.'], ['Flügel in den Stiefel stecken', 'Mit kleinen Drehungen, nie mit Druck auf die Klappen.'], ['Bassröhre daneben einstecken', 'Flügel und Bassröhre liegen genau nebeneinander.'],
      ['Schallstück aufsetzen', 'Die Klappe daran muss auf die Verbindung passen.'], ['S-Bogen vorsichtig einstecken', 'Nah am Kork anfassen und drehen. Zu viel Kraft verbiegt ihn.'], ['Rohr aufstecken', 'Zuletzt, es steckt nur locker auf dem S-Bogen.']],
    care: [reed2Care, ['wasser', 'mal', 'Wasser ausleeren', 'S-Bogen abnehmen und ausblasen. Den Stiefel auskippen und mit dem Tuch durchziehen, das Gewicht zuerst.'], padsCare, wipe, ['sbogen', 'monat', 'S-Bogen säubern', 'Mit lauwarmem Wasser und der passenden dünnen Bürste durchputzen.', 'e'], newReed2, cork('Zapfen'), woodShop],
    never: 'Das Fagott nie ohne Ständer abstellen und nie am S-Bogen hochheben.' },
  blockfloete: { parts: [['Schnabel', 20, 24, 'Hier bläst du hinein, ganz sanft. Nur die Lippen halten ihn, nicht die Zähne.'], ['Fenster', 31, 33, 'Hier trifft die Luft auf eine scharfe Kante und der Ton entsteht. Niemals mit dem Finger oder einem Stift hineingehen.'],
      ['Mittelstück', 50, 50, 'Hier liegen die Grifflöcher. Die linke Hand ist oben, die rechte unten.'], ['Daumenloch', 43, 36, 'Es ist hinten, im Bild nicht zu sehen. Für hohe Töne öffnet der linke Daumen es nur einen Spalt.'], ['Fußstück', 82, 79, 'Lässt sich drehen, damit der kleine Finger das letzte Loch gut erreicht.']],
    build: [['Kopfstück in der Hand oder Hosentasche anwärmen', 'Eine kalte Flöte wird innen nass und klingt heiser.'], ['Kopf- und Mittelstück zusammendrehen', 'Mit kleinen Drehungen, gerade halten.'], ['Fußstück anstecken', 'Ist deine Flöte aus einem Stück, fällt das weg.'],
      ['Fenster und Grifflöcher in eine Linie drehen', 'Schau von oben darüber wie über ein Lineal.'], ['Letztes Loch zum kleinen Finger drehen', 'Ein kleines Stück nach außen, bis der Finger bequem liegt.']],
    care: [['durchwischen', 'mal', 'Innen trocken wischen', 'Mit dem Wischerstab und einem Tuch. Danach kurz offen liegen lassen, bevor sie in die Tasche kommt.'], ['schnabel', 'woche', 'Schnabel säubern', 'Kunststoff: mit lauwarmem Wasser. Holz: nur mit einem leicht feuchten Tuch.'],
      cork('Zapfen'), ['oelen', 'halb', 'Holzflöte ölen', 'Nur bei Holz und nur das Innere, mit Öl für Flöten. Ans Fenster und an den Block darf kein Öl. Kunststoff braucht das nie.', 'e']],
    never: 'Ist die Flöte heiser, nicht ins Fenster fassen: Halte es mit dem Finger leicht zu, ohne zu drücken, und blas kräftig durch.' },
  cello: { parts: [['Schnecke', 50, 6, 'Der geschnitzte Kopf. Lehn das Cello nie daran an.'], ['Wirbel', 39, 20, 'Zu jeder Saite gehört ein Wirbel. Er ist nur geklemmt und stimmt grob. Lass anfangs Erwachsene drehen.'], ['Griffbrett', 50, 44, 'Ohne Bünde: Deine Finger und deine Ohren finden den Ton.'],
      ['Steg', 50, 73, 'Er steht nur durch den Druck der Saiten und trägt ihr Schwingen in den Körper. Er muss gerade stehen.'], ['F-Löcher', 39, 68, 'Durch sie kommt der Klang heraus. Innen siehst du ein Stäbchen, den Stimmstock. Die Werkstatt sagt auch Seele dazu.'],
      ['Saitenhalter', 50, 83, 'Hier hängen die Saiten. Mit den kleinen Feinstimmern drehst du die Tonhöhe genau ein.'], ['Stachel', 50, 97, 'Auf ihm steht das Cello. Nach dem Spielen wieder hineinschieben, damit niemand stolpert.'], ['Bogen', 20, 31, 'Das helle Band sind Haare vom Pferdeschweif. Fass sie nicht an, Fett von den Fingern lässt sie rutschen.']],
    build: [['Stuhl und Stachel-Halter aufstellen', 'Der Stachel darf beim Spielen nicht wegrutschen.'], ['Cello aus der Hülle nehmen und Stachel herausziehen', 'Festschrauben nicht vergessen. Die richtige Länge zeigt dir die Lehrkraft.'], ['Cello sicher auf die Seite legen', 'So hast du die Hände frei für den Bogen.'],
      ['Bogen spannen', 'Nur bis ein Bleistift zwischen Haare und Stange passt.'], ['Kolophonium auf die Haare streichen', 'Ein paar langsame Striche. Das Harz macht die Haare griffig.'], ['Hinsetzen und stimmen', 'Mit dem Bogen in der Hand hörst du gleich, ob alles passt.']],
    care: [['bogen', 'mal', 'Bogen entspannen', 'Die Schraube zurückdrehen, bis die Haare locker sind. Sonst verliert die Stange ihre Form.'], ['harz', 'mal', 'Staub vom Kolophonium abwischen', 'Mit einem weichen, trockenen Tuch von Saiten und Decke. Nie mit Wasser oder Putzmittel.'], AIR,
      ['steg', 'woche', 'Schauen, ob der Steg gerade steht', 'Beim Stimmen kippt er langsam nach vorn. Ist er schief, sag der Lehrkraft Bescheid.', 'e'], ['saiten', 'jahr', 'Saiten und Bogenhaare prüfen lassen', 'Klingt es stumpf oder fehlen viele Haare, ist etwas Neues fällig.', 'e']],
    never: 'Fällt der Steg um, spiel nicht weiter und spann nichts nach. Saiten lockern und ab in die Werkstatt.' },
  gitarre: guitar(false), western: guitar(true),
  schlagzeug: { parts: [['Schlagfell', 50, 46, 'Hier triffst du. In der Mitte klingt es kräftig, am Rand leiser und heller.'], ['Spannreifen', 82, 46, 'Er hält das Fell. Mit Schrauben ringsum wird es gespannt: straffer klingt höher.'], ['Kessel', 24, 64, 'Der Körper der Trommel, meist aus Holz oder Metall. Die Luft darin schwingt mit.'],
      ['Teppich', 50, 87, 'Ist unten und im Bild nicht zu sehen: Drahtspiralen am unteren Fell. Sie machen das Schnarren der kleinen Trommel.'], ['Stöcke', 20, 18, 'Nimm immer zwei gleich schwere. Halte sie locker, sie sollen von selbst zurückspringen.']],
    build: [['Gehörschutz bereitlegen', 'Trommeln ist laut. Deine Ohren brauchst du noch lange.'], ['Ständer aufstellen', 'Beine weit auseinander, dann kippt nichts.'], ['Trommel in den Ständer legen und festklemmen', 'Nur so fest, dass sie nicht wackelt.'], ['Höhe einstellen', 'Etwas unter dem Bauchnabel, sodass die Arme locker hängen.'],
      ['Teppich mit dem Hebel anlegen', 'Jetzt schnarrt es beim Schlagen.'], ['Stöcke nehmen und locker einspielen', 'Erst langsam, dann kann es losgehen.']],
    care: [['teppich', 'mal', 'Teppich lösen', 'Hebel aufklappen. Dann rasselt die Trommel nicht, wenn jemand vorbeigeht.'], ['stoecke', 'woche', 'Stöcke ansehen', 'Splitter oder Risse? Dann neue nehmen, sonst geht das Fell kaputt.'],
      ['staub', 'woche', 'Abstauben', 'Mit einem trockenen Tuch. Auf die Trommel gehört nichts: keine Gläser, keine Jacken.'], ['schrauben', 'monat', 'Schrauben prüfen', 'Lockere Schrauben über Kreuz ein wenig nachziehen, immer die gegenüberliegende als Nächstes.', 'e'],
      ['fell', 'jahr', 'Fell prüfen', 'Hat es Dellen oder klingt es matt, ist ein neues Fell fällig.', 'e']],
    never: 'Übe lange Zeiten nicht ohne Gehörschutz. Ein Übungspad ist leise und trainiert genauso gut.' },
  gesang: { parts: [['Mund und Lippen', 46, 66, 'Sie formen die Vokale: A weit offen, O rund, I breit. Ein lockerer Kiefer macht den Ton groß.'], ['Nase', 46, 55, 'Beim Summen spürst du es hier kribbeln. Dieser Raum gibt der Stimme Glanz.'],
      ['Ohren', 23, 54, 'Sie sind dein Stimmgerät. Sing erst innen und dann laut.'], ['Stimmbänder', 46, 81, 'Zwei kleine Falten im Hals. Die Luft lässt sie schwingen, bei hohen Tönen viele hundert Mal in der Sekunde.'], ['Bauch und Lunge', 46, 93, 'Weiter unten, im Bild nicht zu sehen. Beim Einatmen wird der Bauch weit, beim Singen gibst du die Luft langsam ab.']],
    build: [['Aufrecht hinstellen, Füße hüftbreit', 'So hat die Luft Platz.'], ['Schultern und Kiefer lockern', 'Kreisen, gähnen, ausschütteln.'], ['Tief in den Bauch atmen und auf „sss“ ausatmen', 'Ganz gleichmäßig, das trainiert die Stütze.'], ['Leise summen', 'Das weckt die Stimmbänder sanft auf.'], ['Kleine Tonleitern auf „no“ oder „mi“', 'Erst in der Mitte, dann ein wenig höher und tiefer.'], ['Lied singen', 'Jetzt ist die Stimme warm.']],
    care: [['trinken', 'mal', 'Etwas trinken', 'Wasser oder ungesüßter Tee. Die Stimme mag es feucht.'], ['pause', 'mal', 'Der Stimme eine Pause gönnen', 'Nach dem Üben ein paar Minuten nicht rufen und nicht schreien.'], ['einsingen', 'woche', 'Vor dem Singen aufwärmen', 'Fünf Minuten summen und leichte Tonleitern, auch vor der Chorprobe.'],
      ['hoeren', 'monat', 'Dich selbst aufnehmen und anhören', 'Auf der Aufnahme klingt man anders als im eigenen Kopf. So hörst du, was schon schön ist.']],
    never: 'Bist du heiser, mach Pause und flüstere nicht, das strengt die Stimme an. Dauert es länger als zwei bis drei Wochen, gehört es zum Arzt.' },
};
INFO.bariton = { ...INFO.tenorhorn, build: BRASS_BUILD('Bariton'), parts: INFO.tenorhorn.parts };
