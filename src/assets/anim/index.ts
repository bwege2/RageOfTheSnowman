// Animation clips. Each file exports a list of clips; later files win when ids are equal.
import { addClips, type Clip } from '../../render/anim.ts';

const files = import.meta.glob<{ default: Clip[] }>('./*.clips.ts', { eager: true });
for (const k of Object.keys(files).sort()) addClips(files[k].default);
