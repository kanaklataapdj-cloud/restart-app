const badge = document.getElementById("statusBadge");
const toggleBtn = document.getElementById("toggleBtn");
let isEnabled = true;

function render(enabled) {
  isEnabled = enabled;
  badge.textContent = enabled ? "ACTIVE" : "PAUSED";
  badge.className = `badge ${enabled ? "on" : "off"}`;
  toggleBtn.textContent = enabled ? "Pause ReStart Guard" : "Resume ReStart Guard";
  toggleBtn.className = enabled ? "" : "paused";
}

chrome.storage.local.get({ studyMode: true }, ({ studyMode }) => render(studyMode));

toggleBtn.addEventListener("click", () => {
  const next = !isEnabled;
  chrome.storage.local.set({ studyMode: next }, () => {
    chrome.runtime.sendMessage({ type: "SET_STUDY_MODE", enabled: next }, () => render(next));
  });
});
