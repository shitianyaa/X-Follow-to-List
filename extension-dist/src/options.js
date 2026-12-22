(async function initOptions() {
  const select = document.getElementById("lang");
  const status = document.getElementById("status");
  const i18n = globalThis.XI18n;
  if (!await i18n.ready) {
    status.className = "error";
    status.textContent = "Could not load settings. Reopen options. / 读取失败，请重新打开选项。";
    return;
  }
  i18n.bindLanguageSelect(select, () => { status.textContent = ""; }, (saved) => {
    status.className = saved ? "" : "error";
    status.textContent = saved
      ? (i18n.lang === "zh" ? "已保存。" : "Saved.")
      : i18n.t("无法保存语言设置，请重试");
  });
})();
