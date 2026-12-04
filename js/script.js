const board = document.querySelector(".guide__board");
const svg = document.querySelector(".guide__arrows");
const camera = document.querySelector(".guide__camera");

const anchors = {
  timer: { x: 0.31, y: 0.76 },
  flash: { x: 0.17, y: 0.76 },
  lcd: { x: 0.32, y: 0.52 },
  mode: { x: 0.66, y: 0.46 },
  set: { x: 0.6, y: 0.56 },
  rewind: { x: 0.76, y: 0.66 },
};

document.documentElement.classList.add("js");

const header = document.querySelector(".header");
const menuButton = document.querySelector(".header__menu");

if (header && menuButton) {
  const closeMenu = () => {
    header.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
  };

  menuButton.addEventListener("click", () => {
    const open = header.classList.toggle("is-open");
    menuButton.setAttribute("aria-expanded", open ? "true" : "false");
  });

  header.querySelectorAll(".header__nav a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("click", (event) => {
    if (!header.contains(event.target)) closeMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 680) closeMenu();
  });
}

function cameraPoint(anchor) {
  const boardBox = board.getBoundingClientRect();
  const cameraBox = camera.getBoundingClientRect();
  return {
    x: cameraBox.left - boardBox.left + cameraBox.width * anchor.x,
    y: cameraBox.top - boardBox.top + cameraBox.height * anchor.y,
  };
}

function calloutPoint(item) {
  const boardBox = board.getBoundingClientRect();
  const image = item.querySelector("img").getBoundingClientRect();
  const name = item.dataset.arrow;

  if (name === "lcd") {
    return {
      x: image.left - boardBox.left + image.width / 2,
      y: image.top - boardBox.top,
    };
  }

  if (item.closest(".guide__side--right")) {
    return {
      x: image.left - boardBox.left,
      y: image.top - boardBox.top + image.height / 2,
    };
  }

  return {
    x: image.right - boardBox.left,
    y: image.top - boardBox.top + image.height / 2,
  };
}

function arrowHead(x, y, angle) {
  const size = 8;
  const left = angle + Math.PI * 0.84;
  const right = angle - Math.PI * 0.84;
  return [
    `${x},${y}`,
    `${x + Math.cos(left) * size},${y + Math.sin(left) * size}`,
    `${x + Math.cos(right) * size},${y + Math.sin(right) * size}`,
  ].join(" ");
}

function drawGuideArrows() {
  if (!board || !svg || !camera || window.innerWidth <= 900) {
    if (svg) svg.innerHTML = "";
    return;
  }

  const width = board.clientWidth;
  const height = board.clientHeight;
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

  const parts = [];
  document.querySelectorAll(".callout[data-arrow]").forEach((item) => {
    const from = cameraPoint(anchors[item.dataset.arrow]);
    const to = calloutPoint(item);
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const tip = {
      x: to.x - Math.cos(angle) * 2,
      y: to.y - Math.sin(angle) * 2,
    };
    parts.push(`<line x1="${from.x}" y1="${from.y}" x2="${tip.x}" y2="${tip.y}"></line>`);
    parts.push(`<polygon points="${arrowHead(tip.x, tip.y, angle)}"></polygon>`);
  });

  svg.innerHTML = parts.join("");
}

function drawShutterArrow() {
  const wrap = document.querySelector(".shutter");
  const arrow = document.querySelector(".shutter__arrow");
  const photo = document.querySelector(".shutter__photo");
  const text = document.querySelector(".shutter__text");

  if (!wrap || !arrow || !photo || !text || window.innerWidth <= 900) {
    if (arrow) arrow.innerHTML = "";
    return;
  }

  const board = wrap.getBoundingClientRect();
  const image = photo.getBoundingClientRect();
  const label = text.getBoundingClientRect();
  const tip = {
    x: image.left - board.left + image.width * 0.3,
    y: image.top - board.top + image.height * 0.5,
  };
  const from = {
    x: label.left - board.left,
    y: label.top - board.top + 6,
  };
  const angle = Math.atan2(tip.y - from.y, tip.x - from.x);

  arrow.setAttribute("viewBox", `0 0 ${wrap.clientWidth} ${wrap.clientHeight}`);
  arrow.innerHTML = [
    `<line x1="${from.x}" y1="${from.y}" x2="${tip.x}" y2="${tip.y}"></line>`,
    `<polygon points="${arrowHead(tip.x, tip.y, angle)}"></polygon>`,
  ].join("");
}

