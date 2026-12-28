"use strict";
// Each character owns a separate journal. "head" is the commit point: a
// complete but uncommitted inactive slot never wins after a browser crash.
const saves80 = (() => {
  const headKey = key + "-head",
    leaseKey = key + "-lease",
    lockName = key + "-writer";
  const writer =
    crypto.randomUUID?.() ||
    Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
  const slotKey = (s) => key + "-" + s;
  let returnAt=0,rev = 0,
    head = null,
    rawLegacy = null,
    broken = null,
    issue = "",
    own = false,
    started = false;
  let channel,
    heartbeat,
    unlock,
    acquiring = false,
    attempt = 0,
    pendingBackup = false;
  let dialog,
    banner,
    lastPointer = null,
    deferred = null;
  const nat = (v) => Number.isSafeInteger(v) && v >= 0;
  const list = (arr, n, fn) =>
    Array.isArray(arr) && arr.length === n && arr.every(fn);
  // The validated equipment, depot and reserve must survive migration intact.
  function validate(q) {
    if (
      !q ||
      typeof q !== "object" ||
      Array.isArray(q) ||
      !nat(q.lv) ||
      !q.lv ||
      !nat(q.xp) ||
      !nat(q.gold) ||
      !nat(q.cash) ||
      !nat(q.kills) ||
      !nat(q.quest) ||
      !nat(q.stage) ||
      !q.stage ||
      typeof q.name !== "string" ||
      !/^[\p{L}\d]{1,6}$/u.test(q.name) ||
      (q.rank !== undefined && ![0, 1, 2].includes(q.rank)) ||
      ![1, 2, 3].includes(q.speed) ||
      typeof q.auto !== "boolean" ||
      typeof q.sound !== "boolean" ||
      !list(q.gear, 6, (a, i) => depotValid(a) && a.i === i) ||
      !list(q.wins, 3, nat) ||
      !list(q.forge, 6, (v) => nat(v) && v <= 30) ||
      !Array.isArray(q.claims) ||
      !q.claims.every(nat) ||
      !Array.isArray(q.bag) ||
      q.bag.length > 90 ||
      !q.bag.every(depotValid) ||
      (q.r !== undefined &&
        (!q.r || typeof q.r !== "object" || Array.isArray(q.r))) ||
      !depotShape(q.r) ||
      (q.r?.mirrorOpen && !mirrorShape(q.r.mirrorReserve))
    )
      throw Error("無效角色或裝備");
    return q;
  }
  function checksum({ schema, rev, writer, savedAt, data }) {
    const text = JSON.stringify([schema, rev, writer, savedAt, data]);
    let sum = 2166136261;
    for (let i = 0; i < text.length; i++)
      sum = Math.imul(sum ^ text.charCodeAt(i), 16777619);
    return (sum >>> 0).toString(16).padStart(8, "0");
  }
  function decode(raw) {
    const item = JSON.parse(raw);
    if (
      item?.schema !== 80 ||
      !nat(item.rev) ||
      !item.rev ||
      !nat(item.savedAt) ||
      typeof item.writer !== "string" ||
      item.sum !== checksum(item)
    )
      throw Error("校驗失敗");
    validate(item.data);
    return item;
  }
  function unpack(input) {
    return input?.schema !== undefined
      ? decode(JSON.stringify(input)).data
      : validate(input);
  }
  function candidate(s) {
    try {
      return decode(localStorage.getItem(slotKey(s)));
    } catch {
      return null;
    }
  }
  function archiveBad(raw) {
    if (raw === null) return;
    try {
      if (
        Object.keys(localStorage).some(
          (k) =>
            k.startsWith(key + "-corrupt-") && localStorage.getItem(k) === raw,
        )
      )
        return;
      const stamp = Date.now();
      let name = key + "-corrupt-" + stamp;
      for (let n = 1; localStorage.getItem(name) !== null; n++) {
        if (localStorage.getItem(name) === raw) return;
        name = key + "-corrupt-" + (stamp + n);
      }
      localStorage.setItem(name, raw);
    } catch {
      window.storageWarning = true;
    }
  }
  function corrupt(raw) {
    broken = raw ?? "";
    issue = "rescue";
    // Only quarantine the original bytes. No head, slots, autosaves, history
    // or lease may be written until the user chooses a recovery source.
    archiveBad(raw);
    if (started) show();
  }
  function open() {
    let raw = null;
    try {
      lastPointer = localStorage.getItem(headKey);
      if (lastPointer === null) {
        const orphan =
          localStorage.getItem(slotKey("a")) ??
          localStorage.getItem(slotKey("b"));
        if (orphan !== null) {
          corrupt(orphan);
          return;
        }
        raw = rawLegacy = localStorage.getItem(key);
        if (raw === null) return;
      } else {
        raw = lastPointer;
        const ptr = JSON.parse(raw);
        if (!["a", "b"].includes(ptr?.slot) || !nat(ptr.rev) || !ptr.rev)
          throw Error();
        head = ptr.slot;
        rev = ptr.rev;
        raw = localStorage.getItem(slotKey(head));
        const item = decode(raw);
        if (item.rev !== rev || item.writer !== ptr.writer) throw Error();
        returnAt=item.savedAt;
        return item.data;
      }
      return validate(JSON.parse(raw));
    } catch (e) {
      if (e.name === "SecurityError") {
        issue = "private";
        return;
      }
      corrupt(raw);
    }
  }
  function warn(message) {
    window.storageWarning = true;
    if (!banner) {
      banner = document.createElement("button");
      banner.id = "storageWarning80";
      banner.onclick = () => download();
      document.body.append(banner);
    }
    banner.textContent = message + " · 撳呢度匯出目前進度";
  }
  function release() {
    attempt++;
    acquiring = false;
    if (!own) return;
    own = false;
    clearInterval(heartbeat);
    if (unlock) {
      unlock();
      unlock = null;
    } else
      try {
        if (JSON.parse(localStorage.getItem(leaseKey))?.writer === writer)
          localStorage.removeItem(leaseKey);
      } catch {}
  }
  function block(kind = "newer") {
    if (issue === "rescue" || issue === "private" || issue === kind) return;
    release();
    issue = kind;
    deferred = null;
    if (started) show();
  }
  function sameRevision() {
    const pointer = localStorage.getItem(headKey);
    if (
      pointer !== lastPointer ||
      (!pointer && localStorage.getItem(key) !== rawLegacy)
    ) {
      block();
      return false;
    }
    if (head) {
      const raw = localStorage.getItem(slotKey(head));
      try {
        const item = decode(raw);
        if (item.rev !== rev || item.writer !== JSON.parse(pointer).writer)
          throw Error();
      } catch {
        release();
        corrupt(raw);
        return false;
      }
    }
    return true;
  }
  function checkLease() {
    if (unlock) return true;
    const lease = JSON.parse(localStorage.getItem(leaseKey));
    return lease?.writer === writer && lease.until > Date.now();
  }
  function allowed() {
    if (!own || issue) return false;
    if (!checkLease()) {
      block("busy");
      return false;
    }
    return sameRevision();
  }
  function commit(q, saveSlot = head) {
    validate(q);
    const slot = saveSlot === "a" ? "b" : "a";
    const record = {
      schema: 80,
      rev: rev + 1,
      writer,
      savedAt: Date.now(),
      data: q,
    };
    record.sum = checksum(record);
    const raw = JSON.stringify(record),
      pointer = JSON.stringify({ slot, rev: record.rev, writer });
    localStorage.setItem(slotKey(slot), raw);
    const check = localStorage.getItem(slotKey(slot));
    if (check !== raw || decode(check).rev !== record.rev)
      throw Error("寫入驗證失敗");
    if (!checkLease() || localStorage.getItem(headKey) !== lastPointer)
      throw Error("進度已變");
    localStorage.setItem(headKey, pointer);
    if (localStorage.getItem(headKey) !== pointer) throw Error("未能切換存檔");
    lastPointer = pointer;
    head = slot;
    rev = record.rev;
    if(document.hidden)returnAt=record.savedAt;
    window.storageWarning = false;
    banner?.remove();
    banner = null;
  }
  function write() {
    if (!started || issue) return false;
    if (!own) {
      if (!document.hidden) acquire();
      return false;
    }
    try {
      if (!allowed()) return false;
      if (rawLegacy !== null && !rev) {
        const source = key + "-pre80";
        if (localStorage.getItem(source) === null)
          localStorage.setItem(source, rawLegacy);
        if (localStorage.getItem(source) !== rawLegacy) throw Error("原檔已變");
        backupStandard();
        recastCharacter(JSON.parse(rawLegacy), true);
      }
      commit(saveData());
      savedNow();
      if (pendingBackup) {
        pendingBackup = false;
        writeSnapshot("自動備份", true);
      }
      return true;
    } catch (e) {
      warn(
        e.name === "QuotaExceededError"
          ? "儲存空間已滿，未能存檔"
          : "本機儲存受限，未能存檔",
      );
      return false;
    }
  }
  function granted(resolve) {
    acquiring = false;
    own = true;
    unlock = resolve;
    if (deferred) {
      const fn = deferred;
      deferred = null;
      fn();
    } else if (!issue) {
      const last=returnAt;
      returnAt=0;
      if(last)offlineEarn80(last);
      write();
      showOffline80();
    }
  }
  function fallback(id) {
    try {
      const now = Date.now(),
        lease = JSON.parse(localStorage.getItem(leaseKey));
      if (
        lease &&
        lease.writer !== writer &&
        lease.until > now &&
        lease.until <= now + 6000
      ) {
        return busy();
      }
      const renew = () =>
        localStorage.setItem(
          leaseKey,
          JSON.stringify({ writer, until: Date.now() + 6000 }),
        );
      renew();
      channel?.postMessage("claim");
      setTimeout(() => {
        if (id !== attempt) return;
        try {
          if (!checkLease()) return busy();
          heartbeat = setInterval(() => {
            try {
              if (checkLease()) renew();
              else block("busy");
            } catch {
              block("busy");
            }
          }, 1800);
          granted(null);
        } catch {
          busy();
        }
      }, 75);
    } catch {
      acquiring = false;
      deferred = null;
      warn("本機儲存受限，未能存檔");
    }
  }
  function busy() {
    acquiring = false;
    deferred = null;
    if (issue === "rescue") show("另一個分頁仲喺度寫入，請先關閉嗰頁。");
    else block("busy");
  }
  function acquire() {
    if (
      own ||
      acquiring ||
      !started ||
      issue === "private" ||
      (issue && !deferred)
    )
      return;
    const id = ++attempt;
    acquiring = true;
    if (!navigator.locks) return fallback(id);
    navigator.locks
      .request(lockName, { ifAvailable: true }, (lock) => {
        if (id !== attempt) return;
        if (!lock) return busy();
        return new Promise((resolve) => granted(resolve));
      })
      .catch(() => {
        if (id === attempt) busy();
      });
  }
  function exportRaw(raw, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
    a.download = "烽火九州-" + name + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function reload(withExport = false) {
    if (withExport) download();
    release();
    setTimeout(() => location.reload(), withExport ? 450 : 0);
  }
  function recover(q, keep = null) {
    if (issue !== "rescue" || acquiring) return;
    let data;
    try {
      data = validate(q);
      const converted = recastCharacter(structuredClone(data));
      data = { ...fresh(), ...converted, r: readRealm(converted.r,converted.wins,converted.lv) };
      settle80(data);
      validate(data);
    } catch {
      show("呢份存檔無效，請揀其他檔案。");
      return;
    }
    deferred = () => {
      try {
        if (localStorage.getItem(headKey) !== lastPointer) return reload();
        const a = candidate("a"),
          b = candidate("b");
        rev = Math.max(rev, a?.rev || 0, b?.rev || 0);
        if (window.storageWarning) {
          window.storageWarning = false;
          archiveBad(broken);
          if (window.storageWarning) throw Error("無法備份原文");
        }
        commit(data, keep ?? ((a?.rev || 0) > (b?.rev || 0) ? "a" : "b"));
        reload();
      } catch {
        release();
        show("未能另存救援檔。請匯出壞檔，再檢查瀏覽器儲存空間。");
      }
    };
    acquire();
  }
  function show(error = "") {
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.id = "rescue80";
      dialog.oncancel = (e) => e.preventDefault();
      document.body.append(dialog);
    }
    keys.clear();
    clearHands();
    menu = "storage80";
    if (game) game.paused = true;
    if (typeof m21Battle !== "undefined" && m21Battle) m21Battle.halt = true;
    const frame = $("threeFront");
    if (frame?.contentWindow?.pause) frame.contentWindow.pause(true);
    dialog.replaceChildren();
    function add(tag, str, action) {
      const el = document.createElement(tag);
      el.textContent = str;
      if (action) el.onclick = action;
      dialog.append(el);
      return el;
    }
    if (issue === "rescue") {
      add("h2", "存檔救援");
      add(
        "p",
        error ||
          (window.storageWarning
            ? "儲存空間不足，請先匯出壞檔。"
            : "未能讀取原檔，已暫停自動存檔。請揀要保留嘅進度。"),
      );
      for (const slot of ["a", "b"]) {
        const item = candidate(slot);
        const prefix = "槽 " + slot.toUpperCase() + "　";
        if (item)
          add(
            "button",
            prefix +
              item.data.name +
              " Lv." +
              item.data.lv +
              " · " +
              dateLabel(item.savedAt),
            () => recover(item.data, slot),
          );
        else add("p", prefix + "空白或損壞");
      }
      for (const backup of historyEntries())
        add(
          "button",
          backup.label +
            " · Lv." +
            backup.data.lv +
            " · " +
            dateLabel(backup.date),
          () => recover(backup.data),
        );
      for (const suffix of ["-pre80", ""]) {
        try {
          const data = validate(JSON.parse(localStorage.getItem(key + suffix)));
          add("button", "升級前原檔 · Lv." + data.lv, () => recover(data));
          break;
        } catch {}
      }
      add("button", "匯出壞檔", () => exportRaw(broken, "救援原檔"));
      const file = add("input", "");
      file.type = "file";
      file.accept = ".json";
      file.hidden = true;
      file.onchange = async () => {
        if (!file.files.length) return;
        try {
          recover(unpack(JSON.parse(await file.files[0].text())));
        } catch {
          show("檔案格式有問題，請重新匯入。");
        }
      };
      add("button", "匯入存檔", () => file.click());
      const freshBtn = add("button", "開新角", () => {
        freshBtn.textContent = "確認開新角，保留壞檔副本";
        freshBtn.onclick = () => recover(veteranMode ? veteranSeed() : fresh());
      });
    } else {
      add(
        "h2",
        issue === "busy" ? "另一個分頁正在遊玩" : "另一個分頁有較新進度",
      );
      add("p", "呢頁已停止自動存檔。請先關閉另一頁，再載入最新進度。");
      add("button", "載入較新", () => reload());
      add("button", "匯出目前再載入", () => reload(true));
    }
    if (!dialog.open) dialog.showModal();
  }
  function start() {
    started = true;
    try {
      navigator.storage?.persist?.().catch(() => {});
    } catch {}
    if (issue === "private") {
      warn("私隱模式或瀏覽器限制，進度只保留喺呢頁");
      return;
    }
    if (issue) {
      show();
      return;
    }
    try {
      channel = new BroadcastChannel(lockName);
      channel.onmessage = () => {
        if (own && document.hidden) release();
      };
    } catch {}
    window.addEventListener("storage", (e) => {
      if (issue === "rescue") return;
      if (e.key === headKey || e.key === null || (e.key === key && !rev)) {
        if (
          localStorage.getItem(headKey) !== lastPointer ||
          e.key === null ||
          (e.key === key && e.newValue !== rawLegacy)
        )
          block();
      }
      if (e.key === leaseKey && own && !unlock && !checkLease()) block("busy");
    });
    const resume = () => {
      if (document.hidden || issue) return;
      try {
        if (sameRevision()) acquire();
      } catch {
        warn("無法讀取本機進度");
      }
    };
    document.addEventListener("visibilitychange", () =>
      document.hidden ? release() : resume(),
    );
    window.addEventListener("pagehide", release);
    window.addEventListener("pageshow", resume);
    if (!document.hidden) acquire();
  }
  function backupDay() {
    if (own && !issue) writeSnapshot("自動備份", true);
    else pendingBackup = true;
  }
  return {
    open,
    start,
    write,
    allowed,
    unpack,
    exportBefore(){
      try{
        const raw=localStorage.getItem(key+"-pre80");
        if(raw)return exportRaw(raw,"升級前原檔-"+(veteranMode?"中段":"主角"));
      }catch{}
      toast("呢個角色未有升級前備份");
    },
    backupDay,
    corrupt,
    get blocked() {
      return !!issue && issue !== "private";
    },
  };
})();
