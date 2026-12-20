// Everything that Knecht Ruprecht sells, with the kind of descriptions that get a shop closed.
import type { ArmId, BackId, BaseId, HatId, HeadId } from '../assets/contracts.ts';
import type { Loadout } from '../sim/types.ts';
import type { PartKey, Save } from './save.ts';
import { tr, type T } from './lang.ts';

export type SlotKind = 'arm' | 'head' | 'base' | 'back' | 'hat';
export interface Item {
  key: PartKey; kind: SlotKind; id: string; name: T; line: T;
  price: number;
  /** what it does in one sentence */
  use: T;
  /** customer review: stars, text */
  review: [number, T];
  /** small print */
  warn?: T;
  /** 1..5: reach, power, speed */
  stats?: [number, number, number];
  /** shows up in the shop after this many boss victories */
  after?: number;
}
const arm = (id: ArmId, price: number, stats: [number, number, number], name: T, line: T, use: T, review: [number, T], warn?: T, after = 0): Item => ({ key: `arm:${id}`, kind: 'arm', id, price, stats, name, line, use, review, warn, after });
const head = (id: HeadId, price: number, name: T, line: T, use: T, review: [number, T], warn?: T, after = 0): Item => ({ key: `head:${id}`, kind: 'head', id, price, name, line, use, review, warn, after });
const base = (id: BaseId, price: number, name: T, line: T, use: T, review: [number, T], warn?: T, after = 0): Item => ({ key: `base:${id}`, kind: 'base', id, price, name, line, use, review, warn, after });
const back = (id: BackId, price: number, name: T, line: T, use: T, review: [number, T], warn?: T, after = 0): Item => ({ key: `back:${id}`, kind: 'back', id, price, name, line, use, review, warn, after });
const hat = (id: HatId, price: number, name: T, line: T): Item => ({ key: `hat:${id}`, kind: 'hat', id, price, name, line, use: tr('Does nothing. Looks great.', 'Kann nichts. Sieht gut aus.'), review: [5, tr('Finally, a personality.', 'Endlich eine Persönlichkeit.')] });

