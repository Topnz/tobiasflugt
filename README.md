# tobiasflugt.dk

My personal website: who I am, what I have built, and where I have been. See it at [tobiasflugt.dk](https://tobiasflugt.dk).

It is plain HTML, CSS and JavaScript. There is no framework, no build step and nothing to install.

## The pages

| Page | What is on it |
| --- | --- |
| `index.html` | My name, rising from behind the mountains in four places I have been |
| `portfolio.html` | Four projects, each with a small animated sticker |
| `om-mig.html` | About me, as a beanstalk with three limbs. Click a limb to climb it and read what is on it |
| `rejser.html` | A map of the countries I have visited, and a plane that flies from trip to trip |

`about_me.html` and `cv.html` only send old links on to `rejser.html` and `om-mig.html`.

## The files

```
css/
  base.css        font, colours and plain elements, used by all pages
  menu.css        the menu at the top
  footer.css      the footer with the drawings (the front page only has the links)
  front.css       front page: the name and the rocks
  views.css       front page: the four views and their buttons
  projects.css    the projects
  stickers.css    the animated sticker on each project
  tree.css        the three limbs as a plain list, and how each thing on them looks
  climb.css       the beanstalk, from afar and up close
  trips.css       the trips, their photos and their drawings
  map.css         the map
  flight.css      the plane and the play button

js/
  language.js     Danish or English, chosen on the front page
  english.js      all the texts in English
  menu.js         slides the white mark from the page you came from
  finger.js       what a finger does: to the side or up and down, and how fast
  ahead.js        fetches the other pages while you look at this one
  swipe.js        a finger to the side goes to the next page in the menu
  curves.js       the curves and loops both planes fly in
  footer-plane.js the plane in the footer
  views.js        changes the view on the front page
  tree/
    draw.js       draws the stalks, the leaves and the clouds
    paint.js      paints the beanstalk on a canvas from afar, so phones can keep up
    grow.js       makes it all grow when you open the page
    sway.js       the wind
    camera.js     flies to a limb and back
  trips/
    map.js        shows the name of the country you point at, and flies closer: a click on a computer, a pinch or two taps on a phone
    route.js      plans the plane's route
    flight.js     moves the plane while you scroll
    tab.js        turns the plane in the browser tab
    play.js       the button that plays the whole trip
    photos.js     fades in the other photos of a trip, now and then, while it is on the screen

fonts/            Schibsted Grotesk and its licence
icons/            the icon in the browser tab, one for each page
pictures/         photos. steder/ is the front page, rejser/ is the trips. `-m` is the middle of a trip photo at full height, for phones, and `-s`, `-800` and `-1024` are smaller sizes
```

## Run it

Start a small server in the folder and open <http://localhost:8000>:

```
python -m http.server
```

The pages also open straight from the disk, but then the name on the front page does not hide behind the mountains.

## Change it

- **A text** is written in Danish in the page and in English in `js/english.js`. If you change the Danish, change it there too, or it is shown in Danish in both.
- **Menu and footer** are written in all four pages, so change them in all four.
- **A new thing on the beanstalk** is a new `<li>` in `om-mig.html`, with the oldest first. It grows its own stem. The beanstalk never gets higher than the window: what is above the clouds is seen when you climb the limb.
- **A new view on the front page** needs three pictures in `pictures/steder/`: the photo, a small one (`-lille`) and the shape of the ridge (`-kant`). Then add a place in `views.css` and a button in `index.html`.
- **After a change in `css/` or `js/`**, raise the number after `?` for the files in all four pages. Browsers keep files for ten minutes, and must not mix old and new ones.
- **A new trip** is a new `<section class="trip">` in `rejser.html`. The plane finds its own way there.
- **More photos of a trip** are `name-2.webp`, `name-3.webp` and so on beside its first photo `name.webp`, each with a `-s` and a `-m` like it: 1440×1080, 900×675 and 720×1215 (a big trip: 1800×1100 and 900×550). `data-more` on the trip says how many there are. Choose photos without people close up.

Everything pushed to `main` is published by GitHub Pages.

## Good to know

- The pages work without JavaScript. The animations are extra.
- If you have asked your device for less motion, the pages stand still.
- There are no cookies and no tracking. Your browser remembers the language, but it is never sent anywhere.
