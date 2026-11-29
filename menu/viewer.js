(() => {
  const viewer = document.querySelector('.menuViewer');
  if (!viewer || typeof viewer.showModal !== 'function') return;

  const canvas = viewer.querySelector('.menuViewerCanvas');
  const close = viewer.querySelector('.menuViewerClose');
  const cards = [...document.querySelectorAll('.menuCardList a')];
  const downloadLinks = viewer.querySelectorAll('[data-viewer-download]');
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
      viewer.classList.toggle('openedByPointer', event.detail > 0);
      const isMenu = cards.includes(link);
      const sheets = (isMenu ? cards : [link]).map((card) => {
        const sheet = document.createElement('div');
        sheet.className = 'menuViewerSheet';
        const image = card.querySelector('img').cloneNode();
        image.className = 'menuViewerImage';
        image.loading = card === link ? 'eager' : 'lazy';
        sheet.append(image);
        return sheet;
      });
      canvas.replaceChildren(...sheets);
      downloadLinks.forEach((download) => {
        download.hidden = download.dataset.viewerDownload !== (isMenu ? 'menu' : 'syrups');
      });
      viewer.querySelectorAll('.menuViewerStatus').forEach((status) => { status.hidden = true; });
      scrollY = window.scrollY;
      previousBodyStyle = document.body.getAttribute('style');
      previousOverflow = document.documentElement.style.overflow;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.documentElement.style.overflow = 'hidden';
      history.pushState({ ...history.state, [historyKey]: true }, '');
      viewer.showModal();
      close.focus({ preventScroll: true });
      const selected = sheets[isMenu ? cards.indexOf(link) : 0];
      canvas.scrollTop = selected.offsetTop;
    });
  });

  viewer.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') viewer.classList.remove('openedByPointer');
  });

  close.addEventListener('click', () => viewer.close());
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
