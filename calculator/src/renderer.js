(() => {
  "use strict";
  const M = window.SohaibMath;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const view = $("#view");
  const today = new Date().toISOString().slice(0, 10);
  const miniMode = new URLSearchParams(location.search).get("mini") === "1";
  const webMode = !window.desktop;
  const isAndroidApp = window.Capacitor?.getPlatform?.() === "android";
  document.body.classList.toggle("mini-mode", miniMode);
  document.body.classList.toggle("web-mode", webMode);
  document.body.classList.toggle("android-app", isAndroidApp);
  const aiUnavailableMessage = isAndroidApp
    ? "Online AI is not available in the Android app yet. All calculator tools work offline."
    : webMode
      ? "Online AI is not available in the website edition. All calculator tools work offline."
    : "Online AI is available in the Windows app. Website calculations work offline.";
  const historyPages = {
    "Shopping": "shopping", "Tax / GST": "shopping", "Split bill": "split", "Loan & EMI": "finance",
    "Education": "education", "Percent tools": "percentage", "Date & time": "dates",
    "Unit converter": "converter", "Trip cost": "trip", "Business": "business",
    "Reverse discount": "solver", "Smart solver": "solver", "AI assistant": "calculator"
  };
  const pages = {
    home: ["YOUR PERSONAL WORKSPACE", "Good day."],
    calculator: ["EVERYDAY MATH + AI", "Calculator + AI"],
    scientific: ["ADVANCED MATH", "Scientific calculator"],
    solver: ["WORDS INTO ANSWERS", "Smart solver"],
    shopping: ["BUY WITH CONFIDENCE", "Shopping & tax"],
    split: ["SETTLE UP FAIRLY", "Split a bill"],
    finance: ["PLAN AHEAD", "Loan & EMI"],
    education: ["LEARN WITH CLARITY", "Education"],
    percentage: ["UNDERSTAND THE CHANGE", "Percentage intelligence"],
    dates: ["MAKE TIME MAKE SENSE", "Date & time"],
    converter: ["REAL-WORLD UNITS", "Unit converter"],
    trip: ["PLAN YOUR JOURNEY", "Trip cost"],
    business: ["NUMBERS FOR BUSINESS", "Business"],
    history: ["YOUR CALCULATIONS", "History"],
    favorites: ["YOUR SHORTCUTS", "Favorites"],
    settings: ["MAKE IT YOURS", "Settings"]
  };
  const state = {
    page: miniMode ? "calculator" : "home",
    expression: "",
    lastAnswer: null,
    memory: 0,
    angle: "DEG",
    scientificKeys: false,
    alwaysOnTop: false,
    currency: getSaved("nexora-currency", "PKR"),
    theme: getSaved("nexora-theme", "dark"),
    privacy: getSaved("nexora-privacy", "false") === "true",
    history: getJson("nexora-history", []),
    favorites: getJson("nexora-favorites", [])
  };
  if (!["PKR", "USD", "EUR", "GBP", "INR", "CAD", "AUD"].includes(state.currency)) state.currency = "PKR";
  if (!["dark", "light", "system"].includes(state.theme)) state.theme = "dark";
  document.body.classList.toggle("light-theme", state.theme === "light" || (state.theme === "system" && matchMedia("(prefers-color-scheme: light)").matches));

  function getSaved(key, fallback) {
    try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
  }
  function getJson(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "null");
      return Array.isArray(value) ? value : fallback;
    } catch { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value)); return true; }
    catch { toast("Could not save this on the device. Check available storage."); return false; }
  }
  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }
  function number(value, digits = 2) {
    const n = Number(value);
    if (!Number.isFinite(n)) return "—";
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: digits }).format(n);
  }
  function money(value) {
    try { return new Intl.NumberFormat(undefined, { style: "currency", currency: state.currency, maximumFractionDigits: 2 }).format(value); }
    catch { return `${number(value)} ${state.currency}`; }
  }
  function toast(message) {
    const el = $("#toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove("show"), 2800);
  }
  function field(label, id, options = {}) {
    const { value = "", type = "number", min = "", step = "any", placeholder = "", hint = "", full = false, choices = null, required = false } = options;
    const control = choices
      ? `<select id="${id}" name="${id}" ${required ? "required" : ""}>${choices.map(([v, text]) => `<option value="${escapeHtml(v)}">${escapeHtml(text)}</option>`).join("")}</select>`
      : `<input id="${id}" name="${id}" type="${type}" value="${escapeHtml(value)}" ${min !== "" ? `min="${min}"` : ""} ${step ? `step="${step}"` : ""} placeholder="${escapeHtml(placeholder)}" ${required ? "required" : ""}>`;
    return `<div class="field ${full ? "full" : ""}"><label for="${id}">${label}</label>${control}${hint ? `<span class="field-hint">${hint}</span>` : ""}</div>`;
  }
  function card(content, extra = "") { return `<section class="card work-card ${extra}">${content}</section>`; }
  function fieldGrid(content, count = 2) { return `<div class="form-grid ${count === 3 ? "three" : ""}">${content}</div>`; }
  function actionButton(label = "Calculate", cls = "primary-button", action = "submit") {
    return `<button type="${action === "submit" ? "submit" : "button"}" class="${cls}">${label}</button>`;
  }
  function resultBox(label, value, detail = "", chips = [], formula = "") {
    return `<div class="result-card"><div class="result-top"><div><div class="result-label">${escapeHtml(label)}</div><div class="result-value">${escapeHtml(value)}</div></div></div>
      ${detail ? `<div class="result-detail">${escapeHtml(detail)}</div>` : ""}
      ${chips.length ? `<div class="result-secondary">${chips.map(([name, val]) => `<div class="result-chip"><span>${escapeHtml(name)}</span><b>${escapeHtml(val)}</b></div>`).join("")}</div>` : ""}
      ${formula ? `<div class="formula-box">${escapeHtml(formula)}</div>` : ""}</div>`;
  }
  function panelHeading(title, copy = "") {
    return `<div class="card-title"><div><h2>${title}</h2>${copy ? `<p>${copy}</p>` : ""}</div></div>`;
  }
  function iconCard(icon, title, copy, target) {
    return `<article class="card tool-card interactive" data-go="${target}" tabindex="0" role="button"><div class="card-title"><div><div class="card-icon">${icon}</div><h3>${title}</h3><p>${copy}</p></div><span class="arrow">↗</span></div></article>`;
  }
  function filterNavigation(query = $("#nav-search")?.value || "") {
    const normalized = query.trim().toLocaleLowerCase();
    $$(".nav-group").forEach((group) => {
      const items = $$("[data-page]", group);
      items.forEach((item) => { item.hidden = !item.textContent.toLocaleLowerCase().includes(normalized); });
      group.hidden = !items.some((item) => !item.hidden);
    });
  }
  function navigate(page) {
    if (!pages[page]) return;
    state.page = page;
    history.pushState({ calculatorPage: page }, "", `#${page}`);
    const search = $("#nav-search");
    if (search?.value) { search.value = ""; filterNavigation(""); }
    $$(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.page === page));
    if (window.innerWidth <= 850) $(`.nav-item[data-page="${page}"]`)?.scrollIntoView({ block: "nearest", inline: "center" });
    $("#page-eyebrow").textContent = pages[page][0];
    $("#page-title").textContent = pages[page][1];
    render();
  }
  window.addEventListener("popstate", (event) => {
    const page = event.state?.calculatorPage;
    if (pages[page]) navigateFromHistory(page);
    else navigateFromHistory("home");
  });
  function navigateFromHistory(page) {
    state.page = page;
    const search = $("#nav-search");
    if (search?.value) { search.value = ""; filterNavigation(""); }
    $$(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.page === page));
    $("#page-eyebrow").textContent = pages[page][0];
    $("#page-title").textContent = pages[page][1];
    render();
  }
  function render({ preserveScroll = false } = {}) {
    const scrollTop = view.scrollTop;
    const renderer = renderers[state.page] || renderers.home;
    view.innerHTML = renderer();
    $("#history-count").textContent = state.history.length ? String(state.history.length) : "";
    view.scrollTop = preserveScroll ? scrollTop : 0;
    if (state.page === "converter") initializeConverter();
    if (state.page === "settings" || state.page === "solver" || state.page === "calculator") refreshAiStatus();
    if ((state.page === "calculator" || state.page === "scientific") && state.expression) {
      const input = $("#calc-input");
      if (input) { input.value = state.expression; updateCalcPreview(); }
    }
  }
  function collectFormValues(form) {
    return Object.fromEntries([...form.elements].filter((control) => control.name).map((control) => [
      control.name,
      control.type === "checkbox" ? control.checked : control.value
    ]));
  }
  function storeHistory({ expression, result, tool, formula = "", explanation = "", note = "", values = null }) {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      expression: String(expression),
      result: String(result),
      tool: String(tool),
      formula: String(formula),
      explanation: String(explanation),
      note: String(note),
      values,
      created: new Date().toISOString()
    };
    if (!state.privacy) {
      state.history.unshift(entry);
      state.history = state.history.slice(0, 500);
      save("nexora-history", state.history);
      $("#history-count").textContent = state.history.length;
    }
    return entry;
  }
  async function refreshAiStatus() {
    const keyStatus = $("#ai-key-status");
    const solverStatus = $("#ai-solver-status");
    if (!window.desktop?.getAiStatus) {
      const unavailableMessage = isAndroidApp
        ? "Online AI is not configured in the Android app."
        : webMode
          ? "Online AI is not available in the website edition."
          : "Available in the Windows app.";
      if (keyStatus) keyStatus.textContent = unavailableMessage;
      if (solverStatus) solverStatus.textContent = unavailableMessage;
      return;
    }
    try {
      const status = await window.desktop.getAiStatus();
      const text = !status.configured ? "No key available."
        : status.source === "secure" ? "Replacement key saved securely (not verified)."
          : "AI key is built into the app and hidden.";
      if (keyStatus) keyStatus.textContent = text;
      if (solverStatus) solverStatus.textContent = status.configured
        ? "AI ready · key hidden"
        : "AI unavailable. Reinstall the app or add a key in Settings.";
    } catch (error) {
      if (keyStatus) keyStatus.textContent = "Could not check secure storage.";
      if (solverStatus) solverStatus.textContent = error.message || "Could not check assistant status.";
    }
  }
  async function handleAiSettings(action) {
    const status = $("#ai-key-status");
    try {
      if (action === "toggle-ai-key-visibility") {
        const input = $("#groq-api-key");
        const visible = input.type === "password";
        input.type = visible ? "text" : "password";
        const toggle = $('[data-action="toggle-ai-key-visibility"]');
        toggle.textContent = visible ? "Hide" : "Show";
        toggle.setAttribute("aria-pressed", String(visible));
        return;
      }
      if (!window.desktop) throw new Error("Secure key storage is available only in the Windows app.");
      if (action === "save-groq-key") {
        const input = $("#groq-api-key");
        await window.desktop.saveGroqKey(input.value);
        input.value = "";
        toast("Groq API key saved securely.");
      } else if (action === "clear-groq-key") {
        await window.desktop.clearGroqKey();
        toast("Replacement key removed. The built-in key is still active.");
      } else if (action === "test-ai-connection") {
        if (!window.desktop.askAi) throw new Error("Online AI is unavailable.");
        if (status) status.textContent = "Testing key and Groq connection…";
        await window.desktop.askAi("Reply with only the word OK.");
        if (status) status.textContent = "Connection test passed.";
        toast("Groq connection verified.");
        return;
      }
      await refreshAiStatus();
    } catch (error) {
      if (status) status.textContent = error.message || "Could not update the saved key.";
      toast(error.message || "Could not update the saved key.");
    }
  }
  async function askAssistant(form) {
    const question = new FormData(form).get("question")?.toString().trim();
    const button = form.querySelector('[type="submit"]');
    const result = $("#ai-result");
    const status = $("#ai-solver-status");
    if (!question) {
      result.innerHTML = `<p class="result-detail error-text">Enter a question first.</p>`;
      return;
    }
    if (!window.desktop?.askAi) {
      result.innerHTML = `<p class="result-detail error-text">${escapeHtml(aiUnavailableMessage)}</p>`;
      return;
    }
    const originalLabel = button.textContent;
    button.disabled = true;
    button.textContent = "Thinking…";
    if (status) status.textContent = "Sending your question to Groq…";
    result.innerHTML = `<div class="ai-answer loading">Preparing your answer…</div>`;
    try {
      const answer = await window.desktop.askAi(question);
      result.innerHTML = `<div class="ai-answer">${escapeHtml(answer)}</div><button class="soft-button" type="button" data-copy-ai-answer>Copy answer</button>`;
      storeHistory({ expression: question, result: answer, tool: "AI assistant", explanation: "Online response from Groq.", values: { ...collectFormValues(form), __formKind: "ai-assistant" } });
      if (status) status.textContent = "Answered by Groq.";
    } catch (error) {
      result.innerHTML = `<p class="result-detail error-text">${escapeHtml(error.message || "Could not get an answer.")}</p>`;
      if (status) status.textContent = "Assistant request failed.";
    } finally {
      button.disabled = false;
      button.textContent = originalLabel;
    }
  }
  function assistantCard() {
    const aiAvailable = Boolean(window.desktop?.askAi);
    return `<section class="ai-inline">
      <div class="ai-heading-row">${panelHeading("Ask AI", "Need an explanation or help with a real-world question?")}<span class="ai-online-badge">${aiAvailable ? "ONLINE · SENDS TO GROQ" : "OFFLINE CALCULATIONS"}</span></div>
      <form data-form="ai-assistant">
        <div class="field"><label for="ai-question">Ask alongside your calculations</label><textarea id="ai-question" name="question" class="solver-input" maxlength="4000" placeholder="Ask a question or describe a problem..."></textarea><span class="field-hint">${aiAvailable ? "Sent to Groq only when you choose Ask AI. Never include passwords or API keys." : escapeHtml(aiUnavailableMessage)}</span><span class="field-hint ai-question-count" id="ai-question-count">0 / 4,000</span></div>
        <div class="form-actions"><button class="primary-button" type="submit" ${aiAvailable ? "" : "disabled"}>${aiAvailable ? "Ask AI ✦" : isAndroidApp ? "AI unavailable in Android app" : webMode ? "AI unavailable in website version" : "AI available in Windows app"}</button>${aiAvailable ? `<button class="secondary-button" type="button" data-go="settings">AI settings</button>` : ""}</div>
        <span class="muted ai-status" id="ai-solver-status"></span><div id="ai-result" aria-live="polite"></div>
      </form>
    </section>`;
  }
  const renderers = {};
  const renderersMap = {
    home: () => {
      const favoriteCards = state.favorites.slice(0, 4).map((favorite) =>
        `<article class="card tool-card interactive" data-favorite="${escapeHtml(favorite.id)}" tabindex="0" role="button"><div class="card-icon">☆</div><h3>${escapeHtml(favorite.name)}</h3><p>${escapeHtml(favorite.expression)}</p></article>`).join("");
      const recent = state.history.slice(0, 3).map((entry) => historyRow(entry, false)).join("");
      return `<div class="grid two">
        <section class="card hero-card"><div><div class="eyebrow">WELCOME TO YOUR PERSONAL CALCULATOR</div><div class="hero-title">A clearer answer to everyday questions.</div><p class="hero-copy">Shop smarter, split fairly, plan ahead, and make sense of the numbers that matter — all on your device.</p></div><div class="form-actions"><button class="primary-button" data-go="calculator">Open calculator →</button><button class="secondary-button" data-go="solver">Try smart solver</button></div></section>
        <section class="card hero-card"><div><div class="eyebrow">A PRIVATE, OFFLINE WORKSPACE</div><div class="hero-title">Your calculations stay yours.</div><p class="hero-copy">No account, cloud sync, or internet connection required. Your history and preferences are saved locally on this device.</p></div><div class="muted">Offline ready <span style="color:var(--mint)">●</span></div></section>
      </div>
      <div class="section-head"><div><h2>Everyday problem solvers</h2><p>Useful tools for real moments.</p></div><button class="soft-button" data-go="shopping">Explore shopping →</button></div>
      <div class="grid four">
        ${iconCard("％", "Shopping & tax", "Stack discounts and calculate tax.", "shopping")}
        ${iconCard("⇄", "Split a bill", "Tip, split, and settle contributions.", "split")}
        ${iconCard("▤", "Loan & EMI", "Estimate payments and remaining balance.", "finance")}
        ${iconCard("↔", "Unit converter", "Including common Pakistani units.", "converter")}
      </div>
      ${state.favorites.length ? `<div class="section-head"><div><h2>Your quick actions</h2><p>Saved calculations, ready when you are.</p></div><button class="soft-button" data-go="favorites">Manage favorites →</button></div><div class="grid four">${favoriteCards}</div>` : ""}
      <div class="section-head"><div><h2>Recent calculations</h2><p>Your latest answers at a glance.</p></div><button class="soft-button" data-go="history">View history →</button></div>
      <div class="card">${recent || `<div class="empty-state">Your calculation history will appear here. Turn on privacy mode in Settings to use the app without saving history.</div>`}</div>`;
    },
    calculator: () => calculatorView(false),
    scientific: () => calculatorView(true),
    solver: () => `<div class="grid two">
      ${card(`${panelHeading("Everyday calculator", "Solve calculations privately and offline.")}<form data-form="solver">
        <div class="field full"><label for="question">Your calculation</label><textarea id="question" name="question" class="solver-input" placeholder="Try: 20% of 8500&#10;I bought something for 5000 and sold it for 6500&#10;I paid 3000 after 25% discount"></textarea><span class="field-hint">Examples: “20% of 8500”, “paid 3000 after 25% discount”, “bought for 5000 and sold for 6500”, or a math expression. Enter one problem per line to compare multiple answers.</span></div>
        <div class="form-actions"><button class="primary-button" type="submit">Solve offline ✧</button><button class="secondary-button" type="button" id="voice-input">Speak</button><button class="soft-button" type="button" id="reverse-discount">Reverse a discount</button></div>
        <div id="solver-result"></div></form>`, "work-card")}
      ${card(`${panelHeading("Reverse calculator", "Find the missing original price after a discount.")}<form data-form="reverse-discount">
        ${fieldGrid(field("Price paid after discount", "reverse-paid", { value: "3000" }) + field("Discount percentage", "reverse-rate", { value: "25" }), 2)}
        <div class="form-actions"><button class="primary-button" type="submit">Find original price</button></div><div id="reverse-result"></div>
      </form><div class="formula-box">Original price = amount paid ÷ (1 − discount rate). Example: 3,000 ÷ 0.75 = 4,000 PKR.</div>`, "work-card")}
      </div>
      ${assistantCard()}
      `,
    shopping: () => `${card(`${panelHeading("Smart discount calculator", "Stack discounts in order, then add or remove tax.")}<form data-form="shopping">
      ${fieldGrid(field("Original price", "price", { value: "5000" }) + field("First discount", "discount1", { value: "25" }) + field("Second discount (optional)", "discount2", { value: "0" }) + field("Tax / GST", "tax", { value: "0" }), 2)}
      <div class="checks"><input id="reverse-shopping" type="checkbox" name="reverse"><label for="reverse-shopping">I know the final paid price; find the original price</label></div>
      <div class="field" style="margin-top:10px"><label for="paid-price">Final paid price (for reverse calculation)</label><input id="paid-price" name="paid" type="number" min="0" step="any" value="3750"></div>
      <div class="form-actions"><button class="primary-button" type="submit">Calculate my price</button><button class="soft-button" type="button" data-action="favorite-formula" data-name="My shopping discount">☆ Save as quick action</button></div><div id="shopping-result"></div>
    </form>`, "work-card")}
      ${card(`${panelHeading("Tax / GST calculator", "Add tax to a price or find tax inside a tax-inclusive price.")}<form data-form="tax">
        ${fieldGrid(field("Price", "tax-price", { value: "5000" }) + field("GST / tax rate", "tax-rate", { value: "18" }), 2)}
        <div class="checks"><input id="tax-included" type="checkbox" name="included"><label for="tax-included">This price already includes tax</label></div>
        <div class="form-actions"><button class="primary-button" type="submit">Calculate tax</button></div><div id="tax-result"></div>
      </form>`, "work-card")}`,
    split: () => card(`${panelHeading("Split the bill fairly", "Add a tip and account for what each friend already paid.")}<form data-form="split">
      ${fieldGrid(field("Bill before tip", "bill-total", { value: "12000" }) + field("Tip percentage", "bill-tip", { value: "10" }) + field("Number of friends", "bill-people", { value: "4", step: "1", min: "1" }) + field("Contributions already paid", "contributions", { type: "text", value: "5000, 0, 4000, 0", step: "", hint: "Optional: comma-separated amount per friend, in order.", full: true }), 2)}
      <div class="form-actions"><button class="primary-button" type="submit">Calculate who owes whom</button><button class="soft-button" type="button" data-action="favorite-formula" data-name="My bill split">☆ Save as quick action</button></div><div id="split-result"></div>
    </form>`, "work-card"),
    finance: () => card(`${panelHeading("Loan & installment planner", "Estimate monthly payments using a fixed-rate reducing-balance loan.")}<form data-form="loan">
      ${fieldGrid(field("Loan amount", "loan-principal", { value: "1000000" }) + field("Annual interest rate", "loan-rate", { value: "18" }) + field("Term (months)", "loan-months", { value: "36", min: "1", step: "1" }) + field("Payments already made", "loan-paid", { value: "0", min: "0", step: "1" }), 2)}
      <div class="form-actions"><button class="primary-button" type="submit">Calculate installments</button><button class="soft-button" type="button" data-action="favorite-formula" data-name="My loan estimate">☆ Save as quick action</button></div><div id="loan-result"></div>
      <p class="field-hint" style="margin-top:11px">Estimate only; lender fees, changing rates, taxes, and payment timing can change the actual schedule.</p>
    </form>`, "work-card"),
    education: () => card(`${panelHeading("Marks, percentages & averages", "Enter marks for one exam or a comma-separated set of subjects.")}<form data-form="education">
      ${fieldGrid(field("Marks achieved", "marks", { value: "425" }) + field("Maximum marks", "max-marks", { value: "500" }) + field("Subject marks (optional)", "subject-marks", { value: "", type: "text", step: "", placeholder: "e.g. 82, 76, 91", hint: "Calculates your average across subjects.", full: true }), 2)}
      <div class="form-actions"><button class="primary-button" type="submit">Calculate result</button></div><div id="education-result"></div>
      <p class="field-hint" style="margin-top:11px">A percentage is shown instead of a letter grade because grading scales vary by school and board.</p>
    </form>`, "work-card"),
    percentage: () => card(`${panelHeading("Percentage intelligence", "Find a share, compare values, and calculate percentage change.")}<form data-form="percentage">
      ${fieldGrid(field("Part / value", "percent-value", { value: "25" }) + field("Whole / total", "percent-total", { value: "200" }) + field("Starting value", "percent-from", { value: "100" }) + field("Ending value", "percent-to", { value: "125" }), 2)}
      <div class="form-actions"><button class="primary-button" type="submit">Calculate percentages</button></div><div id="percentage-result"></div>
      <p class="field-hint" style="margin-top:11px">Change is measured relative to the starting value. A negative result is a decrease.</p>
    </form>`, "work-card"),
    dates: () => card(`${panelHeading("Date & age calculator", "Find date differences, ages, countdowns, and future dates.")}<form data-form="dates">
      ${fieldGrid(field("Start / event / birth date", "date-start", { type: "date", value: today }) + field("End / today / as-of date", "date-end", { type: "date", value: today }) + field("Days to add (negative to subtract)", "date-days", { value: "30", step: "1" }), 2)}
      <div class="form-actions"><button class="primary-button" type="submit">Calculate dates</button></div><div id="dates-result"></div>
    </form>`, "work-card"),
    converter: () => card(`${panelHeading("Smart unit converter", "Conversions work offline. Currency uses a rate you enter; no live rate is fetched.")}<form data-form="converter">
      ${fieldGrid(field("Category", "unit-category", { type: "text", step: "", choices: [["length","Length"],["area","Area"],["weight","Weight"],["volume","Volume"],["temperature","Temperature"],["speed","Speed"],["storage","Storage"],["time","Time"],["currency","Currency (manual rate)"]] }) + field("Amount", "unit-value", { value: "1" }) + field("From", "unit-from", { type: "text", step: "", choices: [] }) + field("To", "unit-to", { type: "text", step: "", choices: [] }) + `<div class="field full" id="rate-field" hidden><label for="exchange-rate">Exchange rate: 1 from = ? to</label><input id="exchange-rate" name="exchangeRate" type="number" min="0.0000001" step="any" value="280"><span class="field-hint">Enter a current rate yourself. For example, 1 USD = 280 PKR.</span></div>`, 2)}
      <div class="form-actions"><button class="primary-button" type="submit">Convert</button><button class="soft-button" type="button" id="swap-units">⇄ Swap units</button></div><div id="converter-result"></div>
    </form>`, "work-card"),
    trip: () => card(`${panelHeading("Plan your trip cost", "Estimate fuel needed and split the fuel cost among passengers.")}<form data-form="trip">
      ${fieldGrid(field("Trip distance", "trip-distance", { value: "250", hint: "Kilometres" }) + field("Fuel efficiency", "trip-efficiency", { value: "12", hint: "Kilometres per litre" }) + field("Fuel price per litre", "fuel-price", { value: "280" }) + field("People sharing", "trip-people", { value: "4", min: "1", step: "1" }), 2)}
      <div class="form-actions"><button class="primary-button" type="submit">Estimate trip cost</button><button class="soft-button" type="button" data-action="favorite-formula" data-name="My trip estimate">☆ Save as quick action</button></div><div id="trip-result"></div>
    </form>`, "work-card"),
    business: () => card(`${panelHeading("Profit, loss & break-even", "Understand margin and markup, or estimate units to break even.")}<form data-form="business">
      ${fieldGrid(field("Cost per item", "business-cost", { value: "5000" }) + field("Selling price per item", "business-price", { value: "6500" }) + field("Units sold", "business-quantity", { value: "100", min: "0", step: "1" }) + field("Fixed costs", "fixed-costs", { value: "100000" }) + field("Variable cost per unit", "variable-cost", { value: "5000" }) + field("Break-even selling price", "break-even-price", { value: "6500" }), 2)}
      <div class="form-actions"><button class="primary-button" type="submit">Calculate business results</button><button class="soft-button" type="button" data-action="favorite-formula" data-name="My business estimate">☆ Save as quick action</button></div><div id="business-result"></div>
    </form>`, "work-card"),
    history: () => `<div class="section-head"><div><h2>Calculation history</h2><p>${state.privacy ? "Privacy mode is on; new calculations are not being saved." : "Up to 500 recent calculations are stored on this device."}</p></div><div class="form-actions"><button class="secondary-button" data-action="export-history">Export CSV</button><button class="secondary-button" data-action="print-history">Print / save PDF</button><button class="soft-button" data-action="clear-history">Clear history</button></div></div>
      <div class="card">${state.history.length ? `<div class="history-list">${state.history.map((entry) => historyRow(entry, true)).join("")}</div>` : `<div class="empty-state">No saved calculations yet. Results from the calculator and smart solvers appear here.</div>`}</div>`,
    favorites: () => `<div class="section-head"><div><h2>Quick actions</h2><p>Save expressions you use often. Select one to reopen it in the calculator.</p></div><button class="primary-button" data-go="calculator">New calculation</button></div>
      <div class="grid two">${state.favorites.length ? state.favorites.map((favorite) => `<article class="card"><div class="card-title"><div><h3>${escapeHtml(favorite.name)}</h3><p>${escapeHtml(favorite.expression)}</p></div><div class="form-actions"><button class="secondary-button" data-run-favorite="${escapeHtml(favorite.id)}">Open</button><button class="soft-button" data-remove-favorite="${escapeHtml(favorite.id)}" aria-label="Remove favorite">×</button></div></div></article>`).join("") : `<div class="card empty-state">No quick actions saved yet. Use “Save as quick action” on a calculator or save an expression from the calculator screen.</div>`}</div>`,
    settings: () => `<div class="grid two">
      ${card(`${panelHeading("Appearance", "Adjust the calculator to your preference.")}<div class="theme-options">${["dark","light","system"].map((theme) => `<button class="theme-option ${state.theme === theme ? "active" : ""}" data-theme="${theme}">${theme[0].toUpperCase()+theme.slice(1)}</button>`).join("")}</div>`, "work-card")}
      ${card(`${panelHeading("Currency display", "Used for money calculators and result formatting.")}<div class="field" style="margin-top:14px"><label for="settings-currency">Preferred currency</label><select id="settings-currency">${[["PKR","Pakistani rupee (PKR)"],["USD","US dollar (USD)"],["EUR","Euro (EUR)"],["GBP","British pound (GBP)"],["INR","Indian rupee (INR)"],["CAD","Canadian dollar (CAD)"],["AUD","Australian dollar (AUD)"]].map(([value,label]) => `<option value="${value}" ${state.currency===value?"selected":""}>${label}</option>`).join("")}</select></div>`, "work-card")}
      ${card(`${panelHeading("Privacy mode", "When on, new results are not added to local history.")}<div class="checks"><input id="privacy-mode" type="checkbox" ${state.privacy ? "checked" : ""}><label for="privacy-mode">Do not save new calculations to history</label></div><p class="helper" style="margin-top:9px">Existing history remains on this device until you clear it.</p>`, "work-card")}
      ${isAndroidApp ? card(`${panelHeading("AI assistant", "The Android edition keeps all core calculations offline.")}<p class="helper">Online AI is not included in this Android build. Your history, favorites, and settings are stored on this device.</p>`, "work-card") : webMode ? card(`${panelHeading("AI assistant", "Online AI is not available in the website edition.")}<p class="helper">All calculator tools work offline. AI questions, provider keys, and API services are not used in this website version.</p>`, "work-card") : card(`${panelHeading("AI assistant · Groq", "Online answers are already enabled.")}<p class="helper">The app includes a hidden built-in key, so online answers work for everyone. You may optionally replace it with your own key, stored encrypted with Windows secure storage. Questions are sent to Groq only when you choose Ask AI; the core calculator remains offline.</p><div class="field" style="margin-top:14px"><label for="groq-api-key">Replacement API key (optional)</label><div class="field-inline"><input id="groq-api-key" type="password" autocomplete="off" spellcheck="false" placeholder="Leave empty to use the built-in key"><button class="soft-button" type="button" data-action="toggle-ai-key-visibility" aria-controls="groq-api-key" aria-pressed="false">Show</button></div><a class="field-hint" href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer">Create or manage a Groq API key ↗</a></div><div class="form-actions"><button class="primary-button" type="button" data-action="save-groq-key">Save key securely</button><button class="secondary-button" type="button" data-action="test-ai-connection">Test connection</button><button class="soft-button" type="button" data-action="clear-groq-key">Remove saved key</button><span class="muted" id="ai-key-status">Checking secure storage…</span></div><p class="field-hint" style="margin-top:8px">The built-in key is never displayed. A replacement key is not validated until you test the connection or ask a question. Never paste your key into chat or share it with anyone.</p>`, "work-card")}
      ${card(`${panelHeading("Data & offline use", "Your calculations and preferences stay in this app on this device.")}<div class="form-actions"><button class="secondary-button" data-action="export-history">Export history as CSV</button><button class="secondary-button" data-action="print-history">Print / save PDF</button><button class="soft-button" data-action="clear-history">Clear calculation history</button><button class="soft-button" data-action="clear-all-data">Clear all local data</button></div><p class="helper" style="margin-top:10px">Sohaib Calculator uses local device storage and needs no account or internet connection for its core tools. No PostgreSQL server is required.</p>`, "work-card")}
      ${isAndroidApp ? "" : card(`${panelHeading("Keyboard & desktop", "Shortcuts designed for quick access.")}<div class="result-secondary"><div class="result-chip"><span>Toggle floating calculator</span><b>Ctrl + Shift + Space</b></div><div class="result-chip"><span>Hide floating calculator</span><b>Ctrl + Shift + H</b></div><div class="result-chip"><span>Type numbers and operators</span><b>Focus anywhere outside a field</b></div><div class="result-chip"><span>Calculate / submit</span><b>Enter</b></div><div class="result-chip"><span>Clear expression</span><b>Esc</b></div></div><div class="form-actions"><button class="secondary-button" id="settings-pin">${state.alwaysOnTop ? "Turn off" : "Keep window on top"}</button></div><p class="helper" style="margin-top:9px">The floating calculator stays above other apps. Voice input depends on Windows speech recognition availability.</p>`, "work-card")}
    </div>`
  };
  // Expose the page functions only after they are initialized.
  Object.assign(renderers, renderersMap);

  function calculatorView(scientific) {
    const keys = scientific
      ? ["sin(", "cos(", "tan(", "asin(", "acos(", "atan(", "log(", "ln(", "sqrt(", "cbrt(", "abs(", "π", "e", "^", "!", "(", ")", "%", "⌫", "AC", "7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", ".", "+", "="]
      : ["AC", "⌫", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "0", ".", "="];
    const keypad = keys.map((key) => {
      const action = key === "AC" ? "clear" : key === "⌫" ? "backspace" : key === "=" ? "equals" : "";
      const cls = ["+", "−", "×", "÷", "^"].includes(key) ? "operator" : ["AC", "⌫", "%"].includes(key) ? "utility" : key === "=" ? "equals" : "";
      return `<button class="key ${cls}" data-calc-action="${action}" data-insert="${action ? "" : escapeHtml(key)}">${escapeHtml(key)}</button>`;
    }).join("");
    const latest = state.history.filter((entry) => entry.tool === (scientific ? "Scientific" : "Calculator")).slice(0, 5);
    return `<section class="card work-card">
      <div class="card-title"><div><h2>${scientific ? "Scientific calculator" : "Standard calculator"}</h2><p>${scientific ? "Powers, roots, trig, logarithms, factorials, π, and e." : "A clean keypad for everyday arithmetic."}</p></div>
      ${scientific ? `<div class="field" style="width:105px"><label for="angle-mode">Angle</label><select id="angle-mode"><option value="DEG" ${state.angle==="DEG"?"selected":""}>Degrees</option><option value="RAD" ${state.angle==="RAD"?"selected":""}>Radians</option></select></div>` : ""}
      </div>
      <div class="calculator-layout" style="margin-top:14px">
        <div><div class="calc-display"><div class="calc-expression" id="calc-expression"></div><div class="calc-result" id="calc-result" aria-live="polite">0</div></div>
        <input id="calc-input" class="calc-input" aria-label="Calculator expression" placeholder="Type an expression, e.g. (25 + 5) × 4" autocomplete="off" spellcheck="false">
        <div class="calc-keys ${scientific ? "" : "standard"}">${keypad}</div>
        <div class="memory-row"><button class="key" data-memory="MC">MC</button><button class="key" data-memory="MR">MR</button><button class="key" data-memory="M+">M+</button><button class="key" data-memory="M−">M−</button><button class="key" data-memory="MS">MS</button><button class="key" data-action="favorite-expression">☆ Save</button></div>
        </div>
        <aside class="mini-history"><div class="card-title"><div><h3>Recent answers</h3><p>Your recent ${scientific ? "scientific" : "standard"} work.</p></div><button class="soft-button" data-go="history">All</button></div>
          <div class="history-list">${latest.length ? latest.map((entry) => historyRow(entry, false)).join("") : `<div class="empty-state">Your results appear here after you calculate.</div>`}</div>
          <div class="formula-box">Order of operations is respected. ${scientific ? `Trigonometry is in ${state.angle.toLowerCase()} by default; change it above.` : "Use brackets to control the order."}</div>
          ${scientific ? "" : assistantCard()}
        </aside>
      </div>
    </section>`;
  }

  function historyRow(entry, withNote) {
    const time = new Date(entry.created).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" });
    const reusable = !withNote && ["Calculator", "Scientific"].includes(entry.tool);
    return `<article class="history-row" ${withNote ? "" : `data-history-entry="${escapeHtml(entry.id)}" tabindex="0" role="button"`} ${reusable ? `data-reuse="${escapeHtml(entry.expression)}"` : ""}>
      <div class="history-row-top"><span class="history-row-expression" title="${escapeHtml(entry.expression)}">${escapeHtml(entry.expression || entry.tool)}</span><b>${escapeHtml(entry.result)}</b></div>
      <div class="history-row-note">${escapeHtml(entry.note || entry.explanation || `${entry.tool} · ${time}`)}</div>
      ${withNote ? `<div class="form-actions"><input class="note-input" data-note-id="${escapeHtml(entry.id)}" value="${escapeHtml(entry.note)}" placeholder="Add a note"><button class="soft-button" data-save-note="${escapeHtml(entry.id)}">Save note</button><button class="soft-button" data-favorite-history="${escapeHtml(entry.id)}">☆ Favorite</button></div>` : ""}
    </article>`;
  }

  function updateCalcPreview() {
    const input = $("#calc-input");
    const expression = input?.value ?? "";
    state.expression = expression;
    const preview = $("#calc-result");
    const formula = $("#calc-expression");
    if (!preview || !formula) return;
    formula.textContent = expression;
    if (!expression.trim()) { preview.textContent = "0"; return; }
    try { preview.textContent = number(M.evaluateExpression(expression, state.angle), 10); }
    catch { preview.textContent = "…"; }
  }
  function loadExpression(expression) {
    if (!$("#calc-input")) navigate("calculator");
    const input = $("#calc-input");
    if (!input) return;
    input.value = expression;
    updateCalcPreview();
    input.focus();
  }
  function calculateCurrent() {
    const input = $("#calc-input");
    if (!input || !input.value.trim()) return;
    try {
      const answer = M.evaluateExpression(input.value, state.angle);
      $("#calc-result").textContent = number(answer, 10);
      storeHistory({ expression: input.value, result: number(answer, 10), tool: state.page === "scientific" ? "Scientific" : "Calculator", formula: input.value, explanation: "Order of operations applied." });
      toast(`Answer: ${number(answer, 10)}`);
      $("#calc-expression").textContent = `${input.value} =`;
    } catch (error) {
      toast(error.message);
    }
  }

  function showResult(selector, html) {
    const target = $(selector);
    if (target) {
      target.setAttribute("aria-live", "polite");
      target.innerHTML = html;
    }
  }
  function runForm(form) {
    const data = Object.fromEntries(new FormData(form).entries());
    const kind = form.dataset.form;
    const values = { ...collectFormValues(form), __formKind: kind };
    if (kind === "ai-assistant") { void askAssistant(form); return; }
    try {
      if (kind === "solver") {
        const questions = (data.question || "").split(/\r?\n/).map((text) => text.trim()).filter(Boolean);
        if (!questions.length) throw new Error("Enter a calculation to solve.");
        const outputs = questions.map((question) => {
          try {
            const answer = M.naturalLanguage(question, state.angle);
            storeHistory({ expression: question, result: number(answer.result, 10), tool: "Smart solver", formula: answer.formula, explanation: answer.explanation, values: { ...values, question } });
            return `<div style="margin-top:12px">${resultBox("Answer · " + question, number(answer.result, 10), answer.explanation, [], answer.formula)}</div>`;
          } catch (error) {
            return `<p class="result-detail error-text" style="margin-top:10px">${escapeHtml(question)}: ${escapeHtml(error.message)}</p>`;
          }
        });
        showResult("#solver-result", outputs.join(""));
      } else if (kind === "reverse-discount") {
        const result = M.discount({ paid: data["reverse-paid"], first: data["reverse-rate"], reverse: true });
        showResult("#reverse-result", resultBox("Estimated original price", money(result.original), `${money(result.discounted)} paid after ${number(data["reverse-rate"], 2)}% off. Estimated savings: ${money(result.saved)}.`, [["You paid", money(result.discounted)], ["You saved", money(result.saved)]], `${money(result.discounted)} ÷ (1 − ${data["reverse-rate"]}/100) = ${money(result.original)}`));
        storeHistory({ expression: `Reverse ${data["reverse-rate"]}% discount from ${data["reverse-paid"]}`, result: money(result.original), tool: "Reverse discount", formula: "Paid price ÷ (1 − discount rate)", explanation: "Find the original price before discount.", values });
      } else if (kind === "shopping") {
        const reverse = $("#reverse-shopping").checked;
        const result = M.discount({ price: data.price, paid: data.paid, first: data.discount1, second: data.discount2, tax: data.tax, reverse });
        const title = reverse ? "Estimated original price" : "Your final price";
        const details = reverse
          ? `Paid ${money(result.total)} including ${money(result.taxAmount)} tax; ${money(result.discounted)} was the price after discounts and before tax.`
          : `${money(result.original)} → ${money(result.discounted)} after discounts${Number(data.tax) ? `, then ${money(result.taxAmount)} tax` : ""}.`;
        const formula = reverse
          ? `${money(result.total)} ÷ (1 + ${data.tax}% tax) ÷ ((1 − ${data.discount1}%) × (1 − ${data.discount2}%))`
          : `Sequential discounts: ${number(data.discount1)}%, then ${number(data.discount2)}%;${Number(data.tax) ? ` tax: ${number(data.tax)}%` : ""}`;
        showResult("#shopping-result", resultBox(title, money(reverse ? result.original : result.total), details, [["Discount savings", money(result.saved)], ["Tax", money(result.taxAmount)], ["After discounts", money(result.discounted)]], formula));
        storeHistory({ expression: reverse ? `Reverse discounts from ${data.paid}` : `${data.price} less ${data.discount1}% then ${data.discount2}%`, result: money(reverse ? result.original : result.total), tool: "Shopping", formula, explanation: details, values });
      } else if (kind === "tax") {
        const result = M.tax({ price: data["tax-price"], rate: data["tax-rate"], included: $("#tax-included").checked });
        const formula = $("#tax-included").checked
          ? `${money(data["tax-price"])} ÷ (1 + ${number(data["tax-rate"])} / 100) = ${money(result.base)}; tax = total − base = ${money(result.taxAmount)}`
          : `${money(result.base)} × ${number(data["tax-rate"])}% = ${money(result.taxAmount)}`;
        showResult("#tax-result", resultBox($("#tax-included").checked ? "Price before tax" : "Price with tax", money($("#tax-included").checked ? result.base : result.total), $("#tax-included").checked ? `Tax included in the price: ${money(result.taxAmount)}.` : `${money(result.taxAmount)} tax added to ${money(result.base)}.`, [["Before tax", money(result.base)], ["Tax", money(result.taxAmount)], ["Total", money(result.total)]], formula));
        storeHistory({ expression: `Tax ${data["tax-rate"]}% on ${data["tax-price"]}`, result: money(result.total), tool: "Tax / GST", explanation: `Tax amount: ${money(result.taxAmount)}.`, values });
      } else if (kind === "split") {
        const contributions = data.contributions.trim() ? data.contributions.split(",").map((n) => Number(n.trim())) : [];
        if (contributions.some((n) => !Number.isFinite(n) || n < 0)) throw new Error("Contributions must be non-negative amounts separated by commas.");
        if (contributions.length > Number(data["bill-people"])) throw new Error("Enter no more contributions than the number of friends.");
        const result = M.splitBill({ total: data["bill-total"], tip: data["bill-tip"], people: data["bill-people"], contributions });
        const settlements = [
          ...result.settlements.map((item) => `<div class="split-line"><span>Friend ${item.from} pays Friend ${item.to}</span><b>${money(item.amount)}</b></div>`),
          ...result.remainingOwed.map((item) => `<div class="split-line"><span>Friend ${item.index} still owes the venue</span><b>${money(item.amount)}</b></div>`),
          ...result.remainingCredit.map((item) => `<div class="split-line"><span>Friend ${item.index} should receive a refund</span><b>${money(item.amount)}</b></div>`)
        ].join("") || `<div class="result-detail">${contributions.length ? "Contributions are balanced." : "No contributions entered; each friend pays the same share."}</div>`;
        showResult("#split-result", `${resultBox("Each person's fair share", money(result.share), `Bill ${money(result.total)} + ${money(result.tipAmount)} tip = ${money(result.grandTotal)} total.`, [["Bill + tip", money(result.grandTotal)], ["Tip", money(result.tipAmount)], ["Friends", String(data["bill-people"])]])}<div class="split-list">${settlements}</div>`);
        storeHistory({ expression: `Split ${data["bill-total"]} among ${data["bill-people"]}`, result: money(result.share), tool: "Split bill", explanation: `${result.settlements.length} settlement(s) calculated.`, values });
      } else if (kind === "loan") {
        const result = M.loan({ principal: data["loan-principal"], annualRate: data["loan-rate"], months: data["loan-months"], paidMonths: data["loan-paid"] });
        showResult("#loan-result", resultBox("Estimated monthly installment", money(result.payment), `Total repayment: ${money(result.total)} over ${data["loan-months"]} months.`, [["Total interest", money(result.interest)], ["Remaining balance", money(result.balance)], ["Payments made", `${data["loan-paid"]} / ${data["loan-months"]}`]], "Fixed monthly rate = annual rate ÷ 12. EMI uses the reducing-balance formula."));
        storeHistory({ expression: `Loan ${data["loan-principal"]} at ${data["loan-rate"]}% for ${data["loan-months"]} months`, result: money(result.payment), tool: "Loan & EMI", explanation: `Total interest: ${money(result.interest)}; remaining: ${money(result.balance)}.`, values });
      } else if (kind === "education") {
        const max = Number(data["max-marks"]), marks = Number(data.marks);
        if (!Number.isFinite(max) || max <= 0 || !Number.isFinite(marks) || marks < 0 || marks > max) throw new Error("Enter marks from zero up to the maximum marks.");
        const subjects = data["subject-marks"].trim() ? data["subject-marks"].split(",").map((n) => Number(n.trim())) : [];
        if (subjects.some((n) => !Number.isFinite(n) || n < 0)) throw new Error("Subject marks must be non-negative numbers separated by commas.");
        const percent = marks / max * 100;
        const average = subjects.length ? subjects.reduce((a, b) => a + b, 0) / subjects.length : null;
        showResult("#education-result", resultBox("Marks percentage", `${number(percent)}%`, `${number(marks)} out of ${number(max)} marks.`, [["Marks earned", number(marks)], ["Maximum", number(max)], ...(average === null ? [] : [["Subject average", number(average)]])], `${number(marks)} ÷ ${number(max)} × 100 = ${number(percent)}%`));
        storeHistory({ expression: `${marks} / ${max} marks`, result: `${number(percent)}%`, tool: "Education", explanation: `Percentage from ${marks} of ${max}.`, values });
      } else if (kind === "percentage") {
        const result = M.percentage({ value: data["percent-value"], total: data["percent-total"], from: data["percent-from"], to: data["percent-to"] });
        showResult("#percentage-result", resultBox("Value as a share", `${number(result.share)}%`, `${number(data["percent-value"])} is ${number(result.share)}% of ${number(data["percent-total"])}.`, [["Percentage change", result.change === null ? "N/A" : `${result.change > 0 ? "+" : ""}${number(result.change)}%`], ["Starting value", number(data["percent-from"])], ["Ending value", number(data["percent-to"])]], `Share = part ÷ whole × 100. Change = (ending − starting) ÷ |starting| × 100.`));
        storeHistory({ expression: `${data["percent-value"]} of ${data["percent-total"]}`, result: `${number(result.share)}%`, tool: "Percent tools", explanation: `Change from ${data["percent-from"]} to ${data["percent-to"]}: ${number(result.change)}%.`, values });
      } else if (kind === "dates") {
        const output = M.dateTools({ start: data["date-start"], end: data["date-end"], days: data["date-days"], birthDate: data["date-start"], asOf: data["date-end"] });
        const days = output.daysBetween;
        const age = output.age;
        showResult("#dates-result", resultBox("Date calculation", output.addedDate || "—", `Adding ${data["date-days"]} days to ${data["date-start"]}.`, [["Days between", `${days} days`], ["Working days", `${output.workingDays} weekdays`], ["Exact age", age ? `${age.years} years, ${age.months} months, ${age.days} days` : "—"], ["From event date", days >= 0 ? `${days} days ago` : `${Math.abs(days)} days away`]], `${data["date-end"]} − ${data["date-start"]} = ${days} days`));
        storeHistory({ expression: `${data["date-start"]} to ${data["date-end"]}`, result: `${days} days`, tool: "Date & time", explanation: `Date after ${data["date-days"]} days: ${output.addedDate}.`, values });
      } else if (kind === "converter") {
        const result = M.convert({ value: data["unit-value"], category: data["unit-category"], from: data["unit-from"], to: data["unit-to"], exchangeRate: data.exchangeRate });
        showResult("#converter-result", resultBox("Converted amount", `${number(result.value, 8)} ${data["unit-to"]}`, result.note, [["From", `${data["unit-value"]} ${data["unit-from"]}`], ["To", data["unit-to"]], ...(data["unit-category"] === "currency" ? [["Rate", `1 ${data["unit-from"]} = ${number(data.exchangeRate, 6)} ${data["unit-to"]}`]] : [])]));
        storeHistory({ expression: `${data["unit-value"]} ${data["unit-from"]} → ${data["unit-to"]}`, result: `${number(result.value, 8)} ${data["unit-to"]}`, tool: "Unit converter", explanation: result.note, values });
      } else if (kind === "trip") {
        const result = M.trip({ distance: data["trip-distance"], efficiency: data["trip-efficiency"], fuelPrice: data["fuel-price"], people: data["trip-people"] });
        showResult("#trip-result", resultBox("Estimated fuel cost", money(result.cost), `${number(data["trip-distance"])} km trip needs about ${number(result.fuel)} litres.`, [["Fuel needed", `${number(result.fuel)} L`], ["Whole trip", money(result.cost)], ["Per person", money(result.each)]]));
        storeHistory({ expression: `${data["trip-distance"]} km trip`, result: money(result.each), tool: "Trip cost", explanation: `${number(result.fuel)} L estimated; ${money(result.cost)} total.`, values });
      } else if (kind === "business") {
        const result = M.business({ cost: data["business-cost"], price: data["business-price"], fixed: data["fixed-costs"], variable: data["variable-cost"], breakEvenPrice: data["break-even-price"], quantity: data["business-quantity"] });
        const be = result.breakEvenUnits === null ? "Not reachable at this price" : `${number(result.breakEvenUnits, 0)} units`;
        showResult("#business-result", resultBox(result.profit >= 0 ? "Profit per item" : "Loss per item", money(Math.abs(result.profit)), `${result.profit >= 0 ? "Profit" : "Loss"} margin: ${number(result.margin)}%.`, [["Revenue", money(result.revenue)], ["Profit after fixed costs", money(result.totalProfit)], ["Markup", result.markup === null ? "N/A" : `${number(result.markup)}%`], ["Margin", `${number(result.margin)}%`], ["Break-even", be]], "Revenue = selling price × units sold. Profit after fixed costs = (selling price − cost per item) × units sold − fixed costs."));
        storeHistory({ expression: `Sell ${data["business-quantity"]} at ${data["business-price"]}, cost ${data["business-cost"]}`, result: money(result.totalProfit), tool: "Business", explanation: `Revenue ${money(result.revenue)}; margin ${number(result.margin)}%; break-even ${be}.`, values });
      }
    } catch (error) {
      const target = {
        solver: "#solver-result", "reverse-discount": "#reverse-result", shopping: "#shopping-result", tax: "#tax-result",
        split: "#split-result", loan: "#loan-result", education: "#education-result", percentage: "#percentage-result", dates: "#dates-result",
        converter: "#converter-result", trip: "#trip-result", business: "#business-result"
      }[kind];
      if (target) showResult(target, `<p class="result-detail error-text">${escapeHtml(error.message || "Could not calculate. Check your values.")}</p>`);
      else toast(error.message);
    }
  }

  function initializeConverter() {
    const form = $('[data-form="converter"]');
    if (!form) return;
    const category = $("#unit-category");
    const from = $("#unit-from");
    const to = $("#unit-to");
    const rate = $("#rate-field");
    function updateUnits() {
      const type = category.value;
      const units = type === "temperature" ? ["C", "F", "K"]
        : type === "currency" ? ["USD", "PKR", "EUR", "GBP", "INR", "CAD", "AUD"]
          : Object.keys(M.unitGroups[type] || {});
      const previousFrom = from.value, previousTo = to.value;
      from.innerHTML = units.map((unit) => `<option value="${escapeHtml(unit)}">${escapeHtml(unit)}</option>`).join("");
      to.innerHTML = units.map((unit) => `<option value="${escapeHtml(unit)}">${escapeHtml(unit)}</option>`).join("");
      if (units.includes(previousFrom)) from.value = previousFrom;
      if (units.includes(previousTo)) to.value = previousTo;
      if (from.value === to.value && units.length > 1) to.selectedIndex = 1;
      rate.hidden = type !== "currency";
    }
    category.addEventListener("change", updateUnits);
    updateUnits();
    $("#swap-units").addEventListener("click", () => {
      const old = from.value; from.value = to.value; to.value = old;
      if (category.value === "currency") {
        const rateInput = $("#exchange-rate");
        const rateValue = Number(rateInput.value);
        if (Number.isFinite(rateValue) && rateValue > 0) rateInput.value = String(1 / rateValue);
      }
    });
  }

  function favorite(name, expression, targetPage = "calculator", values = null) {
    if (!expression.trim()) { toast("Enter a calculation before saving it."); return; }
    const record = { id: `${Date.now()}-${Math.random().toString(36).slice(2,6)}`, name: name.trim() || "Quick calculation", expression: expression.trim(), page: targetPage, values };
    state.favorites.unshift(record);
    state.favorites = state.favorites.slice(0, 100);
    save("nexora-favorites", state.favorites);
    toast("Saved to Favorites.");
  }
  function openFavorite(favorite) {
    if (!favorite) return;
    navigate(favorite.page || "calculator");
    setTimeout(() => {
      if (favorite.values) {
        restoreFormValues(favorite.page || "calculator", favorite.values);
      } else if (favorite.page === "calculator" || favorite.page === "scientific") {
        loadExpression(favorite.expression);
      } else {
        toast("This older favorite has no saved form values.");
      }
    }, 0);
  }
  function restoreFormValues(page, values) {
    const forms = [...view.querySelectorAll("form")];
    const form = values.__formKind
      ? forms.find((candidate) => candidate.dataset.form === values.__formKind)
      : forms.find((candidate) => Object.keys(values).some((name) => candidate.elements.namedItem(name))) || forms[0];
    if (!form) return;
    if (page === "converter" && values["unit-category"]) {
      const category = form.elements.namedItem("unit-category");
      category.value = values["unit-category"];
      category.dispatchEvent(new Event("change", { bubbles: true }));
    }
    Object.entries(values).forEach(([name, value]) => {
      if (name.startsWith("__")) return;
      const control = form.elements.namedItem(name);
      if (!control) return;
      if (control.type === "checkbox") control.checked = value === true || value === "on";
      else control.value = value;
    });
    if (page === "shopping") $("#reverse-shopping")?.dispatchEvent(new Event("change", { bubbles: true }));
    form.querySelector("input:not([type=hidden]), textarea, select")?.focus();
  }
  function openHistoryEntry(entry) {
    if (!entry) return;
    if (entry.tool === "AI assistant") {
      navigate("calculator");
      $("#ai-question").value = entry.expression;
      $("#ai-result").innerHTML = `<div class="ai-answer">${escapeHtml(entry.result)}</div><button class="soft-button" type="button" data-copy-ai-answer>Copy answer</button>`;
      $("#ai-solver-status").textContent = "Saved answer from history.";
      return;
    }
    if (["Calculator", "Scientific"].includes(entry.tool)) {
      navigate(entry.tool === "Scientific" ? "scientific" : "calculator");
      loadExpression(entry.expression);
      return;
    }
    const page = historyPages[entry.tool];
    if (!page) { loadExpression(entry.expression); return; }
    navigate(page);
    if (entry.values) restoreFormValues(page, entry.values);
    else toast("This older result has no saved form values to restore.");
  }
  function exportHistory() {
    if (!state.history.length) { toast("There is no history to export yet."); return; }
    const columns = ["Date", "Tool", "Expression", "Result", "Formula", "Explanation", "Note"];
    const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const rows = state.history.map((entry) => [entry.created, entry.tool, entry.expression, entry.result, entry.formula, entry.explanation, entry.note]);
    const blob = new Blob([[columns, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `sohaib-calculations-${today}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    toast("Calculation history exported.");
  }
  function setTheme(theme) {
    state.theme = theme;
    save("nexora-theme", theme);
    document.body.classList.toggle("light-theme", theme === "light" || (theme === "system" && matchMedia("(prefers-color-scheme: light)").matches));
    render({ preserveScroll: true });
  }
  function setCurrency(currency) {
    state.currency = currency;
    save("nexora-currency", currency);
    render({ preserveScroll: true });
    toast(`Currency display set to ${currency}.`);
  }
  async function clearAllData() {
    if (!window.confirm("Clear history, favorites, preferences, and the saved AI key from this device?")) return;
    try {
      if (window.desktop?.clearGroqKey) await window.desktop.clearGroqKey();
      localStorage.clear();
      state.history = [];
      state.favorites = [];
      state.currency = "PKR";
      state.theme = "dark";
      state.privacy = false;
      state.memory = 0;
      state.expression = "";
      state.alwaysOnTop = false;
      document.body.classList.remove("light-theme");
      window.desktop?.setAlwaysOnTop(false);
      render({ preserveScroll: true });
      toast("All local calculator data and preferences were cleared.");
    } catch (error) {
      toast(error.message || "Could not clear all local data.");
    }
  }
  function useVoice() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { toast("Speech recognition is not available in this app."); return; }
    const recognition = new Recognition();
    recognition.lang = navigator.language || "en-US";
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const text = event.results[0][0].transcript;
      $("#question").value = text;
      toast("Voice input captured. Select Solve offline to calculate.");
    };
    recognition.onerror = (event) => toast(`Speech input: ${event.error}.`);
    recognition.start();
    toast("Listening…");
  }

  function handleViewClick(event) {
    const target = event.target.closest("button, [data-go], [data-favorite], [data-reuse], [data-history-entry], [data-run-favorite], [data-remove-favorite], [data-save-note], [data-favorite-history], [data-copy-ai-answer]");
    if (!target) return;
    if (target.hasAttribute("data-copy-ai-answer")) {
      const answer = $("#ai-result .ai-answer")?.textContent || "";
      navigator.clipboard?.writeText(answer).then(() => toast("AI answer copied.")).catch(() => toast("Could not copy the AI answer."));
      return;
    }
    if (target.dataset.go) { navigate(target.dataset.go); return; }
    if (target.dataset.favorite) {
      const favorite = state.favorites.find((item) => item.id === target.dataset.favorite);
      openFavorite(favorite);
      return;
    }
    if (target.dataset.runFavorite) {
      const favorite = state.favorites.find((item) => item.id === target.dataset.runFavorite);
      openFavorite(favorite);
      return;
    }
    if (target.dataset.removeFavorite) {
      state.favorites = state.favorites.filter((item) => item.id !== target.dataset.removeFavorite);
      save("nexora-favorites", state.favorites); render({ preserveScroll: true }); toast("Favorite removed."); return;
    }
    if (target.dataset.reuse) {
      loadExpression(target.dataset.reuse);
      return;
    }
    if (target.dataset.historyEntry) {
      openHistoryEntry(state.history.find((entry) => entry.id === target.dataset.historyEntry));
      return;
    }
    if (target.dataset.saveNote) {
      const note = $(`[data-note-id="${CSS.escape(target.dataset.saveNote)}"]`)?.value || "";
      const entry = state.history.find((item) => item.id === target.dataset.saveNote);
      if (entry) { entry.note = note; save("nexora-history", state.history); render({ preserveScroll: true }); toast("Note saved."); }
      return;
    }
    if (target.dataset.favoriteHistory) {
      const entry = state.history.find((item) => item.id === target.dataset.favoriteHistory);
      if (entry) favorite(entry.tool, entry.expression, historyPages[entry.tool] || "calculator", entry.values);
      return;
    }
    const action = target.dataset.action || target.id;
    if (["save-groq-key", "clear-groq-key", "test-ai-connection", "toggle-ai-key-visibility"].includes(action)) {
      void handleAiSettings(action);
      return;
    }
    if (target.hasAttribute("data-calc-action")) {
      const input = $("#calc-input");
      const calcAction = target.dataset.calcAction;
      if (calcAction === "clear") input.value = "";
      else if (calcAction === "backspace") input.value = input.value.slice(0, -1);
      else if (calcAction === "equals") { calculateCurrent(); return; }
      else input.value += target.dataset.insert;
      updateCalcPreview();
      input.focus();
    } else if (target.dataset.memory) {
      const input = $("#calc-input");
      const current = (() => { try { return M.evaluateExpression(input.value || "0", state.angle); } catch { return 0; } })();
      if (target.dataset.memory === "MC") state.memory = 0;
      if (target.dataset.memory === "MS") state.memory = current;
      if (target.dataset.memory === "M+") state.memory += current;
      if (target.dataset.memory === "M−") state.memory -= current;
      if (target.dataset.memory === "MR") input.value = String(state.memory);
      updateCalcPreview();
      input.focus();
    } else if (action === "favorite-expression") favorite("Saved expression", $("#calc-input")?.value || "", state.page);
    else if (action === "favorite-formula") {
      const form = target.closest("form");
      const values = { ...collectFormValues(form), __formKind: form.dataset.form };
      const expression = [...Object.entries(values)].filter(([key]) => !key.startsWith("__")).map(([key, value]) => `${key}=${value}`).join(" · ");
      favorite(target.dataset.name || "Saved calculator", expression, state.page, values);
    } else if (action === "export-history") exportHistory();
    else if (action === "print-history") window.print();
    else if (action === "clear-history") {
      if (!state.history.length) { toast("History is already empty."); return; }
      state.history = []; save("nexora-history", state.history); render({ preserveScroll: true }); toast("History cleared.");
    } else if (action === "clear-all-data") {
      void clearAllData();
    } else if (target.id === "voice-input") useVoice();
    else if (target.id === "reverse-discount") { $("#reverse-paid").focus(); }
    else if (target.id === "settings-pin") {
      state.alwaysOnTop = !state.alwaysOnTop;
      window.desktop?.setAlwaysOnTop(state.alwaysOnTop);
      render({ preserveScroll: true });
      toast(state.alwaysOnTop ? "Window will stay on top." : "Window is no longer pinned.");
    }
  }

  document.querySelector(".navigation").addEventListener("click", (event) => {
    const item = event.target.closest("[data-page]");
    if (item) navigate(item.dataset.page);
  });
  $("#nav-search").addEventListener("input", (event) => filterNavigation(event.target.value));
  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey && !event.target.matches?.("input, textarea, select")) {
      event.preventDefault();
      $("#nav-search")?.focus();
    }
  });
  view.addEventListener("click", handleViewClick);
  view.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const target = event.target.closest?.('[role="button"][tabindex="0"]');
    if (!target) return;
    event.preventDefault();
    target.click();
  });
  view.addEventListener("submit", (event) => {
    const form = event.target.closest("[data-form]");
    if (!form) return;
    event.preventDefault();
    runForm(form);
  });
  view.addEventListener("input", (event) => {
    if (event.target.id === "calc-input") updateCalcPreview();
    if (event.target.id === "ai-question") $("#ai-question-count").textContent = `${event.target.value.length.toLocaleString()} / 4,000`;
  });
  view.addEventListener("change", (event) => {
    if (event.target.id === "angle-mode") { state.angle = event.target.value; updateCalcPreview(); }
    if (event.target.id === "settings-currency") setCurrency(event.target.value);
    if (event.target.id === "privacy-mode") {
      state.privacy = event.target.checked;
      save("nexora-privacy", String(state.privacy));
      toast(state.privacy ? "Privacy mode enabled; new calculations will not be saved." : "Privacy mode disabled.");
    }
    if (event.target.id === "reverse-shopping" || event.target.id === "tax-included") {
      const form = event.target.closest("form");
      if (event.target.id === "reverse-shopping") $("#price").disabled = event.target.checked;
    }
  });
  view.addEventListener("click", (event) => {
    const themeButton = event.target.closest("[data-theme]");
    if (themeButton) setTheme(themeButton.dataset.theme);
  });
  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented) return;
    if (event.key === "Escape") {
      const input = $("#calc-input");
      if (input && ["calculator", "scientific"].includes(state.page)) {
        input.value = "";
        updateCalcPreview();
        input.focus();
      }
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      if (state.page === "calculator" || state.page === "scientific") { event.preventDefault(); favorite("Saved expression", $("#calc-input")?.value || ""); }
      return;
    }
    if (event.target.id === "calc-input") {
      if (event.key === "Enter") { event.preventDefault(); calculateCurrent(); }
      return;
    }
    if (event.target.matches?.("input, textarea, select") || event.target.isContentEditable) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const keyMap = { "*": "×", "/": "÷", "-": "−", "+": "+", ".": ".", ",": ".", "%": "%", "^": "^", "(": "(", ")": ")" };
    const keyText = /^[0-9]$/.test(event.key) ? event.key : keyMap[event.key];
    if (!keyText && event.key !== "Backspace" && event.key !== "=" && event.key !== "Enter") return;
    if (!["calculator", "scientific"].includes(state.page)) navigate("calculator");
    const input = $("#calc-input");
    if (!input) return;
    event.preventDefault();
    if (event.key === "Backspace") input.value = input.value.slice(0, -1);
    else if (event.key === "=" || event.key === "Enter") { calculateCurrent(); input.focus(); return; }
    else input.value += keyText;
    updateCalcPreview();
    input.focus();
  });
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", (event) => {
    if (state.theme === "system") document.body.classList.toggle("light-theme", event.matches);
  });

  $("#quick-calc").addEventListener("click", () => {
    navigate("calculator");
    setTimeout(() => $("#calc-input")?.focus(), 0);
  });
  const toggleFloating = () => window.desktop ? window.desktop.toggleFloating() : toast("The floating window is available in the Windows app.");
  $("#floating-calc").addEventListener("click", toggleFloating);
  $("#sidebar-float").addEventListener("click", toggleFloating);
  $("#float-window").addEventListener("click", toggleFloating);
  $("#theme-toggle").addEventListener("click", () => setTheme(document.body.classList.contains("light-theme") ? "dark" : "light"));
  $("#minimize-window").addEventListener("click", () => window.desktop?.minimize());
  $("#maximize-window").addEventListener("click", () => window.desktop?.toggleMaximize());
  $("#close-window").addEventListener("click", () => window.desktop?.close());
  $("#pin-window").addEventListener("click", () => {
    state.alwaysOnTop = !state.alwaysOnTop;
    window.desktop?.setAlwaysOnTop(state.alwaysOnTop);
    $("#pin-window").classList.toggle("selected", state.alwaysOnTop);
    toast(state.alwaysOnTop ? "Window will stay on top." : "Window is no longer pinned.");
  });
  view.addEventListener("input", (event) => {
    if (event.target.id === "reverse-shopping") $("#price").disabled = event.target.checked;
  });

  if (miniMode) navigate("calculator");
  else render();
})();
