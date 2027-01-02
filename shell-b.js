(function () {
  const g = window.__game, el = document.getElementById("app");
  const inst = g.start({ el, status() {}, sfx() {}, score() {}, record() {}, over() {}, clearOver() {} });
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
    inst.key && inst.key(e);
  });
  addEventListener("keyup", (e) => { inst.keyup && inst.keyup(e); });
  addEventListener("pagehide", () => { try { inst.stop && inst.stop(); } catch (e) {} });
  // 소리 켜기: 브라우저가 인정하는 조작(손가락 떼기 · 클릭 · 키)마다 확인해, 켜져 있지 않으면 다시 켬. 아이폰은 전화 · 시리 · 앱 전환 뒤 interrupted 로 남음
  const wake = () => { if (AC && AC.state !== "running" && AC.state !== "closed") AC.resume().catch(() => {}); };
  for (const t of ["pointerup", "touchend", "click", "keydown"]) addEventListener(t, wake, true);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
})();
