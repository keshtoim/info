const theme = document.querySelector("#theme");
const moon = theme.querySelector("svg");
const sun = moon.cloneNode(false);
sun.innerHTML = `<circle cx="12" cy="12" r="4"/>
  <path stroke-linecap="round" d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>`;
const storageKey = "keshtoim.info:theme";

function setTheme(dark) {
  document.documentElement.classList.toggle("night", dark);
  theme.setAttribute("aria-pressed", String(dark));
  theme.replaceChildren(dark ? sun : moon);
}

try {
  setTheme(localStorage.getItem(storageKey) === "dark");
} catch {
  // Если браузер запретил хранилище, переключатель работает до перезагрузки.
}
theme.addEventListener("click", () => {
  const dark = !document.documentElement.classList.contains("night");
  setTheme(dark);
  try {
    localStorage.setItem(storageKey, dark ? "dark" : "light");
  } catch {
    // Смена темы не требует доступа к диску.
  }
});

// Без скриптов ссылки ведут к тем же описаниям внизу страницы.
for (const link of document.querySelectorAll('a[aria-haspopup="dialog"]')) {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    document.querySelector(link.hash).showModal();
  });
}
for (const dialog of document.querySelectorAll("dialog")) {
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const { left, top, right, bottom } = dialog.getBoundingClientRect();
    const { clientX: x, clientY: y } = event;
    if (x < left || x > right || y < top || y > bottom) dialog.close();
  });
}

const copyEmail = document.querySelector(".copy-email");
const address = copyEmail.querySelector("span");
const feedback = document.querySelector(".copy-status");
let copyTimer;
copyEmail.addEventListener("click", async () => {
  clearTimeout(copyTimer);
  try {
    await navigator.clipboard.writeText(address.textContent);
    feedback.textContent = feedback.dataset.success;
    copyTimer = setTimeout(() => (feedback.textContent = ""), 2200);
  } catch {
    window.getSelection().selectAllChildren(address);
    feedback.textContent = feedback.dataset.error;
  }
});
document.querySelector("#contact").addEventListener("close", () => {
  clearTimeout(copyTimer);
  feedback.textContent = "";
});

const languageLink = document.querySelector(".language a");
// На Pages используем короткие адреса, а локально открываем HTML-файлы напрямую.
if (location.protocol !== "file:") {
  languageLink.href = new URL(".", languageLink.href);
}
languageLink.addEventListener("click", () => {
  try {
    localStorage.setItem("keshtoim.info:language", languageLink.hreflang);
  } catch {
    // Не перенаправляем обратно на EN, если выбор RU нельзя сохранить.
    if (languageLink.hreflang === "ru") languageLink.search = "?lang=ru";
  }
});

// Оставляем настоящие символы заголовка доступными для выделения и копирования.
const heading = document.querySelector(".intro h1");
const letters = Array.from(heading.textContent.trim(), (char) => {
  const letter = document.createElement("span");
  letter.textContent = char;
  return letter;
});
heading.replaceChildren(...letters);
document.addEventListener("selectionchange", () => {
  const selection = window.getSelection();
  const range = selection?.rangeCount && !selection.isCollapsed ? selection.getRangeAt(0) : null;
  for (const letter of letters) {
    letter.classList.toggle("selected", !!range && range.intersectsNode(letter.firstChild));
  }
});

const contactLabel = document.querySelector('header a[href="#contact"]').getAttribute("aria-label");
const pile = document.querySelector(".heap");
const compact = matchMedia("(max-width: 620px)");
const colors = ["rose", "milk", "red", "lilac", "plum"];
const layout = [
  ["{ }", "T", "*", "A", "↵", "/", "{ }", "@", "/"],
  ["/", "@", "{ }", "T", "A", "@", "/", "T", "{ }"],
  ["@", "A", "T", "/", "{ }", "A", "@", "T", "/"],
  ["{ }", "/", "A", "@", "T", "{ }", "/", "A", "@"],
];
const targets = {
  "/": "web",
  A: "apps",
  T: "bots",
  "{ }": "extensions",
  "@": "contact",
  "*": "apps",
  "↵": "contact",
};

function makeKey(row, col, columns) {
  const symbol = layout[row % layout.length][col];
  const dialog = document.getElementById(targets[symbol]);
  const key = document.createElement("button");
  key.className = "key " + colors[(col * 3 + row * 2 + Math.floor(col / 3)) % colors.length];
  key.title = dialog.id === "contact" ? contactLabel : dialog.querySelector("h3").textContent;
  key.setAttribute("aria-label", key.title);
  key.setAttribute("aria-haspopup", "dialog");
  // Не заставляем обходить десятки дублей перед основными ссылками.
  key.tabIndex = -1;
  key.innerHTML = '<span class="cap"><span class="face"></span></span>';
  const face = key.querySelector(".face");
  if (symbol === "↵") {
    face.innerHTML = `<svg width="0.8em" height="0.8em" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M21 5v9H4m6-6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="3"/>
    </svg>`;
  } else {
    face.textContent = symbol;
  }
  face.classList.toggle("small", symbol.length > 1);
  key.addEventListener("click", () => dialog.showModal());

  // Приподнимаем края россыпи, чтобы центр оставался свободным для кнопок.
  const x = (100 * col) / (columns - 1) + (row % 2 ? 4 : -1);
  const edge = Math.abs(x - 50) / 50;
  const y = compact.matches ? 22 - 9 * edge ** 2 + row * 29 : 53 - 35 * edge ** 2 + row * 30;
  key.style.left = `${x}%`;
  key.style.top = `${y + Math.sin(col * 17 + row * 9) * 4}%`;
  key.style.setProperty("--delay", `${-((col * 1.1 + row * 0.7) % 5)}s`);
  key.style.setProperty("--a", `${Math.round(Math.sin(col * 7.98 + row * 44.7 + 1) * 32)}deg`);
  key.style.setProperty("--s", 1.04 + Math.cos(col * 8 + row) * 0.09);
  return key;
}

function drawKeys() {
  const columns = compact.matches ? 5 : layout[0].length;
  const keys = document.createDocumentFragment();
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < columns; col++) keys.append(makeKey(row, col, columns));
  }
  pile.replaceChildren(keys);
}
drawKeys();
compact.addEventListener("change", drawKeys);