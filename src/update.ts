const entries = (page: Document) => Array.from(page.querySelectorAll('script[type="module"][src]'), (script) => script.getAttribute('src'));

/**
 * An installed game has no reload button, and Android brings it back as it was left, days later.
 * The entry script carries a fingerprint: another name in the page online means another version.
 */
export async function checkUpdate(): Promise<void> {
  const button = document.getElementById('update')!;
  if (import.meta.env.DEV || !button.hidden) return;
  // Offline, or the server is down: the game goes on with the version it has.
  const response = await fetch(location.pathname, { cache: 'reload' }).catch(() => null);
  if (!response?.ok) return;
  const page = await response.text().catch(() => ''), online = entries(new DOMParser().parseFromString(page, 'text/html')), here = entries(document);
  button.hidden = !online.length || online.every((src) => here.includes(src));
}

export function watchUpdates(): void {
  document.getElementById('update')!.addEventListener('click', () => location.reload());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void checkUpdate(); });
}
