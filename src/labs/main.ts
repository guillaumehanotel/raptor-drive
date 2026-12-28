import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import { LOADS } from './catalogue';
import { LABS } from './list';
import { derive, LOOKS, setLook } from '../look';

const query = new URLSearchParams(location.search);
// The light of the Adventure mode: the free game keeps its own. Before any material is compiled.
if (!query.has('look')) setLook(derive(LOOKS.story, (window as { __look?: object }).__look ?? {}));
const loading = document.getElementById('lab-loading')!;
// One that is not listed yet opens all the same: it is being built.
const own = Object.keys(LOADS).find((id) => query.has(id)), lab = own ? LABS.find(({ id }) => id === own) ?? { id: own, name: own } : null;
try {
  if (lab) {
    document.title = `${lab.name} · JPL`;
    document.body.classList.add(lab.id);
    await (await LOADS[lab.id]()).open();
  } else (await import('./portal')).open();
  loading.hidden = true;
} catch (error) {
  console.error(error);
  loading.classList.add('failed');
  loading.querySelector('span')!.textContent = 'Ce laboratoire n’a pas pu s’ouvrir. Rechargez la page.';
}
