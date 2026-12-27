(() => {
  const tabList = document.querySelector(".fitness-tabs");
  const tabs = Array.from(tabList.querySelectorAll("button"));
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));

  function selectTab(activeIndex) {
    tabs.forEach((tab, index) => {
      const selected = index === activeIndex;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[index].hidden = !selected;
    });
  }

  tabList.setAttribute("role", "tablist");
  tabList.setAttribute("aria-labelledby", "programs-title");
  tabs.forEach((tab, index) => {
    tab.setAttribute("role", "tab");
    panels[index].setAttribute("role", "tabpanel");
    panels[index].setAttribute("aria-labelledby", tab.id);
    tab.addEventListener("click", () => selectTab(index));
    tab.addEventListener("keydown", (event) => {
      let nextIndex;
      switch (event.key) {
        case "ArrowLeft": nextIndex = (index + tabs.length - 1) % tabs.length; break;
        case "ArrowRight": nextIndex = (index + 1) % tabs.length; break;
        case "Home": nextIndex = 0; break;
        case "End": nextIndex = tabs.length - 1; break;
        default: return;
      }
      event.preventDefault();
      selectTab(nextIndex);
      tabs[nextIndex].focus();
    });
  });

  selectTab(0);
  tabList.hidden = false;
})();

(() => {
  // Training files are available only in the local preview until publication.
  if (["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) {
    document.querySelectorAll("[data-fitness-video]").forEach(async (lesson) => {
      try {
        const response = await fetch(lesson.dataset.fitnessVideo, { method: "HEAD" });
        if (!response.ok || !response.headers.get("content-type")?.startsWith("video/")) return;
        lesson.href = lesson.dataset.fitnessVideo;
        lesson.removeAttribute("aria-disabled");
        lesson.querySelector(".mat-card__type").textContent = "Видео";
      } catch {
        // Keep the unavailable state when the local file cannot be reached.
      }
    });
  }

  const player = document.querySelector(".fitness-player");
  if (typeof player?.showModal !== "function") return;

  const video = player.querySelector("video");
  const title = player.querySelector("#fitness-player-title");
  const error = player.querySelector(".fitness-player__error");
  const fallback = error.querySelector("a");

  document.querySelector(".fitness-programs").addEventListener("click", (event) => {
    const lesson = event.target.closest("[data-fitness-video][href]");
    if (!lesson || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;

    event.preventDefault();
    title.textContent = lesson.querySelector("[data-lesson-title]").textContent;
    error.hidden = true;
    fallback.href = lesson.href;
    player.showModal();
    video.src = lesson.href;
    video.play().catch(() => {
      // Playback controls remain available if autoplay is blocked.
    });
  });

  video.addEventListener("error", () => {
    if (player.open) error.hidden = false;
  });

  player.addEventListener("close", () => {
    video.pause();
    video.removeAttribute("src");
    video.load();
  });
})();
