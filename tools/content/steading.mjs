// Writes src/content/steading.json: Stonetop's steading playbook (Book I p. 154–165, typed from the PDF
// 2026-12-07; text CC BY-SA 4.0 by Jeremy Strandberg / Lampblack & Brimstone; German by Claude).
// Run: node tools/content/steading.mjs
import fs from 'fs'

const L = (en, de) => ({ en, de })
const req = (need, items, heading) => ({ need, items, ...(heading ? { heading } : {}) })
const any1 = L('Requires 1 of the following:', 'Erfordert 1 davon:')
const all = L('Requires all of the following:', 'Erfordert alles davon:')
const allInOrder = L('Requires all of the following, in order:', 'Erfordert alles davon, der Reihe nach:')
const andThen = L('And then:', 'Und dann:')
const engineer = L('An exceptional engineer/foreman', 'Eine außergewöhnliche Baumeisterin oder ein Vorarbeiter')
const competentEngineer = L('A competent engineer/foreman', 'Eine fähige Baumeisterin oder ein Vorarbeiter')
const veteran = L('A veteran warrior, able to command a crowd', 'Eine erfahrene Kämpferin oder ein Kämpfer, die eine Menge anführen können')

const data = {
  source: 'Book I p. 154–165 (steading playbook), p. 65–69 (Your home)',
  sizes: [
    { id: 'hamlet', label: L('hamlet', 'Weiler'), people: '<50', effect: L('Disadvantage to Muster, Pull Together, and Trade & Barter.', 'Nachteil beim Aufbieten, Zusammenhalten und Handeln und Feilschen.') },
    { id: 'village', label: L('village', 'Dorf'), people: '150–350' },
    { id: 'town', label: L('town', 'Stadt'), people: '500–1500', effect: L('Advantage to Muster, Pull Together, and Trade & Barter.', 'Vorteil beim Aufbieten, Zusammenhalten und Handeln und Feilschen.') },
    { id: 'city', label: L('city', 'Großstadt'), people: '2500+' },
  ],
  startSize: 'village',
  stats: [
    {
      id: 'fortunes',
      label: L('Fortunes', 'Geschick'),
      start: 1,
      meaning: L(
        'Morale, social cohesion, and just "how it\'s going." Roll +Fortunes when the Seasons Change, or when you Requisition one of the village\'s assets.',
        'Moral, Zusammenhalt und einfach „wie es so läuft“. Würfle +Geschick, wenn die Jahreszeiten wechseln oder wenn du eines der Güter des Dorfes anforderst.',
      ),
    },
    {
      id: 'population',
      label: L('Population', 'Bevölkerung'),
      start: 0,
      meaning: L(
        'The number of able bodies in town, relative to its Size. Add it to rolls to Muster or Pull Together, but also to the Surplus consumed each winter.',
        'Die Zahl der tatkräftigen Leute im Ort, gemessen an seiner Größe. Zähle sie zu Würfen fürs Aufbieten oder Zusammenhalten, aber auch zum Überschuss, der jeden Winter verbraucht wird.',
      ),
    },
    {
      id: 'prosperity',
      label: L('Prosperity', 'Wohlstand'),
      start: 0,
      meaning: L(
        'The quality and variety of services and household goods, tools and weapons, finery and little luxuries. Roll +Prosperity to Trade & Barter; add it to the uses of supplies, the HP you regain when you Recover, and the piercing of iron weapons.',
        'Güte und Vielfalt von Diensten und Hausrat, Werkzeug und Waffen, Putz und kleinem Luxus. Würfle +Wohlstand beim Handeln und Feilschen; zähle ihn zu den Anwendungen von Vorräten, zu den HP beim Genesen und zum Durchdringen von Eisenwaffen.',
      ),
    },
    {
      id: 'defenses',
      label: L('Defenses', 'Verteidigung'),
      start: 0,
      meaning: L(
        'The martial prowess and readiness of the steading; how well-trained and well-armed the inhabitants are. Roll +Defenses to Deploy.',
        'Kampfkraft und Bereitschaft der Siedlung; wie gut ausgebildet und bewaffnet die Leute sind. Würfle +Verteidigung beim Ausrücken.',
      ),
    },
  ],
  statRange: [-1, 3],
  surplus: {
    start: 1,
    meaning: L(
      'Food in the granary and larders, livestock ready for slaughter, whisky ready to drink, fur ready to trade. Generated each summer and autumn, consumed each winter; no upper limit. Spend it to trade or to Pull Together.',
      'Essen in Kornspeicher und Vorratskammern, Schlachtvieh, trinkfertiger Whisky, Pelze zum Handeln. Entsteht jeden Sommer und Herbst, wird jeden Winter verbraucht; keine Obergrenze. Gib ihn zum Handeln oder Zusammenhalten aus.',
    ),
  },
  debilities: [
    { id: 'diminished', label: L('diminished', 'geschwächt'), cause: L('by injury, sickness, doubt', 'durch Verletzung, Krankheit, Zweifel'), effect: L('Disadvantage to Deploy, Muster, or Pull Together.', 'Nachteil beim Ausrücken, Aufbieten oder Zusammenhalten.') },
    { id: 'lacking', label: L('lacking', 'mangelnd'), cause: L('due to shortages, hoarding, distrust', 'durch Knappheit, Horten, Misstrauen'), effect: L("Treat Prosperity as if it's 1 lower than it is.", 'Behandle den Wohlstand, als wäre er 1 niedriger.') },
    { id: 'malcontent', label: L('malcontent', 'unzufrieden'), cause: L('from fear, anger, despair', 'aus Angst, Wut, Verzweiflung'), effect: L('Fortunes reset to +0 each season, not +1; folks need Persuading more often than usual.', 'Geschick wird jede Jahreszeit auf +0 statt +1 zurückgesetzt; die Leute müssen öfter als sonst überzeugt werden.') },
  ],
  resources: [
    { id: 'farming', label: L('Farming (beans, potatoes, oats, barley)', 'Ackerbau (Bohnen, Kartoffeln, Hafer, Gerste)') },
    { id: 'hunting', label: L('Hunting/trapping (fur, meat, hides)', 'Jagd/Fallenstellen (Pelz, Fleisch, Häute)') },
    { id: 'distilling', label: L('Distilling (whisky)', 'Brennerei (Whisky)') },
    { id: 'stone', label: L('Stone (collected from the Old Wall)', 'Stein (von der Alten Mauer gesammelt)') },
    { id: 'cistern', label: L('Cistern (filled with rain, snow)', 'Zisterne (mit Regen, Schnee gefüllt)') },
    { id: 'tradesfolk', label: L('Tradesfolk (midwife, potter, publican, smith, tanner)', 'Handwerksleute (Hebamme, Töpferei, Wirtsleute, Schmiede, Gerberei)') },
    { id: 'trade-delve', label: L("Trade: Gordin's Delve (metal, tools)", 'Handel: Gordins Grube (Metall, Werkzeug)') },
    { id: 'trade-marshedge', label: L('Trade: Marshedge (textiles, herbs, glass)', 'Handel: Marschrand (Stoffe, Kräuter, Glas)') },
  ],
  fortifications: [
    { id: 'militia', label: L('Village militia', 'Dorfmiliz') },
    { id: 'ringwall', label: L('The Ringwall (low, stone)', 'Der Ringwall (niedrig, Stein)') },
    { id: 'watchtowers', label: L('3 watchtowers', '3 Wachtürme') },
    { id: 'spears', label: L('Spears & shields in every home', 'Speere & Schilde in jedem Haus') },
    { id: 'bows', label: L('Some bows', 'Einige Bögen') },
  ],
  places: [
    { id: 'stone', label: L('The Stone', 'Der Stein') },
    { id: 'granary', label: L('The Granary', 'Der Kornspeicher') },
    { id: 'public-house', label: L('Public House & Stables', 'Wirtshaus & Ställe') },
    { id: 'cistern', label: L('Cistern', 'Zisterne') },
    { id: 'pavilion', label: L('Pavilion of the Gods', 'Pavillon der Götter') },
    { id: 'watchtowers', label: L('Watchtowers', 'Wachtürme') },
  ],
  improvementsNote: L(
    'Each improvement has a list of requirements, which you can complete in whatever order makes sense, unless it says "in order". Once you meet all of them, the steading gains the listed benefits. Some improvements have ongoing costs: if you fail to pay, or don\'t stop the GM\'s threat to one, it is lost. Make a Plan to get it back.',
    'Jede Verbesserung hat Voraussetzungen, die ihr in beliebiger Reihenfolge erfüllen könnt, außer es steht „der Reihe nach“ da. Sind alle erfüllt, erhält die Siedlung die genannten Vorteile. Manche Verbesserungen kosten laufend etwas: Zahlt ihr nicht, oder wendet ihr eine Bedrohung durch die SL nicht ab, geht sie verloren. Schmiedet einen Plan, um sie zurückzugewinnen.',
  ),
  improvements: [
    {
      id: 'additional-housing',
      name: L('Additional Housing', 'Mehr Wohnraum'),
      summary: L("It's getting crowded! We need more room to live.", 'Es wird eng! Wir brauchen mehr Platz zum Leben.'),
      requirements: [
        req(
          1,
          [
            L('An exceptional engineer/foreman, to design much roomier houses on the current land', 'Eine außergewöhnliche Baumeisterin oder ein Vorarbeiter, um auf dem jetzigen Land viel geräumigere Häuser zu entwerfen'),
            L("Building on parts of the fields, resulting in -1 Surplus generated with each autumn's harvest", 'Auf Teilen der Felder bauen, was jede Herbsternte 1 Überschuss weniger bringt'),
          ],
          L('Requires either one of these:', 'Erfordert eines davon:'),
        ),
        req('all', [L('Pulling Together 5 times, each requiring 1 season, 1 Surplus, and a wagonload of timber and other supplies (Value 2), to (re)build homes', '5-mal Zusammenhalten, jeweils für 1 Jahreszeit, 1 Überschuss und eine Wagenladung Holz und anderes Material (Wert 2), um Häuser (neu) zu bauen')], andThen),
      ],
      effect: L(
        'Increase Fortunes by 1 and add any new homes to the map. Henceforth, when you consume Surplus in winter, consider Population to be 1 lower than it is.',
        'Erhöhe Geschick um 1 und trag neue Häuser in die Karte ein. Fortan gilt: Wenn ihr im Winter Überschuss verbraucht, gilt die Bevölkerung als 1 niedriger.',
      ),
      stats: { fortunes: 1 },
    },
    {
      id: 'aurochs-hunting',
      name: L('Aurochs Hunting', 'Auerochsenjagd'),
      summary: L('Large herds form on the Flats in spring. The Hillfolk hunt them, but Stonetop has never learned to do so.', 'Im Frühling ziehen große Herden über die Ebene. Das Hügelvolk jagt sie, doch Stonetop hat es nie gelernt.'),
      requirements: [
        req(2, [L('A Herd of Horses (and hunters to ride them)', 'Eine Pferdeherde (und Leute, die sie zur Jagd reiten)'), L('Cooperating with the Hillfolk', 'Zusammenarbeit mit dem Hügelvolk'), L('A cunning plan', 'Ein gerissener Plan')], L('Requires 2 of the following:', 'Erfordert 2 davon:')),
        req('all', [L('A successful first hunt (played out in detail)', 'Eine erfolgreiche erste Jagd (ausführlich ausgespielt)')], andThen),
      ],
      effect: L(
        "Add \"Aurochs hunting (meat, hide, horn)\" to the Resources list. Henceforth, when you lead the aurochs hunt in spring, roll +Defenses: on a 10+, gain 1d4 Surplus; on a 7-9, gain 1d4 Surplus but pick 1 from the list below; on a 6-, pick 1 from the list below, or pick 2 and gain 1d4 Surplus.\n• 1d4 of the town's horses are lamed or killed\n• A number of locals are injured; the steading marks diminished (disadvantage to Deploy, Muster, or Pull Together)\n• The GM picks an NPC present for the hunt; they are killed\n• The Hillfolk are somehow offended\n• The herd is weak; if you hunt next year they'll be wiped out",
        'Füge „Auerochsenjagd (Fleisch, Haut, Horn)“ zu den Ressourcen hinzu. Fortan gilt: Wenn du im Frühling die Auerochsenjagd anführst, würfle +Verteidigung: Bei 10+ erhaltet ihr 1W4 Überschuss; bei 7–9 erhaltet ihr 1W4 Überschuss, aber wähle 1 aus der Liste unten; bei 6- wähle 1 aus der Liste unten, oder wähle 2 und erhaltet 1W4 Überschuss.\n• 1W4 Pferde des Ortes lahmen oder sterben\n• Etliche Leute werden verletzt; die Siedlung wird geschwächt (Nachteil beim Ausrücken, Aufbieten oder Zusammenhalten)\n• Die SL wählt eine anwesende NSC; sie stirbt\n• Das Hügelvolk ist irgendwie gekränkt\n• Die Herde ist schwach; jagt ihr nächstes Jahr, wird sie ausgelöscht',
      ),
      resource: L('Aurochs hunting (meat, hide, horn)', 'Auerochsenjagd (Fleisch, Haut, Horn)'),
    },
    {
      id: 'expanded-trades',
      name: L('Expanded Trades', 'Mehr Handwerk'),
      summary: L('Specialization is the key to prosperity!', 'Spezialisierung ist der Schlüssel zum Wohlstand!'),
      requirements: [
        req(1, [L('Harnessing the Stream', 'Den Bach nutzen'), L('Raincatching', 'Regen auffangen'), L('Mill', 'Mühle')], L('Requires one of the following improvements, to free up enough time to support more tradesfolk:', 'Erfordert eine der folgenden Verbesserungen, damit genug Zeit für mehr Handwerksleute frei wird:')),
        req(
          3,
          [
            L('A chandler with extensive tools and supplies (Value 3)', 'Eine Krämerei mit viel Werkzeug und Überschuss (Wert 3)'),
            L('A glassblower with a full glassworks (Value 3)', 'Eine Glasbläserei mit voller Werkstatt (Wert 3)'),
            L('An exceptional weaver with good tools (Value 2) and a reliable supply of Whitefang wool', 'Eine außergewöhnliche Weberei mit gutem Werkzeug (Wert 2) und verlässlichem Nachschub an Weißzahn-Wolle'),
            L('An exceptional potter with good tools (Value 2) and a reliable source of excellent clay', 'Eine außergewöhnliche Töpferei mit gutem Werkzeug (Wert 2) und verlässlicher Quelle für hervorragenden Ton'),
            L('An exceptional smith with a newer, hotter forge (Value 3)', 'Eine außergewöhnliche Schmiede mit neuerer, heißerer Esse (Wert 3)'),
            L('Some other exceptional tradesperson, with the appropriate tools and supplies (Value 2 or 3)', 'Andere außergewöhnliche Handwerksleute mit passendem Werkzeug und Material (Wert 2 oder 3)'),
          ],
          L('And establishing at least 3 of the following:', 'Und mindestens 3 davon etablieren:'),
        ),
      ],
      effect: L('Increase Prosperity by 1. If you cease to meet the requirements, decrease Prosperity by 1.', 'Erhöhe Wohlstand um 1. Erfüllt ihr die Voraussetzungen nicht mehr, senke Wohlstand um 1.'),
      stats: { prosperity: 1 },
    },
    {
      id: 'greater-harvest',
      name: L('Greater Harvest', 'Größere Ernte'),
      summary: L('Beyond the Old Wall, the prairie grass of the Flats chokes out any crops we try to grow.', 'Jenseits der Alten Mauer erstickt das Präriegras der Ebene alles, was wir anzubauen versuchen.'),
      requirements: [req(1, [L('Doubling the yield of crops inside the Old Wall', 'Den Ertrag innerhalb der Alten Mauer verdoppeln'), L('Clearing/taming new fields beyond the Old Wall', 'Neue Felder jenseits der Alten Mauer roden und urbar machen')], any1)],
      effect: L('Increase Fortunes by 1. Henceforth, when the autumn harvest is complete, gain +1d4 Surplus.', 'Erhöhe Geschick um 1. Fortan gilt: Wenn die Herbsternte eingebracht ist, erhaltet ihr +1W4 Überschuss.'),
      stats: { fortunes: 1 },
    },
    {
      id: 'harnessing-the-stream',
      name: L('Harnessing the Stream', 'Den Bach nutzen'),
      summary: L('A shallow creek flows just below the town. If only it could be harnessed!', 'Ein seichter Bach fließt gleich unterhalb des Ortes. Könnte man ihn nur nutzen!'),
      requirements: [
        req(
          1,
          [
            L('A reservoir for the Stream to pool in, and some way for the water to flow uphill', 'Ein Becken, in dem sich der Bach sammelt, und eine Möglichkeit, das Wasser bergauf zu leiten'),
            L("A series of aqueducts, from the Stream's source back to Stonetop", 'Eine Reihe von Aquädukten von der Quelle des Bachs bis nach Stonetop'),
          ],
          any1,
        ),
      ],
      effect: L(
        'Add it to the Resources list and increase Fortunes by 1. Henceforth, when spring breaks forth and you roll a 7+ with Fortunes, the steading generates 1 Surplus.',
        'Füge ihn zu den Ressourcen hinzu und erhöhe Geschick um 1. Fortan gilt: Wenn der Frühling anbricht und ihr mit Geschick 7+ würfelt, erzeugt die Siedlung 1 Überschuss.',
      ),
      stats: { fortunes: 1 },
      resource: L('Harnessing the Stream', 'Den Bach nutzen'),
    },
    {
      id: 'herd-of-horses',
      name: L('Herd of Horses', 'Pferdeherde'),
      summary: L('Imagine what we could do with a dozen fine steeds.', 'Stell dir vor, was wir mit einem Dutzend guter Pferde anfangen könnten.'),
      requirements: [
        req(
          'all',
          [
            L('A site for a proper stable and corral', 'Ein Platz für einen richtigen Stall mit Koppel'),
            L('Pulling Together to build the stable and corral, which requires a month and a wagonload of timber (Value 2). Add them to the map.', 'Zusammenhalten, um Stall und Koppel zu bauen; das braucht einen Monat und eine Wagenladung Holz (Wert 2). Trag sie in die Karte ein.'),
            L('Someone skilled in riding and training horses', 'Jemand, der gut reiten und Pferde ausbilden kann'),
            L('Acquiring a small herd of horses, about a dozen (through trade or by catching wild ones)', 'Eine kleine Herde von etwa einem Dutzend Pferden (durch Handel oder Einfangen wilder Pferde)'),
            L('Training/breaking them to the saddle and plow', 'Sie für Sattel und Pflug ausbilden und zureiten'),
            L('Additional saddles, harness, plows, etc. (Value 2)', 'Weitere Sättel, Geschirre, Pflüge usw. (Wert 2)'),
            L('Pulling Together to have a couple dozen villagers learn to ride, requiring a season and 1 Surplus', 'Zusammenhalten, damit ein paar Dutzend Leute reiten lernen; das braucht eine Jahreszeit und 1 Überschuss'),
            L('Someone to mind the herd and stable, full time', 'Jemand, der sich ganztags um Herde und Stall kümmert'),
          ],
          all,
        ),
      ],
      effect: L(
        'Increase Fortunes by 1 and replace "a pair of sturdy draft horses" with "a herd of horses" on the Assets list. Make a note of its size. Henceforth:\n• When you leverage the horses to Pull Together, it takes half as long and costs half as much.\n• When you Requisition half the herd or less, treat a 6- as a 7-9.\n• When the Seasons Change to summer, any yearlings become horses (Value 3 once trained), any foals become yearlings (Value 2), and the herd gains foals (Value 1) equal to 1d4+Fortunes (min 0).\n• When winter grips the land, the herd consumes 1 Surplus per 6 grown or yearling horses. For every Surplus not consumed, 1d6 horses are lost.',
        'Erhöhe Geschick um 1 und ersetze bei den Gütern „ein Paar kräftige Zugpferde“ durch „eine Pferdeherde“. Notiere ihre Größe. Fortan gilt:\n• Wenn ihr die Pferde beim Zusammenhalten einsetzt, dauert es halb so lange und kostet halb so viel.\n• Wenn du die halbe Herde oder weniger anforderst, zählt eine 6- als 7–9.\n• Wenn die Jahreszeit zum Sommer wechselt, werden Jährlinge zu Pferden (Wert 3, wenn ausgebildet), Fohlen zu Jährlingen (Wert 2), und die Herde bekommt Fohlen (Wert 1) in Höhe von 1W4+Geschick (mindestens 0).\n• Wenn der Winter das Land im Griff hat, verbraucht die Herde 1 Überschuss je 6 ausgewachsene Pferde oder Jährlinge. Für jeden nicht verbrauchten Überschuss gehen 1W6 Pferde verloren.',
      ),
      stats: { fortunes: 1 },
    },
    {
      id: 'heroic-reputation',
      name: L('Heroic Reputation', 'Heldenruf'),
      summary: L("Few have heard of Stonetop's heroes. Yet.", 'Wenige haben von Stonetops Helden gehört. Noch.'),
      requirements: [
        req(
          3,
          [
            L('Impressing a band of Hillfolk', 'Eine Schar des Hügelvolks beeindrucken'),
            L('Braving a lake and coming back with proof', 'Einem See trotzen und mit einem Beweis zurückkehren'),
            L("Saving many Marshedge residents' lives", 'Vielen Leuten aus Marschrand das Leben retten'),
            L("Saving many Gordin's Delve residents' lives", 'Vielen Leuten aus Gordins Grube das Leben retten'),
            L('Saving someone from beyond Marshedge', 'Jemanden von jenseits Marschrands retten'),
            L('Hiring a minstrel to tell your tales (Value 2)', 'Fahrende Spielleute anheuern, die eure Geschichten erzählen (Wert 2)'),
          ],
          L('Requires any 3 of the following:', 'Erfordert 3 beliebige davon:'),
        ),
      ],
      effect: L(
        "Gain the following move: When you first meet someone from beyond Stonetop, roll +Fortunes: on a 10+, say what they've heard about you or Stonetop, and gain advantage on your next move against them; on a 7-9, say what they've heard; on a 6-, the GM decides what they've heard.",
        'Erhaltet diesen Spielzug: Wenn du zum ersten Mal jemanden von jenseits Stonetops triffst, würfle +Geschick: Bei 10+ sag, was die Person über dich oder Stonetop gehört hat, und du hast Vorteil bei deinem nächsten Spielzug gegen sie; bei 7–9 sag, was sie gehört hat; bei 6- entscheidet die SL, was sie gehört hat.',
      ),
    },
    {
      id: 'inn',
      name: L('Inn', 'Gasthaus'),
      summary: L("The public house offers a common room and shelter for a few horses, but it's hardly a proper inn.", 'Das Wirtshaus bietet eine Gaststube und Platz für ein paar Pferde, ist aber kaum ein richtiges Gasthaus.'),
      requirements: [
        req(
          'all',
          [
            L('A designated building site', 'Ein festgelegter Bauplatz'),
            competentEngineer,
            L('Furnishings, equipment, and material (Value 3)', 'Einrichtung, Ausstattung und Material (Wert 3)'),
            L('Pulling Together 2 times, each requiring 1 season, 1 Surplus, and timber/supplies (Value 2)', '2-mal Zusammenhalten, jeweils für 1 Jahreszeit, 1 Überschuss und Holz/Material (Wert 2)'),
            L('A small, devoted staff (innkeep, cook, ostler, etc.)', 'Ein kleines, treues Personal (Wirtsleute, Küche, Stallknecht usw.)'),
          ],
          allInOrder,
        ),
      ],
      effect: L(
        "Increase Fortunes by 1. Name the inn, add it to both the Resources list and map. Henceforth, when the seasons change, whoever is friendliest rolls +Fortunes: on a 10+, ask the GM 3 questions about the wider world; on a 7-9, ask 1 question; on a 6-, ask 1 question, but the GM describes some trouble that stems from the inn or its guests. Once per season, when you expend 1 Surplus and bring folks together at the inn (to talk, to celebrate, to recuperate), clear one of the steading's debilities.",
        'Erhöhe Geschick um 1. Gebt dem Gasthaus einen Namen, tragt es bei den Ressourcen und in der Karte ein. Fortan gilt: Wenn die Jahreszeiten wechseln, würfelt die freundlichste Person +Geschick: Bei 10+ stell der SL 3 Fragen über die weite Welt; bei 7–9 stell 1 Frage; bei 6- stell 1 Frage, aber die SL beschreibt Ärger, der vom Gasthaus oder seinen Gästen ausgeht. Einmal je Jahreszeit, wenn ihr 1 Überschuss ausgebt und die Leute im Gasthaus zusammenbringt (zum Reden, Feiern, Erholen), streicht eine Schwäche der Siedlung.',
      ),
      stats: { fortunes: 1 },
    },
    {
      id: 'market',
      name: L('Market', 'Markt'),
      summary: L('Stonetop is at most an afterthought for traders in the region. We need to change that.', 'Für die Händler der Gegend ist Stonetop höchstens eine Nebensache. Das müssen wir ändern.'),
      requirements: [
        req(1, [L('A compelling good/service, exclusive to Stonetop', 'Eine begehrte Ware oder Leistung, die es nur in Stonetop gibt'), L('Establishing some other reason to visit Stonetop (place of pilgrimage, etc.)', 'Einen anderen Grund schaffen, Stonetop zu besuchen (Pilgerort usw.)')], any1),
        req(
          'all',
          [
            L('A dedicated market site (add it to the map)', 'Ein eigener Marktplatz (in die Karte eintragen)'),
            L('A trusted arbiter, able to enforce their own rulings on matters of trade', 'Eine vertrauenswürdige Schlichtung, die ihre Entscheidungen in Handelsfragen durchsetzen kann'),
            L('Four seasons in operation without notable incidents of violence, banditry, theft, etc.', 'Vier Jahreszeiten Betrieb ohne nennenswerte Gewalt, Räuberei, Diebstahl usw.'),
          ],
          L('and these:', 'und diese:'),
        ),
      ],
      effect: L(
        'Increase Prosperity by 1. If you cease to meet the requirements, decrease Prosperity by 1. When the Seasons Change to spring, summer, or autumn and the market is active, and Population is +1 or better, the Market generates 1 Surplus.',
        'Erhöhe Wohlstand um 1. Erfüllt ihr die Voraussetzungen nicht mehr, senke Wohlstand um 1. Wenn die Jahreszeit zu Frühling, Sommer oder Herbst wechselt, der Markt läuft und die Bevölkerung +1 oder mehr ist, erzeugt der Markt 1 Überschuss.',
      ),
      stats: { prosperity: 1 },
    },
    {
      id: 'mill',
      name: L('Mill', 'Mühle'),
      summary: L("We've got our pick of millstones. With a mill, we'd have better bread and more time for other crafts.", 'Mühlsteine haben wir zur Auswahl. Mit einer Mühle hätten wir besseres Brot und mehr Zeit für anderes Handwerk.'),
      requirements: [
        req(
          'all',
          [
            engineer,
            L('A convenient, consistent power source (wind on a hill, a waterwheel, a Herd of Horses, magic, etc.)', 'Eine bequeme, verlässliche Kraftquelle (Wind auf einem Hügel, ein Wasserrad, eine Pferdeherde, Magie usw.)'),
            L('A building site able to harness that power source', 'Ein Bauplatz, an dem sich diese Kraftquelle nutzen lässt'),
            L('Pulling Together 2 times, each requiring a season, 1 Surplus, a wagonload of timber (Value 2), and a bunch of rope and supplies (Value 2)', '2-mal Zusammenhalten, jeweils für eine Jahreszeit, 1 Überschuss, eine Wagenladung Holz (Wert 2) und einen Haufen Seile und Material (Wert 2)'),
            L('A full-time miller', 'Eine Müllerei ganztags'),
          ],
          all,
        ),
      ],
      effect: L(
        'Increase Fortunes by 1, add "Mill" to the Resources list and draw it on the map. Henceforth, when the autumn harvest is complete, the steading generates +1 Surplus. Also, when you Outfit from Stonetop or Have What You Need after doing so, each of supplies has 1 extra use.',
        'Erhöhe Geschick um 1, füge „Mühle“ zu den Ressourcen hinzu und zeichne sie in die Karte. Fortan gilt: Wenn die Herbsternte eingebracht ist, erzeugt die Siedlung +1 Überschuss. Außerdem haben Vorräte je 1 Anwendung mehr, wenn du dich in Stonetop ausrüstest oder danach das Nötige dabeihast.',
      ),
      stats: { fortunes: 1 },
      resource: L('Mill', 'Mühle'),
    },
    {
      id: 'palisade',
      name: L('Palisade', 'Palisade'),
      summary: L("A wall of sharpened logs, 10' tall, to keep evil at bay.", 'Eine Wand aus angespitzten Stämmen, 3 m hoch, um das Böse fernzuhalten.'),
      requirements: [
        req(
          'all',
          [
            L('Lots of timber (~20-25 wagonloads, Value 3)', 'Viel Holz (~20–25 Wagenladungen, Wert 3)'),
            competentEngineer,
            L('Lots of rope, nails, pitch, etc. (Value 2)', 'Viel Seil, Nägel, Pech usw. (Wert 2)'),
            L('Pulling Together, costing a month and 1 Surplus', 'Zusammenhalten, für einen Monat und 1 Überschuss'),
          ],
          allInOrder,
        ),
      ],
      effect: L(
        'Increase Fortunes by 1, add "Palisade" to the Fortifications list and draw it on the map. Henceforth, when you take advantage of the palisade, you have advantage to Deploy.',
        'Erhöhe Geschick um 1, füge „Palisade“ zu den Befestigungen hinzu und zeichne sie in die Karte. Fortan gilt: Wenn ihr die Palisade nutzt, hast du Vorteil beim Ausrücken.',
      ),
      stats: { fortunes: 1 },
      fortification: L('Palisade', 'Palisade'),
    },
    {
      id: 'raincatching',
      name: L('Raincatching', 'Regen auffangen'),
      summary: L('Filling the cistern takes so much work. Surely, we can do better!', 'Die Zisterne zu füllen ist so viel Arbeit. Das geht doch sicher besser!'),
      requirements: [
        req(
          'all',
          [
            L('An exceptional engineer/foreman, to design a cunning system of roofs, gutters, and conduits', 'Eine außergewöhnliche Baumeisterin oder ein Vorarbeiter, um ein schlaues System aus Dächern, Rinnen und Leitungen zu entwerfen'),
            L('Enough slate/terracotta to roof all the buildings and construct the gutters and conduits (Value 3)', 'Genug Schiefer/Terrakotta, um alle Gebäude zu decken und die Rinnen und Leitungen zu bauen (Wert 3)'),
            L('Pulling Together 3 times, each requiring 1 season and 1 Surplus', '3-mal Zusammenhalten, jeweils für 1 Jahreszeit und 1 Überschuss'),
          ],
          allInOrder,
        ),
      ],
      effect: L(
        'Increase Fortunes by 1, add "Raincatching" to the Resources list. Henceforth, when summer comes and you roll a 7+ with Fortunes, the steading generates 1 Surplus.',
        'Erhöhe Geschick um 1, füge „Regen auffangen“ zu den Ressourcen hinzu. Fortan gilt: Wenn der Sommer kommt und ihr mit Geschick 7+ würfelt, erzeugt die Siedlung 1 Überschuss.',
      ),
      stats: { fortunes: 1 },
      resource: L('Raincatching', 'Regen auffangen'),
    },
    {
      id: 'standing-watch',
      name: L('Standing Watch', 'Ständige Wache'),
      summary: L('Some full-time warriors would make us all safer, no?', 'Ein paar Leute, die ganztags kämpfen, würden uns alle sicherer machen, oder?'),
      requirements: [
        req(
          'all',
          [veteran, L('At least 6 warriors, well-equipped and willing', 'Mindestens 6 Kämpfende, gut ausgerüstet und willig'), L('The village leaders agreeing to support warriors who train and keep watch full-time', 'Die Dorfoberen stimmen zu, Kämpfende zu versorgen, die ganztags üben und Wache halten')],
          all,
        ),
      ],
      effect: L(
        'Add "standing watch" to the Fortifications list. At the start of each season, the watch consumes 1 Surplus or it disbands. When you specifically involve the watch in a move, treat Defenses as 1 higher than they are.',
        'Füge „ständige Wache“ zu den Befestigungen hinzu. Zu Beginn jeder Jahreszeit verbraucht die Wache 1 Überschuss, oder sie löst sich auf. Wenn du die Wache gezielt in einen Spielzug einbeziehst, gilt die Verteidigung als 1 höher.',
      ),
      fortification: L('Standing watch', 'Ständige Wache'),
    },
    {
      id: 'stone-wall',
      name: L('Stone Wall', 'Steinmauer'),
      summary: L('No mere palisade of wood, but a mighty rampart. We have the stone, after all...', 'Keine bloße Holzpalisade, sondern ein mächtiger Wall. Den Stein haben wir ja …'),
      requirements: [
        req(
          'all',
          [
            engineer,
            L('A stonecutter with an able crew', 'Eine Steinmetzin oder ein Steinmetz mit fähiger Truppe'),
            L('Equipment, tools, and material (Value 3)', 'Ausrüstung, Werkzeug und Material (Wert 3)'),
            L('Pulling Together 4 times, each costing 1 season, 1 Surplus, and supplies (Value 2)', '4-mal Zusammenhalten, jeweils für 1 Jahreszeit, 1 Überschuss und Material (Wert 2)'),
          ],
          allInOrder,
        ),
      ],
      effect: L(
        'Add "Stone Wall" to the Fortifications list (erase "Palisade" if you had it) and draw it on the map. Henceforth:\n• When you take advantage of the stone wall, you have advantage to Deploy.\n• When winter grips the land, the steading consumes 1 less Surplus than normal.',
        'Füge „Steinmauer“ zu den Befestigungen hinzu (streich „Palisade“, falls vorhanden) und zeichne sie in die Karte. Fortan gilt:\n• Wenn ihr die Steinmauer nutzt, hast du Vorteil beim Ausrücken.\n• Wenn der Winter das Land im Griff hat, verbraucht die Siedlung 1 Überschuss weniger als sonst.',
      ),
      fortification: L('Stone Wall', 'Steinmauer'),
    },
    {
      id: 'township',
      name: L('Township', 'Stadtwerdung'),
      summary: L('Will this ever be more than a backwater village?', 'Wird das je mehr als ein Dorf am Ende der Welt?'),
      requirements: [
        req(
          'all',
          [
            L('Population +3 for 4 consecutive seasons', 'Bevölkerung +3 für 4 Jahreszeiten hintereinander'),
            L('Additional Housing', 'Mehr Wohnraum'),
            L('Raincatching OR Diverting the Stream', 'Regen auffangen ODER den Bach umleiten'),
            L('At least 4 other improvements', 'Mindestens 4 andere Verbesserungen'),
            L('A formal government of some sort', 'Eine förmliche Regierung irgendeiner Art'),
          ],
          all,
        ),
      ],
      effect: L(
        'Change Size to town and its Population to +0. Henceforth:\n• When you Muster, Pull Together, or Trade & Barter, you have advantage.\n• When the seasons change to spring or summer, the town generates Surplus equal to Population+1. But, when winter grips the land, roll 2d6+Population to consume Surplus instead of 1d4+Population.',
        'Ändere die Größe auf Stadt und die Bevölkerung auf +0. Fortan gilt:\n• Wenn du aufbietest, zusammenhältst oder handelst und feilschst, hast du Vorteil.\n• Wenn die Jahreszeit zu Frühling oder Sommer wechselt, erzeugt die Stadt Überschuss in Höhe von Bevölkerung+1. Aber wenn der Winter das Land im Griff hat, würfle 2W6+Bevölkerung für den Verbrauch statt 1W4+Bevölkerung.',
      ),
    },
    {
      id: 'weapons-of-war',
      name: L('Weapons of War', 'Kriegswaffen'),
      summary: L('Spears are great, but how about axes, picks, swords?', "Speere sind toll, aber wie wär's mit Äxten, Picken, Schwertern?"),
      requirements: [
        req(
          1,
          [
            L('Acquiring a few dozen good swords, battleaxes, maces, flails, warhammers, etc. (Value 3)', 'Ein paar Dutzend gute Schwerter, Streitäxte, Streitkolben, Flegel, Kriegshämmer usw. beschaffen (Wert 3)'),
            L('Or all of these: a smith with a full staff and upgraded tools (Value 2); a cartload of good iron ore (Value 2); 4 seasons of work by the smith', 'Oder alles davon: eine Schmiede mit vollem Personal und besserem Werkzeug (Wert 2); eine Karrenladung gutes Eisenerz (Wert 2); 4 Jahreszeiten Arbeit der Schmiede'),
          ],
          L('Requires either this, or all of these:', 'Erfordert entweder dies oder alles davon:'),
        ),
        req('all', [veteran, L('Pulling Together to train the militia with these new weapons, requiring a season and 1 Surplus', 'Zusammenhalten, um die Miliz an den neuen Waffen auszubilden; das braucht eine Jahreszeit und 1 Überschuss')], andThen),
      ],
      effect: L(
        'Increase Defenses by 1 and add "Weapons of War" to the Fortifications list. Each spring, the village must expend 1 Surplus to maintain and replace the town\'s weapons. Henceforth, when you Outfit from Stonetop or Have What You Need after doing so, you can treat maces, flails, battleaxes, warhammers, and all types of swords as common items, as if they were already on the inventory inserts. Battleaxes and swords have "x piercing," where x is the steading\'s current Prosperity.',
        'Erhöhe Verteidigung um 1 und füge „Kriegswaffen“ zu den Befestigungen hinzu. Jeden Frühling muss das Dorf 1 Überschuss ausgeben, um die Waffen zu pflegen und zu ersetzen. Fortan gilt: Wenn du dich in Stonetop ausrüstest oder danach das Nötige dabeihast, zählen Streitkolben, Flegel, Streitäxte, Kriegshämmer und alle Schwerter als gewöhnliche Gegenstände, als stünden sie schon auf den Inventar-Beiblättern. Streitäxte und Schwerter haben „x durchdringend“, wobei x der aktuelle Wohlstand der Siedlung ist.',
      ),
      stats: { defenses: 1 },
      fortification: L('Weapons of War', 'Kriegswaffen'),
    },
    {
      id: 'well-trained-militia',
      name: L('Well-Trained Militia', 'Gut ausgebildete Miliz'),
      summary: L('Everyone can use a spear and shield, but some hard drilling could make us a force to be reckoned with.', 'Speer und Schild kann jeder führen, aber hartes Üben könnte uns zu einer Macht machen, mit der man rechnen muss.'),
      requirements: [
        req('all', [veteran], L('Requires one of the following:', 'Erfordert eines davon:')),
        req(
          1,
          [
            L('Archery: barrages, ranged ambushes, sniping, etc.', 'Bogenschießen: Salven, Hinterhalte auf Distanz, gezielte Schüsse usw.'),
            L('Cavalry (requires a Herd of Horses): fighting from horseback, charges', 'Reiterei (erfordert eine Pferdeherde): Kampf vom Pferd, Sturmangriffe'),
            L('Formations: shield walls, wedges, phalanx, etc.', 'Formationen: Schildwälle, Keile, Phalanx usw.'),
            L('Readiness: patrolling, reacting quickly to alarms', 'Bereitschaft: Streifen, schnelle Reaktion auf Alarm'),
            L('Skirmishing: ambushes, harrassing, hit-and-run', 'Plänkeln: Hinterhalte, Störangriffe, zuschlagen und verschwinden'),
          ],
          L('For each tactic below, you must then Pull Together, requiring a season of drills and 1 Surplus:', 'Für jede Taktik unten müsst ihr dann zusammenhalten, mit einer Jahreszeit Übungen und 1 Überschuss:'),
        ),
      ],
      effect: L(
        "When you Deploy using one of the militia's trained tactics, you are likely acting from a position of strength (you pick the consequence on a 7-9, not the GM). When the militia has trained in 2+ tactics, increase Defenses by 1. Each summer, the militia must spend 1 Surplus and a week or so practicing or else lose its training in 1 tactic.",
        'Wenn du mit einer eingeübten Taktik der Miliz ausrückst, handelst du wohl aus einer Position der Stärke (bei 7–9 wählst du die Folge, nicht die SL). Hat die Miliz 2+ Taktiken geübt, erhöhe Verteidigung um 1. Jeden Sommer muss die Miliz 1 Überschuss und etwa eine Woche Übung aufwenden, sonst verliert sie 1 Taktik.',
      ),
    },
  ],
  assets: [
    {
      id: 'draft-horses',
      label: L(
        'A pair of hardy draft horses, followers (<i>large</i>, <i>powerful</i>, <i>keen-nosed</i>, <i>hardy</i>): HP 10 each; Damage d6+3 (<i>hand</i>, <i>close</i>, <i>forceful</i>); Instinct: to panic; Cost: care & grooming',
        'Ein Paar kräftige Zugpferde, Gefolge (<i>groß</i>, <i>stark</i>, <i>feine Nase</i>, <i>zäh</i>): je HP 10; Schaden d6+3 (<i>Hand</i>, <i>nah</i>, <i>wuchtig</i>); Instinkt: in Panik geraten; Preis: Pflege & Striegeln',
      ),
    },
    { id: 'plows', label: L('A pair of horse-drawn plows, iron', 'Ein Paar Pferdepflüge, Eisen') },
    { id: 'carts', label: L('A pair of carts (plus horse harness)', 'Ein Paar Karren (samt Pferdegeschirr)') },
    { id: 'wagon', label: L('A wagon (plus horse harness)', 'Ein Wagen (samt Pferdegeschirr)') },
  ],
  assetsNote: L(
    'Owned by the residents of Stonetop in common. To take them on an expedition or otherwise put them at risk, you must Requisition.',
    'Gemeinsamer Besitz der Leute von Stonetop. Um sie auf eine Expedition mitzunehmen oder sonst aufs Spiel zu setzen, musst du sie anfordern.',
  ),
  residentOccupations: [L('publican', 'Wirtsleute'), L('smith', 'Schmiede'), L('tanner', 'Gerberei'), L('potter', 'Töpferei'), L('midwife', 'Hebamme')],
  residentsNote: L(
    'Add each NPC named during introductions or play. Give each an occupation (even if just farmer or homemaker) and at least 1 trait.',
    'Trag jede NSC ein, die bei der Vorstellung oder im Spiel einen Namen bekommt. Gib jeder einen Beruf (und sei es Ackerbau oder Haushalt) und mindestens 1 Eigenschaft.',
  ),
  neighborsNote: L('Add NPCs from neighboring areas when instructed by a playbook, or as needed.', 'Trag NSC aus der Nachbarschaft ein, wenn ein Spielbuch es sagt, oder nach Bedarf.'),
  nameLists: [
    { id: 'stonetop', label: L('Stonetop', 'Stonetop') },
    { id: 'marshedge', label: L('Marshedge', 'Marschrand') },
    { id: 'hillfolk', label: L('The Steplands (Hillfolk)', 'Die Steppe (Hügelvolk)') },
    { id: 'lygos', label: L('Lygos (and other points south)', 'Lygos (und weiter südlich)') },
  ],
  names: {
    stonetop:
      'Aderyn, Aeronwen, Afanen, Afon, Alun, Andras, Aneirin, Awstin, Bedwyr, Berwyn, Betrys, Braith, Briallen, Bronwen, Bryn, Cadi, Cadoc, Cadwygan, Caron, Cefin, Ceinwen, Ceridwyn, Cerys, Colwyn, Deiniol, Dilwen, Dylis, Eifion, Eirlys, Eluned, Emrys, Enfys, Eurwen, Gaenor, Garet, Gethin, Glyndir, Heledd, Hywel, Ifan, Iorwerth, Iwan, Lewela, Leuca, Linos, Mado, Maldwyn, Malon, Mared, Marged, Martyn, Meirion, Menwen, Mererid, Neirin, Nia, Ofydd, Olwyn, Owain, Padrig, Parry, Pryce, Pryder, Rheinal, Rhisiart, Rhosyn, Rydderch, Sawyl, Siana, Sioned, Talfryn, Tegid, Tiwlip, Tomos, Tudyr, Winifred, Yorath'.split(', '),
    marshedge: 'Abben, Ailen, Brin, Brogan, Catlin, Coln, Daedre, Dermos, Ennin, Finnen, Gilor, Isbeal, Kiran, Lile, Lim, Mathuin, Mirne, Noren, Owan, Ragan, Renan, Seadha, Seann, Tierney, Ulliam'.split(', '),
    hillfolk: 'Adm, Blej, Cirl, Davth, Elst, Gwilm, Gwenl, Henri, Ines, Jenfir, Jown, Juda, Kiln, Laurl, Loic, Merrn, Maikl, Nanzl, Nolwn, Quent, Reegn, Ropr, Sabi, Stren, Yanz'.split(', '),
    lygos: 'Agatte, Aref, Alix, Baraz, Canan, Darya, Demetra, Elene, Elios, Fotios, Faruza, Golza, Iasos, Iona, Kyriakos, Marika, Maayan, Osher, Natasa, Nivola, Rinat, Stamat, Thecla, Zhaleh'.split(', '),
  },
  traits:
    "all thumbs, ambitious, beloved by everyone, beautiful singing voice, best cook, best weaver, blind, braved the Ruined Tower, cautious, cheery, chronic cough, complains too much, cowardly, craves recognition, curious, dallied with the Fae years ago, deaf, desperately wants a child, distills the best whisky, doesn't pull their weight, drunkard, eagle-eye, fearless, foundling, gathers herbs from the Wood, gets the best deals, gifted storyteller, gods-fearing, good with children, happy-go-lucky, has a beef with Marshedge, has a good heart, has a lot of backbone, has a wandering eye, has a way with animals, has Fae blood in their veins, has just terrible luck, has lost their nerve, has no respect for their elders, has terrible nightmares, has the most children, has their head in the clouds, hates the Hillfolk, hears voices, humorless, immaculate appearance, jealous, just got married, keeps to themselves, knows all the gossip, lame, likes to hurt things, lived among the Forest Folk, lost all their children, lovesick, loves their dogs, loyal friend, most handsome, moved here recently, must approve any marriages, mute, not afraid of deep water, not too bright, oldest, orphan, overprotective, prettiest, prideful, reckless, refuses to marry, resents their lot in life, runs everywhere, sensitive, simpleton, slew many crinwin, stoic, stubborn, suffers from fits, swears they met the Pale Hunter, tells the best jokes, tender-hearted, tends the Gods' Pavilion, tends to the sick & injured, touched, very strong, wants to have kids, well-read, well-traveled, widowed, will eat anything".split(
      ', ',
    ),
  content: {
    intro: L(
      'Keep this in sync with the GM playbook. Review it at the start of each session. When anyone calls "time out," play stops: step out of character, check in, discuss what\'s wrong, fix the fiction, update the lists, and move on when everyone is ready.',
      'Haltet das mit dem SL-Spielbuch abgeglichen. Geht es zu Beginn jeder Sitzung durch. Ruft jemand „Auszeit“, hält das Spiel an: aus der Rolle treten, nachfragen, besprechen, was nicht stimmt, die Geschichte richten, die Listen anpassen und weitermachen, wenn alle bereit sind.',
    ),
    excluded: L('Excluded content (not part of the game, on-camera or off)', 'Ausgeschlossene Inhalte (nicht Teil des Spiels, weder im Bild noch außerhalb)'),
    veiled: L('Veiled content (part of the fiction, but only off-camera)', 'Verschleierte Inhalte (Teil der Geschichte, aber nur außerhalb des Bildes)'),
    special: L('Special handling', 'Besondere Handhabung'),
  },
}

fs.writeFileSync(new URL('../../src/content/steading.json', import.meta.url), JSON.stringify(data, null, 2) + '\n')
console.log('wrote src/content/steading.json:', data.improvements.length, 'improvements')
