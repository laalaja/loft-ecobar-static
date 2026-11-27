(() => {
  const viewer = document.querySelector('.menuViewer');
  if (!viewer || typeof viewer.showModal !== 'function') return;

  const image = viewer.querySelector('.menuViewerImage');
  const canvas = viewer.querySelector('.menuViewerCanvas');
  const zoom = viewer.querySelector('.menuViewerZoom');
  let scrollY = 0;
  let previousBodyStyle;
  let previousOverflow;
  let opener;
  const historyKey = 'loftMenuViewer';

  document.querySelectorAll('.menuCardList a, .syrupImage').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      image.src = link.href;
      image.alt = link.querySelector('img').alt;
      viewer.classList.remove('isZoomed');
      zoom.textContent = 'Увеличить +';
      zoom.setAttribute('aria-pressed', 'false');
      scrollY = window.scrollY;
      previousBodyStyle = document.body.getAttribute('style');
      previousOverflow = document.documentElement.style.overflow;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.documentElement.style.overflow = 'hidden';
      history.pushState({ ...history.state, [historyKey]: true }, '');
      viewer.showModal();
      canvas.scrollTo(0, 0);
      viewer.querySelector('.menuViewerClose').focus();
    });
  });

  zoom.addEventListener('click', () => {
    const enlarged = viewer.classList.toggle('isZoomed');
    zoom.textContent = enlarged ? 'Уменьшить −' : 'Увеличить +';
    zoom.setAttribute('aria-pressed', String(enlarged));
  });

  viewer.querySelector('.menuViewerClose').addEventListener('click', () => viewer.close());
  window.addEventListener('popstate', () => {
    if (viewer.open) viewer.close();
  });
  viewer.addEventListener('close', () => {
    if (previousBodyStyle === null) document.body.removeAttribute('style');
    else document.body.setAttribute('style', previousBodyStyle);
    document.documentElement.style.overflow = previousOverflow;
    window.scrollTo({ top: scrollY, behavior: 'instant' });
    opener?.focus({ preventScroll: true });
    if (history.state?.[historyKey]) history.back();
  });
})();
