import { addressOf, LABS, pictureOf } from './list';

export function open(): void {
  const page = document.getElementById('lab-page')!, head = document.createElement('header'), title = document.createElement('h1'), game = document.createElement('a'), list = document.createElement('ul');
  title.textContent = 'Laboratoires';
  game.href = './';
  game.textContent = 'Retour au jeu';
  head.append(title, game);
  list.id = 'lab-list';
  for (const lab of LABS) {
    const item = document.createElement('li'), shot = document.createElement('a'), name = document.createElement('h2'), link = document.createElement('a'), about = document.createElement('p'), state = document.createElement('p'), nav = document.createElement('nav');
    shot.className = 'shot';
    shot.href = link.href = addressOf(lab);
    shot.ariaLabel = lab.name;
    const img = document.createElement('img');
    Object.assign(img, { loading: 'lazy', alt: '', src: pictureOf(lab) });
    shot.append(img);
    link.textContent = lab.name;
    name.append(link);
    about.textContent = lab.about;
    state.className = 'state';
    state.textContent = lab.state;
    for (const [label, query] of lab.links ?? []) {
      const a = document.createElement('a');
      a.href = `labs.html?${lab.id}&${query}`;
      a.textContent = label;
      nav.append(a);
    }
    if (lab.keeps?.length) {
      const reset = document.createElement('button');
      reset.type = 'button';
      reset.textContent = 'Réinitialiser';
      reset.addEventListener('click', () => {
        for (const key of Object.keys(localStorage)) if (lab.keeps!.some((prefix) => key.startsWith(prefix))) localStorage.removeItem(key);
        reset.textContent = 'Réinitialisé';
      });
      nav.append(reset);
    }
    item.append(shot, name, about, state, nav);
    list.append(item);
  }
  page.replaceChildren(head, list);
  page.hidden = false;
  document.title = 'Laboratoires · JPL';
}
