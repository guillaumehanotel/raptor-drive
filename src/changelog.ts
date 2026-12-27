import text from '../CHANGELOG.md?raw';

export interface Release {
  readonly number: string;
  /** Written as YYYY-MM-DD. */
  readonly date: string;
  readonly changes: readonly string[];
}

/** `## 11 — 2026-12-27`, then one `- ` line per change. */
export function parse(source: string): Release[] {
  return source.split(/^## /m).slice(1).map((block) => {
    const [title, ...lines] = block.split('\n');
    const [number = '', date = ''] = title.split(' — ').map((part) => part.trim());
    return { number, date, changes: lines.filter((line) => line.startsWith('- ')).map((line) => line.slice(2).trim()) };
  });
}

const day = (date: string) => new Date(`${date}T12:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

/** The number on the title screen, and the list behind it. */
export function showReleases(): void {
  const releases = parse(text), [latest] = releases;
  if (!latest) return;
  document.getElementById('open-versions')!.textContent = `Version ${latest.number}`;
  // The commit tells apart two builds published under the same number.
  document.getElementById('release-list')!.replaceChildren(...releases.map(({ number, date, changes }, i) => {
    const release = document.createElement('article'), title = document.createElement('h2'), when = document.createElement('p'), list = document.createElement('ul');
    title.textContent = `Version ${number}`;
    when.textContent = i ? day(date) : `${day(date)} · ${VERSION}`;
    list.append(...changes.map((change) => Object.assign(document.createElement('li'), { textContent: change })));
    release.tabIndex = 0; // the arrows and the gamepad go down the list one release at a time
    release.append(title, when, list);
    return release;
  }));
}
