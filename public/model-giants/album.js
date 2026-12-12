"use strict";

const cards = giantFamilies.flatMap(family => family.releases.map(release => ({
  ...release,
  family,
  slug: release.slug || release.id,
  art: release.art || "./model-giants/art/" + release.id + ".webp"
})));
const byId = id => document.getElementById(id);
const embedded = document.documentElement.classList.contains("in-site");
const libraryLink = byId("library-link");
if (location.protocol === "http:" || location.protocol === "https:") {
  libraryLink.hidden = false;
  if (embedded) {
    const library = new URL(window.parent.location.href);
    library.hash = "atlas-library";
    libraryLink.href = library.href;
    libraryLink.target = "_parent";
  }
}
const file = (card, face) => "./model-giants/cards/" + card.id + "-" + face + ".jpg";
const stage = byId("stage");
const selector = byId("selector");
const editions = byId("editions");
const motion = createGiantMotion(stage, byId("motion"));
const lastRelease = new Map();
let current = 0;
let face = "front";
let overview = false;
const localPrints = new Map();
const requestedPrints = new Set();
const missingPrints = new Set();

function paperStyle(card) {
  return "--paper:" + card.family.paper + ";--type-ink:" + card.family.ink + ";--crop:" + card.crop + ";";
}

function editionLabel(card) {
  return '<b>' + card.label + '</b>' + (card.detail ? '<small>' + card.detail + '</small>' : '');
}

function front(card) {
  return '<span class="plate front">' +
    '<span class="front-window"><img width="720" height="965" draggable="false" src="' + card.art + '" alt="' + card.alt + '"></span>' +
    '<span class="front-foot"><strong class="model-name">' + card.family.model + '</strong>' +
    '<span class="front-id">' + editionLabel(card) + '</span></span></span>';
}

function back(card) {
  return '<span class="plate back"><span class="back-top"><span>模型概况</span><span>' + card.family.maker + '</span></span>' +
    '<img class="back-crop" src="' + card.art + '" alt="" draggable="false">' +
    '<span class="back-heading"><strong class="back-title">' + card.family.model + '</strong>' +
    '<span class="back-version">' + editionLabel(card) + '</span></span>' +
    '<span class="back-text" id="profile-' + card.id + '">' + card.profile + '</span>' +
    '<span class="back-use" id="example-' + card.id + '"><b>用法举例</b><span>' + card.example + '</span></span></span>';
}

stage.innerHTML = cards.map(card =>
  '<button class="piece" type="button" data-card="' + card.id + '" style="' + paperStyle(card) + '">' +
  '<span class="turner">' + front(card) + back(card) + '</span></button>'
).join("");

selector.innerHTML = giantFamilies.map(family => {
  const first = family.releases[0];
  return '<a href="#' + (first.slug || first.id) + '" data-family="' + family.id + '" style="--tab-color:' + family.accent +
    '" aria-label="' + family.maker + '，' + family.model + '">' + (family.nav || family.maker) + '</a>';
}).join("");

editions.innerHTML = cards.map(card =>
  '<a href="#' + card.slug + '" data-family="' + card.family.id + '" data-card="' + card.id +
  '" aria-label="' + card.title + '"><img src="' + card.art + '" alt="" width="34" height="44">' +
  '<span>' + editionLabel(card) + '</span></a>'
).join("");

byId("wall").innerHTML = giantFamilies.map(family =>
  '<section class="wall-family"><h2>' + family.maker + '</h2><div class="family-pair">' +
  cards.filter(card => card.family === family).map(card =>
    '<a class="wall-card" href="#' + card.slug + '" aria-label="查看 ' + card.title + '" style="' +
    paperStyle(card) + '">' + front(card) + '</a>'
  ).join("") + '</div></section>'
).join("");

function relativeIndex(offset) {
  return (current + offset + cards.length) % cards.length;
}

