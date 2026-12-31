/* Lightbox v12 — chronological portrait playback with eye alignment; existing gallery controls retained. */
(() => {
    const photos = Array.from(
        document.querySelectorAll('.imgLink a[href], .smallPic a[href]')
    ).filter(a => a.querySelector('img'));

    if (!photos.length || document.getElementById('photoLightbox')) return;

    const lightbox = document.createElement('dialog');
    if (typeof lightbox.showModal !== 'function') return;

    lightbox.id = 'photoLightbox';
    lightbox.setAttribute('aria-label', 'Photo viewer');

    lightbox.innerHTML = `
        <div id="lightboxStage">
            <button type="button" id="prevPhoto" aria-label="Previous photo">❮</button>
            <img id="lightboxImage" alt="" tabindex="0" role="button"/>
            <div id="portraitViewport" hidden tabindex="0" role="group" aria-label="Monthly portrait playback">
                <div class="portrait-layer"><div class="portrait-crop"><img class="portrait-source" alt="" draggable="false"></div></div>
                <div class="portrait-layer"><div class="portrait-crop"><img class="portrait-source" alt="" draggable="false"></div></div>
                <div id="eyeGuides" aria-hidden="true"></div>
                <div id="portraitDate"><span id="portraitMonth"></span> <span id="portraitYear"></span></div>
                <button type="button" id="portraitReverse" class="portrait-direction" title="Play backwards" aria-label="Play backwards">&laquo;</button>
                <button type="button" id="portraitForward" class="portrait-direction" title="Play forwards" aria-label="Play forwards">&raquo;</button>
                <div id="portraitHUD">
                    <button type="button" id="portraitFaster" title="Faster (↑)" aria-label="Faster playback">↑</button>
                    <button type="button" id="portraitPause" title="Pause / resume (Space)" aria-label="Pause playback">Ⅱ</button>
                    <output id="portraitStatus" aria-live="off">Loading…</output>
                    <button type="button" id="portraitSlower" title="Slower (↓)" aria-label="Slower playback">↓</button>
                </div>
            </div>
            <button type="button" id="nextPhoto" aria-label="Next photo">❯</button>
            <button type="button" id="portraitBack" hidden title="Return to yearly grid (Esc)" aria-label="Return to yearly grid">▦</button>
            <button type="button" id="portraitOriginal" hidden title="Open high-resolution yearly grid in new tab" aria-label="Open high-resolution yearly grid in new tab">↗</button>
            <button type="button" id="toggleFullscreen" aria-label="Enter fullscreen" title="Enter fullscreen (F)">⛶</button>
            <button type="button" class="close" id="closeLightbox" aria-label="Close">×</button>
        </div>
    `;

    // Add only the layout rules needed for the new fullscreen control.
    // Existing lightbox.css and site styles remain in place.
    const style = document.createElement('style');
    style.textContent = `
        #photoLightbox #lightboxStage {
            grid-column: 1 / -1;
            display: grid;
            grid-template-columns: auto minmax(0, 1fr) auto;
            align-items: center;
            gap: 10px;
            position: relative;
            box-sizing: border-box;
            width: 100%;
            min-width: 0;
        }

        #photoLightbox #toggleFullscreen {
            position: absolute;
            top: 0;
            left: 0;
            z-index: 1;
            font-size: 24px;
            line-height: 1;
            background: rgba(0,0,0,0.35);
            border-radius: 4px;
            color: white;
            cursor: pointer;
        }

        #lightboxStage:fullscreen {
            background: #000;
            width: 100%;
            height: 100%;
        }
        #lightboxStage:-webkit-full-screen {
            background: #000;
            width: 100%;
            height: 100%;
        }

        #photoLightbox #lightboxStage:fullscreen #lightboxImage {
            max-height: 96vh;
        }
        #photoLightbox #lightboxStage:-webkit-full-screen #lightboxImage {
            max-height: 96vh;
        }

        #photoLightbox.lightbox-expanded {
            width: 100vw;
            max-width: 100vw;
            height: 100vh;
            max-height: 100vh;
            margin: 0;
            padding: 0;
            background: #000;
            overflow: hidden;
            box-sizing: border-box;
        }

        #photoLightbox.lightbox-expanded #lightboxStage {
            height: 100%;
        }
        #photoLightbox.lightbox-expanded #lightboxImage {
            max-height: 96vh;
        }

        #photoLightbox [hidden] {
            display: none !important;
        }

        #photoLightbox #portraitViewport {
            position: relative;
            grid-column: 2;
            grid-row: 1;
            justify-self: center;
            width: min(100%, 83vh);
            box-sizing: border-box;
            border: 64px solid white;
            padding: 0;
            margin: 0;
            align-self: center;
            background: #000;
            overflow: visible;
            isolation: isolate;
            cursor: pointer;
        }

        /* Keep the inner photo at 24:25 regardless of the frame thickness. */
        #photoLightbox #portraitViewport::before {
            content: "";
            display: block;
            aspect-ratio: 24 / 25;
        }
        #photoLightbox #eyeGuides {
            display: none;
            position: absolute;
            inset: 0;
            z-index: 3;
            pointer-events: none;
        }
        #photoLightbox #portraitViewport.guides #eyeGuides { display: block; }
        #photoLightbox #eyeGuides::before, #photoLightbox #eyeGuides::after {
            content: "";
            position: absolute;
            top: 42%;
            left: 36%;
            width: 14px;
            height: 14px;
            border: 1px solid cyan;
            border-radius: 50%;
            box-shadow: 0 0 0 1px black, inset 0 0 0 1px black;
            transform: translate(-50%,-50%);
        }
        #photoLightbox #eyeGuides::after { left: 64%; }

        #photoLightbox #portraitViewport:focus-visible {
            outline: 1px solid rgba(255,255,255,0.4);
            outline-offset: -1px;
        }

        #photoLightbox #portraitViewport .portrait-layer {
            position: absolute;
            inset: 0;
            overflow: hidden;
            background: #000;
            opacity: 0;
            pointer-events: none;
        }

        #photoLightbox #portraitViewport .portrait-crop {
            position: absolute;
            left: 0;
            top: 0;
            overflow: hidden;
            transform-origin: 0 0 !important;
            transition: none !important;
            animation: none !important;
            box-sizing: content-box;
            padding: 0;
            margin: 0;
            border: 0;
            pointer-events: none;
        }

        #photoLightbox #portraitViewport .portrait-source {
            position: absolute;
            display: block;
            /* Site-wide responsive image and hover rules must never
               resize, animate or shift the sheet inside its crop. */
            object-fit: fill !important;
            transform: none !important;
            transition: none !important;
            animation: none !important;
            right: auto !important;
            bottom: auto !important;
            max-width: none !important;
            max-height: none !important;
            min-width: 0;
            min-height: 0;
            box-sizing: content-box;
            padding: 0 !important;
            margin: 0 !important;
            border: 0 !important;
            pointer-events: none;
            user-select: none;
        }

        #photoLightbox #portraitHUD {
            position: absolute;
            z-index: 4;
            left: 50%;
            bottom: -32px;
            transform: translate(-50%,50%);
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 3px;
            width: max-content;
            max-width: calc(100% + 112px);
            white-space: nowrap;
            color: #ddd;
            background: #333;
            border-radius: 5px;
            padding: 2px 4px;
            font: 13px/1.4 system-ui, sans-serif;
            font-variant-numeric: tabular-nums;
        }

        #photoLightbox #portraitHUD button {
            color: #eee;
            font-size: 15px;
            line-height: 1;
            padding: 5px 7px;
            min-width: 24px;
            background: none;
            border: none;
        }

        #photoLightbox #portraitStatus {
            color: #ddd;
            font: inherit;
            font-variant-numeric: tabular-nums;
        }

        #photoLightbox #portraitBack,
        #photoLightbox #portraitOriginal {
            position: absolute;
            top: 0;
            z-index: 5;
            font-size: 22px;
            line-height: 1;
            color: white;
            background: rgba(0,0,0,0.35);
            border-radius: 4px;
        }
        #photoLightbox #portraitBack { left: 44px; }
        #photoLightbox #portraitOriginal { right: 44px; }
        #photoLightbox #lightboxStage:fullscreen #portraitViewport {
            width: min(100%, 91vh);
        }
        #photoLightbox #lightboxStage:-webkit-full-screen #portraitViewport {
            width: min(100%, 91vh);
        }
        #photoLightbox.lightbox-expanded #portraitViewport {
            width: min(100%, 91vh);
        }
        @media (max-width: 600px), (max-height: 520px) {
            #photoLightbox #portraitHUD { white-space: normal; }
            #photoLightbox #portraitStatus { text-align: center; }

        }
        #photoLightbox #portraitViewport { --status-size: 13px; }
        #photoLightbox #portraitHUD { font-size: var(--status-size); }
        @media (max-width: 480px) {
            #photoLightbox #portraitViewport { --status-size: 11px; }
            #photoLightbox #portraitHUD { gap: 1px; }
            #photoLightbox #portraitHUD button { font-size: 13px; padding: 5px; }
        }
        #photoLightbox #portraitDate {
            position: absolute;
            top: -32px;
            left: 50%;
            transform: translate(-50%, -50%);
            display: grid;
            grid-template-columns: 2.45em 4ch;
            gap: .32em;
            font: 600 calc(2 * var(--status-size))/1 system-ui, sans-serif;
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
            color: #161616;
            pointer-events: none;
        }
        #photoLightbox #portraitMonth { text-align: right; }
        #photoLightbox #portraitYear { text-align: left; }
        #photoLightbox.portrait-mode #lightboxStage {
            grid-template-columns: 0 minmax(0, 1fr) 0;
            gap: 0;
        }
        #photoLightbox.portrait-mode #prevPhoto,
        #photoLightbox.portrait-mode #nextPhoto { display: none !important; }
        #photoLightbox #portraitViewport .portrait-direction {
            position: absolute;
            top: 50%;
            transform: translateY(-50%);
            width: 48px;
            height: 48px;
            padding: 0;
            border: none;
            font: 500 22px/1 system-ui, sans-serif;
            letter-spacing: normal;
            opacity: .55;
        }
        #photoLightbox #portraitViewport .portrait-direction[aria-pressed="true"] {
            opacity: 1;
            font-weight: 800;
        }
        #photoLightbox #portraitReverse { left: -56px; }
        #photoLightbox #portraitForward { right: -56px; }
        @media (max-width: 350px) {
            #photoLightbox.portrait-mode #lightboxStage > button {
                width: 34px;
                padding: 4px;
                font-size: 20px;
            }
            #photoLightbox.portrait-mode #portraitBack { left: 34px; }
            #photoLightbox.portrait-mode #portraitOriginal { right: 34px; }
        }
        /* The dialog, its backdrop and fullscreen stage are separate surfaces. */
        #photoLightbox.portrait-mode,
        #photoLightbox.portrait-mode::backdrop,
        #photoLightbox.portrait-mode #lightboxStage,
        #photoLightbox.portrait-mode #portraitViewport,
        #photoLightbox.portrait-mode #portraitViewport .portrait-layer,
        #photoLightbox.portrait-mode #portraitHUD {
            background: #fff !important;
            color: #161616;
            box-shadow: none;
        }
        #photoLightbox.portrait-mode #lightboxStage button,
        #photoLightbox.portrait-mode #portraitStatus {
            color: #161616 !important;
            background: transparent !important;
            text-shadow: none;
        }
        #photoLightbox.portrait-mode #lightboxStage button:hover {
            background: #eee !important;
            border-radius: 5px;
        }
        #photoLightbox.portrait-mode #lightboxStage button:focus-visible {
            outline: 2px solid #222;
            outline-offset: -2px;
        }
    `;
    document.head.appendChild(style);
    document.body.appendChild(lightbox);

    const image = lightbox.querySelector('#lightboxImage');
    const stage = lightbox.querySelector('#lightboxStage');
    const fullscreenButton = lightbox.querySelector('#toggleFullscreen');

    const portraitViewport = lightbox.querySelector('#portraitViewport');
    const monthNames = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ');
    const portraitMonth = lightbox.querySelector('#portraitMonth');
    const portraitYear = lightbox.querySelector('#portraitYear');
    const reverseButton = lightbox.querySelector('#portraitReverse');
    const forwardButton = lightbox.querySelector('#portraitForward');
    const portraitStatus = lightbox.querySelector('#portraitStatus');
    const portraitPause = lightbox.querySelector('#portraitPause');
    const portraitBack = lightbox.querySelector('#portraitBack');
    const portraitOriginal = lightbox.querySelector('#portraitOriginal');
    const layers = Array.from(portraitViewport.querySelectorAll('.portrait-layer')).map(el => ({
        el, crop: el.querySelector('.portrait-crop'), image: el.querySelector('.portrait-source'), frame: null
    }));

    // Year pages mix several people with ordinary gallery photos.
    const pageURL = new URL(window.location.href);
    const personMatch = pageURL.pathname.match(/\/(alma|nell|brook|fred)(?:\/index\.(?:html?|md))?\/?$/i);
    const person = personMatch ? personMatch[1].toLowerCase() : null;
    const yearMatch = pageURL.pathname.match(/\/(20\d{2})(?:\/index\.(?:html?|md))?\/?$/i);
    const pageYear = yearMatch ? Number(yearMatch[1]) : null;
    let siteRoot = null;
    if (person || pageYear) {
        const directory = new URL(pageURL.href);
        directory.pathname = directory.pathname.replace(/index\.(?:html?|md)\/?$/i, '');
        if (!directory.pathname.endsWith('/')) directory.pathname += '/';
        directory.search = '';
        directory.hash = '';
        siteRoot = new URL('../', directory);
    }

    function urlKey(url) {
        const u = new URL(url, document.baseURI);
        return u.origin + u.pathname;
    }

    // Match only a local yearly portrait basename with the correct year suffix.
    // A landscape resolution alone does not identify a portrait sheet.
    function yearGridOwner(url, year) {
        const name = url.pathname.split('/').pop();
        const match = name.match(/^(alma|nell|brook|iko|fred)(\d{2})-3600x2400\.jpg$/i);
        if (!match || match[2] !== String(year).slice(-2) ||
            urlKey(url.href) !== urlKey(new URL(year + '/' + name, siteRoot).href)) return null;
        const owner = match[1].toLowerCase();
        return owner === 'iko' ? 'brook' : owner;
    }

    const gridLinks = siteRoot ? photos.map((link, photoIndex) => {
        const url = new URL(link.href, document.baseURI);
        const match = url.pathname.match(/\/(20\d{2})\/[^/]+-3600x2400\.jpg$/i);
        if (!match) return null;
        const owner = person || yearGridOwner(url, pageYear);
        if (!owner) return null;
        const thumb = link.querySelector('img').src;
        return { owner, photoIndex, year: Number(match[1]), url: url.href, thumbnail: thumb, medium: mediumSizeURL(thumb) };
    }).filter(Boolean).sort((a,b) => a.year - b.year || a.photoIndex - b.photoIndex) : [];
    const gridByPhoto = new Map(gridLinks.map(grid => [grid.photoIndex, grid]));

    let calibrationPromise = null;
    let playback = null;
    const normalInterval = 2;
    const targetEyeX = 0.5;
    const targetEyeY = 0.42;
    const targetEyeDistance = 0.28;

    let current = 0;
    let thumbnailURL = '';
    let mediumURL = '';
    let originalURL = '';

    // Works with both ".900x600.jpg" and "-900x600.jpg" filenames,
    // as well as portrait images and URLs with query strings.
    function mediumSizeURL(url) {
        return url.replace(
            /(900x600|600x900)(?=\.jpe?g(?:[?#]|$))/i,
            size => size.toLowerCase() === '900x600' ? '1200x800' : '800x1200'
        );
    }

    function updateImageHint() {
        image.title = gridByPhoto.has(current)
            ? 'click a portrait to play from that month'
            : 'click for high resolution image in new tab';
        image.style.cursor = 'pointer';
        image.setAttribute('aria-label', image.alt + '. ' + image.title);
        portraitOriginal.hidden = !gridByPhoto.has(current);
    }

    // Warm one original only after its medium image is on screen.
    // Ordinary galleries benefit from browser caching. Portrait playback
    // can also take ownership of the exact Image, even during download.
    let warmOriginal = null;

    function warmImage(url) {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        if (typeof img.decode === 'function') img.decode().catch(() => {});
        return img;
    }

    function releaseOriginal() {
        if (warmOriginal && !warmOriginal.complete) warmOriginal.removeAttribute('src');
        warmOriginal = null;
    }

    image.addEventListener('load', () => {
        if (!lightbox.open || playback || image.hidden || !image.complete ||
            !image.naturalWidth || image.src !== mediumURL || !originalURL ||
            originalURL === image.src || warmOriginal) return;
        warmOriginal = warmImage(originalURL);
    });

    // Keep the thumbnail fallback lightweight if the medium file fails.
    function loadMedium() {
        image.onerror = mediumURL === thumbnailURL ? null : () => {
            image.onerror = null;
            image.src = thumbnailURL;
        };
        image.src = mediumURL;
    }

    function showPhoto(index) {
        current = (index + photos.length) % photos.length;

        const link = photos[current];
        const thumbnail = link.querySelector('img');

        thumbnailURL = thumbnail.src;
        mediumURL = mediumSizeURL(thumbnailURL);
        if (warmOriginal && warmOriginal.src !== link.href) releaseOriginal();
        originalURL = link.href;

        image.alt = thumbnail.alt || `Photograph ${current + 1}`;
        image.hidden = false;
        portraitViewport.hidden = true;
        portraitBack.hidden = true;
        updateImageHint();
        loadMedium();
        if (gridByPhoto.has(current)) loadCalibration();
    }

    // Open the original in a separate tab, leaving the lightbox unchanged.
    function showFullPhoto() {
        window.open(originalURL, '_blank', 'noopener');
    }

    // Fetch only when a recognised portrait grid opens.
    function loadCalibration() {
        if (!siteRoot) return Promise.resolve(null);
        if (!calibrationPromise) {
            calibrationPromise = fetch(new URL('json/portrait-alignment.json', siteRoot).href, {cache:'no-cache'})
                .then(response => {
                    if (!response.ok) throw new Error('Alignment JSON not found');
                    return response.json();
                })
                .then(data => data && data.schemaVersion === 1 && data.pages ? data : null)
                .catch(() => null);
        }
        return calibrationPromise;
    }

    // A late or manually loaded JSON can add earlier years to a year-page
    // timeline. Keep the current month by source, not its old array index.
    function refreshTimeline(p, data) {
        const frames = buildTimeline(data);
        const key = f => urlKey(f.url) + '#' + f.month;
        const active = key(p.frames[p.index]);
        const index = frames.findIndex(f => key(f) === active);
        if (index < 0 || !frames[index].measured) return false;
        const measured = new Set(frames.filter(f => f.eyes).map(key));
        if (p.frames.some(f => f.eyes && !measured.has(key(f)))) return false;
        p.frames = frames;
        p.index = index;
        return true;
    }

    // Browsers may block fetch on file:// pages. Allow a local preview of
    // a replacement JSON without publishing it or writing to the site.
    function chooseCalibration(p) {
        if (!p.frames.length) return;
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        input.onchange = async () => {
            const file = input.files[0];
            if (!file || playback !== p) return;
            try {
                const data = JSON.parse(await file.text());
                if (playback !== p) return;
                if (!data || data.schemaVersion !== 1 || !data.pages) throw Error();
                if (!refreshTimeline(p, data)) throw Error();
                calibrationPromise = Promise.resolve(data);
                showPortrait(p.index);
            } catch (_) {
                if (playback === p) portraitStatus.textContent = 'Check alignment file · L to retry';
            }
        };
        input.click();
    }

    function fallbackCrop(width, height, month) {
        const column = (month - 1) % 4;
        const row = Math.floor((month - 1) / 4);
        const tileWidth = Math.min(width, height * 4 / 3) / 4;
        const tileHeight = height / 3;
        const x = Math.round((column + 0.015) * tileWidth);
        const y = Math.round((row + 0.015) * tileHeight);
        return {
            x, y,
            width: Math.max(1, Math.round((column + 0.985) * tileWidth) - x),
            height: Math.max(1, Math.round((row + 0.985) * tileHeight) - y)
        };
    }

    function validCrop(c, width, height) {
        return !!c && [c.x,c.y,c.width,c.height].every(Number.isFinite)
            && c.x >= 0 && c.y >= 0 && c.width > 0 && c.height > 0
            && c.x + c.width <= width && c.y + c.height <= height;
    }

    function validEyes(e, crop) {
        if (!e || !e.midpoint || !Number.isFinite(e.distance) || e.distance <= 0 ||
            !Number.isFinite(e.angleDegrees) || Math.abs(e.angleDegrees) > 45) return false;
        const m = e.midpoint;
        return Number.isFinite(m.x) && Number.isFinite(m.y) &&
            m.x >= 0 && m.x <= crop.width && m.y >= 0 && m.y <= crop.height;
    }

    // Other years are not linked from the annual gallery. Follow the
    // selected person's actual JSON paths, retaining the current page link.
    function annualTimelineLinks(selected, records) {
        const years = new Map([[selected.year, selected]]);
        for (const grid of records) {
            if (!grid || !Number.isInteger(grid.year) || years.has(grid.year) ||
                typeof grid.image !== 'string') continue;
            let source;
            try { source = new URL(grid.image, siteRoot); } catch (_) { continue; }
            if (yearGridOwner(source, grid.year) !== selected.owner) continue;
            const stem = source.pathname.split('/').pop().replace(/-3600x2400\.jpg$/i, '');
            const thumb = new URL('img/' + stem + '-900x600.jpg', source).href;
            years.set(grid.year, {owner:selected.owner, photoIndex:null, year:grid.year,
                url:source.href, thumbnail:thumb, medium:mediumSizeURL(thumb)});
        }
        return [...years.values()].sort((a,b) => a.year - b.year);
    }

    function buildTimeline(data) {
        const byImage = new Map();
        const selected = gridByPhoto.get(current);
        if (pageYear && !selected) return [];
        const owner = person || selected.owner;
        const records = data && Array.isArray(data.pages[owner]) ? data.pages[owner] : [];
        const links = pageYear ? annualTimelineLinks(selected, records) : gridLinks;
        for (const grid of records) {
            if (!grid || typeof grid.image !== 'string') continue;
            try { byImage.set(urlKey(new URL(grid.image, siteRoot).href), grid); } catch (_) {}
        }
        return links.flatMap(link => {
            const grid = byImage.get(urlKey(link.url));
            const width = grid && Number.isFinite(grid.width) && grid.width > 0 ? grid.width : 3600;
            const height = grid && Number.isFinite(grid.height) && grid.height > 0 ? grid.height : 2400;
            const frames = grid && Array.isArray(grid.frames) ? grid.frames : [];
            return Array.from({length:12}, (_, i) => {
                const month = i + 1;
                const record = frames.find(f => f && f.month === month);
                const haveCrop = record && validCrop(record.crop, width, height);
                const crop = haveCrop ? record.crop : fallbackCrop(width, height, month);
                const eyes = haveCrop && record.status === 'aligned' &&
                    validEyes(record.eyes, crop) ? record.eyes : null;
                return { ...link, month, width, height, crop, eyes, measured: !!haveCrop };
            });
        });
    }

    // Transform the cropped tile, not the full contact sheet. The inner
    // clipping box prevents adjacent months from ever showing through.
    // The detected eye midpoint and separation are identical in the
    // display coordinate system for every successfully aligned frame.
    function frameTransform(frame, w, h) {
        if (frame.eyes) {
            const e = frame.eyes;
            const scale = targetEyeDistance * w / e.distance;
            return `translate(${targetEyeX*w}px,${targetEyeY*h}px) rotate(${-e.angleDegrees}deg) scale(${scale}) translate(${-e.midpoint.x}px,${-e.midpoint.y}px)`;
        }
        const scale = Math.max(w / frame.crop.width, h / frame.crop.height);
        return `translate(${w/2}px,${h/2}px) scale(${scale}) translate(${-frame.crop.width/2}px,${-frame.crop.height/2}px)`;
    }

    function updatePortraitTransforms() {
        if (!playback || portraitViewport.hidden) return;
        const rect = layers[0].el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        for (const layer of layers) {
            if (layer.frame) layer.crop.style.transform = frameTransform(layer.frame, rect.width, rect.height);
        }
    }

    if (typeof ResizeObserver === 'function') {
        const observer = new ResizeObserver(updatePortraitTransforms);
        observer.observe(portraitViewport);
    }
    window.addEventListener('resize', updatePortraitTransforms);
    document.addEventListener('fullscreenchange', updatePortraitTransforms);
    document.addEventListener('webkitfullscreenchange', updatePortraitTransforms);

    function clearPortraitTimer(p) {
        if (p && p.timer !== null) {
            clearTimeout(p.timer);
            p.timer = null;
        }
    }

    function clearPortraitFade(p) {
        if (p && p.fadeTimer !== null) {
            clearTimeout(p.fadeTimer);
            p.fadeTimer = null;
        }
        if (p && p.activeLayer >= 0) {
            const active = layers[p.activeLayer];
            const inactive = layers[1 - p.activeLayer];
            active.el.style.transition = 'none';
            active.el.style.opacity = '1';
            inactive.el.style.transition = 'none';
            inactive.el.style.opacity = '0';
        }
    }

    function updatePortraitStatus(p, frame, loading = false) {
        if (playback !== p) return;
        // Keep the date paired with the visible crop while a new grid loads.
        const visible = p.displayed || frame;
        portraitMonth.textContent = visible ? monthNames[visible.month - 1] : '';
        portraitYear.textContent = visible ? String(visible.year) : '';
        reverseButton.setAttribute('aria-pressed', String(p.direction === -1));
        forwardButton.setAttribute('aria-pressed', String(p.direction === 1));
        const flags = [
            loading ? 'loading…' : '',
            p.paused ? 'paused' : '',
            frame && !frame.measured ? 'L to load JSON' : '',
            frame && !frame.eyes ? 'unaligned' : '',
            p.lowResolution ? 'preview' : ''
        ].filter(Boolean);
        const speed = (normalInterval / p.interval).toFixed(2) + '×';
        portraitStatus.textContent = [speed, p.interval.toFixed(2) + 's', ...flags].join(' · ');
        const alignment = visible && !visible.eyes
            ? 'No usable eye landmarks: original framing'
            : 'Eye-aligned portrait';
        const shown = p.activeLayer >= 0 ? layers[p.activeLayer].image : null;
        portraitStatus.title = shown && shown.naturalWidth && shown.naturalHeight
            ? alignment + ' · ' + shown.naturalWidth + ' × ' + shown.naturalHeight + ' grid'
            : alignment;
        portraitPause.textContent = p.paused ? (p.direction < 0 ? '◀' : '▶') : 'Ⅱ';
        portraitPause.setAttribute('aria-label', p.paused ? 'Resume playback' : 'Pause playback');
        portraitViewport.title = p.paused ? 'Click to resume' : 'Click to pause';
    }

    function adjacentGridIndex(p, frame) {
        const offset = p.direction < 0 ? -frame.month : 13 - frame.month;
        return (p.index + offset + p.frames.length) % p.frames.length;
    }

    function schedulePortrait(p) {
        clearPortraitTimer(p);
        if (playback !== p || p.paused || p.loading || !p.frames.length) return;
        p.timer = setTimeout(() => {
            if (playback === p) {
                const frame = p.frames[p.index];
                const unavailable = p.sourceGrid === frame.url && !p.sourceURL;
                showPortrait(unavailable ? adjacentGridIndex(p, frame) : p.index + p.direction);
            }
        }, Math.round(p.interval * 1000));
    }

    // A browser may leave decode() pending even after load. Use the
    // image events and a finite deadline, including on a stalled network.
    function loadPortraitSource(p, img, url, limit) {
        if (img.src !== url) img.src = url;
        if (img.complete) return Promise.resolve(img.naturalWidth > 0);
        return new Promise(resolve => {
            const done = ok => {
                clearTimeout(timer);
                img.removeEventListener('load', loaded);
                img.removeEventListener('error', failed);
                p.cancelLoad = null;
                resolve(ok && img.src === url && img.naturalWidth > 0);
            };
            const loaded = () => done(true);
            const failed = () => done(false);
            const timer = setTimeout(() => done(img.complete), limit);
            p.cancelLoad = failed;
            img.addEventListener('load', loaded);
            img.addEventListener('error', failed);
            if (img.complete) loaded();
        });
    }

    function takePrefetch(p, layer, frame) {
        if (!p.prefetch || p.prefetchURL !== frame.url) return;
        const ready = p.prefetch;
        p.prefetch = null;
        p.prefetchURL = '';
        if (ready.complete && !ready.naturalWidth) return;
        // Move the warmed image itself into the hidden layer, even if it
        // is still downloading. The outgoing portrait remains untouched.
        ready.className = 'portrait-source';
        ready.draggable = false;
        ready.alt = '';
        layer.image.replaceWith(ready);
        layer.image = ready;
    }

    function setFrameGeometry(layer, frame) {
        layer.frame = frame;
        Object.assign(layer.crop.style, {
            width: frame.crop.width + 'px',
            height: frame.crop.height + 'px'
        });
        const geometry = {
            left: -frame.crop.x + 'px',
            top: -frame.crop.y + 'px',
            width: frame.width + 'px',
            height: frame.height + 'px'
        };
        for (const [name,value] of Object.entries(geometry)) {
            layer.image.style.setProperty(name, value, 'important');
        }
        layer.image.alt = '';
        updatePortraitTransforms();
    }

    function prefetchNextYear(p, frame) {
        // All remaining months in this grid are already in memory.
        // Keep one upcoming grid warm, wrapping in either direction.
        if (p.frames.length <= 12) return;
        const next = p.frames[adjacentGridIndex(p, frame)];
        if (!next || next.url === frame.url || p.prefetchURL === next.url) return;
        p.prefetchURL = next.url;
        p.prefetch = warmImage(next.url);
    }

    async function showPortrait(index) {
        const p = playback;
        if (!p || !p.frames.length) return;
        clearPortraitTimer(p);
        clearPortraitFade(p);
        if (p.cancelLoad) p.cancelLoad();
        p.index = ((index % p.frames.length) + p.frames.length) % p.frames.length;
        const frame = p.frames[p.index];
        const request = ++p.request;
        p.loading = true;
        p.lowResolution = false;
        updatePortraitStatus(p, frame, true);

        const slot = p.activeLayer === 0 ? 1 : 0;
        const layer = layers[slot];
        layer.el.style.transition = 'none';
        layer.el.style.opacity = '0';
        takePrefetch(p, layer, frame);
        setFrameGeometry(layer, frame);

        let loaded = false;
        let usedURL = null;
        // When January falls back, use that same working source for the
        // remaining months instead of waiting for a dead URL every time.
        const preferred = p.sourceGrid === frame.url ? p.sourceURL : null;
        const urls = [...new Set([preferred, frame.url, frame.medium, frame.thumbnail].filter(Boolean))];
        for (const url of urls) {
            if (playback !== p || request !== p.request) return;
            loaded = await loadPortraitSource(p, layer.image, url, url === frame.url ? 2500 : 1500);
            if (loaded) { usedURL = url; break; }
        }
        if (playback !== p || request !== p.request) return;

        p.loading = false;
        p.sourceGrid = frame.url;
        p.sourceURL = usedURL;
        p.lowResolution = usedURL !== null && usedURL !== frame.url;
        if (!loaded) {
            // Keep the previous frame when a whole year's files are unavailable.
            portraitStatus.textContent = `${String(frame.month).padStart(2,'0')}/${frame.year} · image unavailable`;
            schedulePortrait(p);
            return;
        }

        updatePortraitTransforms();
        // Force the zero-opacity state before beginning the crossfade.
        void layer.el.offsetWidth;
        const fade = Math.min(300, Math.round(p.interval * 1000 * 0.35));
        const previous = p.activeLayer >= 0 ? layers[p.activeLayer] : null;
        // True crossfade: keep the previous portrait opaque below the
        // incoming one, to avoid a dark flash between photographs.
        if (previous) {
            previous.el.style.zIndex = '1';
            previous.el.style.opacity = '1';
        }
        layer.el.style.zIndex = '2';
        layer.el.style.transition = `opacity ${fade}ms ease-in-out`;
        layer.el.style.opacity = '1';
        if (previous) {
            p.fadeTimer = setTimeout(() => {
                if (playback !== p || request !== p.request) return;
                previous.el.style.opacity = '0';
                p.fadeTimer = null;
            }, fade + 10);
        }
        p.activeLayer = slot;
        p.displayed = frame;
        originalURL = frame.url;
        updatePortraitStatus(p, frame);
        prefetchNextYear(p, frame);
        schedulePortrait(p);
    }

    // Use the displayed grid's proportions, then test against the original
    // sheet's crop coordinates. The label strip is outside the portrait area.
    function startingFrame(frames, photoIndex, point) {
        let closest = -1;
        let best = Infinity;
        for (let i = 0; i < frames.length; i++) {
            const frame = frames[i];
            if (frame.photoIndex !== photoIndex) continue;
            if (!point) return i; // Keyboard activation has no selected tile.
            const x = point.x * frame.width;
            const y = point.y * frame.height;
            const c = frame.crop;
            const dx = Math.max(c.x - x, 0, x - c.x - c.width);
            const dy = Math.max(c.y - y, 0, y - c.y - c.height);
            // Allow for the calibration inset. Split gutters at the midpoint.
            if (dx > c.width * 0.02 || dy > c.height * 0.02) continue;
            const distance = dx * dx + dy * dy;
            if (distance < best) {
                closest = i;
                best = distance;
            }
        }
        return closest;
    }

    async function startPortraitPlayback(point) {
        if (playback || !gridByPhoto.has(current)) return;
        const p = {
            selectedPhoto: current, direction: 1, frames: [], index: 0, interval: normalInterval,
            paused: false, loading: true, lowResolution: false, timer: null, fadeTimer: null,
            sourceGrid: null, sourceURL: null, cancelLoad: null,
            request: 0, activeLayer: -1, displayed: null, prefetch: null, prefetchURL: ''
        };
        if (warmOriginal && warmOriginal.src === gridByPhoto.get(current).url) {
            p.prefetch = warmOriginal;
            p.prefetchURL = warmOriginal.src;
            warmOriginal = null;
        }
        playback = p;
        lightbox.classList.add('portrait-mode');
        for (const layer of layers) {
            layer.el.style.opacity = '0';
            layer.el.style.transition = 'none';
            layer.frame = null;
        }
        image.hidden = true;
        portraitViewport.hidden = false;
        portraitBack.hidden = false;
        portraitOriginal.hidden = false;
        portraitViewport.focus({preventScroll:true});
        updatePortraitStatus(p, null, true);

        // A stalled JSON request must not hold the first January forever.
        const pending = loadCalibration();
        let deadline;
        const data = await Promise.race([pending, new Promise(resolve => {
            deadline = setTimeout(() => resolve(null), 5000);
        })]);
        clearTimeout(deadline);
        if (playback !== p || !lightbox.open) return;
        p.frames = buildTimeline(data);
        if (!data) pending.then(late => {
            if (!late || playback !== p || calibrationPromise !== pending) return;
            if (refreshTimeline(p, late)) showPortrait(p.index);
        });
        const first = startingFrame(p.frames, p.selectedPhoto, point);
        if (first < 0) {
            stopPortraitPlayback(true);
            return;
        }
        p.index = first;
        showPortrait(p.index);
    }

    function stopPortraitPlayback(returnToGrid) {
        const p = playback;
        if (!p) return;
        clearPortraitTimer(p);
        clearPortraitFade(p);
        if (p.cancelLoad) p.cancelLoad();
        playback = null;
        lightbox.classList.remove('portrait-mode');
        p.request++;
        p.prefetch = null;
        for (const layer of layers) {
            layer.frame = null;
            layer.el.style.opacity = '0';
            layer.el.style.transition = 'none';
            layer.image.removeAttribute('src');
        }
        portraitViewport.hidden = true;
        portraitBack.hidden = true;
        const selected = !pageYear && p.displayed ? p.displayed.photoIndex : p.selectedPhoto;
        if (returnToGrid && lightbox.open) {
            showPhoto(selected);
            image.focus({preventScroll:true});
        } else {
            image.hidden = false;
        }
    }

    function togglePortraitPause() {
        const p = playback;
        if (!p) return;
        p.paused = !p.paused;
        if (p.paused) clearPortraitTimer(p);
        updatePortraitStatus(p, p.displayed || p.frames[p.index], p.loading);
        if (!p.paused) schedulePortrait(p);
    }

    function changePortraitSpeed(direction) {
        const p = playback;
        if (!p) return;
        p.interval = Math.max(0.25, Math.round((p.interval - direction * 0.25) * 4) / 4);
        updatePortraitStatus(p, p.displayed || p.frames[p.index], p.loading);
        schedulePortrait(p);
    }

    function handleGridClick(event) {
        if (!gridByPhoto.has(current)) return showFullPhoto();
        if (!event || !Number.isFinite(event.clientX) || !Number.isFinite(event.clientY) ||
            (event.detail === 0 && event.clientX === 0 && event.clientY === 0)) {
            return startPortraitPlayback();
        }
        // Capture coordinates before the yearly grid is hidden or resized.
        const rect = image.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const point = {
            x: (event.clientX - rect.left) / rect.width,
            y: (event.clientY - rect.top) / rect.height
        };
        if (point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) return;
        startPortraitPlayback(point);
    }

    // One step immediately, then continue in the selected direction.
    // Paused playback stays paused so the buttons also work for touch stepping.
    function setDirection(direction) {
        const p = playback;
        if (!p || !p.frames.length) return;
        p.direction = direction;
        showPortrait(p.index + direction);
    }
    reverseButton.addEventListener('click', () => setDirection(-1));
    forwardButton.addEventListener('click', () => setDirection(1));
    portraitBack.addEventListener('click', () => stopPortraitPlayback(true));
    portraitOriginal.addEventListener('click', showFullPhoto);
    portraitPause.addEventListener('click', togglePortraitPause);
    lightbox.querySelector('#portraitFaster').addEventListener('click', () => changePortraitSpeed(1));
    lightbox.querySelector('#portraitSlower').addEventListener('click', () => changePortraitSpeed(-1));
    portraitViewport.addEventListener('click', event => {
        if (!event.target.closest('#portraitHUD, .portrait-direction')) togglePortraitPause();
    });

    function nativeFullscreen() {
        return (document.fullscreenElement || document.webkitFullscreenElement) === stage;
    }

    function isFullscreen() {
        return nativeFullscreen() || lightbox.classList.contains('lightbox-expanded');
    }

    function updateFullscreenButton() {
        const active = isFullscreen();
        fullscreenButton.textContent = active ? '⤡' : '⛶';
        const label = active ? 'Exit fullscreen' : 'Enter fullscreen';
        fullscreenButton.title = label + ' (F)';
        fullscreenButton.setAttribute('aria-label', label);
        fullscreenButton.setAttribute('aria-pressed', String(active));
    }

    async function leaveFullscreen() {
        lightbox.classList.remove('lightbox-expanded');
        if (nativeFullscreen()) {
            const exit = document.exitFullscreen || document.webkitExitFullscreen;
            if (exit) {
                try { await exit.call(document); } catch (_) {}
            }
        }
        updateFullscreenButton();
    }

    async function toggleFullscreen() {
        if (!lightbox.open) return;
        if (isFullscreen()) {
            await leaveFullscreen();
            return;
        }

        // Dialog elements cannot themselves request fullscreen. Use the
        // internal stage so the photo and every control remain available.
        const request = stage.requestFullscreen || stage.webkitRequestFullscreen;
        if (request) {
            try {
                await request.call(stage);
                updateFullscreenButton();
                return;
            } catch (_) {
                // Fall through to viewport expansion if browser policy blocks it.
            }
        }

        if (lightbox.open) {
            lightbox.classList.add('lightbox-expanded');
            updateFullscreenButton();
        }
    }

    fullscreenButton.addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', updateFullscreenButton);
    document.addEventListener('webkitfullscreenchange', updateFullscreenButton);
    updateFullscreenButton();

    photos.forEach((photo, index) => {
        photo.addEventListener('click', event => {
            // Preserve normal browser behaviour for modified clicks.
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            if (event.button !== undefined && event.button !== 0) return;

            event.preventDefault();
            showPhoto(index);
            if (!lightbox.open) lightbox.showModal();
        });
    });

    image.addEventListener('click', handleGridClick);

    image.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            event.stopPropagation();
            handleGridClick();
        }
    });

    lightbox.querySelector('#prevPhoto').onclick =
        () => playback ? showPortrait(playback.index - 1) : showPhoto(current - 1);

    lightbox.querySelector('#nextPhoto').onclick =
        () => playback ? showPortrait(playback.index + 1) : showPhoto(current + 1);

    lightbox.querySelector('#closeLightbox').onclick = async () => {
        if (playback) stopPortraitPlayback(false);
        if (isFullscreen()) await leaveFullscreen();
        if (lightbox.open) lightbox.close();
    };

    lightbox.addEventListener('keydown', event => {
        if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === 'ArrowLeft') {
            event.preventDefault();
            if (playback) showPortrait(playback.index - 1);
            else showPhoto(current - 1);
        } else if (event.key === 'ArrowRight') {
            event.preventDefault();
            if (playback) showPortrait(playback.index + 1);
            else showPhoto(current + 1);
        } else if (playback && event.key === 'ArrowUp') {
            event.preventDefault();
            changePortraitSpeed(1);
        } else if (playback && event.key === 'ArrowDown') {
            event.preventDefault();
            changePortraitSpeed(-1);
        } else if (playback && event.key === ' ') {
            event.preventDefault();
            togglePortraitPause();
        } else if (playback && event.key.toLowerCase() === 'l') {
            event.preventDefault();
            if (!event.repeat) chooseCalibration(playback);
        } else if (playback && event.key.toLowerCase() === 'g') {
            event.preventDefault();
            portraitViewport.classList.toggle('guides');
        } else if (event.key.toLowerCase() === 'f') {
            event.preventDefault();
            toggleFullscreen();
        }
        // Escape normally exits native fullscreen first. The dialog
        // cancel event then returns portrait mode to its yearly grid.
    });

    lightbox.addEventListener('cancel', event => {
        if (isFullscreen()) {
            event.preventDefault();
            leaveFullscreen();
        } else if (playback) {
            event.preventDefault();
            stopPortraitPlayback(true);
        }
    });

    lightbox.addEventListener('close', () => {
        if (lightbox.open) return;
        if (playback) stopPortraitPlayback(false);
        if (isFullscreen()) leaveFullscreen();
        image.onerror = null;
        releaseOriginal();
        image.removeAttribute('src');
    });
})();
