import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import { LOADS } from './catalogue';
import { LABS } from './list';

const query = new URLSearchParams(location.search), loading = document.getElementById('lab-loading')!;
const lab = LABS.find(({ id }) => LOADS[id] && query.has(id));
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
