(() => {
  const viewer = document.querySelector('.menuViewer');
  if (!viewer || typeof viewer.showModal !== 'function') return;

  const image = viewer.querySelector('.menuViewerImage');
  const incoming = viewer.querySelector('.menuViewerIncoming');
  const canvas = viewer.querySelector('.menuViewerCanvas');
  const close = viewer.querySelector('.menuViewerClose');
  const viewport = window.visualViewport;
  const isZoomed = () => (viewport?.scale ?? 1) > 1.01;
  const syncZoom = () => viewer.classList.toggle('isZoomed', isZoomed());
  viewport?.addEventListener('resize', syncZoom);
  const list = document.querySelector('.menuCardList');
  const cards = [...list.querySelectorAll('a')];
  const listPager = document.querySelector('.menuCardPager');
  const viewerPager = viewer.querySelector('.menuViewerPager');
  let currentCard = -1;
  let touchStart;
  let swipeAnimations = [];
  let scrollY = 0;
  let previousBodyStyle;
  let previousOverflow;
  let opener;
  const historyKey = 'loftMenuViewer';

  const setPager = (pager, first, last) => {
    const status = pager.querySelector('[role="status"]');
    const pages = first === last ? String(first + 1) : `${first + 1}–${last + 1}`;
    const label = `${pages} / ${cards.length}`;
    if (status.textContent !== label) status.textContent = label;
    pager.querySelector('[data-step="-1"]').setAttribute('aria-disabled', String(first === 0));
    pager.querySelector('[data-step="1"]').setAttribute('aria-disabled', String(last === cards.length - 1));
  };

  const listPosition = () => {
    const step = cards[1].parentElement.offsetLeft - cards[0].parentElement.offsetLeft;
    const perView = Math.max(1, Math.round(list.clientWidth / step));
    const first = Math.max(0, Math.min(cards.length - perView, Math.round(list.scrollLeft / step)));
    return { first, perView, step };
  };

  const syncListPager = () => {
    const { first, perView } = listPosition();
    setPager(listPager, first, first + perView - 1);
  };

  listPager.hidden = false;
  syncListPager();
  list.addEventListener('scroll', syncListPager, { passive: true });
  window.addEventListener('resize', syncListPager);
  listPager.querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') === 'true') return;
      const { first, perView, step } = listPosition();
      list.scrollLeft = (first + Number(button.dataset.step) * perView) * step;
    });
  });

  const showCard = (link) => {
    resetSwipe();
    image.src = link.href;
    image.alt = link.querySelector('img').alt;
    canvas.scrollTo(0, 0);
    if (currentCard >= 0) {
      setPager(viewerPager, currentCard, currentCard);
      for (const neighbor of [cards[currentCard - 1], cards[currentCard + 1]]) {
        if (neighbor) new Image().src = neighbor.href;
      }
    }
  };

  const turnPage = (step) => {
    const next = currentCard + step;
    if (currentCard < 0 || next < 0 || next >= cards.length) return;
    currentCard = next;
    showCard(cards[currentCard]);
  };

  document.querySelectorAll('.menuCardList a, .syrupImage').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      viewer.classList.toggle('openedByPointer', event.detail > 0);
      currentCard = cards.indexOf(link);
      viewerPager.hidden = currentCard < 0;
      viewer.classList.toggle('isPaging', currentCard >= 0);
      showCard(link);
      scrollY = window.scrollY;
      previousBodyStyle = document.body.getAttribute('style');
      previousOverflow = document.documentElement.style.overflow;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.documentElement.style.overflow = 'hidden';
      history.pushState({ ...history.state, [historyKey]: true }, '');
      viewer.showModal();
      syncZoom();
      canvas.scrollTo(0, 0);
      close.focus();
    });
  });

  viewerPager.querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', () => turnPage(Number(button.dataset.step)));
  });

  viewer.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') viewer.classList.remove('openedByPointer');
    if (currentCard < 0 || isZoomed() || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    turnPage(event.key === 'ArrowRight' ? 1 : -1);
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (swipeAnimations.length) return;
    resetSwipe();
    if (!event.isPrimary || event.pointerType !== 'touch' || currentCard < 0 || isZoomed()) return;
    touchStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function resetSwipe() {
    swipeAnimations.forEach(animation => animation.cancel());
    swipeAnimations = [];
    touchStart = undefined;
    image.style.transform = '';
    incoming.hidden = true;
  }

  const translate = (x) => `translateX(${x}px)`;

  const moveCards = (dx) => {
    const step = dx < 0 ? 1 : -1;
    const neighbor = cards[currentCard + step];
    const width = canvas.clientWidth;
    const offset = neighbor ? Math.max(-width, Math.min(width, dx)) : dx * 0.2;
    image.style.transform = translate(offset);
    incoming.hidden = !neighbor;
    if (neighbor) {
      if (incoming.src !== neighbor.href) incoming.src = neighbor.href;
      incoming.style.top = `${canvas.scrollTop}px`;
      incoming.style.transform = translate(offset + step * width);
    }
    return { step, offset, width };
  };

  canvas.addEventListener('pointermove', (event) => {
    if (reduceMotion.matches || touchStart?.id !== event.pointerId) return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    if (!touchStart.dragging && (Math.abs(dx) < 10 || Math.abs(dx) <= Math.abs(dy) * 1.4)) return;
    touchStart.dragging = true;
    moveCards(dx);
  });

  canvas.addEventListener('pointerup', (event) => {
    if (!touchStart || touchStart.id !== event.pointerId) return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    const step = dx < 0 ? 1 : -1;
    const next = currentCard + step;
    const slide = Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.4 && next >= 0 && next < cards.length;
    const dragged = touchStart.dragging;
    touchStart = undefined;
    if (reduceMotion.matches || (!slide && !dragged)) {
      if (slide) turnPage(step);
      return;
    }
    const { offset, width } = moveCards(dx);
    const end = slide ? -step * width : 0;
    const animate = (item, from, to) => item.animate(
      [{ transform: translate(from) }, { transform: translate(to) }],
      { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' },
    );
    const outgoing = animate(image, offset, end);
    swipeAnimations = [outgoing];
    if (!incoming.hidden) swipeAnimations.push(animate(incoming, offset + step * width, end + step * width));
    outgoing.finished.then(() => {
      if (swipeAnimations[0] !== outgoing) return;
      if (slide) turnPage(step);
      else resetSwipe();
    }).catch(() => {});
  });

  canvas.addEventListener('pointercancel', resetSwipe);

  close.addEventListener('click', () => viewer.close());
  window.addEventListener('popstate', () => {
    if (viewer.open) viewer.close();
  });
  viewer.addEventListener('close', () => {
    resetSwipe();
    if (previousBodyStyle === null) document.body.removeAttribute('style');
    else document.body.setAttribute('style', previousBodyStyle);
    document.documentElement.style.overflow = previousOverflow;
    window.scrollTo({ top: scrollY, behavior: 'instant' });
    opener?.focus({ preventScroll: true });
    if (history.state?.[historyKey]) history.back();
  });
})();