window.registerGiantPrint = (id, encoded) => {
  const images = {};
  for (const side of ["front", "back"]) {
    const binary = atob(encoded[side]);
    const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
    images[side] = URL.createObjectURL(new Blob([bytes], {type: "image/jpeg"}));
  }
  localPrints.set(id, images);
  if (cards[current].id === id && !overview) updateSave(cards[current], face);
};

function updateSave(card, side) {
  const link = byId("save");
  const label = side === "back" ? "卡背" : "卡面";
  link.download = card.title + "-" + label + ".jpg";
  link.removeAttribute("target");
  link.removeAttribute("aria-busy");
  byId("save-label").textContent = "保存" + label;
  if (location.protocol !== "file:") {
    link.href = file(card, side);
    return;
  }
  if (localPrints.has(card.id)) {
    link.href = localPrints.get(card.id)[side];
    return;
  }
  if (missingPrints.has(card.id)) {
    link.href = file(card, side);
    link.removeAttribute("download");
    link.target = "_blank";
    link.rel = "noopener";
    byId("save-label").textContent = "打开" + label;
    return;
  }
  link.removeAttribute("href");
  link.setAttribute("aria-busy", "true");
  byId("save-label").textContent = "准备卡图";
  if (requestedPrints.has(card.id)) return;
  requestedPrints.add(card.id);
  const script = document.createElement("script");
  script.src = "./model-giants/offline/" + card.id + ".offline.js";
  script.onload = () => script.remove();
  script.onerror = () => {
    script.remove();
    missingPrints.add(card.id);
    if (cards[current].id === card.id && !overview) updateSave(card, face);
  };
  document.head.append(script);
}

function markCurrent(link, active) {
  if (active) link.setAttribute("aria-current", "true");
  else link.removeAttribute("aria-current");
}

function draw() {
  const [slug, side] = location.hash.slice(1).split("/");
  const wasOverview = overview;
  overview = slug === "collection" || slug === "gallery";
  if (!overview) {
    const index = cards.findIndex(card => card.slug === slug || card.id === slug);
    current = Math.max(index, 0);
    face = index >= 0 && side === "back" ? "back" : "front";
  }
  const card = cards[current];
  const turned = face === "back";
  byId("exhibit").hidden = overview;
  byId("collection").hidden = !overview;
  byId("view-link").href = overview ? "#" + card.slug + (turned ? "/back" : "") : "#collection";
  byId("view-label").textContent = overview ? "回到展台" : "整套卡牌";
  document.documentElement.style.setProperty("--light", overview ? "#456067" : card.family.light);
  if (wasOverview !== overview) {
    window.scrollTo(0, 0);
    if (embedded) window.frameElement.scrollIntoView({block: "start"});
  }
  if (overview) {
    motion.show(null);
    document.title = "整套卡牌 · 模型巨像";
    byId("status").textContent = "整套模型拟化卡牌";
    if (!wasOverview) byId("collection-title").focus({preventScroll: true});
    return;
  }

  lastRelease.set(card.family.id, card.slug);
  for (const link of selector.children) {
    const familyId = link.dataset.family;
    if (lastRelease.has(familyId)) link.href = "#" + lastRelease.get(familyId);
    markCurrent(link, familyId === card.family.id);
  }
  byId("edition-company").textContent = card.family.maker;
  for (const link of editions.children) {
    link.hidden = link.dataset.family !== card.family.id;
    markCurrent(link, link.dataset.card === card.id);
  }
  for (const [i, piece] of Array.from(stage.children).entries()) {
    const active = i === current;
    let slot = "away";
    if (active) slot = "current";
    else if (i === relativeIndex(-1)) slot = "before";
    else if (i === relativeIndex(1)) slot = "after";
    piece.dataset.slot = slot;
    piece.dataset.face = active && turned ? "back" : "front";
    piece.tabIndex = slot === "away" ? -1 : 0;
    piece.setAttribute("aria-hidden", String(slot === "away"));
    const action = active ? (turned ? "翻回卡面" : "翻看模型概况") : "选中这张卡";
    piece.setAttribute("aria-label", cards[i].title + "，" + action);
    piece.querySelector(".front").setAttribute("aria-hidden", String(active && turned));
    piece.querySelector(".back").setAttribute("aria-hidden", String(!(active && turned)));
    if (active && turned) {
      piece.removeAttribute("aria-description");
      piece.setAttribute("aria-describedby", "profile-" + card.id + " example-" + card.id);
    } else {
      piece.removeAttribute("aria-describedby");
      piece.setAttribute("aria-description", cards[i].alt);
    }
  }

  byId("flip-label").textContent = turned ? "翻回卡面" : "翻看概况";
  byId("flip").setAttribute("aria-pressed", String(turned));
  updateSave(card, face);
  byId("source").href = card.source;
  byId("source").hidden = !turned;
  byId("status").textContent = card.title + (turned ? "，模型概况" : "，卡面");
  document.title = card.title + " · 模型巨像";
  motion.show(turned ? null : stage.children[current].querySelector(".front-window"), card.id);
  if (wasOverview) stage.children[current].focus({preventScroll: true});
}

