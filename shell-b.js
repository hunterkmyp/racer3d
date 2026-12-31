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
  // 터치 조작 (휴대폰 · 태블릿): 화면 단추가 키보드 키를 대신 누름 — ◀ ▶ 핸들 · 가속 · 브레이크 · 드리프트 (메뉴에서는 ◀ ▶ = 맵, 가속/브레이크 = 위/아래)
  if (window.__touch) {   // 터치 단추는 게임(racer3d.js)이 직접 만듦 · 여기서는 소리만: 손가락을 뗄 때(브라우저가 인정하는 조작)마다 다시 켬
    for (const t of ["pointerup", "touchend", "click"]) addEventListener(t, () => { if (AC && AC.state === "suspended") AC.resume().catch(() => {}); }, true);
  }
})();
