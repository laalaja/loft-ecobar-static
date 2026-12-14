(() => {
  const selector = ".button, .actionCard, .mobileDock a";
  let resetTimer;

  const resetButtons = () => {
    if (resetTimer) {
      window.clearTimeout(resetTimer);
      resetTimer = undefined;
    }

    document.documentElement.classList.remove("hasActiveButton");
    document
      .querySelectorAll(".isActiveButton")
      .forEach((button) => button.classList.remove("isActiveButton"));
  };

  const activateButton = (event) => {
    const target = event.target.closest(selector);

    if (!target) return;

    resetButtons();
    if (window.matchMedia("(max-width: 760px)").matches && target.closest(".heroActions, .compactBar")) {
      return;
    }
    document.documentElement.classList.add("hasActiveButton");
    target.classList.add("isActiveButton");
    resetTimer = window.setTimeout(resetButtons, 900);
  };

  document.addEventListener("click", activateButton);
  window.addEventListener("pageshow", resetButtons);
  window.addEventListener("focus", resetButtons);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") resetButtons();
  });

  resetButtons();
})();

// Yandex Metrica for loftecobar.ru.
(() => {
  const counterId = 115080446;
  window.ym = window.ym || function () {
    (window.ym.a = window.ym.a || []).push(arguments);
  };
  window.ym.l = Date.now();

  const tag = document.createElement("script");
  tag.async = true;
  tag.src = "https://mc.yandex.ru/metrika/tag.js?id=" + counterId;
  document.head.append(tag);
  window.ym(counterId, "init", { accurateTrackBounce: true, trackLinks: true });

  const trackOrderClick = (event) => {
    if (event.type === "auxclick" && event.button !== 1) return;

    const link = event.target.closest("a[href]");
    if (link?.hostname === "delivery.restik.com" && /^\/loftecobar\/?$/.test(link.pathname)) {
      window.ym(counterId, "reachGoal", "restik_order_click");
    }
  };

  document.addEventListener("click", trackOrderClick);
  document.addEventListener("auxclick", trackOrderClick);
})();
