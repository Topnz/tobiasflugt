// Fetches the other pages while you look at this one, so they open faster when you click or swipe.
// Only the text and the code, not the pictures. Not when the phone is asked to save data, or the connection is very slow.

addEventListener('load', () => {
  const { saveData, effectiveType = '' } = navigator.connection ?? {};
  if (saveData || effectiveType.includes('2g')) return;

  const get = url => fetch(url, { priority: 'low' });
  const known = new Set([...document.querySelectorAll('link[href], script[src]')].map(e => e.getAttribute('href') ?? e.getAttribute('src')));

  // First a moment of peace, so nothing here has to wait
  setTimeout(async () => {
    for (const link of document.querySelectorAll('nav a:not([aria-current])')) {
      try {
        const text = await (await get(link.href)).text();
        for (const [, file] of text.matchAll(/(?:href|src)="((?:css|js)\/[^"]+)"/g)) {
          if (known.has(file)) continue;
          known.add(file);
          await (await get(file)).arrayBuffer();
        }
      } catch {
        return; // no connection. Then the page is fetched when you ask for it
      }
    }
  }, 1500);
});
