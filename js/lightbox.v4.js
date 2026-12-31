/* Lightbox v4 — fullscreen viewing, medium images, high-resolution originals in a new tab. */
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
            <button type="button" id="nextPhoto" aria-label="Next photo">❯</button>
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
    `;
    document.head.appendChild(style);
    document.body.appendChild(lightbox);

    const image = lightbox.querySelector('#lightboxImage');
    const stage = lightbox.querySelector('#lightboxStage');
    const fullscreenButton = lightbox.querySelector('#toggleFullscreen');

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
        image.title = 'click for high resolution image in new tab';
        image.style.cursor = 'pointer';
        image.setAttribute('aria-label', image.alt + '. ' + image.title);
    }

    // If a medium image is missing, use the existing thumbnail.
    // Never request the original automatically.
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
        originalURL = link.href;

        image.alt = thumbnail.alt || `Photograph ${current + 1}`;
        updateImageHint();
        loadMedium();
    }

    // Open the original in a separate tab, leaving the lightbox unchanged.
    function showFullPhoto() {
        window.open(originalURL, '_blank', 'noopener');
    }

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

    image.addEventListener('click', showFullPhoto);

    image.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            showFullPhoto();
        }
    });

    lightbox.querySelector('#prevPhoto').onclick =
        () => showPhoto(current - 1);

    lightbox.querySelector('#nextPhoto').onclick =
        () => showPhoto(current + 1);

    lightbox.querySelector('#closeLightbox').onclick = async () => {
        if (isFullscreen()) await leaveFullscreen();
        if (lightbox.open) lightbox.close();
    };

    lightbox.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft') {
            event.preventDefault();
            showPhoto(current - 1);
        } else if (event.key === 'ArrowRight') {
            event.preventDefault();
            showPhoto(current + 1);
        } else if (event.key.toLowerCase() === 'f' &&
                   !event.ctrlKey && !event.metaKey && !event.altKey) {
            event.preventDefault();
            toggleFullscreen();
        }
        // Escape normally exits browser fullscreen first, then closes the dialog.
    });

    lightbox.addEventListener('cancel', event => {
        if (isFullscreen()) {
            event.preventDefault();
            leaveFullscreen();
        }
    });

    lightbox.addEventListener('close', () => {
        if (lightbox.open) return;
        if (isFullscreen()) leaveFullscreen();
        image.onerror = null;
        image.removeAttribute('src');
    });
})();
