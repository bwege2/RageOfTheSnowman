// There is no chat, only this list: everybody reads the insult in their own language.
import { tr, type T } from '../game/lang.ts';

export const INSULTS: T[] = [
  tr('Your mother was a snowplough.', 'Deine Mutter war ein Schneepflug.'),
  tr('I have seen firmer slush.', 'Ich hab schon festeren Matsch gesehen.'),
  tr('Were you built by a cat?', 'Hat dich eine Katze gebaut?'),
  tr('Yellow snow suits you.', 'Gelber Schnee steht dir.'),
  tr('You smell like a wet glove.', 'Du riechst nach nassem Handschuh.'),
  tr('My fridge has more personality.', 'Mein Kühlschrank hat mehr Persönlichkeit.'),
  tr('Nice nose. Did it come with the soup?', 'Schöne Nase. War die in der Suppe?'),
  tr('You fight like a decoration.', 'Du kämpfst wie Deko.'),
  tr('Even February does not want you.', 'Nicht mal der Februar will dich haben.'),
  tr('I will put you in a cocktail.', 'Dich tu ich in einen Cocktail.'),
  tr('Good game. I am lying.', 'Gutes Spiel. Das war gelogen.'),
  tr('Sorry. My dog was playing.', '\'tschuldigung. Mein Hund hat gespielt.'),
];
const A = [tr('Frosty', 'Frostige'), tr('Soggy', 'Matschige'), tr('Angry', 'Wütende'), tr('Expired', 'Abgelaufene'), tr('Unlicensed', 'Ungeprüfte'), tr('Crispy', 'Knusprige'), tr('Divorced', 'Geschiedene'), tr('Deep-frozen', 'Tiefgekühlte'), tr('Salty', 'Salzige'), tr('Discounted', 'Reduzierte'), tr('Suspicious', 'Verdächtige'), tr('Uninsured', 'Unversicherte')];
const B = [tr('Carrot', 'Möhre'), tr('Shovel', 'Schaufel'), tr('Avalanche', 'Lawine'), tr('Goose', 'Gans'), tr('Cookie', 'Socke'), tr('Icicle', 'Gurke'), tr('Trout', 'Forelle'), tr('Potato', 'Kartoffel'), tr('Sleigh', 'Krähe'), tr('Fondue', 'Bratwurst'), tr('Mitten', 'Mütze'), tr('Penguin', 'Eule')];
/** names are two numbers: no text from strangers ever reaches the screen */
export type NameId = [number, number];
export const randomName = (): NameId => [Math.floor(Math.random() * A.length), Math.floor(Math.random() * B.length)];
export const nameOf = (n: unknown): T => { const x = Array.isArray(n) ? n : [0, 0], a = A[(Number(x[0]) | 0) % A.length] ?? A[0], b = B[(Number(x[1]) | 0) % B.length] ?? B[0]; return { en: `${a.en} ${b.en}`, de: `${a.de} ${b.de}` }; };
