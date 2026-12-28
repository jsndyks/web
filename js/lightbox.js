(() => {
    const photos = Array.from(
        document.querySelectorAll('.imgLink a, .smallPic a')
    ).filter(a => a.querySelector('img'));

    if (!photos.length) return;

    const lightbox = document.createElement('dialog');

    lightbox.id = 'photoLightbox';
    lightbox.setAttribute('aria-label', 'Photo viewer');

    lightbox.innerHTML = `
        <button id="prevPhoto" aria-label="Previous photo">❮</button>
        <img id="lightboxImage" alt=""/>
        <button id="nextPhoto" aria-label="Next photo">❯</button>
        <button class="close" id="closeLightbox" aria-label="Close">×</button>
    `;

    document.body.appendChild(lightbox);

    const image = lightbox.querySelector('#lightboxImage');
    let current = 0;

    function showPhoto(index) {
        current = (index + photos.length) % photos.length;
        image.src = photos[current].href;
        image.alt = photos[current].querySelector('img').alt
            || `Photograph ${current + 1}`;
    }

    photos.forEach((photo, index) => {
        photo.addEventListener('click', event => {
            event.preventDefault();
            showPhoto(index);
            lightbox.showModal();
        });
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
        }

        if (event.key === 'ArrowRight') {
            event.preventDefault();
            showPhoto(current + 1);
        }
    });
})();