function flip() {
  location.hash = cards[current].slug + (face === "front" ? "/back" : "");
}

byId("flip").addEventListener("click", flip);

const cardDialog = byId("card-dialog");
if (location.protocol === "http:" || location.protocol === "https:") byId("ask-card").hidden = false;
byId("ask-card").onclick = () => {
  const card = cards[current];
  const frame = document.createElement("iframe");
  frame.title = "虾米看 AI 模型卡助手";
  frame.referrerPolicy = "no-referrer";
  frame.src = "https://api.xiamimate.com/api/llm/atlas/panel";
  frame.onload = () => frame.contentWindow.postMessage({type: "xiamimate:context", project: "atlas", title: card.title,
    material: [card.family.maker, card.profile, card.example, card.alt, card.source].filter(Boolean).join("\n")}, "https://api.xiamimate.com");
  cardDialog.append(frame);
  cardDialog.showModal();
};
cardDialog.addEventListener("close", () => cardDialog.querySelector("iframe")?.remove());
window.addEventListener("hashchange", () => { if (cardDialog.open) cardDialog.close(); });

let press = null;
let suppressSwipeClick = false;
stage.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.button !== 0) return;
  suppressSwipeClick = false;
  press = { id: event.pointerId, x: event.clientX, y: event.clientY };
  const piece = event.target.closest(".piece");
  if (piece) piece.setPointerCapture(event.pointerId);
});
stage.addEventListener("pointercancel", () => { press = null; });
stage.addEventListener("pointerup", event => {
  if (!press || press.id !== event.pointerId) return;
  const dx = event.clientX - press.x;
  const dy = event.clientY - press.y;
  press = null;
  if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
  suppressSwipeClick = true;
  location.hash = cards[relativeIndex(dx < 0 ? 1 : -1)].slug;
});
stage.addEventListener("click", event => {
  if (event.detail && suppressSwipeClick) {
    suppressSwipeClick = false;
    return;
  }
  const piece = event.target.closest(".piece");
  if (!piece) return;
  if (piece.dataset.slot === "current") flip();
  else location.hash = cards.find(card => card.id === piece.dataset.card).slug;
});

document.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (cardDialog.open || overview || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
  event.preventDefault();
  const delta = event.key === "ArrowRight" ? 1 : -1;
  const nav = document.activeElement.closest("#editions, #selector");
  if (nav) {
    const links = Array.from(nav.querySelectorAll("a:not([hidden])"));
    const index = links.indexOf(document.activeElement);
    const next = links[(index + delta + links.length) % links.length];
    next.focus({preventScroll: true});
    location.hash = next.hash;
    return;
  }
  const next = relativeIndex(delta);
  location.hash = cards[next].slug;
  if (stage.contains(document.activeElement)) {
    window.addEventListener("hashchange", () => stage.children[next].focus({preventScroll: true}), {once: true});
  }
});
window.addEventListener("hashchange", draw);
draw();