function drawArrows() {
  drawGuideArrows();
  drawShutterArrow();
}

window.addEventListener("load", drawArrows);
window.addEventListener("resize", drawArrows);

const shots = document.querySelector(".shots");

if (shots) {
  [...shots.querySelectorAll(".shot")].forEach((frame, index) => {
    frame.style.setProperty("--delay", `${index * 70}ms`);
  });
  const revealShots = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    shots.classList.add("is-in");
    revealShots.disconnect();
  }, { threshold: 0.18 });
  revealShots.observe(shots.querySelector(".shots__grid") || shots);
}

const viewer = document.querySelector(".viewer");

if (shots && viewer) {
  const frames = [...shots.querySelectorAll(".shot")];
  const photo = viewer.querySelector(".viewer__photo");
  const count = viewer.querySelector(".viewer__count");
  let index = 0;
  let touchX = 0;

  function showShot(next) {
    index = (next + frames.length) % frames.length;
    const image = frames[index].querySelector("img");
    photo.src = image.currentSrc || image.src;
    photo.alt = image.alt;
    count.textContent = `${index + 1} / ${frames.length}`;
    window.getSelection()?.removeAllRanges();
  }

  frames.forEach((frame, frameIndex) => {
    frame.addEventListener("click", () => {
      showShot(frameIndex);
      if (!viewer.open) viewer.showModal();
    });
  });

  viewer.querySelector(".viewer__nav--prev").addEventListener("click", () => showShot(index - 1));
  viewer.querySelector(".viewer__nav--next").addEventListener("click", () => showShot(index + 1));
  viewer.querySelector(".viewer__close").addEventListener("click", () => viewer.close());
  photo.addEventListener("dragstart", (event) => event.preventDefault());
  photo.addEventListener("mousedown", (event) => event.preventDefault());

  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
  });

  viewer.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      showShot(index + 1);
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showShot(index - 1);
    }
  });

  viewer.addEventListener("touchstart", (event) => {
    touchX = event.changedTouches[0].clientX;
  }, { passive: true });

  viewer.addEventListener("touchend", (event) => {
    const delta = event.changedTouches[0].clientX - touchX;
    if (Math.abs(delta) < 48) return;
    showShot(delta < 0 ? index + 1 : index - 1);
  }, { passive: true });
}

const gallery = document.querySelector(".gallery");

if (gallery) {
  const main = gallery.querySelector(".gallery__main");
  const count = gallery.querySelector(".gallery__count");
  const thumbs = [...gallery.querySelectorAll(".gallery__thumb")];
  let index = 0;

  const flash = gallery.querySelector(".gallery__flash");

  function showPhoto(next) {
    index = (next + thumbs.length) % thumbs.length;
    const image = thumbs[index].querySelector("img");
    main.src = image.src;
    main.alt = image.alt;
    count.textContent = `${index + 1}/${thumbs.length}`;
    thumbs.forEach((thumb, thumbIndex) => {
      thumb.classList.toggle("is-active", thumbIndex === index);
    });
    if (!flash) return;
    flash.classList.remove("is-on");
    void flash.offsetWidth;
    flash.classList.add("is-on");
  }

  thumbs.forEach((thumb, thumbIndex) => {
    thumb.addEventListener("click", () => showPhoto(thumbIndex));
  });

  gallery.querySelector(".gallery__nav--prev").addEventListener("click", () => showPhoto(index - 1));
  gallery.querySelector(".gallery__nav--next").addEventListener("click", () => showPhoto(index + 1));

  const photos = [
    ...thumbs.map((thumb) => thumb.querySelector("img")),
    ...document.querySelectorAll(".box img"),
  ];

  photos.forEach((img) => {
    const run = () => {
      try {
        clearEdgeBlack(img);
      } catch (error) {
        return;
      }
    };
    const schedule = () => window.setTimeout(run, 0);
    if (img.complete && img.naturalWidth) schedule();
    else img.addEventListener("load", schedule, { once: true });
  });
}