export const ITEMS: Item[] = [
  // ------------------------------------------------------------------------------------------ arms
  arm('twig', 0, [2, 2, 5], tr('Twig Arm', 'Zweigarm'), tr('Locally grown. Organic. Useless.', 'Regional. Bio. Nutzlos.'),
    tr('Fastest jab in the game, shortest reach.', 'Schnellster Jab im Spiel, kürzeste Reichweite.'), [3, tr('It is a stick. I have two of them. – every snowman ever', 'Es ist ein Stock. Ich habe zwei davon. – jeder Schneemann')]),
  arm('bat', 260, [3, 4, 3], tr('Home Run Stick', 'Heimspiel-Knüppel'), tr('Strictly for sports. Nobody has ever bought one for sports.', 'Nur für den Sport. Hat noch nie jemand für den Sport gekauft.'),
    tr('Knock-back and wall bounce. Sends projectiles back to their owner.', 'Wucht und Wandabpraller. Schickt Geschosse an den Absender zurück.'), [5, tr('Solved my neighbour problem. Now I have a court problem.', 'Nachbarschaftsproblem gelöst. Jetzt habe ich ein Gerichtsproblem.')], tr('Nails not included. Nails were already in there.', 'Nägel nicht im Lieferumfang. Die waren schon drin.')),
  arm('chainsaw', 320, [3, 4, 2], tr('Firewood Permit', 'Brennholz-Lizenz'), tr('Legal in a forest. This is not a forest.', 'Im Wald erlaubt. Das hier ist kein Wald.'),
    tr('Many hits. Saws through the guard and eats the frost gauge.', 'Viele Treffer. Sägt durch die Deckung und frisst den Frostbalken.'), [4, tr('Very loud. My wife left. 4 stars.', 'Sehr laut. Meine Frau ist ausgezogen. 4 Sterne.')], tr('Do not use on family photos. Or family.', 'Nicht auf Familienfeiern verwenden.')),
  arm('sword', 320, [5, 3, 3], tr('Excalibrrr', 'Excalibrrr'), tr('A sword made of frozen water, for a man made of frozen water.', 'Ein Schwert aus gefrorenem Wasser. Für einen Mann aus gefrorenem Wasser.'),
    tr('Long reach. The tip hurts most. Miss, and you regret it.', 'Große Reichweite, an der Spitze am stärksten. Daneben heißt Pech gehabt.'), [5, tr('Pulled it out of a stone. The museum wants it back.', 'Aus einem Stein gezogen. Das Museum will es zurück.')], tr('Melts if you breathe on it. So do you.', 'Schmilzt, wenn man draufhaucht. Du auch.')),
  arm('pan', 280, [2, 4, 3], tr('Non-Stick Argument', 'Antihaft-Argument'), tr('Wins every discussion. Dishwasher safe. Your opponent is not.', 'Gewinnt jede Diskussion. Spülmaschinenfest. Der Gegner nicht.'),
    tr('BONK. Its counter stance catches blows and returns them with interest.', 'BONK. Die Konterhaltung fängt Schläge und zahlt mit Zinsen zurück.'), [5, tr('My eggs slide off. My problems too.', 'Das Ei gleitet runter. Meine Probleme auch.')], tr('Hot. Or cold. Either way it hurts.', 'Heiß. Oder kalt. Tut beides weh.')),
  arm('fish', 220, [2, 2, 5], tr('Frozen Trout', 'Tiefkühl-Forelle'), tr('Best before 2009. It was a good year.', 'Mindestens haltbar bis 2009. Es war ein guter Jahrgang.'),
    tr('Fast, safe and humiliating. Press RA three times for the full trout.', 'Schnell, sicher, demütigend. RA dreimal für die volle Forelle.'), [2, tr('Smells. Opponent cried. I cried.', 'Riecht. Gegner hat geweint. Ich auch.')], tr('May contain fish.', 'Kann Spuren von Fisch enthalten.')),
  arm('cane', 300, [4, 3, 3], tr('Candy Cane of Pain', 'Zuckerstange der Schmerzen'), tr('Contains sugar, gluten and consequences.', 'Enthält Zucker, Gluten und Konsequenzen.'),
    tr('Pulls enemies towards you. Its ranged grab ignores blocking.', 'Zieht Gegner heran. Der Fernwurf ignoriert die Deckung.'), [4, tr('Licked it once. Banned from the pharmacy.', 'Einmal dran geleckt. Hausverbot in der Apotheke.')], tr('Licking voids the warranty.', 'Anlecken lässt die Garantie erlöschen.'), 1),
  arm('tree', 420, [5, 5, 1], tr('O Tannenbaum', 'O Tannenbaum'), tr('Why decorate a tree when you can hit someone with it?', 'Warum schmücken, wenn man damit zuschlagen kann?'),
    tr('Slow, huge and armoured. One hit, one hospital.', 'Langsam, riesig, gepanzert. Ein Treffer, ein Krankenhaus.'), [5, tr('The needles will be in my carpet until I die.', 'Die Nadeln finde ich noch in zehn Jahren im Teppich.')], tr('Please lift with your knees. Oh. Right.', 'Bitte aus den Knien heben. Ach so. Stimmt.'), 1),
  arm('glove', 340, [5, 2, 3], tr('Spring Break', 'Federschlag'), tr('Social distancing, but aggressive.', 'Abstand halten, aber aggressiv.'),
    tr('Longest reach of all. Horrible if it misses.', 'Größte Reichweite von allen. Daneben ist eine Katastrophe.'), [3, tr('Opened it indoors. We no longer have an indoors.', 'In der Wohnung ausprobiert. Wir haben jetzt keine Wohnung mehr.')], undefined, 1),
  arm('chicken', 111, [1, 1, 5], tr('Rubber Chicken', 'Gummihuhn'), tr('Deals no damage. Ends careers.', 'Macht keinen Schaden. Beendet Karrieren.'),
    tr('Barely hurts, but fills your Rage gauge ridiculously fast.', 'Tut kaum weh, füllt aber den Wutbalken unverschämt schnell.'), [5, tr('Lost to this. Deleted my account.', 'Dagegen verloren. Account gelöscht.')], tr('Not a real chicken. We checked. Twice.', 'Kein echtes Huhn. Wir haben zweimal nachgesehen.')),
  // ------------------------------------------------------------------------------------------ heads
  head('carrot', 0, tr('Carrot', 'Möhre'), tr('Comes with barbed wire since the rabbit incident.', 'Seit dem Kaninchen-Vorfall mit Stacheldraht.'), tr('Lunging headbutt, nose first.', 'Kopfstoß im Sprung, Nase voran.'), [4, tr('Good for the eyes. Not for his.', 'Gut für die Augen. Nicht für seine.')]),
  head('laser', 380, tr('Laser Eyes', 'Laseraugen'), tr('Eye surgery for everybody in front of you.', 'Augen-OP für alle, die vor dir stehen.'), tr('Beam across the whole arena. Can be ducked.', 'Strahl durch die ganze Arena. Ducken hilft.'), [1, tr('Looked into a mirror.', 'Habe in den Spiegel geschaut.')], tr('Do not look at people you like.', 'Keine Leute anschauen, die du magst.'), 1),
  head('chili', 260, tr('Chili Nose', 'Chili-Nase'), tr('A snowman breathing fire. Engineering said no. Marketing said yes.', 'Ein Schneemann, der Feuer spuckt. Die Technik sagte nein, das Marketing ja.'), tr('Fire breath. Burns the enemy and melts you a little.', 'Feueratem. Verbrennt den Gegner und schmilzt dich ein bisschen.'), [4, tr('Both ends, if you know what I mean.', 'Brennt zweimal, wenn du verstehst.')], tr('Not recommended for snowmen. Sold only to snowmen.', 'Für Schneemänner nicht empfohlen. Wird nur an Schneemänner verkauft.')),
  head('pot', 240, tr('Cooking Pot', 'Kochtopf'), tr('Medieval safety standards. Modern prices.', 'Arbeitsschutz aus dem Mittelalter. Preise von heute.'), tr('Armoured headbutt that swallows a hit. Takes 5 % less damage.', 'Gepanzerter Kopfstoß, schluckt einen Treffer. 5 % weniger Schaden.'), [5, tr('My mother is looking for this pot.', 'Meine Mutter sucht diesen Topf.')]),
  head('gatling', 400, tr('Five a Day', 'Fünf am Tag'), tr('Doctors recommend five portions of vegetables. Per second.', 'Ärzte empfehlen fünf Portionen Gemüse. Pro Sekunde.'), tr('Hold to spray baby carrots.', 'Gedrückt halten für Dauerfeuer mit Möhrchen.'), [5, tr('My kids finally eat vegetables. They have no choice.', 'Endlich essen die Kinder Gemüse. Sie haben keine Wahl.')], undefined, 2),
  // ------------------------------------------------------------------------------------------ bases
  base('ball', 0, tr('Snowball', 'Schneekugel'), tr('Has worked since the invention of the hill.', 'Bewährt seit Erfindung des Hügels.'), tr('Solid all-rounder with a belly bump.', 'Solider Allrounder mit Bauchrempler.'), [3, tr('I am round and I am proud.', 'Ich bin rund und stolz darauf.')]),
  base('wheels', 300, tr('Monster Wheels', 'Monsterräder'), tr('From zero to court in four seconds.', 'In vier Sekunden von null auf Gerichtstermin.'), tr('Fastest walk and longest dash. A bit less mass.', 'Schnellster Gang, längster Dash. Dafür etwas weniger Masse.'), [4, tr('Failed the emissions test. Passed the emotions test.', 'Durch den TÜV gefallen. Über den TÜV drübergefahren.')]),
  base('tracks', 340, tr('Snow Chains', 'Schneeketten'), tr('Technically a tank. Legally a hobby.', 'Technisch ein Panzer. Juristisch ein Hobby.'), tr('Slow but heavy: more mass, armoured dash, hard to push.', 'Langsam, aber schwer: mehr Masse, gepanzerter Dash, kaum wegzuschieben.'), [5, tr('The parking inspector apologised to me.', 'Das Ordnungsamt hat sich bei mir entschuldigt.')], undefined, 1),
  base('spring', 260, tr('Bedspring', 'Sprungfeder'), tr('Salvaged from a motel mattress. We washed it. Once.', 'Aus einer Motelmatratze. Wurde gewaschen. Einmal.'), tr('High jumps, double jump, bounce attacks.', 'Hohe Sprünge, Doppelsprung, Hüpfangriffe.'), [2, tr('Hit the ceiling. Then the neighbours. Then rock bottom.', 'Erst Decke, dann Nachbarn, dann Tiefpunkt.')]),
  base('chair', 280, tr('Office Chair', 'Bürostuhl'), tr('Ergonomic violence, approved by the works council.', 'Ergonomische Gewalt, vom Betriebsrat genehmigt.'), tr('Spinning attacks, long slides and the best backdash.', 'Drehangriffe, weite Rutscher und der beste Rückwärts-Dash.'), [4, tr('Finally left the meeting. Through the wall.', 'Endlich raus aus dem Meeting. Durch die Wand.')]),
  base('robovac', 320, tr('Robo-Vac', 'Saugroboter'), tr('Maps your home, sells the data, removes your enemies.', 'Kartiert die Wohnung, verkauft die Daten, entfernt Gegner.'), tr('Collects snow just by walking over it. Fast pokes, less damage.', 'Sammelt Schnee schon beim Drüberfahren. Schnell, aber weniger Schaden.'), [3, tr('Ate the cat. Returned the cat. Cat is different now.', 'Hat die Katze eingesaugt. Sie ist wieder da. Sie ist jetzt anders.')], undefined, 1),
  // ------------------------------------------------------------------------------------------ backs
  back('scarf', 0, tr('Scarf-Copter', 'Schalhubschrauber'), tr('Knitted by grandma. Approved by nobody.', 'Von Oma gestrickt. Von niemandem zugelassen.'), tr('Rising anti-air. Never do this against a guard.', 'Steigt auf und pflückt Springer. Niemals in die Deckung!'), [5, tr('Grandma is a defence contractor now.', 'Oma ist jetzt in der Rüstungsindustrie.')]),
  back('rocket', 360, tr('Rocket Pack', 'Raketenrucksack'), tr('A billionaire hobby, now affordable.', 'Das Milliardärs-Hobby, endlich bezahlbar.'), tr('Flying headbutt. In the air: ↓ + SP dives back down.', 'Fliegender Kopfstoß. In der Luft mit ↓ + SP zurück auf den Boden.'), [1, tr('Went to space for 11 minutes. Nobody missed me.', 'War 11 Minuten im All. Niemand hat mich vermisst.')], tr('Landing sold separately.', 'Landung separat erhältlich.'), 1),
  back('tesla', 380, tr('Tangled Lights', 'Lichterkette, verheddert'), tr('Took three years to untangle. Takes eleven frames for revenge.', 'Drei Jahre entwirrt. Rache in elf Frames.'), tr('Electric aura. Stuns long enough for a follow-up.', 'Elektrische Aura. Lähmt lange genug für mehr.'), [4, tr('My house can be seen from orbit. My pacemaker too.', 'Mein Haus sieht man aus dem All. Meinen Herzschrittmacher auch.')], tr('If it smells of burning: that is you.', 'Riecht es verbrannt, sind Sie das.'), 2),
  back('fireworks', 340, tr('New Year Leftovers', 'Silvester-Reste'), tr('The manual is a drawing of a man running.', 'Die Anleitung zeigt nur einen rennenden Mann.'), tr('Three rockets that land further and further away.', 'Drei Raketen, die immer weiter entfernt einschlagen.'), [5, tr('9 out of 10 fingers recommend it.', '9 von 10 Fingern empfehlen es.')], tr('Light fuse. Question life choices. Run.', 'Zünden. Lebensentscheidungen hinterfragen. Rennen.'), 1),
  back('sack', 250, tr('Mystery Gift Sack', 'Wundertüte'), tr('Could be a bomb. Could be socks. Both hurt.', 'Vielleicht eine Bombe, vielleicht Socken. Beides tut weh.'), tr('Throws a random present. Sometimes a very bad one.', 'Wirft ein zufälliges Geschenk. Manchmal ein sehr böses.'), [3, tr('Got socks again. This time they knocked him out.', 'Wieder Socken. Diesmal K. o. durch Socken.')]),
  back('elf', 320, tr('Elf Cannon', 'Wichtelkanone'), tr('He signed the contract. Nobody read it to him.', 'Er hat den Vertrag unterschrieben. Vorgelesen hat ihn keiner.'), tr('Fires an elf who runs at the enemy. He has no insurance.', 'Feuert einen Wichtel ab, der auf den Gegner rennt. Unversichert.'), [4, tr('He writes me letters. I do not answer.', 'Er schreibt mir Briefe. Ich antworte nicht.')], tr('Elf is paid in exposure. It is minus nine outside.', 'Bezahlt wird in Sichtbarkeit. Draußen sind minus neun Grad.'), 2),
  // ------------------------------------------------------------------------------------------ hats
  hat('none', 0, tr('Nothing', 'Nichts'), tr('Bold. And cold.', 'Mutig. Und kalt.')),
  hat('tophat', 60, tr('Top Hat', 'Zylinder'), tr('For gentlemen with anger issues.', 'Für Herren mit Aggressionsproblem.')),
  hat('santa', 80, tr('Santa Hat', 'Weihnachtsmütze'), tr('Stolen. Obviously.', 'Geklaut. Natürlich.')),
  hat('cone', 50, tr('Pylon', 'Pylon'), tr('Required by the rules. Nobody knows why. Comes with its own song.', 'Laut Regelwerk vorgeschrieben. Keiner weiß, warum. Mit eigenem Lied.')),
  hat('chef', 60, tr('Chef Hat', 'Kochmütze'), tr('Yes, chef. No, chef. BONK, chef.', 'Ja, Chef. Nein, Chef. BONK, Chef.')),
  hat('ushanka', 80, tr('Fur Hat', 'Fellmütze'), tr('Warm ears, cold heart.', 'Warme Ohren, kaltes Herz.')),
  hat('party', 40, tr('Party Hat', 'Partyhut'), tr('For the party nobody came to.', 'Für die Feier, zu der keiner kam.')),
  hat('beer', 99, tr('Beer Helmet', 'Bierhelm'), tr('Hydration is important.', 'Trinken ist wichtig, sagt der Arzt.')),
  hat('crown', 250, tr('Crown', 'Krone'), tr('Bought, not inherited. Very modern.', 'Gekauft, nicht geerbt. Sehr modern.')),
  hat('halo', 180, tr('Halo', 'Heiligenschein'), tr('Self-awarded.', 'Selbst verliehen.')),
  hat('viking', 90, tr('Viking Helmet', 'Wikingerhelm'), tr('Historically wrong, emotionally correct.', 'Historisch falsch, gefühlt richtig.')),
  hat('propeller', 70, tr('Propeller Cap', 'Propellermütze'), tr('Does not fly. We tested it from the roof.', 'Fliegt nicht. Wurde vom Dach getestet.')),
  hat('headset', 90, tr('Headset', 'Headset'), tr('Now with 7.1 surround crying.', 'Jetzt mit 7.1-Surround-Geheule.')),
  hat('bucket', 30, tr('Bucket', 'Eimer'), tr('The classic. Also handy after the mulled wine.', 'Der Klassiker. Auch praktisch nach dem Glühwein.')),
  hat('duck', 140, tr('Rubber Duck', 'Quietscheente'), tr('It judges you.', 'Sie verurteilt dich.')),
];
export const itemOf = (key: string): Item => ITEMS.find((i) => i.key === key) ?? ITEMS[0];
export const partName = (kind: SlotKind, id: string): T => itemOf(`${kind}:${id}`).name;
/** key of the part in a slot of a loadout */
export const KIND_OF: Record<keyof Loadout, SlotKind> = { armL: 'arm', armR: 'arm', head: 'head', base: 'base', back: 'back', hat: 'hat' };
export const available = (i: Item, s: Save): boolean => (i.after ?? 0) <= s.beaten.filter((b) => ['steve', 'guenther', 'santa', 'sun', 'bunny', 'ruprecht'].includes(b)).length;
/** three weapons for the first visit: the first one is always free */
export const FIRST_FREE: PartKey[] = ['arm:bat', 'arm:chainsaw', 'arm:sword'];

