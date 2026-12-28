// The site is written in Danish. With the button on the front page all of it changes to English, and your browser remembers it.
// The texts are in english.js. Every page calls translate() after its menu and after its footer, before any other script reads them.

let language = 'da';
try {
  language = localStorage.getItem('language') === 'en' ? 'en' : 'da';
} catch {}

// One text, for scripts that write something themselves
const say = text => (language === 'en' && english[text]) || text;

const danish = new Map(); // what was translated, and what it said before

function translate(part = document) {
  document.documentElement.lang = language;

  // Only what is between the spaces, so the space before a link stays
  const change = (thing, read, write) => {
    const before = danish.get(thing)?.[read] ?? thing[read];
    const text = before.trim().replace(/\s+/g, ' ');
    if (!english[text]) return;
    danish.set(thing, { ...danish.get(thing), [read]: before });
    write(before.replace(before.trim(), () => say(text)));
  };

  const texts = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const text = texts.currentNode;
    if (!text.parentElement?.closest('script, style')) change(text, 'data', to => (text.data = to));
  }
  for (const element of part.querySelectorAll('[alt], [aria-label], [content], a[href^="http"]'))
    for (const attribute of element.attributes) {
      if (/^(alt|aria-label|content|href)$/.test(attribute.name)) change(attribute, 'value', to => (attribute.value = to));
    }
  if (part === document) document.documentElement.classList.remove('wordless');
}

// In English the page waits until it is translated, so you never see the Danish first (base.css)
if (language === 'en') {
  document.documentElement.classList.add('wordless');
  const wait = document.createElement('link');
  Object.assign(wait, { rel: 'expect', href: '#translated' });
  wait.setAttribute('blocking', 'render');
  document.head.append(wait);
}

// The button on the front page
function languageButton() {
  const row = document.querySelector('.languages');
  const show = () => {
    for (const button of row.children) button.setAttribute('aria-pressed', button.lang === language);
  };
  row.hidden = false; // it does nothing without this script
  row.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button || button.lang === language) return;
    language = button.lang;
    try {
      localStorage.setItem('language', language);
    } catch {}
    translate();
    show();
  });
  show();
}

// Back with the browser's own button to a page from before you changed the language
addEventListener('pageshow', e => {
  let chosen = language;
  try {
    chosen = localStorage.getItem('language') || 'da';
  } catch {}
  if (e.persisted && chosen !== language) location.reload();
});
