// The artist's skin. A module of its own, because Vite moves the imports of a glob to the top of the file:
// inside style.ts they would run before base.css, and the layout would win against the skin.
const skin = import.meta.glob('./skin/{skin.css,fonts.ts}', { eager: true });
void skin;
