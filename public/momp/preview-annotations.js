(() => {
  const current = document.currentScript;
  const source = current instanceof HTMLScriptElement ? current : document.querySelector("script[src*='preview-annotations.js']");
  if (!(source instanceof HTMLScriptElement) || document.getElementById("momp-notes")) {
    return;
  }

  const slug = new URL(source.src, location.href).searchParams.get("slug");
  if (!slug) {
    return;
  }

  const KINDS = {
    a: "Lien",
    button: "Bouton",
    section: "Section",
    article: "Article",
    header: "En-tête",
    footer: "Pied de page",
    nav: "Navigation",
    form: "Formulaire",
    h1: "Titre",
    h2: "Titre",
    h3: "Titre",
    h4: "Titre",
    img: "Image",
    li: "Liste",
    p: "Texte",
    label: "Libellé",
    input: "Champ",
    textarea: "Champ",
    select: "Liste",
    figure: "Figure",
    main: "Contenu",
    body: "Page",
  };
  const MEANINGFUL = new Set(Object.keys(KINDS));

  const state = {
    commenting: false,
    comments: [],
    user: null,
    target: null,
    selectedId: null,
  };

  const host = document.createElement("div");
  host.id = "momp-notes";
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `
    <style>
      :host { position: fixed; inset: 0; z-index: 2147483646; pointer-events: none; }
      * { box-sizing: border-box; }
      [hidden] { display: none !important; }
      button, textarea { font: inherit; }
      .highlight {
        position: fixed;
        border: 2px solid #c45c32;
        background: rgba(196, 92, 50, 0.14);
        border-radius: 8px;
        pointer-events: none;
      }
      .pins { position: absolute; inset: 0; }
      .pin, .dock, .composer, .detail, .panel { pointer-events: auto; }
      .pin {
        position: absolute;
        width: 28px;
        height: 28px;
        margin: -14px 0 0 -14px;
        border: 2px solid #f7f4ec;
        border-radius: 999px;
        background: #c45c32;
        color: #f7f4ec;
        font-size: 13px;
        font-weight: 700;
        box-shadow: 0 8px 20px rgba(28, 36, 22, 0.25);
        cursor: pointer;
      }
      .pin.resolved { background: #2f5d45; }
      .pin.active { outline: 2px solid #1c2416; outline-offset: 2px; }
      .dock { position: fixed; right: 16px; bottom: 16px; display: grid; justify-items: end; gap: 8px; font-family: system-ui, sans-serif; }
      .hint, .card, .panel {
        background: #f7f4ec;
        color: #1c2416;
        border: 1px solid #e4dccb;
        box-shadow: 0 16px 50px rgba(28, 36, 22, 0.18);
      }
      .hint { margin: 0; border-radius: 999px; padding: 8px 12px; font-size: 13px; }
      .bar { display: flex; gap: 8px; }
      .mode, .list, .primary, .ghost {
        height: 40px;
        border-radius: 999px;
        padding: 0 14px;
        cursor: pointer;
      }
      .mode, .list, .primary { border: 0; background: #1c2416; color: #f7f4ec; }
      .mode[aria-pressed="true"] { background: #c45c32; }
      .ghost { border: 1px solid #e4dccb; background: transparent; color: #1c2416; }
      .card, .panel {
        position: fixed;
        width: min(340px, calc(100vw - 24px));
        border-radius: 18px;
        padding: 14px;
        font-family: system-ui, sans-serif;
        font-size: 14px;
      }
      .kicker { margin: 0 0 8px; color: #5e6756; font-size: 12px; letter-spacing: 0.04em; text-transform: uppercase; }
      .meta, .status { margin: 8px 0 0; color: #5e6756; font-size: 12px; }
      .text { margin: 0; white-space: pre-wrap; line-height: 1.45; }
      textarea {
        width: 100%;
        min-height: 96px;
        margin-top: 6px;
        border: 1px solid #e4dccb;
        border-radius: 12px;
        padding: 10px 12px;
        background: white;
        color: #1c2416;
        resize: vertical;
      }
      label { display: block; font-size: 13px; }
      .actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 12px; }
      .error { margin: 8px 0 0; color: #c45c32; font-size: 13px; }
      .panel { top: 16px; right: 16px; display: grid; grid-template-rows: auto minmax(0, 1fr); max-height: calc(100vh - 32px); padding: 0; }
      .panel header, .item { padding: 14px; }
      .panel header { display: flex; align-items: center; justify-content: space-between; gap: 12px; border-bottom: 1px solid #e4dccb; }
      .panel header strong { font-size: 15px; }
      .items { overflow: auto; }
      .item { width: 100%; border: 0; border-bottom: 1px solid #e4dccb; background: transparent; color: inherit; text-align: left; cursor: pointer; }
      .item strong { display: block; margin-bottom: 4px; }
      .empty { margin: 0; padding: 16px; color: #5e6756; }
    </style>
    <div class="highlight" hidden></div>
    <div class="pins"></div>
    <form class="composer card" hidden>
      <p class="kicker"></p>
      <label>Remarque
        <textarea name="body" maxlength="2000" required placeholder="Ce bouton devrait…"></textarea>
      </label>
      <p class="error" hidden></p>
      <div class="actions">
        <button class="ghost cancel" type="button">Annuler</button>
        <button class="primary" type="submit">Enregistrer</button>
      </div>
    </form>
    <article class="detail card" hidden>
      <p class="kicker"></p>
      <p class="text"></p>
      <p class="meta"></p>
      <div class="actions">
        <button class="ghost resolve" type="button"></button>
        <button class="ghost delete" type="button" hidden>Supprimer</button>
      </div>
    </article>
    <aside class="panel" hidden>
      <header>
        <strong>Commentaires</strong>
        <button class="ghost close" type="button">Fermer</button>
      </header>
      <div class="items"></div>
    </aside>
    <div class="dock">
      <p class="hint" hidden>Cliquez une section ou un bouton</p>
      <div class="bar">
        <button class="mode" type="button" aria-pressed="false">Commenter</button>
        <button class="list" type="button">Commentaires</button>
      </div>
    </div>
  `;

  const highlight = shadow.querySelector(".highlight");
  const pins = shadow.querySelector(".pins");
  const composer = shadow.querySelector(".composer");
  const detail = shadow.querySelector(".detail");
  const panel = shadow.querySelector(".panel");
  const items = shadow.querySelector(".items");
  const hint = shadow.querySelector(".hint");
  const modeButton = shadow.querySelector(".mode");
  const listButton = shadow.querySelector(".list");
  const textarea = composer.querySelector("textarea");
  const error = composer.querySelector(".error");
  let previousCursor = "";
  let frame = 0;

  function pagePath() {
    const prefix = `/preview/${slug}`;
    let path = location.pathname.startsWith(prefix) ? location.pathname.slice(prefix.length) : location.pathname;
    if (!path.startsWith("/")) {
      path = `/${path}`;
    }
    try {
      path = decodeURI(path);
    } catch {
      return path.length > 1 ? path.replace(/\/+$/, "") : "/";
    }
    return path.length > 1 ? path.replace(/\/+$/, "") : "/";
  }

  function clean(value) {
    return value.replace(/\s+/g, " ").trim().slice(0, 80);
  }

  function cssEscape(value) {
    if (window.CSS && typeof CSS.escape === "function") {
      return CSS.escape(value);
    }
    return value.replace(/[^a-zA-Z0-9_-]/g, "\\$&");
  }

  function annotationTarget(node) {
    let element = node instanceof Element ? node : node && node.parentElement;
    const start = element;
    while (element && element !== document.body) {
      const tag = element.tagName.toLowerCase();
      if (MEANINGFUL.has(tag) || element.id) {
        return element;
      }
      element = element.parentElement;
    }
    return start && start !== document.documentElement ? start : document.body;
  }

  function selectorFor(element) {
    if (!(element instanceof Element) || element === document.body) {
      return "body";
    }
    if (element.id) {
      const escaped = cssEscape(element.id);
      if (document.querySelectorAll(`#${escaped}`).length === 1) {
        return `#${escaped}`;
      }
    }

    const parts = [];
    let node = element;
    while (node && node.nodeType === 1 && node !== document.body && node !== document.documentElement) {
      if (node.id && document.querySelectorAll(`#${cssEscape(node.id)}`).length === 1) {
        parts.unshift(`#${cssEscape(node.id)}`);
        break;
      }
      let part = node.tagName.toLowerCase();
      const parent = node.parentElement;
      if (parent) {
        const same = Array.from(parent.children).filter((child) => child.tagName === node.tagName);
        if (same.length > 1) {
          part += `:nth-of-type(${same.indexOf(node) + 1})`;
        }
      }
      parts.unshift(part);
      node = node.parentElement;
      if (parts.length > 8) {
        break;
      }
    }
    return parts.join(" > ");
  }

  function labelFor(element) {
    const tag = element.tagName.toLowerCase();
    const kind = KINDS[tag] || "Zone";
    const labelled = element.getAttribute("aria-label") || element.getAttribute("alt") || "";
    let text = clean(labelled);
    if (!text) {
      const heading = element.querySelector("h1, h2, h3, h4");
      const ownText = tag === "button" || tag === "a" || tag === "h1" || tag === "h2" || tag === "h3" || tag === "h4";
      if (heading && heading !== element && !ownText) {
        text = clean(heading.textContent || "");
      } else {
        text = clean(element.innerText || element.getAttribute("value") || "");
      }
    }
    return text ? `${kind} · ${text}` : kind;
  }

  function findElement(selector) {
    try {
      const element = document.querySelector(selector);
      return element instanceof Element && !host.contains(element) ? element : null;
    } catch {
      return null;
    }
  }

  function placeBox(box, element) {
    const rect = element.getBoundingClientRect();
    if (rect.width < 1 && rect.height < 1) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    box.style.left = `${rect.left}px`;
    box.style.top = `${rect.top}px`;
    box.style.width = `${rect.width}px`;
    box.style.height = `${rect.height}px`;
  }

  function placePins() {
    const focus = state.selectedId
      ? state.comments.find((comment) => comment.id === state.selectedId)
      : null;
    if (state.target) {
      placeBox(highlight, state.target.element);
    } else if (focus) {
      const element = findElement(focus.selector);
      if (element) {
        placeBox(highlight, element);
      } else {
        highlight.hidden = true;
      }
    } else {
      highlight.hidden = true;
    }

    shadow.querySelectorAll(".pin").forEach((pin) => {
      const comment = state.comments.find((item) => item.id === pin.dataset.id);
      const element = comment ? findElement(comment.selector) : null;
      if (!comment || !element) {
        pin.hidden = true;
        return;
      }
      const rect = element.getBoundingClientRect();
      pin.hidden = false;
      pin.style.left = `${rect.left + (comment.offsetX / 100) * rect.width}px`;
      pin.style.top = `${rect.top + (comment.offsetY / 100) * rect.height}px`;
    });
  }

  function schedulePlace() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(placePins);
  }

  function formatWhen(value) {
    return new Date(value).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
  }

  function renderPins() {
    pins.replaceChildren();
    state.comments.forEach((comment, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = comment.resolvedAt ? "pin resolved" : "pin";
      if (comment.id === state.selectedId) {
        button.classList.add("active");
      }
      button.dataset.id = comment.id;
      button.textContent = comment.resolvedAt ? "✓" : String(index + 1);
      button.setAttribute("aria-label", `${comment.authorName}, ${comment.elementLabel}`);
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        openDetail(comment.id);
      });
      pins.append(button);
    });
    schedulePlace();
  }

  function renderList() {
    const count = state.comments.length;
    listButton.textContent = count > 0 ? `Commentaires (${count})` : "Commentaires";
    items.replaceChildren();
    if (count === 0) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "Aucun commentaire sur cette page.";
      items.append(empty);
      return;
    }

    state.comments.forEach((comment, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "item";
      const title = document.createElement("strong");
      title.textContent = `${comment.resolvedAt ? "✓" : index + 1}. ${comment.elementLabel}`;
      const text = document.createElement("span");
      text.className = "text";
      text.textContent = comment.body;
      const meta = document.createElement("span");
      meta.className = "meta";
      meta.textContent = `${comment.authorName} · ${formatWhen(comment.createdAt)}${findElement(comment.selector) ? "" : " · élément introuvable"}`;
      button.append(title, text, meta);
      button.addEventListener("click", () => {
        panel.hidden = true;
        const element = findElement(comment.selector);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        openDetail(comment.id);
      });
      items.append(button);
    });
  }

  function positionCard(card, x, y) {
    card.hidden = false;
    const width = card.offsetWidth || 320;
    const height = card.offsetHeight || 180;
    const left = Math.min(Math.max(12, x), window.innerWidth - width - 12);
    const top = Math.min(Math.max(12, y + 12), window.innerHeight - height - 12);
    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
  }

  function closeComposer() {
    composer.hidden = true;
    error.hidden = true;
    textarea.value = "";
    state.target = null;
    schedulePlace();
  }

  function closeDetail() {
    detail.hidden = true;
    state.selectedId = null;
    renderPins();
  }

  function setCommenting(active) {
    state.commenting = active;
    modeButton.setAttribute("aria-pressed", active ? "true" : "false");
    modeButton.textContent = active ? "Terminer" : "Commenter";
    hint.hidden = !active;
    if (!active) {
      document.documentElement.style.cursor = previousCursor;
      closeComposer();
      return;
    }
    previousCursor = document.documentElement.style.cursor;
    document.documentElement.style.cursor = "crosshair";
    panel.hidden = true;
    closeDetail();
  }

  function beginComment(event) {
    const element = annotationTarget(event.target);
    if (!element) {
      return;
    }
    const rect = element.getBoundingClientRect();
    const offsetX = rect.width > 0 ? Math.round(((event.clientX - rect.left) / rect.width) * 100) : 50;
    const offsetY = rect.height > 0 ? Math.round(((event.clientY - rect.top) / rect.height) * 100) : 50;
    state.target = {
      element,
      selector: selectorFor(element),
      elementLabel: labelFor(element),
      offsetX: Math.min(100, Math.max(0, offsetX)),
      offsetY: Math.min(100, Math.max(0, offsetY)),
    };
    composer.querySelector(".kicker").textContent = state.target.elementLabel;
    error.hidden = true;
    closeDetail();
    positionCard(composer, event.clientX, event.clientY);
    textarea.focus();
    schedulePlace();
  }

  function openDetail(id) {
    const comment = state.comments.find((item) => item.id === id);
    if (!comment) {
      return;
    }
    closeComposer();
    state.selectedId = id;
    detail.querySelector(".kicker").textContent = comment.elementLabel;
    detail.querySelector(".text").textContent = comment.body;
    detail.querySelector(".meta").textContent = `${comment.authorName} · ${formatWhen(comment.createdAt)}`;
    const resolve = detail.querySelector(".resolve");
    resolve.textContent = comment.resolvedAt ? "Rouvrir" : "Marquer comme traité";
    const remove = detail.querySelector(".delete");
    remove.hidden = !comment.canDelete;
    const element = findElement(comment.selector);
    const rect = element ? element.getBoundingClientRect() : { left: 24, bottom: 24, width: 0 };
    positionCard(detail, rect.left + rect.width, rect.bottom || 24);
    renderPins();
  }

  async function request(url, options) {
    const response = await fetch(url, { credentials: "same-origin", ...options });
    if (response.status === 204) {
      return null;
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload.error || "La remarque n’a pas pu être enregistrée.");
    }
    return payload;
  }

  async function refresh() {
    const payload = await request(`/api/preview/${encodeURIComponent(slug)}/comments?path=${encodeURIComponent(pagePath())}`);
    state.user = payload.user;
    state.comments = payload.comments;
    if (state.selectedId && !state.comments.some((comment) => comment.id === state.selectedId)) {
      state.selectedId = null;
      detail.hidden = true;
    }
    renderPins();
    renderList();
  }

  modeButton.addEventListener("click", () => setCommenting(!state.commenting));
  listButton.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) {
      closeComposer();
    }
  });
  panel.querySelector(".close").addEventListener("click", () => {
    panel.hidden = true;
  });
  composer.querySelector(".cancel").addEventListener("click", closeComposer);
  composer.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!state.target) {
      return;
    }
    const submit = composer.querySelector("[type=submit]");
    submit.disabled = true;
    error.hidden = true;
    try {
      await request(`/api/preview/${encodeURIComponent(slug)}/comments`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          pagePath: pagePath(),
          selector: state.target.selector,
          elementLabel: state.target.elementLabel,
          offsetX: state.target.offsetX,
          offsetY: state.target.offsetY,
          body: textarea.value,
        }),
      });
      closeComposer();
      await refresh();
    } catch (caught) {
      error.hidden = false;
      error.textContent = caught instanceof Error ? caught.message : "La remarque n’a pas pu être enregistrée.";
    } finally {
      submit.disabled = false;
    }
  });
  detail.querySelector(".resolve").addEventListener("click", async () => {
    const comment = state.comments.find((item) => item.id === state.selectedId);
    if (!comment) {
      return;
    }
    await request(`/api/preview/${encodeURIComponent(slug)}/comments/${comment.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ resolved: !comment.resolvedAt }),
    });
    const selected = comment.id;
    await refresh();
    openDetail(selected);
  });
  detail.querySelector(".delete").addEventListener("click", async () => {
    const comment = state.comments.find((item) => item.id === state.selectedId);
    if (!comment) {
      return;
    }
    await request(`/api/preview/${encodeURIComponent(slug)}/comments/${comment.id}`, { method: "DELETE" });
    closeDetail();
    await refresh();
  });

  function blockPageEvent(event) {
    if (event.composedPath().includes(host) || !state.commenting) {
      return false;
    }
    event.preventDefault();
    event.stopPropagation();
    return true;
  }
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!blockPageEvent(event) || event.button !== 0) {
        return;
      }
      beginComment(event);
    },
    true,
  );
  for (const type of ["mousedown", "mouseup", "click", "auxclick"]) {
    document.addEventListener(type, blockPageEvent, true);
  }
  document.addEventListener(
    "click",
    (event) => {
      if (state.commenting || event.composedPath().includes(host) || detail.hidden) {
        return;
      }
      closeDetail();
    },
    true,
  );
  document.addEventListener(
    "mouseover",
    (event) => {
      if (!state.commenting || state.target || event.composedPath().includes(host)) {
        return;
      }
      const element = annotationTarget(event.target);
      if (element) {
        placeBox(highlight, element);
      }
    },
    true,
  );
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }
    if (!composer.hidden) {
      closeComposer();
      event.preventDefault();
      return;
    }
    if (!detail.hidden) {
      closeDetail();
      event.preventDefault();
      return;
    }
    if (state.commenting) {
      setCommenting(false);
    }
  });
  document.addEventListener("scroll", schedulePlace, true);
  window.addEventListener("resize", schedulePlace);
  if (document.body) {
    new MutationObserver(schedulePlace).observe(document.body, { childList: true, subtree: true });
  }

  let lastPath = pagePath();
  const refreshIfMoved = () => {
    if (pagePath() === lastPath) {
      return;
    }
    lastPath = pagePath();
    closeComposer();
    closeDetail();
    panel.hidden = true;
    refresh().catch(() => {
      listButton.textContent = "Commentaires indisponibles";
    });
  };
  const originalPush = history.pushState;
  history.pushState = function pushState(...args) {
    originalPush.apply(this, args);
    refreshIfMoved();
  };
  const originalReplace = history.replaceState;
  history.replaceState = function replaceState(...args) {
    originalReplace.apply(this, args);
    refreshIfMoved();
  };
  window.addEventListener("popstate", refreshIfMoved);

  document.documentElement.append(host);
  refresh().catch(() => {
    listButton.textContent = "Commentaires indisponibles";
  });
})();