function clearEdgeBlack(img) {
  const canvas = document.createElement("canvas");
  const width = img.naturalWidth;
  const height = img.naturalHeight;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(img, 0, 0);
  const image = context.getImageData(0, 0, width, height);
  const data = image.data;
  const seen = new Uint8Array(width * height);
  const stack = [];

  function push(x, y) {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const pixel = y * width + x;
    if (seen[pixel]) return;
    const offset = pixel * 4;
    if (data[offset] > 24 || data[offset + 1] > 24 || data[offset + 2] > 24) return;
    seen[pixel] = 1;
    stack.push(pixel);
  }

  for (let x = 0; x < width; x += 1) {
    push(x, 0);
    push(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    push(0, y);
    push(width - 1, y);
  }

  while (stack.length) {
    const pixel = stack.pop();
    data[pixel * 4 + 3] = 0;
    const x = pixel % width;
    const y = (pixel - x) / width;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }

  context.putImageData(image, 0, 0);
  img.src = canvas.toDataURL("image/png");

  const thumb = img.closest(".gallery__thumb");
  if (thumb && thumb.classList.contains("is-active")) {
    const stage = thumb.closest(".gallery").querySelector(".gallery__main");
    stage.src = img.src;
  }
}

const UNIT_PRICE = 13000;
const CART_KEY = "nika-cart";

function readQty() {
  try {
    const qty = Number(localStorage.getItem(CART_KEY));
    return Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 0;
  } catch (error) {
    return 0;
  }
}

function writeQty(qty) {
  try {
    if (qty > 0) localStorage.setItem(CART_KEY, String(qty));
    else localStorage.removeItem(CART_KEY);
  } catch (error) {
    return;
  }
}

function formatPrice(amount) {
  return String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " грн";
}

let paintedQty = null;

function paintCartCount() {
  const qty = readQty();
  document.querySelectorAll(".header__icon--cart").forEach((link) => {
    const badge = link.querySelector(".cart-count");
    if (!badge) return;
    badge.hidden = qty < 1;
    badge.textContent = String(qty);
    link.setAttribute("aria-label", qty > 0 ? `Кошик, ${qty}` : "Кошик");
    if (paintedQty !== null && qty > 0 && qty !== paintedQty) {
      badge.classList.remove("is-pop");
      void badge.offsetWidth;
      badge.classList.add("is-pop");
    }
  });
  paintedQty = qty;
}

function showCart(qty) {
  const basket = document.querySelector(".basket");
  writeQty(qty);
  paintCartCount();
  if (!basket) return;

  const filled = qty > 0;
  const item = basket.querySelector(".basket__item");
  const empty = basket.querySelector(".basket__empty");
  const order = basket.querySelector(".basket__order");
  const checkoutBody = basket.querySelector(".checkout__body");
  if (item) item.hidden = !filled;
  if (empty) empty.hidden = filled;
  if (order) order.hidden = !filled;
  if (checkoutBody) checkoutBody.hidden = !filled;
  if (!filled) return;

  basket.querySelector(".qty__value").textContent = String(qty);
  basket.querySelector(".basket__price").textContent = formatPrice(UNIT_PRICE * qty);
  basket.querySelector("[data-qty='-1']").disabled = qty <= 1;
}

const basket = document.querySelector(".basket");
let cartQty = readQty();

if (new URLSearchParams(location.search).has("add")) {
  cartQty += 1;
  history.replaceState(null, "", "cart.html");
}

if (basket) {
  basket.querySelector("[data-qty='1']").addEventListener("click", () => {
    cartQty += 1;
    showCart(cartQty);
  });
  basket.querySelector("[data-qty='-1']").addEventListener("click", () => {
    if (cartQty <= 1) return;
    cartQty -= 1;
    showCart(cartQty);
  });
  basket.querySelector(".basket__remove").addEventListener("click", () => {
    cartQty = 0;
    showCart(cartQty);
  });
  showCart(cartQty);

  window.setTimeout(() => {
    document.querySelectorAll(".basket__photo img").forEach((img) => {
      const run = () => {
        try {
          clearEdgeBlack(img);
        } catch (error) {
          return;
        }
      };
      if (img.complete && img.naturalWidth) run();
      else img.addEventListener("load", run, { once: true });
    });
  }, 0);
} else {
  paintCartCount();
}

const WISH_KEY = "nika-wish";
const WISH_ITEM = {
  id: "mju-ii",
  name: "плівковий фотоапарат olympus mju II",
  price: UNIT_PRICE,
  image: "images/product/01-front.png",
  href: "product.html",
};

function readWish() {
  try {
    const items = JSON.parse(localStorage.getItem(WISH_KEY) || "[]");
    return Array.isArray(items) ? items.filter((item) => item && item.id) : [];
  } catch (error) {
    return [];
  }
}

function writeWish(items) {
  try {
    if (items.length) localStorage.setItem(WISH_KEY, JSON.stringify(items));
    else localStorage.removeItem(WISH_KEY);
  } catch (error) {
    return;
  }
}

const saved = document.createElement("dialog");
saved.className = "saved";
saved.innerHTML = `
  <button class="saved__close" type="button" aria-label="Закрити">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>
  </button>
  <h2 class="saved__title">Обране</h2>
  <div class="saved__list"></div>
  <p class="saved__empty" hidden>В обраному поки нічого немає.</p>
`;
document.body.appendChild(saved);

function paintWish() {
  const items = readWish();
  const hasCamera = items.some((item) => item.id === WISH_ITEM.id);
  document.querySelectorAll(".header__icon--wish").forEach((button) => {
    button.classList.toggle("is-saved", items.length > 0);
    const badge = button.querySelector(".wish-count");
    if (!badge) return;
    badge.hidden = items.length < 1;
    badge.textContent = String(items.length);
    button.setAttribute("aria-label", items.length ? `Обране, ${items.length}` : "Обране");
  });
  const wish = document.querySelector(".wish");
  if (!wish) return;
  wish.classList.toggle("is-saved", hasCamera);
  const label = wish.querySelector("span");
  if (label) label.textContent = hasCamera ? "В обраному" : "Додати в обране";
}

function renderSaved() {
  const items = readWish();
  const list = saved.querySelector(".saved__list");
  const empty = saved.querySelector(".saved__empty");
  list.replaceChildren();
  empty.hidden = items.length > 0;
  items.forEach((item) => {
    const row = document.createElement("article");
    row.className = "saved__item";
    const image = document.createElement("img");
    image.src = item.image;
    image.alt = "";
    const body = document.createElement("div");
    const name = document.createElement("p");
    name.className = "saved__name";
    name.textContent = item.name;
    const price = document.createElement("p");
    price.className = "saved__price";
    price.textContent = formatPrice(item.price);
    const actions = document.createElement("div");
    actions.className = "saved__actions";
    const open = document.createElement("a");
    open.className = "saved__open";
    open.href = item.href;
    open.textContent = "до товару";
    const remove = document.createElement("button");
    remove.className = "saved__remove";
    remove.type = "button";
    remove.textContent = "прибрати";
    remove.addEventListener("click", () => {
      writeWish(readWish().filter((entry) => entry.id !== item.id));
      paintWish();
      renderSaved();
    });
    actions.append(open, remove);
    body.append(name, price, actions);
    row.append(image, body);
    list.appendChild(row);
  });
}

function openSaved() {
  renderSaved();
  if (!saved.open) saved.showModal();
}

document.querySelectorAll(".header__icon--wish").forEach((button) => {
  button.addEventListener("click", openSaved);
});

saved.querySelector(".saved__close").addEventListener("click", () => saved.close());
saved.addEventListener("click", (event) => {
  if (event.target === saved) saved.close();
});

const wishButton = document.querySelector(".wish");
if (wishButton) {
  wishButton.addEventListener("click", () => {
    const items = readWish();
    const hasCamera = items.some((item) => item.id === WISH_ITEM.id);
    writeWish(hasCamera ? items.filter((item) => item.id !== WISH_ITEM.id) : items.concat(WISH_ITEM));
    paintWish();
    if (saved.open) renderSaved();
  });
}

paintWish();

const deliveryExtra = document.querySelector(".delivery-extra");

if (deliveryExtra) {
  const NP_URL = "https://api.novaposhta.ua/v2.0/json/";
  const POSTOMAT = "f9316480-5f2d-425d-bc2c-ac7cd29decf0";
  const PRIVATE_POSTOMAT = "95dc212d-479c-4ffb-a8ab-8c1b9073d0bc";
  const cityInput = deliveryExtra.querySelector(".delivery-city");
  const pointInput = deliveryExtra.querySelector(".delivery-point");
  const pointHint = deliveryExtra.querySelector(".delivery-point-hint");
  const pointField = deliveryExtra.querySelector(".delivery-point-field");
  const streetField = deliveryExtra.querySelector(".delivery-street-field");
  const streetInput = deliveryExtra.querySelector(".delivery-street");
  const addressFields = deliveryExtra.querySelector(".delivery-address");
  const houseInput = deliveryExtra.querySelector(".delivery-house");
  const status = deliveryExtra.querySelector(".delivery-status");
  const cityList = deliveryExtra.querySelector(".suggest--city");
  const pointList = deliveryExtra.querySelector(".suggest--point");
  const streetList = deliveryExtra.querySelector(".suggest--street");
  const cityRefInput = deliveryExtra.querySelector("[name='cityRef']");
  const settlementRefInput = deliveryExtra.querySelector("[name='settlementRef']");
  const pointRefInput = deliveryExtra.querySelector("[name='pointRef']");
  let mode = "";
  let cityRef = "";
  let settlementRef = "";
  let requestId = 0;

  function debounce(fn, wait) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  }

  function setStatus(text) {
    status.hidden = !text;
    status.textContent = text || "";
  }

  function hideList(list) {
    list.hidden = true;
    list.innerHTML = "";
  }

  function showList(list, items, label, onPick) {
    list.innerHTML = "";
    if (!items.length) {
      list.hidden = true;
      return;
    }
    items.forEach((item) => {
      const row = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label(item);
      button.addEventListener("click", () => onPick(item));
      row.append(button);
      list.append(row);
    });
    list.hidden = false;
  }

  async function np(method, props) {
    const response = await fetch(NP_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apiKey: "",
        modelName: "Address",
        calledMethod: method,
        methodProperties: props,
      }),
    });
    const json = await response.json();
    if (!json.success) throw new Error("nova-poshta");
    return json.data;
  }

  function addresses(data) {
    return (data[0] && data[0].Addresses) || [];
  }

  function clearPoint() {
    pointInput.value = "";
    pointRefInput.value = "";
    streetInput.value = "";
    houseInput.value = "";
    hideList(pointList);
    hideList(streetList);
  }

  function applyMode(next) {
    mode = next;
    deliveryExtra.hidden = false;
    clearPoint();
    cityInput.value = "";
    cityRef = "";
    settlementRef = "";
    cityRefInput.value = "";
    settlementRefInput.value = "";
    hideList(cityList);
    setStatus("");
    const courier = next === "courier";
    const officeIndex = next === "ukrposhta";
    pointField.hidden = courier;
    streetField.hidden = !courier;
    addressFields.hidden = !courier;
    pointInput.disabled = !officeIndex;
    streetInput.disabled = true;
    pointInput.required = !courier;
    streetInput.required = courier;
    houseInput.required = courier;
    cityInput.required = true;
    if (next === "branch") {
      pointInput.placeholder = "Відділення*";
      pointHint.textContent = "Номер або вулиця";
    } else if (next === "locker") {
      pointInput.placeholder = "Поштомат*";
      pointHint.textContent = "Номер або адреса";
    } else if (officeIndex) {
      pointInput.placeholder = "Індекс відділення*";
      pointHint.textContent = "П'ять цифр, наприклад 01001";
      pointInput.disabled = false;
    }
  }

  async function searchCities() {
    const query = cityInput.value.trim();
    cityRef = "";
    settlementRef = "";
    cityRefInput.value = "";
    settlementRefInput.value = "";
    clearPoint();
    pointInput.disabled = mode === "ukrposhta" ? false : true;
    streetInput.disabled = true;
    if (query.length < 2) {
      hideList(cityList);
      setStatus("");
      return;
    }
    const current = ++requestId;
    setStatus("Шукаю місто…");
    try {
      const data = await np("searchSettlements", { CityName: query, Limit: "8" });
      if (current !== requestId) return;
      setStatus("");
      showList(cityList, addresses(data), (item) => item.Present, (item) => {
        cityInput.value = item.Present;
        cityRef = item.DeliveryCity;
        settlementRef = item.Ref;
        cityRefInput.value = item.DeliveryCity;
        settlementRefInput.value = item.Ref;
        hideList(cityList);
        pointInput.disabled = false;
        streetInput.disabled = false;
        if (mode === "branch" || mode === "locker") searchPoints();
      });
      if (!addresses(data).length) setStatus("Місто не знайдено");
    } catch (error) {
      if (current !== requestId) return;
      hideList(cityList);
      setStatus("Не вдалося завантажити міста. Спробуйте ще раз.");
    }
  }

  async function searchPoints() {
    if (!cityRef || mode === "courier" || mode === "ukrposhta") return;
    const current = ++requestId;
    setStatus("Шукаю…");
    const props = {
      CityRef: cityRef,
      Limit: "40",
      Page: "1",
    };
    const query = pointInput.value.trim();
    if (query) props.FindByString = query;
    if (mode === "locker") props.TypeOfWarehouseRef = POSTOMAT;
    try {
      const data = await np("getWarehouses", props);
      if (current !== requestId) return;
      const points = data.filter((item) => {
        if (mode === "locker") return true;
        return item.TypeOfWarehouseRef !== POSTOMAT && item.TypeOfWarehouseRef !== PRIVATE_POSTOMAT;
      });
      setStatus(points.length ? "" : "Нічого не знайдено");
      showList(pointList, points.slice(0, 30), (item) => item.Description, (item) => {
        pointInput.value = item.Description;
        pointRefInput.value = item.Ref;
        hideList(pointList);
        setStatus("");
      });
    } catch (error) {
      if (current !== requestId) return;
      hideList(pointList);
      setStatus("Не вдалося завантажити список. Спробуйте ще раз.");
    }
  }

  async function searchStreets() {
    const query = streetInput.value.trim();
    if (!settlementRef || query.length < 2) {
      hideList(streetList);
      return;
    }
    const current = ++requestId;
    setStatus("Шукаю вулицю…");
    try {
      const data = await np("searchSettlementStreets", {
        SettlementRef: settlementRef,
        StreetName: query,
        Limit: "8",
      });
      if (current !== requestId) return;
      setStatus("");
      showList(streetList, addresses(data), (item) => item.Present, (item) => {
        streetInput.value = item.Present;
        hideList(streetList);
      });
      if (!addresses(data).length) setStatus("Вулицю не знайдено");
    } catch (error) {
      if (current !== requestId) return;
      hideList(streetList);
      setStatus("Не вдалося завантажити вулиці. Спробуйте ще раз.");
    }
  }

  document.querySelectorAll("input[name='delivery']").forEach((input) => {
    input.addEventListener("change", () => {
      if (input.checked) applyMode(input.value);
    });
  });

  const searchCitiesDebounced = debounce(searchCities, 300);
  const searchPointsDebounced = debounce(searchPoints, 300);
  const searchStreetsDebounced = debounce(searchStreets, 300);

  cityInput.addEventListener("input", searchCitiesDebounced);
  pointInput.addEventListener("input", () => {
    pointRefInput.value = "";
    if (mode === "branch" || mode === "locker") searchPointsDebounced();
  });
  streetInput.addEventListener("input", searchStreetsDebounced);
}

