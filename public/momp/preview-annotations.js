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
    hoverId: null,
  };

  const MARGIN_WIDTH = 280;
  const MARGIN_GAP = 10;
  const MOBILE_MAX = 767;

  // Les @font-face ne fonctionnent pas dans un shadow DOM : on déclare la police dans le document.
  if (document.head && !document.getElementById("momp-notes-fa")) {
    const fa = document.createElement("link");
    fa.id = "momp-notes-fa";
    fa.rel = "stylesheet";
    fa.href = "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css";
    fa.crossOrigin = "anonymous";
    document.head.append(fa);
  }

  if (document.head && !document.getElementById("momp-notes-font")) {
    const fontFace = document.createElement("style");
    fontFace.id = "momp-notes-font";
    fontFace.textContent = `@font-face{font-family:"Momp Thunder";src:url("${new URL("Thunder-BoldLC.woff2", source.src).href}") format("woff2");font-weight:400;font-display:swap}`;
    document.head.append(fontFace);
  }

  const host = document.createElement("div");
  host.id = "momp-notes";
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `
    <style>
      :host {
        position: fixed; inset: 0; z-index: 2147483646; pointer-events: none;
        --ink: #1a1a1a; --pink: #fa87fa; --lime: #c7fa47; --mist: #f6f7f9; --line: #eaebed; --muted: #6d6868; --danger: #d92d20;
        --sans: Inter, system-ui, -apple-system, "Segoe UI", sans-serif;
        --display: "Momp Thunder", Impact, "Arial Narrow", sans-serif;
        --spring: cubic-bezier(0.34, 1.56, 0.64, 1);
        --ease: cubic-bezier(0.22, 1, 0.36, 1);
      }
      * { box-sizing: border-box; }
      [hidden] { display: none !important; }
      button, textarea { font: inherit; }
      button:focus-visible, textarea:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
      .fa-ico { flex: none; width: 1em; font-size: 14px; line-height: 1; text-align: center; }
      .kicker .fa-ico { font-size: 15px; width: 1.1em; }
      .hint .fa-ico { color: var(--pink); font-size: 13px; }

      @keyframes pop { from { opacity: 0; transform: scale(0.92) translateY(6px); } to { opacity: 1; transform: none; } }
      @keyframes slide { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: none; } }
      @keyframes rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
      @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
      @keyframes wiggle { 0%, 100% { transform: rotate(-6deg); } 50% { transform: rotate(8deg); } }
      @keyframes tourIn { from { opacity: 0; } to { opacity: 1; } }
      @keyframes tourCard { from { opacity: 0; transform: translateY(32px) scale(0.92); } to { opacity: 1; transform: none; } }
      @keyframes tourTipIn { from { opacity: 0; transform: translateY(10px) scale(0.96); } to { opacity: 1; transform: none; } }
      @keyframes tourBob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
      @keyframes tourGlow { 0%, 100% { box-shadow: 0 0 0 0 rgba(250, 135, 250, 0.5); } 50% { box-shadow: 0 0 0 12px rgba(250, 135, 250, 0); } }
      @keyframes tourHand { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(6px, 4px); } }
      @keyframes tourPinPop { 0% { transform: scale(0); opacity: 0; } 70% { transform: scale(1.15); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
      @keyframes tourBar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
      /* Survol ciblage : spotlight (assombrit le reste) + coins en L */
      .highlight {
        position: fixed;
        pointer-events: none;
        background: transparent;
        border-radius: 4px;
        box-shadow: 0 0 0 9999px rgba(26, 26, 26, 0.42);
        transition: left 0.1s ease-out, top 0.1s ease-out, width 0.1s ease-out, height 0.1s ease-out;
      }
      .highlight .corner {
        position: absolute; width: 14px; height: 14px;
        border-color: var(--pink); border-style: solid; border-width: 0;
        filter: drop-shadow(0 0 1px rgba(26, 26, 26, 0.35));
      }
      .highlight .corner.tl { top: -2px; left: -2px; border-top-width: 3px; border-left-width: 3px; }
      .highlight .corner.tr { top: -2px; right: -2px; border-top-width: 3px; border-right-width: 3px; }
      .highlight .corner.bl { bottom: -2px; left: -2px; border-bottom-width: 3px; border-left-width: 3px; }
      .highlight .corner.br { bottom: -2px; right: -2px; border-bottom-width: 3px; border-right-width: 3px; }

      .dock, .composer, .detail, .panel, .tour, .help, .margin, .margin-card { pointer-events: auto; }

      /* Marge style Word — colonne gauche */
      .margin {
        position: fixed; top: 0; left: 0; bottom: 0; width: 280px; z-index: 2;
        pointer-events: none; font-family: var(--sans);
      }
      .margin[data-empty="true"] { display: none; }
      .margin-card {
        position: fixed; left: 12px; width: 256px; padding: 12px 12px 12px 14px;
        border: 2px solid var(--ink); border-left: 4px solid var(--ink); border-radius: 16px;
        background: #fff; color: var(--ink);
        box-shadow: 3px 3px 0 0 var(--ink); text-align: left; cursor: pointer;
        transition: border-color 0.2s, box-shadow 0.2s, background 0.2s, opacity 0.2s, transform 0.25s var(--spring);
        pointer-events: auto;
      }
      .margin-card:hover, .margin-card.hot {
        transform: translateX(2px);
        border-left-color: var(--pink);
        box-shadow: 4px 4px 0 0 var(--ink);
      }
      .margin-card.active {
        border-left-color: var(--pink);
        box-shadow: 4px 4px 0 0 var(--pink);
      }
      .margin-card.resolved {
        background: var(--mist); opacity: 0.62; border-left-color: #b0adad;
        box-shadow: 2px 2px 0 0 #c9cacd;
      }
      .margin-card.resolved:hover { opacity: 0.85; border-left-color: var(--muted); }
      .margin-card .mc-who {
        display: flex; align-items: center; gap: 8px; margin: 0 0 8px;
      }
      .margin-card .mc-avatar {
        flex: none; display: grid; place-items: center; width: 26px; height: 26px;
        border: 2px solid var(--ink); border-radius: 50%; background: var(--lime);
        font: 400 14px/1 var(--display);
      }
      .margin-card.resolved .mc-avatar { background: #d9dadc; }
      .margin-card .mc-name {
        min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        font: 700 12px/1.2 var(--sans);
      }
      .margin-card .mc-label {
        margin: 0 0 6px; color: var(--muted);
        font: 700 9px/1.3 var(--sans); letter-spacing: 0.1em; text-transform: uppercase;
      }
      .margin-card .mc-body {
        margin: 0; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3;
        overflow: hidden; font: 500 13px/1.45 var(--sans); color: var(--ink);
      }
      .margin-card.resolved .mc-body { color: var(--muted); }

      /* Dock */
      .dock { position: fixed; right: 20px; bottom: 20px; display: grid; justify-items: end; gap: 10px; font-family: var(--sans); animation: rise 0.45s var(--ease) 0.15s both; }
      .bar { display: flex; gap: 4px; padding: 5px; border: 2px solid var(--ink); border-radius: 999px; background: #fff; box-shadow: 4px 4px 0 0 var(--ink); }
      .mode, .list {
        display: inline-flex; align-items: center; gap: 8px; height: 42px; border: 0; border-radius: 999px; padding: 0 16px 0 14px;
        font: 700 12px/1 var(--sans); letter-spacing: 0.04em; text-transform: uppercase; white-space: nowrap; cursor: pointer;
        transition: background 0.2s, color 0.2s, transform 0.25s var(--spring);
      }
      .mode { background: var(--ink); color: #fff; }
      .list { background: transparent; color: var(--ink); }
      .mode:hover, .list:hover { background: var(--pink); color: var(--ink); transform: translateY(-1px); }
      .mode:active, .list:active { transform: translateY(1px); }
      .mode[aria-pressed="true"] { background: var(--lime); color: var(--ink); }
      .mode[aria-pressed="true"]:hover { background: var(--ink); color: var(--lime); }
      .mode .ico-done { display: none; }
      .mode[aria-pressed="true"] .ico-chat { display: none; }
      .mode[aria-pressed="true"] .ico-done { display: inline-block; }

      .hint {
        display: flex; align-items: center; gap: 10px; margin: 0; max-width: min(320px, calc(100vw - 48px));
        padding: 12px 16px; border: 2px solid var(--ink); border-radius: 18px;
        background: #fff; color: var(--ink); box-shadow: 4px 4px 0 0 var(--pink);
        font: 600 13px/1.35 var(--sans); animation: rise 0.35s var(--ease) both;
      }

      .card, .panel {
        position: fixed; width: min(360px, calc(100vw - 24px)); overflow: hidden; padding: 0;
        border: 2px solid var(--ink); border-radius: 22px; background: #fff; color: var(--ink);
        box-shadow: 6px 6px 0 0 var(--ink); font-family: var(--sans); font-size: 14px;
      }
      .card { animation: pop 0.32s var(--spring) both; }
      .kicker {
        display: flex; align-items: center; gap: 10px; margin: 0; padding: 13px 16px;
        border-bottom: 2px solid var(--ink); background: var(--pink); color: var(--ink);
        font: 700 11px/1.35 var(--sans); letter-spacing: 0.1em; text-transform: uppercase;
      }
      .kicker-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .badge {
        flex: none; margin-left: auto; padding: 5px 9px; border-radius: 999px;
        background: var(--ink); color: #fff; font-size: 10px; letter-spacing: 0.08em; white-space: nowrap;
      }
      .composer .badge { display: none; }
      .detail.is-resolved .kicker { background: var(--lime); }
      .detail.is-resolved .badge { background: var(--ink); color: var(--lime); }
      .text { margin: 0; padding: 16px 16px 0; white-space: pre-wrap; line-height: 1.5; font-size: 15px; }
      .who { display: flex; align-items: center; gap: 10px; padding: 14px 16px 0; }
      .avatar {
        flex: none; display: grid; place-items: center; width: 32px; height: 32px;
        border: 2px solid var(--ink); border-radius: 50%; background: var(--lime); font: 400 18px/1 var(--display);
      }
      .meta { margin: 0; color: var(--muted); font-size: 12px; line-height: 1.4; }
      label { display: block; padding: 16px 16px 0; color: var(--muted); font: 700 11px/1 var(--sans); letter-spacing: 0.1em; text-transform: uppercase; }
      textarea {
        display: block; width: 100%; min-height: 104px; margin-top: 8px; padding: 12px 14px; resize: vertical;
        border: 2px solid var(--ink); border-radius: 14px; background: var(--mist); color: var(--ink);
        font: 400 14px/1.5 var(--sans); letter-spacing: normal; text-transform: none;
        transition: background 0.2s, box-shadow 0.2s;
      }
      textarea::placeholder { color: #9a9696; }
      textarea:focus { outline: none; background: #fff; box-shadow: 3px 3px 0 0 var(--pink); }
      .error { margin: 12px 16px 0; padding: 10px 14px; border-radius: 14px; background: #fee4e2; color: var(--danger); font-size: 13px; font-weight: 600; }
      .actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; padding: 16px; }
      .primary, .ghost {
        height: 40px; border-radius: 999px; padding: 0 15px; cursor: pointer;
        font: 700 12px/1 var(--sans); letter-spacing: 0.04em; text-transform: uppercase; white-space: nowrap;
        transition: background 0.2s, color 0.2s, border-color 0.2s, transform 0.2s;
      }
      .primary { border: 2px solid var(--ink); background: var(--ink); color: #fff; }
      .primary:hover { background: var(--pink); color: var(--ink); }
      .primary:disabled { opacity: 0.5; cursor: wait; }
      .ghost { border: 2px solid var(--ink); background: #fff; color: var(--ink); }
      .ghost:hover { background: var(--mist); }
      .detail:not(.is-resolved) .resolve { background: var(--lime); }
      .detail:not(.is-resolved) .resolve:hover { background: var(--ink); color: var(--lime); }
      .delete { border-color: var(--danger); color: var(--danger); }
      .delete:hover { background: var(--danger); color: #fff; }

      .panel {
        top: auto; right: 0; bottom: 0; left: 0; width: 100%; max-height: min(72vh, 560px);
        display: grid; grid-template-rows: auto minmax(0, 1fr);
        border-radius: 22px 22px 0 0; animation: rise 0.35s var(--ease) both;
      }
      @media (min-width: 768px) {
        .panel {
          top: 20px; right: 20px; bottom: auto; left: auto; width: min(380px, calc(100vw - 24px));
          max-height: calc(100vh - 40px); border-radius: 22px; animation: slide 0.35s var(--ease) both;
        }
        .margin { display: block; }
      }
      @media (max-width: 767px) {
        .margin { display: none !important; }
      }
      .panel header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 16px; border-bottom: 2px solid var(--ink); background: var(--pink); }
      .panel header strong { padding-top: 2px; font: 400 30px/1 var(--display); text-transform: uppercase; letter-spacing: 0.01em; }
      .panel .close { height: 34px; padding: 0 14px; }
      .items { overflow: auto; overscroll-behavior: contain; }
      .item {
        display: grid; grid-template-columns: auto 1fr; column-gap: 12px; row-gap: 4px; width: 100%; padding: 14px 16px;
        border: 0; border-bottom: 1px solid var(--line); background: transparent; color: inherit; text-align: left; cursor: pointer;
        transition: background 0.2s;
      }
      .item:hover { background: var(--mist); }
      .item.resolved { opacity: 0.62; }
      .item .mc-avatar {
        grid-row: 1 / span 3; display: grid; place-items: center; align-self: start;
        width: 28px; height: 28px; border: 2px solid var(--ink); border-radius: 50%; background: var(--lime);
        font: 400 15px/1 var(--display);
      }
      .item.resolved .mc-avatar { background: #d9dadc; }
      .item .mc-name { grid-column: 2; margin: 0; font: 700 13px/1.2 var(--sans); }
      .item .mc-label {
        grid-column: 2; margin: 0; color: var(--muted);
        font: 700 9px/1.3 var(--sans); letter-spacing: 0.1em; text-transform: uppercase;
      }
      .item .mc-body { grid-column: 2; margin: 0; font: 500 14px/1.45 var(--sans); }
      .item.resolved .mc-body { color: var(--muted); }
      .empty { margin: 0; padding: 36px 24px 40px; color: var(--muted); text-align: center; line-height: 1.5; }
      .empty::before {
        content: ""; display: block; width: 56px; height: 56px; margin: 0 auto 14px;
        background: url("/brand/etoile-rose.png") center / contain no-repeat; animation: wiggle 2.4s ease-in-out infinite;
      }

      /* Tutoriel */
      .tour {
        position: fixed; inset: 0; z-index: 50; display: grid; place-items: center;
        padding: 24px; font-family: var(--sans); pointer-events: none;
        animation: tourIn 0.4s var(--ease) both;
      }
      .tour[hidden] { display: none !important; }
      .tour.has-spot { display: block; padding: 0; }
      .tour-scrim {
        position: absolute; inset: 0; pointer-events: auto; background:
          radial-gradient(ellipse 70% 55% at 50% 38%, rgba(250, 135, 250, 0.22), transparent 58%),
          rgba(26, 26, 26, 0.78);
        backdrop-filter: blur(3px); transition: opacity 0.4s var(--ease);
      }
      .tour.has-spot .tour-scrim { opacity: 0; pointer-events: none; }
      .tour-spot {
        position: fixed; z-index: 1; border-radius: 999px; pointer-events: none;
        box-shadow: 0 0 0 9999px rgba(26, 26, 26, 0.64), 0 0 0 3px var(--pink);
        transition: left 0.5s var(--ease), top 0.5s var(--ease), width 0.5s var(--ease), height 0.5s var(--ease), border-radius 0.5s var(--ease);
        animation: tourGlow 1.8s ease-in-out infinite;
      }
      .tour-spot.box { border-radius: 12px; }
      .tour-spot .tour-hand {
        position: absolute; right: -10px; bottom: -18px; width: 34px; height: 34px;
        display: grid; place-items: center; border: 2px solid var(--ink); border-radius: 50%;
        background: var(--lime); color: var(--ink); font-size: 14px;
        box-shadow: 2px 2px 0 0 var(--ink); animation: tourHand 1.1s ease-in-out infinite;
      }
      .tour-welcome, .tour-tip {
        position: relative; z-index: 2; pointer-events: auto; color: var(--ink);
        border: 2px solid var(--ink); background: #fff;
      }
      .tour-welcome {
        position: relative; z-index: 2; width: min(440px, calc(100vw - 32px));
        padding: 36px 28px 28px; border-radius: 28px;
        box-shadow: 10px 10px 0 0 var(--pink); text-align: center;
        animation: tourCard 0.6s var(--spring) both;
      }
      .tour-welcome[hidden], .tour-tip[hidden] { display: none !important; }
      .tour-eyes {
        display: block; width: 96px; height: auto; margin: 0 auto 18px;
        animation: tourBob 2.8s ease-in-out infinite;
      }
      .tour-kicker {
        margin: 0 0 18px; color: var(--muted);
        font: 700 11px/1 var(--sans); letter-spacing: 0.14em; text-transform: uppercase;
      }
      .tour-welcome .tour-kicker { margin-bottom: 22px; }
      .tour-title {
        margin: 0 0 14px;
        font: 400 clamp(36px, 8vw, 52px)/0.9 var(--display); letter-spacing: 0.01em; text-transform: uppercase;
      }
      .tour-copy {
        margin: 0 auto 28px; max-width: 30ch; color: var(--muted);
        font: 500 15px/1.55 var(--sans);
      }
      .tour-welcome .tour-actions {
        display: flex; flex-direction: column; align-items: center; gap: 16px;
      }
      .tour-tip {
        position: fixed; width: min(320px, calc(100vw - 28px)); padding: 18px 18px 16px;
        border-radius: 22px; box-shadow: 6px 6px 0 0 var(--ink);
        animation: tourTipIn 0.45s var(--spring) both;
      }
      .tour-tip::before {
        content: ""; position: absolute; width: 14px; height: 14px; background: #fff;
        border-right: 2px solid var(--ink); border-bottom: 2px solid var(--ink);
      }
      .tour-tip.place-above::before { left: var(--arrow-x, 50%); bottom: -9px; transform: translateX(-50%) rotate(45deg); }
      .tour-tip.place-below::before { left: var(--arrow-x, 50%); top: -9px; transform: translateX(-50%) rotate(-135deg); }
      .tour-tip.place-left::before { right: -9px; top: var(--arrow-y, 50%); transform: translateY(-50%) rotate(-45deg); }
      .tour-tip.place-right::before { left: -9px; top: var(--arrow-y, 50%); transform: translateY(-50%) rotate(135deg); }
      .tour-progress {
        display: flex; align-items: center; gap: 10px; margin: 0 0 12px;
      }
      .tour-progress span {
        flex: none; color: var(--muted); font: 700 10px/1 var(--sans); letter-spacing: 0.12em; text-transform: uppercase;
      }
      .tour-progress i {
        display: block; flex: 1; height: 4px; border-radius: 999px; background: var(--line); overflow: hidden;
      }
      .tour-progress i em {
        display: block; height: 100%; width: var(--p, 33%); border-radius: inherit; background: var(--pink);
        transform-origin: left center; animation: tourBar 0.45s var(--ease) both;
      }
      .tour-tip .tour-title {
        margin: 0 0 8px; text-align: left;
        font: 400 28px/0.95 var(--display); letter-spacing: 0.01em; text-transform: uppercase;
      }
      .tour-tip .tour-copy { margin: 0 0 14px; max-width: none; text-align: left; font-size: 14px; }
      .tour-demo {
        position: relative; display: grid; place-items: center; height: 72px; margin: 0 0 14px;
        border: 2px dashed #d7d8db; border-radius: 14px; background: var(--mist); overflow: hidden;
      }
      .tour-demo .fake {
        position: relative; width: 70%; height: 34px; border-radius: 8px; background: #fff;
        box-shadow: 0 0 0 9999px rgba(26, 26, 26, 0.18);
      }
      .tour-demo .fake .c {
        position: absolute; width: 10px; height: 10px; border-color: var(--pink); border-style: solid; border-width: 0;
      }
      .tour-demo .fake .c.tl { top: -2px; left: -2px; border-top-width: 2px; border-left-width: 2px; }
      .tour-demo .fake .c.tr { top: -2px; right: -2px; border-top-width: 2px; border-right-width: 2px; }
      .tour-demo .fake .c.bl { bottom: -2px; left: -2px; border-bottom-width: 2px; border-left-width: 2px; }
      .tour-demo .fake .c.br { bottom: -2px; right: -2px; border-bottom-width: 2px; border-right-width: 2px; }
      .tour-demo .fake-margin {
        position: absolute; left: 10px; top: 12px; bottom: 12px; width: 42%;
        padding: 8px; border: 2px solid var(--ink); border-radius: 10px; background: #fff;
        box-shadow: 2px 2px 0 0 var(--ink); animation: tourPinPop 0.55s var(--spring) both;
      }
      .tour-demo .fake-margin span {
        display: block; height: 6px; margin-bottom: 5px; border-radius: 999px; background: var(--line);
      }
      .tour-demo .fake-margin span:first-child { width: 40%; background: var(--pink); }
      .tour-demo .fake-margin span:last-child { margin-bottom: 0; width: 75%; }
      .tour-actions { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
      .tour-tip .tour-actions { margin-bottom: 14px; }
      .tour-skip {
        border: 0; background: transparent; color: #b0adad; cursor: pointer;
        font: 600 11px/1 var(--sans); letter-spacing: 0.04em; text-transform: none;
        text-decoration: underline; text-underline-offset: 3px; opacity: 0.7;
      }
      .tour-skip:hover { color: var(--muted); opacity: 1; }
      .tour-welcome .tour-skip {
        font-size: 12px; letter-spacing: 0; opacity: 0.55; text-decoration: none;
      }
      .tour-welcome .tour-skip:hover { opacity: 0.9; text-decoration: underline; }
      .tour-next, .tour-start {
        display: inline-flex; align-items: center; gap: 8px; height: 44px; padding: 0 18px;
        border: 2px solid var(--ink); border-radius: 999px; background: var(--ink); color: #fff; cursor: pointer;
        font: 700 12px/1 var(--sans); letter-spacing: 0.04em; text-transform: uppercase;
        transition: background 0.2s, color 0.2s, transform 0.25s var(--spring);
      }
      .tour-start { background: var(--lime); color: var(--ink); }
      .tour-start:hover, .tour-next:hover { background: var(--pink); color: var(--ink); transform: translateY(-1px); }
      .tour-next.is-last { background: var(--lime); color: var(--ink); }
      .tour-next.is-last:hover { background: var(--ink); color: var(--lime); }
      .tour-hint {
        margin: 16px 0 0; color: var(--muted); font: 600 12px/1.4 var(--sans);
      }
      .tour-hint strong { color: var(--ink); }
      .help {
        display: inline-flex; align-items: center; justify-content: center;
        width: 42px; height: 42px; flex: none; border: 0; border-radius: 999px;
        background: transparent; color: var(--ink); cursor: pointer; font-size: 15px;
        transition: background 0.2s, color 0.2s, transform 0.25s var(--spring);
      }
      .help:hover { background: var(--mist); color: var(--ink); transform: translateY(-1px); }
      .help:disabled { opacity: 0.35; cursor: default; transform: none; }
      .dock.tour-dim { opacity: 0.35; transition: opacity 0.3s; }
      .dock.tour-focus { opacity: 1; z-index: 60; filter: drop-shadow(0 10px 20px rgba(250, 135, 250, 0.4)); }
      .mode.tour-pulse { animation: tourGlow 0.7s ease-out 2; }
      .mode.tour-live, .list.tour-live { pointer-events: auto; position: relative; z-index: 70; }

      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after { animation: none !important; transition: none !important; }
      }
    </style>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css" crossorigin="anonymous" referrerpolicy="no-referrer">
    <div class="highlight" hidden>
      <i class="corner tl" aria-hidden="true"></i>
      <i class="corner tr" aria-hidden="true"></i>
      <i class="corner bl" aria-hidden="true"></i>
      <i class="corner br" aria-hidden="true"></i>
    </div>
    <div class="margin" data-empty="true"></div>
    <form class="composer card" hidden>
      <p class="kicker">
        <i class="fa-solid fa-comment fa-ico" aria-hidden="true"></i>
        <span class="kicker-label"></span>
        <span class="badge">Nouveau</span>
      </p>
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
      <p class="kicker">
        <i class="fa-solid fa-comment fa-ico" aria-hidden="true"></i>
        <span class="kicker-label"></span>
        <span class="badge">À traiter</span>
      </p>
      <p class="text"></p>
      <div class="who">
        <span class="avatar" aria-hidden="true"></span>
        <p class="meta"></p>
      </div>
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
      <p class="hint" hidden>
        <i class="fa-solid fa-hand-pointer fa-ico" aria-hidden="true"></i>
        Cliquez une section, un titre ou un bouton
      </p>
      <div class="bar">
        <button class="help" type="button" title="Comment ça marche ?" aria-label="Relancer le tutoriel">
          <i class="fa-solid fa-circle-question" aria-hidden="true"></i>
        </button>
        <button class="mode" type="button" aria-pressed="false">
          <i class="fa-solid fa-comment fa-ico ico-chat" aria-hidden="true"></i>
          <i class="fa-solid fa-xmark fa-ico ico-done" aria-hidden="true"></i>
          <span class="label">Commenter</span>
        </button>
        <button class="list" type="button">
          <i class="fa-solid fa-list-ul fa-ico" aria-hidden="true"></i>
          <span class="label">Commentaires</span>
        </button>
      </div>
    </div>
    <div class="tour" hidden role="dialog" aria-modal="true" aria-labelledby="momp-tour-title">
      <div class="tour-scrim"></div>
      <div class="tour-spot" hidden>
        <span class="tour-hand" hidden><i class="fa-solid fa-hand-pointer" aria-hidden="true"></i></span>
      </div>
      <div class="tour-welcome" hidden>
        <img class="tour-eyes" src="/brand/yeux.webp" alt="" width="96" height="52" decoding="async">
        <p class="tour-kicker">Espace client Sofyis</p>
        <h2 class="tour-title" id="momp-tour-title">Commentez la maquette</h2>
        <p class="tour-copy">Trois gestes pour laisser des retours précis — accrochés exactement là où il faut.</p>
        <div class="tour-actions">
          <button class="tour-start" type="button">
            Voir comment ça marche
            <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
          </button>
          <button class="tour-skip tour-skip-welcome" type="button">Passer</button>
        </div>
      </div>
      <aside class="tour-tip" hidden>
        <div class="tour-progress">
          <span class="tour-step-label">1 / 3</span>
          <i><em class="tour-bar"></em></i>
        </div>
        <h2 class="tour-title tour-tip-title"></h2>
        <p class="tour-copy tour-tip-copy"></p>
        <div class="tour-demo" hidden></div>
        <div class="tour-actions">
          <button class="tour-skip tour-skip-tip" type="button">Passer</button>
          <button class="tour-next" type="button">
            <span class="tour-next-label">Suivant</span>
            <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
          </button>
        </div>
        <p class="tour-hint" hidden></p>
      </aside>
    </div>
  `;

  const highlight = shadow.querySelector(".highlight");
  const margin = shadow.querySelector(".margin");
  const composer = shadow.querySelector(".composer");
  const detail = shadow.querySelector(".detail");
  const panel = shadow.querySelector(".panel");
  const items = shadow.querySelector(".items");
  const hint = shadow.querySelector(".hint");
  const dock = shadow.querySelector(".dock");
  const modeButton = shadow.querySelector(".mode");
  const listButton = shadow.querySelector(".list");
  const helpButton = shadow.querySelector(".help");
  const tour = shadow.querySelector(".tour");
  const tourSpot = shadow.querySelector(".tour-spot");
  const tourHand = shadow.querySelector(".tour-hand");
  const tourWelcome = shadow.querySelector(".tour-welcome");
  const tourTip = shadow.querySelector(".tour-tip");
  const tourTipTitle = shadow.querySelector(".tour-tip-title");
  const tourTipCopy = shadow.querySelector(".tour-tip-copy");
  const tourDemo = shadow.querySelector(".tour-demo");
  const tourHint = shadow.querySelector(".tour-hint");
  const tourStepLabel = shadow.querySelector(".tour-step-label");
  const tourBar = shadow.querySelector(".tour-bar");
  const tourNext = shadow.querySelector(".tour-next");
  const tourNextLabel = shadow.querySelector(".tour-next-label");
  const tourStart = shadow.querySelector(".tour-start");
  const textarea = composer.querySelector("textarea");
  const error = composer.querySelector(".error");
  let previousCursor = "";
  let frame = 0;
  let tourStep = -1;
  let tourOpen = false;

  const TOUR_KEY = `momp-tour-v2:${slug}`;
  const TOUR_GUIDE = [
    {
      title: "Activez le mode",
      copy: "Appuyez sur Commenter. Le curseur devient une croix : vous êtes prêt à viser.",
      target: "mode",
      shape: "pill",
      interactive: true,
      hint: "Cliquez sur <strong>Commenter</strong> pour continuer",
      demo: null,
    },
    {
      title: "Ciblez un élément",
      copy: "Survolez un titre, un bouton ou une section. La page s’assombrit autour — cliquez pour écrire.",
      target: "page",
      shape: "box",
      interactive: false,
      hint: null,
      demo: "spotlight",
    },
    {
      title: "Lisez la marge",
      copy: "Chaque remarque apparaît à gauche : extrait + auteur, alignée sur l’élément. Survolez pour le voir.",
      target: "list",
      shape: "pill",
      interactive: false,
      hint: null,
      demo: "margin",
    },
  ];

  function mountPrefix() {
    const fromQuery = new URL(source.src, location.href).searchParams.get("prefix");
    if (fromQuery && fromQuery.startsWith("/")) {
      return fromQuery.replace(/\/$/, "") || `/${slug}`;
    }
    const nested = `/preview/${slug}`;
    if (location.pathname === nested || location.pathname.startsWith(`${nested}/`)) {
      return nested;
    }
    return `/${slug}`;
  }

  function pagePath() {
    const prefix = mountPrefix();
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

  /** Remonte depuis le nœud sous le curseur : premier élément qui a un commentaire exact. */
  function commentForPointer(node) {
    let element = node instanceof Element ? node : node && node.parentElement;
    while (element && element !== document.documentElement) {
      if (element === document.body) {
        break;
      }
      if (host.contains(element)) {
        return null;
      }
      const match = state.comments.find((comment) => findElement(comment.selector) === element);
      if (match) {
        return match;
      }
      element = element.parentElement;
    }
    return null;
  }

  function isMobile() {
    return window.matchMedia(`(max-width: ${MOBILE_MAX}px)`).matches;
  }

  function syncPagePadding() {
    if (!document.documentElement) {
      return;
    }
    const active = !isMobile() && state.comments.length > 0;
    if (active) {
      document.documentElement.style.setProperty("padding-left", `${MARGIN_WIDTH}px`, "important");
      document.documentElement.style.setProperty("box-sizing", "border-box", "important");
    } else {
      document.documentElement.style.removeProperty("padding-left");
      document.documentElement.style.removeProperty("box-sizing");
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
    box.style.width = `${Math.max(rect.width, 8)}px`;
    box.style.height = `${Math.max(rect.height, 8)}px`;
  }

  function updateHighlight() {
    if (state.target) {
      placeBox(highlight, state.target.element);
      return;
    }
    const focusId = state.hoverId || state.selectedId;
    const focus = focusId ? state.comments.find((comment) => comment.id === focusId) : null;
    if (focus) {
      const element = findElement(focus.selector);
      if (element) {
        placeBox(highlight, element);
        return;
      }
    }
    highlight.hidden = true;
  }

  function placeMargin() {
    updateHighlight();
    syncPagePadding();

    if (isMobile()) {
      return;
    }

    const cards = Array.from(margin.querySelectorAll(".margin-card"));
    const laid = cards
      .map((card) => {
        const comment = state.comments.find((item) => item.id === card.dataset.id);
        const element = comment ? findElement(comment.selector) : null;
        if (!comment || !element) {
          card.hidden = true;
          return null;
        }
        const rect = element.getBoundingClientRect();
        if (rect.width < 1 && rect.height < 1) {
          card.hidden = true;
          return null;
        }
        card.hidden = false;
        const height = card.offsetHeight || 96;
        return {
          card,
          top: Math.max(12, rect.top + Math.min(rect.height / 2, 24) - 12),
          height,
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.top - b.top);

    let prevBottom = 8;
    laid.forEach((entry) => {
      const top = Math.max(entry.top, prevBottom + MARGIN_GAP);
      entry.card.style.top = `${top}px`;
      entry.card.style.left = "12px";
      prevBottom = top + entry.height;
    });
  }

  function schedulePlace() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(placeMargin);
  }

  function formatWhen(value) {
    return new Date(value).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
  }

  function excerpt(value) {
    return value.replace(/\s+/g, " ").trim().slice(0, 160);
  }

  function initialFor(name) {
    return (name || "?").trim().charAt(0).toUpperCase() || "?";
  }

  function setHoverId(id) {
    if (state.hoverId === id) {
      return;
    }
    state.hoverId = id;
    margin.querySelectorAll(".margin-card").forEach((card) => {
      card.classList.toggle("hot", Boolean(id) && card.dataset.id === id);
    });
    items.querySelectorAll(".item").forEach((item) => {
      item.classList.toggle("hot", Boolean(id) && item.dataset.id === id);
    });
    schedulePlace();
  }

  function renderMargin() {
    margin.replaceChildren();
    margin.dataset.empty = state.comments.length ? "false" : "true";
    state.comments.forEach((comment) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "margin-card";
      if (comment.resolvedAt) {
        button.classList.add("resolved");
      }
      if (comment.id === state.selectedId) {
        button.classList.add("active");
      }
      if (comment.id === state.hoverId) {
        button.classList.add("hot");
      }
      button.dataset.id = comment.id;
      button.setAttribute("aria-label", `${comment.authorName} : ${excerpt(comment.body)}`);

      const who = document.createElement("div");
      who.className = "mc-who";
      const avatar = document.createElement("span");
      avatar.className = "mc-avatar";
      avatar.setAttribute("aria-hidden", "true");
      avatar.textContent = initialFor(comment.authorName);
      const name = document.createElement("span");
      name.className = "mc-name";
      name.textContent = comment.authorName || "Anonyme";
      who.append(avatar, name);

      const label = document.createElement("p");
      label.className = "mc-label";
      label.textContent = comment.elementLabel || "Zone";

      const body = document.createElement("p");
      body.className = "mc-body";
      body.textContent = excerpt(comment.body);

      button.append(who, label, body);
      button.addEventListener("mouseenter", () => setHoverId(comment.id));
      button.addEventListener("mouseleave", () => {
        if (state.hoverId === comment.id) {
          setHoverId(null);
        }
      });
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const element = findElement(comment.selector);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        openDetail(comment.id);
      });
      margin.append(button);
    });
    syncPagePadding();
    schedulePlace();
  }

  function renderList() {
    const count = state.comments.length;
    listButton.querySelector(".label").textContent = count > 0 ? `Commentaires (${count})` : "Commentaires";
    items.replaceChildren();
    if (count === 0) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "Aucun commentaire sur cette page.";
      items.append(empty);
      return;
    }

    state.comments.forEach((comment) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = comment.resolvedAt ? "item resolved" : "item";
      if (comment.id === state.selectedId) {
        button.classList.add("active");
      }
      button.dataset.id = comment.id;
      const avatar = document.createElement("span");
      avatar.className = "mc-avatar";
      avatar.setAttribute("aria-hidden", "true");
      avatar.textContent = initialFor(comment.authorName);
      const name = document.createElement("strong");
      name.className = "mc-name";
      name.textContent = comment.authorName || "Anonyme";
      const label = document.createElement("span");
      label.className = "mc-label";
      label.textContent = comment.elementLabel || "Zone";
      const body = document.createElement("span");
      body.className = "mc-body";
      body.textContent = excerpt(comment.body);
      button.append(avatar, name, label, body);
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
    renderMargin();
  }

  function setCommenting(active) {
    state.commenting = active;
    modeButton.setAttribute("aria-pressed", active ? "true" : "false");
    modeButton.querySelector(".label").textContent = active ? "Terminer" : "Commenter";
    hint.hidden = !active;
    if (!active) {
      document.documentElement.style.cursor = previousCursor;
      closeComposer();
      return;
    }
    previousCursor = document.documentElement.style.cursor;
    document.documentElement.style.cursor = "crosshair";
    setHoverId(null);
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
    composer.querySelector(".kicker-label").textContent = state.target.elementLabel;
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
    detail.querySelector(".kicker-label").textContent = comment.elementLabel;
    const badge = detail.querySelector(".badge");
    badge.innerHTML = comment.resolvedAt
      ? '<i class="fa-solid fa-check" aria-hidden="true"></i> Traité'
      : "À traiter";
    detail.querySelector(".text").textContent = comment.body;
    detail.querySelector(".meta").textContent = `${comment.authorName} · ${formatWhen(comment.createdAt)}`;
    detail.querySelector(".avatar").textContent = (comment.authorName || "?").trim().charAt(0).toUpperCase();
    detail.classList.toggle("is-resolved", Boolean(comment.resolvedAt));
    const resolve = detail.querySelector(".resolve");
    resolve.textContent = comment.resolvedAt ? "Rouvrir" : "Marquer comme traité";
    const remove = detail.querySelector(".delete");
    remove.hidden = !comment.canDelete;
    const element = findElement(comment.selector);
    const rect = element ? element.getBoundingClientRect() : { left: MARGIN_WIDTH + 24, bottom: 24, width: 0 };
    positionCard(detail, Math.max(MARGIN_WIDTH + 16, rect.left + rect.width), rect.bottom || 24);
    renderMargin();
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
    renderMargin();
    renderList();
  }

  function tourStorageAvailable() {
    try {
      return Boolean(window.localStorage);
    } catch {
      return false;
    }
  }

  function hasSeenTour() {
    if (!tourStorageAvailable()) {
      return false;
    }
    return localStorage.getItem(TOUR_KEY) === "1";
  }

  function markTourSeen() {
    if (!tourStorageAvailable()) {
      return;
    }
    localStorage.setItem(TOUR_KEY, "1");
  }

  function clearTourLive() {
    modeButton.classList.remove("tour-live");
    listButton.classList.remove("tour-live");
    tourHand.hidden = true;
  }

  function tourTargetRect(step) {
    if (!step || !step.target) {
      return null;
    }
    if (step.target === "mode") {
      return modeButton.getBoundingClientRect();
    }
    if (step.target === "list") {
      return listButton.getBoundingClientRect();
    }
    if (step.target === "page") {
      const nodes = document.querySelectorAll("main h1, main h2, header h1, h1, h2, .hero, section, article, main");
      for (const node of nodes) {
        if (host.contains(node)) {
          continue;
        }
        const rect = node.getBoundingClientRect();
        if (rect.width < 48 || rect.height < 24) {
          continue;
        }
        if (rect.top < 24 || rect.top > window.innerHeight * 0.62) {
          continue;
        }
        if (rect.height > window.innerHeight * 0.42) {
          continue;
        }
        return rect;
      }
      return {
        left: window.innerWidth * 0.18,
        top: window.innerHeight * 0.22,
        width: window.innerWidth * 0.64,
        height: Math.min(160, window.innerHeight * 0.2),
        right: window.innerWidth * 0.82,
        bottom: window.innerHeight * 0.42,
      };
    }
    return null;
  }

  function placeTourSpot(step) {
    const rect = tourTargetRect(step);
    const dockFocus = Boolean(step && (step.target === "mode" || step.target === "list"));
    tour.classList.toggle("has-spot", Boolean(rect));
    dock.classList.toggle("tour-focus", dockFocus);
    dock.classList.toggle("tour-dim", tourOpen && tourStep >= 0 && !dockFocus);
    if (!rect || rect.width < 2) {
      tourSpot.hidden = true;
      return null;
    }
    const pad = step.target === "page" ? 12 : 10;
    const left = Math.max(6, rect.left - pad);
    const top = Math.max(6, rect.top - pad);
    const width = Math.min(window.innerWidth - 12, rect.width + pad * 2);
    const height = Math.min(window.innerHeight - 12, rect.height + pad * 2);
    tourSpot.hidden = false;
    tourSpot.classList.toggle("box", step.shape === "box");
    tourSpot.style.left = `${left}px`;
    tourSpot.style.top = `${top}px`;
    tourSpot.style.width = `${width}px`;
    tourSpot.style.height = `${height}px`;
    return { left, top, width, height, right: left + width, bottom: top + height };
  }

  function placeTourTip(spot) {
    if (!spot) {
      tourTip.style.left = "50%";
      tourTip.style.top = "50%";
      tourTip.style.transform = "translate(-50%, -50%)";
      tourTip.className = "tour-tip";
      return;
    }
    const tipWidth = Math.min(320, window.innerWidth - 28);
    const tipHeight = tourTip.offsetHeight || 220;
    const gap = 18;
    const spaceAbove = spot.top;
    const spaceBelow = window.innerHeight - spot.bottom;
    let place = "above";
    let left = spot.left + spot.width / 2 - tipWidth / 2;
    let top = spot.top - tipHeight - gap;
    if (spaceAbove < tipHeight + gap + 12 && spaceBelow > spaceAbove) {
      place = "below";
      top = spot.bottom + gap;
    }
    if (spot.width > window.innerWidth * 0.55 && spaceBelow > tipHeight + gap) {
      place = "below";
      top = Math.min(spot.bottom + gap, window.innerHeight - tipHeight - 16);
      left = Math.max(14, Math.min(window.innerWidth - tipWidth - 14, (window.innerWidth - tipWidth) / 2));
    } else if (place === "above" && top < 12) {
      place = "left";
      left = spot.left - tipWidth - gap;
      top = spot.top + spot.height / 2 - tipHeight / 2;
      if (left < 12) {
        place = "right";
        left = spot.right + gap;
      }
    }
    left = Math.max(14, Math.min(window.innerWidth - tipWidth - 14, left));
    top = Math.max(14, Math.min(window.innerHeight - tipHeight - 14, top));
    const anchorX = ((spot.left + spot.width / 2 - left) / tipWidth) * 100;
    const anchorY = ((spot.top + spot.height / 2 - top) / tipHeight) * 100;
    tourTip.className = `tour-tip place-${place}`;
    tourTip.style.setProperty("--arrow-x", `${Math.max(18, Math.min(82, anchorX))}%`);
    tourTip.style.setProperty("--arrow-y", `${Math.max(18, Math.min(82, anchorY))}%`);
    tourTip.style.left = `${left}px`;
    tourTip.style.top = `${top}px`;
    tourTip.style.transform = "none";
  }

  function renderTourDemo(kind) {
    tourDemo.replaceChildren();
    if (!kind) {
      tourDemo.hidden = true;
      return;
    }
    tourDemo.hidden = false;
    if (kind === "spotlight") {
      const fake = document.createElement("div");
      fake.className = "fake";
      for (const corner of ["tl", "tr", "bl", "br"]) {
        const c = document.createElement("i");
        c.className = `c ${corner}`;
        fake.append(c);
      }
      tourDemo.append(fake);
      return;
    }
    if (kind === "margin") {
      const card = document.createElement("div");
      card.className = "fake-margin";
      card.innerHTML = "<span></span><span></span><span></span>";
      tourDemo.append(card);
    }
  }

  function showWelcome() {
    clearTourLive();
    tourStep = -1;
    tour.classList.remove("has-spot");
    tourSpot.hidden = true;
    tourTip.hidden = true;
    tourWelcome.hidden = false;
    dock.classList.add("tour-dim");
    dock.classList.remove("tour-focus");
    tourStart.focus();
  }

  function renderGuideStep() {
    const step = TOUR_GUIDE[tourStep];
    const last = tourStep === TOUR_GUIDE.length - 1;
    const total = TOUR_GUIDE.length;
    clearTourLive();
    tourWelcome.hidden = true;
    tourTip.hidden = false;
    tourTip.style.animation = "none";
    void tourTip.offsetWidth;
    tourTip.style.animation = "";
    tourTipTitle.textContent = step.title;
    tourTipCopy.textContent = step.copy;
    tourStepLabel.textContent = `${tourStep + 1} / ${total}`;
    tourBar.style.setProperty("--p", `${((tourStep + 1) / total) * 100}%`);
    tourBar.style.animation = "none";
    void tourBar.offsetWidth;
    tourBar.style.animation = "";
    renderTourDemo(step.demo);
    if (step.hint) {
      tourHint.hidden = false;
      tourHint.innerHTML = step.hint;
      tourNext.hidden = true;
    } else {
      tourHint.hidden = true;
      tourNext.hidden = false;
      tourNextLabel.textContent = last ? "C’est parti" : "Suivant";
      tourNext.classList.toggle("is-last", last);
      tourNext.querySelector("i").className = last ? "fa-solid fa-check" : "fa-solid fa-arrow-right";
    }
    const spot = placeTourSpot(step);
    if (step.interactive && step.target === "mode") {
      modeButton.classList.add("tour-live");
      tourHand.hidden = false;
    }
    requestAnimationFrame(() => placeTourTip(spot || placeTourSpot(step)));
  }

  function openTour(force) {
    if (tourOpen) {
      return;
    }
    if (!force && hasSeenTour()) {
      return;
    }
    tourOpen = true;
    setCommenting(false);
    closeComposer();
    closeDetail();
    panel.hidden = true;
    helpButton.disabled = true;
    tour.hidden = false;
    showWelcome();
  }

  function closeTour(remember) {
    if (!tourOpen) {
      return;
    }
    tourOpen = false;
    tourStep = -1;
    tour.hidden = true;
    tourSpot.hidden = true;
    tourWelcome.hidden = true;
    tourTip.hidden = true;
    tour.classList.remove("has-spot");
    dock.classList.remove("tour-dim", "tour-focus");
    clearTourLive();
    helpButton.disabled = false;
    if (remember) {
      markTourSeen();
    }
    modeButton.classList.add("tour-pulse");
    window.setTimeout(() => modeButton.classList.remove("tour-pulse"), 1600);
  }

  function nextTour() {
    if (tourStep < 0) {
      tourStep = 0;
      renderGuideStep();
      return;
    }
    if (tourStep >= TOUR_GUIDE.length - 1) {
      closeTour(true);
      return;
    }
    tourStep += 1;
    renderGuideStep();
  }

  tourStart.addEventListener("click", nextTour);
  tourNext.addEventListener("click", nextTour);
  shadow.querySelectorAll(".tour-skip").forEach((button) => {
    button.addEventListener("click", () => closeTour(true));
  });
  helpButton.addEventListener("click", () => openTour(true));
  window.addEventListener("resize", () => {
    if (!tourOpen || tourStep < 0) {
      return;
    }
    const spot = placeTourSpot(TOUR_GUIDE[tourStep]);
    placeTourTip(spot);
  });

  modeButton.addEventListener("click", () => {
    if (tourOpen) {
      const step = TOUR_GUIDE[tourStep];
      if (step && step.interactive && step.target === "mode") {
        nextTour();
      }
      return;
    }
    setCommenting(!state.commenting);
  });
  listButton.addEventListener("click", () => {
    if (tourOpen) {
      return;
    }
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
    if (tourOpen) {
      if (!event.composedPath().includes(host)) {
        event.preventDefault();
        event.stopPropagation();
      }
      return false;
    }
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
      if (tourOpen || event.composedPath().includes(host)) {
        return;
      }
      if (state.commenting) {
        if (state.target) {
          return;
        }
        const element = annotationTarget(event.target);
        if (element) {
          placeBox(highlight, element);
        }
        return;
      }
      const match = commentForPointer(event.target);
      setHoverId(match ? match.id : null);
    },
    true,
  );
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }
    if (tourOpen) {
      closeTour(true);
      event.preventDefault();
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
  window.addEventListener("resize", () => {
    syncPagePadding();
    schedulePlace();
  });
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
  refresh()
    .catch(() => {
      listButton.textContent = "Commentaires indisponibles";
    })
    .finally(() => {
      window.setTimeout(() => openTour(false), 450);
    });
})();
