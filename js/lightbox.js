/* Lightbox v2 — thumbnail, medium and full-resolution viewing. */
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
        <button type="button" id="prevPhoto" aria-label="Previous photo">❮</button>
        <img id="lightboxImage" alt="" tabindex="0" role="button"/>
        <button type="button" id="nextPhoto" aria-label="Next photo">❯</button>
        <button type="button" class="close" id="closeLightbox" aria-label="Close">×</button>
    `;

    document.body.appendChild(lightbox);

    const image = lightbox.querySelector('#lightboxImage');

    let current = 0;
    let thumbnailURL = '';
    let mediumURL = '';
    let originalURL = '';
    let showingFull = false;

    // Works with both ".900x600.jpg" and "-900x600.jpg" filenames,
    // as well as portrait images and URLs with query strings.
    function mediumSizeURL(url) {
        return url.replace(
            /(900x600|600x900)(?=\.jpe?g(?:[?#]|$))/i,
            size => size.toLowerCase() === '900x600' ? '1200x800' : '800x1200'
        );
    }

    function updateImageHint() {
        image.title = showingFull
            ? 'Full-resolution photograph'
            : 'Click for full resolution';
        image.style.cursor = showingFull ? 'default' : 'zoom-in';
        image.setAttribute('aria-label', image.alt + '. ' + image.title);
        image.setAttribute('aria-disabled', String(showingFull));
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
        showingFull = false;
        updateImageHint();
        loadMedium();
    }

    // An explicit click on the lightbox image requests the original.
    function showFullPhoto() {
        if (showingFull) return;

        showingFull = true;
        updateImageHint();

        // If the original fails to load, return to the medium/thumbnail.
        image.onerror = () => {
            showingFull = false;
            updateImageHint();
            loadMedium();
        };

        image.src = originalURL;
    }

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

    lightbox.querySelector('#closeLightbox').onclick =
        () => lightbox.close();

    lightbox.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft') {
            event.preventDefault();
            showPhoto(current - 1);
        } else if (event.key === 'ArrowRight') {
            event.preventDefault();
            showPhoto(current + 1);
        }
        // Escape is handled by the native dialog.
    });

    lightbox.addEventListener('close', () => {
        if (lightbox.open) return;
        image.onerror = null;
        image.removeAttribute('src');
    });
})();