const checkoutForm = document.querySelector(".checkout__form");
if (checkoutForm) checkoutForm.addEventListener("submit", (event) => event.preventDefault());

const cardPay = document.querySelector(".card-pay");

if (cardPay) {
  const numberInput = cardPay.querySelector(".card-number");
  const cvvInput = cardPay.querySelector(".card-cvv");
  const expInput = cardPay.querySelector(".card-exp");

  function onlyDigits(value) {
    return value.replace(/\D/g, "");
  }

  function syncCard() {
    const card = document.querySelector("input[name='payment'][value='card']").checked;
    cardPay.hidden = !card;
    numberInput.required = card;
    cvvInput.required = card;
    expInput.required = card;
    if (!card) {
      numberInput.value = "";
      cvvInput.value = "";
      expInput.value = "";
      numberInput.setCustomValidity("");
      cvvInput.setCustomValidity("");
      expInput.setCustomValidity("");
    }
  }

  numberInput.addEventListener("input", () => {
    numberInput.setCustomValidity("");
    const raw = onlyDigits(numberInput.value).slice(0, 16);
    numberInput.value = raw.replace(/(\d{4})(?=\d)/g, "$1 ");
  });

  cvvInput.addEventListener("input", () => {
    cvvInput.setCustomValidity("");
    cvvInput.value = onlyDigits(cvvInput.value).slice(0, 3);
  });

  expInput.addEventListener("input", () => {
    expInput.setCustomValidity("");
    let raw = onlyDigits(expInput.value).slice(0, 4);
    if (raw.length && raw[0] > "1") raw = "0" + raw.slice(0, 3);
    if (raw.length >= 2) {
      let month = Number(raw.slice(0, 2));
      if (month < 1) month = 1;
      if (month > 12) month = 12;
      raw = String(month).padStart(2, "0") + raw.slice(2);
    }
    expInput.value = raw.length > 2 ? `${raw.slice(0, 2)}/${raw.slice(2)}` : raw;
  });

  document.querySelectorAll("input[name='payment']").forEach((input) => {
    input.addEventListener("change", syncCard);
  });
}