export const RUPRECHT = {
  first: tr('Ah. Fresh snow. First time? The first one is always free.', 'Ah. Neuschnee. Zum ersten Mal hier? Das Erste ist immer gratis.'),
  hello: [
    tr('I used to scare children for a living. Now I sell chainsaws. They call it progress.', 'Früher habe ich beruflich Kinder erschreckt. Heute verkaufe ich Kettensägen. Das nennt sich Fortschritt.'),
    tr('Welcome back. You look smaller.', 'Da bist du ja wieder. Du bist kleiner geworden.'),
    tr('The customer is king. You know what happened to the kings.', 'Der Kunde ist König. Du weißt ja, was aus den Königen geworden ist.'),
    tr('Everything must go. Including you.', 'Alles muss raus. Du auch.'),
    tr('Santa pays me in exposure. Do you know what exposure does to a man in December?', 'Der Weihnachtsmann bezahlt mich in Reichweite. Von Reichweite wird die Bude nicht warm.'),
    tr('No refunds. No survivors. No loyalty card.', 'Kein Umtausch. Keine Überlebenden. Keine Kundenkarte.'),
    tr('I do not ask questions. You do not ask for a receipt.', 'Ich stelle keine Fragen. Du fragst nicht nach einem Beleg.'),
    tr('All five-star reviews. I wrote them myself.', 'Alles Fünf-Sterne-Bewertungen. Selbst geschrieben.'),
    tr('We had a sale on ethics. Sold out since 1823.', 'Moral war im Angebot. Seit 1823 ausverkauft.'),
    tr('You melted in act one? My grandmother melted in act three. She was a candle.', 'Im ersten Akt geschmolzen? Meine Oma kam bis Akt drei. Und die war eine Kerze.'),
    tr('My therapist says I should smile more. My therapist is a chainsaw.', 'Mein Therapeut sagt, ich soll mehr lächeln. Mein Therapeut ist eine Kettensäge.'),
    tr('Browsing costs extra. Breathing is on the house.', 'Nur gucken kostet extra. Atmen geht aufs Haus.'),
  ],
  buy: [
    tr('Excellent choice. Sign here. And here. Do not read it.', 'Ausgezeichnete Wahl. Hier unterschreiben. Und hier. Nicht lesen.'),
    tr('Warranty ends when you leave the counter.', 'Die Garantie endet an der Ladentür.'),
    tr('If it breaks, it was art.', 'Wenn es kaputtgeht, war es Kunst.'),
    tr('Wise. The other customers are dead.', 'Klug. Die anderen Kunden sind tot.'),
    tr('Shall I wrap it? No? Good. I was not going to.', 'Als Geschenk einpacken? Nein? Gut. Hätte ich auch nicht gemacht.'),
    tr('That one is cursed. Was. Is. Enjoy.', 'Das ist verflucht. War. Ist. Viel Spaß damit.'),
  ],
  poor: [
    tr('Come back when you are less of a snowman and more of a customer.', 'Komm wieder, wenn du weniger Schneemann und mehr Kunde bist.'),
    tr('Your card was declined. You have no card. You have no pockets.', 'Karte abgelehnt. Du hast keine Karte. Du hast nicht mal Taschen.'),
    tr('I accept coal, organs and coal.', 'Ich nehme Kohle, Organe und Kohle.'),
    tr('This is not a museum. Museums are cheaper.', 'Das ist kein Museum. Museen sind billiger.'),
  ],
  equip: [tr('It suits you. I say that to everyone.', 'Steht dir. Sage ich zu jedem.'), tr('Terrifying. In a good way. Mostly.', 'Furchterregend. Im guten Sinn. Meistens.'), tr('Screws left over? Normal.', 'Schrauben übrig? Normal.')],
  bye: [tr('Die somewhere else, please. I just mopped.', 'Bitte woanders sterben. Ich habe gerade gewischt.'), tr('Break a leg. Oh. Right.', 'Hals- und Beinbruch. Ach so. Stimmt.')],
};
export const ARMS_ALL = ITEMS.filter((i) => i.kind === 'arm').map((i) => i.key), HATS_ALL = ITEMS.filter((i) => i.kind === 'hat').map((i) => i.key);
