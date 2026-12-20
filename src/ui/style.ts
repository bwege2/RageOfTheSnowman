// Layout first, the artist's skin on top of it.
import './base.css';
const skin = import.meta.glob('./skin/{skin.css,fonts.ts}', { eager: true });
void skin;