const payLink = document.querySelector(".checkout__pay");

if (payLink && checkoutForm) {
  payLink.addEventListener("click", (event) => {
    event.preventDefault();
    const payment = checkoutForm.querySelector("input[name='payment']:checked");
    const delivery = checkoutForm.querySelector("input[name='delivery']:checked");
    const numberInput = checkoutForm.querySelector(".card-number");
    const cvvInput = checkoutForm.querySelector(".card-cvv");
    const expInput = checkoutForm.querySelector(".card-exp");
    const pointInput = checkoutForm.querySelector(".delivery-point");

    if (payment && payment.value === "card") {
      const digits = numberInput.value.replace(/\D/g, "");
      numberInput.setCustomValidity(digits.length === 16 ? "" : "Вкажіть номер картки повністю");
      cvvInput.setCustomValidity(/^\d{3}$/.test(cvvInput.value) ? "" : "Вкажіть три цифри CVV");
      expInput.setCustomValidity(/^\d{2}\/\d{2}$/.test(expInput.value) ? "" : "Вкажіть термін у форматі ММ/РР");
    }

    const pointWasDisabled = pointInput.disabled;
    if (delivery && delivery.value !== "courier") pointInput.disabled = false;
    const valid = checkoutForm.reportValidity();
    pointInput.disabled = pointWasDisabled;
    if (!valid) return;

    const field = (name) => (checkoutForm.querySelector(`[name='${name}']`).value || "").trim();
    const choiceLabel = (input) => input.closest("label").querySelector("span").textContent.trim().replace(/\.\s*Від\s+.+$/, "");
    let place = field("city");
    if (delivery.value === "courier") {
      place = [field("city"), field("street"), field("house") && `буд. ${field("house")}`, field("flat") && `кв. ${field("flat")}`].filter(Boolean).join(", ");
    } else if (field("point")) {
      place = [field("city"), field("point")].filter(Boolean).join(", ");
    }

    const qty = Math.max(readQty(), 1);
    const order = {
      number: `NK-${String(Date.now()).slice(-4)}`,
      name: field("firstname"),
      phone: field("phone"),
      delivery: choiceLabel(delivery),
      place,
      payment: payment.value,
      paymentLabel: choiceLabel(payment),
      qty,
      total: formatPrice(UNIT_PRICE * qty),
    };

    try {
      sessionStorage.setItem("nika-order", JSON.stringify(order));
    } catch (error) {
      return;
    }
    writeQty(0);
    location.href = "done.html";
  });
}

const done = document.querySelector(".done");

if (done) {
  const card = done.querySelector(".done__card");
  const missing = done.querySelector(".done__missing");
  let order = null;
  try {
    order = JSON.parse(sessionStorage.getItem("nika-order") || "null");
  } catch (error) {
    order = null;
  }

  if (!order || !order.number) {
    card.hidden = true;
    missing.hidden = false;
  } else {
    const text = (key, value) => {
      done.querySelector(`[data-order='${key}']`).textContent = value;
    };
    text("hello", order.name ? `Дякуємо, ${order.name}.` : "Дякуємо.");
    text("number", order.number);
    text("lead", `Протягом дня надішлемо SMS на ${order.phone}. У повідомленні підтвердимо, що камера є, і напишемо, коли передамо її на доставку.`);
    text("next", order.payment === "card"
      ? "У тому ж SMS буде посилання на оплату. Відправимо камеру після неї."
      : "Платити зараз не потрібно. Суму віддасте під час отримання.");
    text("camera", `olympus mju II, ${order.qty} шт.`);
    text("delivery", [order.delivery, order.place].filter(Boolean).join(" — "));
    text("payment", order.paymentLabel);
    text("total", order.total);
  }
}
