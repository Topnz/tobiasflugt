// More photos from each trip. While a trip is on the screen, another of its photos fades in now and then.
// Each trip keeps its own slow and uneven time, so they never change all at once.
// A photo is fetched only when its trip is on the screen, one at a time, so photos nobody sees are never fetched.
// data-more on a trip says how many photos it has besides the first: antalya.webp is followed by antalya-2.webp, antalya-3.webp and so on.

{
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
  const between = (low, high) => low + Math.random() * (high - low);

  // A photo besides the first, in the same three sizes: whole, small (-s), and the middle for phones (-m)
  function makePhoto(trip, first, name) {
    const picture = document.createElement('picture');
    const phone = document.createElement('source');
    phone.media = '(max-width: 27.5rem)';
    phone.srcset = `${name}-m.webp`;
    const img = document.createElement('img');
    img.className = 'waiting';
    img.alt = ''; // the first photo says what the trip looks like
    img.decoding = 'async';
    img.sizes = first.sizes;
    img.srcset = `${name}-s.webp 900w, ${name}.webp ${trip.classList.contains('big') ? 1800 : 1440}w`;
    img.src = `${name}.webp`;
    picture.append(phone, img);
    trip.prepend(picture); // underneath, until it is its turn
    return picture;
  }

  function takeTurns(trip) {
    const first = trip.querySelector('img');
    const base = first.getAttribute('src').replace(/\.webp$/, '');
    const words = trip.querySelector('.words');
    const photos = [first.closest('picture') || first];
    const names = Array.from({ length: +trip.dataset.more }, (_, i) => `${base}-${i + 2}`);
    let now = 0; // the photo on top
    let timer = 0;
    let onScreen = false;

    const img = photo => (photo.tagName === 'IMG' ? photo : photo.querySelector('img'));
    const next = () => (now + 1) % (names.length + 1);
    const prepare = () => {
      const n = next();
      if (!photos[n]) photos[n] = makePhoto(trip, first, names[n - 1]);
      return photos[n];
    };

    function change() {
      timer = 0;
      const photo = prepare();
      const picture = img(photo);
      // Wait for the photo if it has not come yet, and give up quietly if it never does
      picture
        .decode()
        .then(() => {
          if (!onScreen) return;
          const old = img(photos[now]);
          trip.insertBefore(photo, words); // on top of the others
          void picture.offsetWidth; // so the fade starts from nothing
          picture.classList.remove('waiting');
          setTimeout(() => old.classList.add('waiting'), 2400); // hidden behind the new one by then
          now = photos.indexOf(photo);
          wait(5500, 10000);
          prepare(); // the one after, fetched while this one is looked at
        })
        .catch(() => {});
    }

    function wait(low, high) {
      if (!timer && onScreen) timer = setTimeout(change, between(low, high));
    }

    new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen) {
          prepare();
          wait(2500, 7000);
        } else {
          clearTimeout(timer);
          timer = 0;
        }
      },
      { threshold: 0.4 }
    ).observe(trip);
  }

  if (!quiet) document.querySelectorAll('.trip[data-more]').forEach(takeTurns);
}
