(() => {
  const $ = (id) => document.getElementById(id);
  const fileUrlInput = $("fileUrl");
  const logEl = $("log");
  const resultsKey = "xpad_protocol_results";
  const checklistKey = "xpad_checklist";

  function defaultSampleUrl() {
    return `${location.origin}/sample.3mf`;
  }
  fileUrlInput.value = defaultSampleUrl();
  $("resetUrl").addEventListener("click", () => {
    fileUrlInput.value = defaultSampleUrl();
  });

  function log(msg, cls = "") {
    const line = document.createElement("div");
    const t = new Date().toLocaleTimeString();
    line.innerHTML = `<span class="t">[${t}]</span> ${msg}`;
    if (cls) line.className = cls;
    logEl.appendChild(line);
    logEl.scrollTop = logEl.scrollHeight;
  }

  $("clearLog").addEventListener("click", () => {
    logEl.innerHTML = "";
  });

  function armVisibilityHeuristic(protocolLabel) {
    let resolved = false;
    const onHide = () => {
      if (document.hidden && !resolved) {
        resolved = true;
        log(`触发 ${protocolLabel} 后页面失去前台焦点 → 系统可能正在处理该协议(仍需人工确认是否真的弹出/加载了 Bambu Studio)。`);
      }
    };
    document.addEventListener("visibilitychange", onHide);
    setTimeout(() => {
      document.removeEventListener("visibilitychange", onHide);
      if (!resolved) {
        log(`触发 ${protocolLabel} 后 3 秒内页面未失去焦点 → 大概率被系统/浏览器静默拦截,或协议未注册。`, "");
      }
    }, 3000);
  }

  function buildLink(kind) {
    const url = fileUrlInput.value.trim() || defaultSampleUrl();
    if (kind === "open_file") {
      return `bambustudio://open?file=${encodeURIComponent(url)}`;
    }
    // BambuStudio's MacOpenURL calls url_decode() on this tail, so it must be percent-encoded,
    // otherwise the raw "://" inside the file URL breaks macOS's own URI parsing before the
    // app's scheme-prefix check even runs.
    return `bambustudioopen://${encodeURIComponent(url)}`;
  }

  function wireProtocolLink(elId, kind, label) {
    const el = $(elId);
    el.addEventListener("click", (e) => {
      e.preventDefault();
      const href = buildLink(kind);
      log(`尝试跳转: <code>${href}</code>`);
      armVisibilityHeuristic(label);
      window.location.href = href;
    });
  }

  wireProtocolLink("linkOpenFile", "open_file", "bambustudio://open?file=");
  wireProtocolLink("linkOpenAlt", "open_alt", "bambustudioopen://");

  // ---- result recording ----
  function loadResults() {
    try {
      return JSON.parse(localStorage.getItem(resultsKey) || "[]");
    } catch {
      return [];
    }
  }
  function saveResults(list) {
    localStorage.setItem(resultsKey, JSON.stringify(list));
  }
  function renderResults() {
    const list = loadResults();
    const table = $("resultsTable");
    const tbody = table.querySelector("tbody");
    tbody.innerHTML = "";
    if (list.length === 0) {
      table.style.display = "none";
      return;
    }
    table.style.display = "table";
    list.forEach((r, i) => {
      const tr = document.createElement("tr");
      const badgeCls = r.outcome === "dialog_success" ? "ok" : r.outcome === "silent_fail" ? "bad" : "warn";
      const outcomeLabel = {
        silent_fail: "静默失败",
        dialog_success: "弹窗→成功",
        dialog_fail: "弹窗→失败",
        other: "其他",
      }[r.outcome] || r.outcome;
      tr.innerHTML = `
        <td>${r.time}</td>
        <td>${r.os}</td>
        <td>${r.protocol}</td>
        <td><span class="result-badge ${badgeCls}">${outcomeLabel}</span></td>
        <td>${r.note ? r.note.replace(/</g, "&lt;") : ""}</td>
        <td><button class="ghost" data-idx="${i}">删除</button></td>
      `;
      tbody.appendChild(tr);
    });
    tbody.querySelectorAll("button[data-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.idx);
        const l = loadResults();
        l.splice(idx, 1);
        saveResults(l);
        renderResults();
      });
    });
  }

  $("saveResult").addEventListener("click", () => {
    const list = loadResults();
    list.push({
      time: new Date().toLocaleString(),
      os: $("os").value,
      protocol: $("protocol").value,
      outcome: $("outcome").value,
      note: $("note").value.trim(),
    });
    saveResults(list);
    $("note").value = "";
    renderResults();
    log("已记录测试结果。");
  });

  $("clearResults").addEventListener("click", () => {
    saveResults([]);
    renderResults();
  });

  $("exportMd").addEventListener("click", async () => {
    const list = loadResults();
    if (list.length === 0) {
      log("没有可导出的记录。");
      return;
    }
    const outcomeLabel = {
      silent_fail: "静默失败",
      dialog_success: "弹出确认框，确认后加载成功",
      dialog_fail: "弹出确认框，确认后加载失败",
      other: "其他",
    };
    let md = "| 时间 | 系统 | 协议 | 结果 | 备注 |\n|---|---|---|---|---|\n";
    list.forEach((r) => {
      md += `| ${r.time} | ${r.os} | ${r.protocol} | ${outcomeLabel[r.outcome] || r.outcome} | ${r.note || ""} |\n`;
    });
    try {
      await navigator.clipboard.writeText(md);
      log("Markdown 表格已复制到剪贴板,可直接粘贴回交接文档。");
    } catch {
      log("复制失败(可能是权限问题),以下是内容:<pre>" + md.replace(/</g, "&lt;") + "</pre>");
    }
  });

  renderResults();

  // ---- checklist persistence ----
  function loadChecklist() {
    try {
      return JSON.parse(localStorage.getItem(checklistKey) || "{}");
    } catch {
      return {};
    }
  }
  function saveChecklist(state) {
    localStorage.setItem(checklistKey, JSON.stringify(state));
  }
  const checklistState = loadChecklist();
  document.querySelectorAll(".checklist input[type=checkbox]").forEach((cb) => {
    const key = cb.dataset.key;
    if (checklistState[key]) cb.checked = true;
    cb.addEventListener("change", () => {
      checklistState[key] = cb.checked;
      saveChecklist(checklistState);
    });
  });
})();
