// 게임 모음(hub) 없이 이 게임만 띄우는 작은 껍데기
window.Chip = { sfx() {}, play() {}, stop() {}, mute() {}, isMuted() { return false; } };
window.GameHub = { register(g) { window.__game = g; } };
let AC = null; window.__R3D_AC = () => AC || (AC = new (window.AudioContext || window.webkitAudioContext)());
window.__touch = matchMedia("(pointer: coarse)").matches || /[?&]touch=1/.test(location.search);
if (window.__touch) try { localStorage.setItem("racer3d.keyHelp", "false"); } catch (e) {}   // 터치 화면에서는 키보드 단축키 설명을 숨김
