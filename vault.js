"use strict";
// The normal save remains compatible with the original game. Snapshots are
// kept separately, so losing storage permission never overwrites a good copy.
const historyKey = key + "-history";
let nextSnapshot = 30,
  lastSaved = 0;
function historyEntries() {
  try {
    const list = JSON.parse(localStorage.getItem(historyKey) || "[]");
    return Array.isArray(list)
      ? list
          .filter(
            (s) =>
              s &&
              Number.isFinite(s.date) &&
              ["手動備份", "自動備份", "匯入前", "轉生前", "還原前"].includes(
                s.label,
              ) &&
              s.data &&
              typeof s.data.name === "string" &&
              /^[\p{L}\d]{1,6}$/u.test(s.data.name) &&
              Number.isSafeInteger(s.data.lv) &&
              Number.isSafeInteger(s.data.kills),
          )
          .slice(0, 10)
      : [];
  } catch {
    return [];
  }
}
function scheduleSnapshot() {
  const m = p.r?.minutes || 0;
  nextSnapshot = (Math.floor(m / 30) + 1) * 30;
}
function savedNow() {
  lastSaved = Date.now();
  if ((p.r?.minutes || 0) >= nextSnapshot) {
    scheduleSnapshot();
    writeSnapshot("自動備份");
  }
}
function writeSnapshot(label) {
  try {
    const list = historyEntries();
    if (
      label === "自動備份" &&
      list.some(
        (s) =>
          s.label === label &&
          s.data.name === p.name &&
          s.data.r?.minutes === p.r.minutes,
      )
    )
      return true;
    list.unshift({ label, date: Date.now(), data: saveData() });
    let manual = 0,
      auto = 0,
      other = 0;
    const kept = list.filter((s) =>
      s.label === "手動備份"
        ? ++manual <= 3
        : s.label === "自動備份"
          ? ++auto <= 4
          : ++other <= 3,
    );
    localStorage.setItem(historyKey, JSON.stringify(kept));
    return true;
  } catch {
    window.historyWarning = true;
    return false;
  }
}
function newSnapshot() {
  saveWorld();
  let result = writeSnapshot("手動備份");
  vaultPanel();
  toast(result ? "已備份目前角色" : "儲存空間不足，請用匯出存檔");
}
function dateLabel(time) {
  const d = new Date(time);
  if (!Number.isFinite(d.valueOf())) return "未知日期";
  return (
    d.getMonth() +
    1 +
    "月" +
    d.getDate() +
    "日 " +
    String(d.getHours()).padStart(2, "0") +
    ":" +
    String(d.getMinutes()).padStart(2, "0")
  );
}
function vaultPanel() {
  const items = historyEntries();
  let body =
    "<p>同一個瀏覽器會保留最近三個手動備份、四個自動備份，同三個匯入、轉生或還原前嘅備份。每玩半小時自動備份一次。清除網站資料會刪除所有本機備份。</p>";
  if (window.storageWarning || window.historyWarning)
    body +=
      '<center class="saveWarn">本機儲存受限，請匯出 JSON 保存進度。</center>';
  body +=
    items
      .map((s) =>
        row(
          "<b>" +
            s.data.name +
            "　Lv." +
            s.data.lv +
            "</b>　" +
            s.label +
            "<br><small>" +
            dateLabel(s.date) +
            "　斬敵 " +
            num(s.data.kills) +
            "</small>",
          btn("還原", "restoreSnapshot(" + s.date + ")"),
        ),
      )
      .join("") || "<center>暫時未有備份</center>";
  modal(
    "vault",
    "本機備份",
    preSevenLink()+body,
    btn("設定", "panel('settings')") +
      btn("匯出存檔", "download()") +
      btn("備份目前角色", "newSnapshot()", true),
  );
}
function restoreSnapshot(date) {
  let entry = historyEntries().find((s) => s.date === date);
  if (!entry) return vaultPanel();
  try {
    loadCharacter(entry.data, "還原前");
  } catch {
    toast("無法讀取該備份");
  }
}
function saveStatus() {
  if (window.storageWarning)
    return '<p class="saveWarn">瀏覽器未能自動儲存，請先匯出 JSON 存檔。</p>';
  return (
    "<p>本機進度" +
    (lastSaved ? " · " + dateLabel(lastSaved) + " 已儲存" : "") +
    "<br>換裝置或轉用離線版，請先匯出存檔。</p>"
  );
}
