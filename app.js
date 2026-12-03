const CURRENCY_LABEL = "COP";
const CATEGORIES = ["Todos", "Platos", "Entradas", "Refrescos"];

let businessConfig = {
  abierto_manual: true,
  hora_apertura: "11:30:00",
  hora_cierre: "23:30:00",
  texto_horario: "Todos los días · 11:30 am a 11:30 pm",
  whatsapp_numero: "584245737782"
};

let menuItems = [];
let activeCategory = "Todos";
let cartItems = [];

let modalState = {
  product: null,
  qty: 1,
  selectedSide: "",
  selectedSauce: "",
  selectedSizeIndex: 0,
  selectedFlavor: "",
  note: ""
};

// Referencias DOM
const menuViewEl = document.querySelector(".js-menu-view");
const orderViewEl = document.querySelector(".js-order-view");
const locationSectionEl = document.querySelector(".js-location-section");
const goMenuBtns = document.querySelectorAll(".js-go-menu");
const goOrderBtns = document.querySelectorAll(".js-go-order");

const statusBadgeEl = document.querySelector(".js-status-badge");
const scheduleTextEl = document.querySelector(".js-schedule-text");
const closedNoticeEl = document.querySelector(".js-closed-notice");
const orderClosedBannerEl = document.querySelector(".js-order-closed-banner");

const filtersEl = document.querySelector(".js-category-filters");
const gridEl = document.querySelector(".js-menu-grid");
const orderItemsEl = document.querySelector(".js-order-items");

const headerCountEl = document.querySelector(".js-header-count");
const bannerCountEl = document.querySelector(".js-banner-count");
const mobileCountEl = document.querySelector(".js-mobile-items-count");
const mobileTotalEl = document.querySelector(".js-mobile-total");
const orderTotalEl = document.querySelector(".js-order-total");

const sendBtn = document.querySelector(".js-send-whatsapp");
const sendBtnLabelEl = document.querySelector(".js-send-whatsapp-label");
const clearBtn = document.querySelector(".js-clear-order");
const nameInput = document.querySelector(".js-customer-name");

// Referencias Modal
const modalEl = document.querySelector(".js-product-modal");
const closeModalBtn = document.querySelector(".js-close-modal");
const modalImageBoxEl = document.querySelector(".js-modal-image-box");
const modalCategoryEl = document.querySelector(".js-modal-category");
const modalTitleEl = document.querySelector(".js-modal-title");
const modalUnitPriceEl = document.querySelector(".js-modal-unit-price");
const modalDescEl = document.querySelector(".js-modal-desc");
const modalOptionsEl = document.querySelector(".js-modal-options");
const modalDecBtn = document.querySelector(".js-modal-dec");
const modalIncBtn = document.querySelector(".js-modal-inc");
const modalQtyEl = document.querySelector(".js-modal-qty");
const modalConfirmBtn = document.querySelector(".js-modal-confirm");
const modalConfirmTextEl = document.querySelector(".js-modal-confirm-text");
const modalTotalEl = document.querySelector(".js-modal-total");

function parseTimeToMinutes(timeStr) {
  if (!timeStr) return 0;
  const parts = String(timeStr).split(":");
  const hours = Number(parts[0]) || 0;
  const minutes = Number(parts[1]) || 0;
  return hours * 60 + minutes;
}

function isBusinessOpen(now = new Date()) {
  if (!businessConfig.abierto_manual) return false;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const openMinutes = parseTimeToMinutes(businessConfig.hora_apertura);
  const closeMinutes = parseTimeToMinutes(businessConfig.hora_cierre);

  if (closeMinutes > openMinutes) {
    return currentMinutes >= openMinutes && currentMinutes < closeMinutes;
  }
  // Por si cierran después de medianoche (ej. 11:30 am a 01:00 am)
  return currentMinutes >= openMinutes || currentMinutes < closeMinutes;
}

function formatPrice(amount) {
  return `${Number(amount).toLocaleString("es-CO")} ${CURRENCY_LABEL}`;
}

function buildImageMarkup(imagePath, altText) {
  const safeSrc = imagePath || "img/placeholder.jpg";
  return `
    <img
      src="${safeSrc}"
      alt="${altText}"
      onerror="this.style.display='none'; if (this.nextElementSibling) this.nextElementSibling.style.display='flex';"
    />
    <div class="image-placeholder-box" style="display: none;">
      <span class="material-symbols-outlined text-2xl text-primary">add_photo_alternate</span>
      <span class="text-[11px] font-semibold">Sin foto aún</span>
    </div>
  `;
}

function renderBusinessStatus() {
  const open = isBusinessOpen();

  if (scheduleTextEl) {
    scheduleTextEl.textContent = businessConfig.texto_horario;
  }

  if (statusBadgeEl) {
    statusBadgeEl.classList.toggle("is-open", open);
    statusBadgeEl.classList.toggle("is-closed", !open);
    statusBadgeEl.innerHTML = open
      ? `<span class="material-symbols-outlined text-sm">schedule</span><span>Abierto ahora</span>`
      : `<span class="material-symbols-outlined text-sm">block</span><span>Cerrado</span>`;
  }

  if (closedNoticeEl) {
    closedNoticeEl.classList.toggle("hidden", open);
  }

  if (orderClosedBannerEl) {
    orderClosedBannerEl.classList.toggle("hidden", open);
  }

  if (modalConfirmBtn) {
    modalConfirmBtn.disabled = !open;
  }
  if (modalConfirmTextEl) {
    modalConfirmTextEl.textContent = open ? "Agregar · " : "Cerrado · ";
  }

  updateSendButtonState();
}

function updateSendButtonState() {
  if (!sendBtn) return;
  const open = isBusinessOpen();
  const hasItems = cartItems.length > 0;
  sendBtn.disabled = !open || !hasItems;

  if (sendBtnLabelEl) {
    sendBtnLabelEl.textContent = open
      ? "Enviar pedido por WhatsApp"
      : "Negocio cerrado (no se reciben pedidos)";
  }
}

function setView(viewName) {
  const isMenu = viewName === "menu";
  if (menuViewEl) menuViewEl.classList.toggle("hidden", !isMenu);
  if (orderViewEl) orderViewEl.classList.toggle("hidden", isMenu);
  if (locationSectionEl) locationSectionEl.classList.toggle("hidden", !isMenu);

  goMenuBtns.forEach((btn) => {
    if (btn.classList.contains("nav-pill")) {
      btn.classList.toggle("is-active", isMenu);
    }
  });

  goOrderBtns.forEach((btn) => {
    if (btn.classList.contains("nav-pill")) {
      btn.classList.toggle("is-active", !isMenu);
    }
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

goMenuBtns.forEach((btn) => btn.addEventListener("click", () => setView("menu")));
goOrderBtns.forEach((btn) => btn.addEventListener("click", () => setView("order")));

function renderCategories() {
  if (!filtersEl) return;

  filtersEl.innerHTML = CATEGORIES.map((cat) => {
    const isActive = cat === activeCategory;
    const classes = isActive
      ? "border-ink-primary bg-primary text-white border-b-4"
      : "border-ink-primary bg-surface-muted text-ink-primary hover:bg-brand-blush/60";

    return `
      <button
        type="button"
        data-category="${cat}"
        class="shrink-0 rounded-full border-2 px-4 py-1.5 text-xs font-bold transition-all duration-150 ease-out active:translate-y-[1px] ${classes}"
      >
        ${cat}
      </button>
    `;
  }).join("");

  filtersEl.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.category;
      renderCategories();
      renderMenu();
    });
  });
}

function getProductCountInCart(productId) {
  return cartItems
    .filter((entry) => entry.productId === productId)
    .reduce((sum, entry) => sum + entry.qty, 0);
}

function renderMenu() {
  if (!gridEl) return;

  const open = isBusinessOpen();
  const availableItems = menuItems.filter((item) => item.disponible);
  const visibleItems =
    activeCategory === "Todos"
      ? availableItems
      : availableItems.filter((item) => item.categoria === activeCategory);

  if (visibleItems.length === 0) {
    gridEl.innerHTML = `
      <p class="col-span-full rounded-xl border-2 border-dashed border-ink-primary/25 bg-surface-card p-6 text-center text-xs sm:text-sm font-semibold text-ink-muted">
        No hay productos disponibles en esta categoría en este momento.
      </p>
    `;
    return;
  }

  gridEl.innerHTML = visibleItems
    .map((item) => {
      const addedQty = getProductCountInCart(item.id);
      const pricePrefix = item.tipo === "bebida" ? "Desde " : "";

      return `
        <article class="card-pop flex flex-col justify-between overflow-hidden bg-surface-card">
          <div>
            <div class="product-image-frame">
              ${buildImageMarkup(item.imagen_url, item.nombre)}
            </div>

            <div class="p-3 sm:p-4 pb-0">
              <div class="flex items-center justify-between gap-1">
                <span class="rounded-full bg-surface-muted px-2.5 py-0.5 text-[10px] font-bold uppercase text-ink-muted">
                  ${item.categoria}
                </span>
                ${
                  addedQty > 0
                    ? `<span class="rounded-full border border-ink-primary bg-brand-blush px-2 py-0.5 font-price text-[10px] font-bold text-ink-primary">
                        ${addedQty} en pedido
                      </span>`
                    : ""
                }
              </div>

              <h3 class="mt-2 text-sm sm:text-base font-bold leading-snug text-ink-primary">
                ${item.nombre}
              </h3>
              <p class="mt-1 text-xs leading-relaxed text-ink-muted">
                ${item.descripcion || ""}
              </p>
            </div>
          </div>

          <div class="mt-3 p-3 sm:p-4 pt-2">
            <p class="font-price text-xs sm:text-sm font-bold text-primary">
              ${pricePrefix}${formatPrice(item.precio)}
            </p>

            <button
              type="button"
              data-open-product="${item.id}"
              ${open ? "" : "disabled"}
              class="btn-pop-primary mt-2.5 flex items-center justify-center gap-1"
            >
              <span>${open ? "Elegir opciones" : "Cerrado"}</span>
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

if (gridEl) {
  gridEl.addEventListener("click", (event) => {
    if (!isBusinessOpen()) return;
    const trigger = event.target.closest("[data-open-product]");
    if (!trigger) return;

    const productId = trigger.getAttribute("data-open-product");
    const product = menuItems.find((item) => String(item.id) === String(productId));
    if (product) {
      openProductModal(product);
    }
  });
}

/* ==================== MODAL DINÁMICO POR PRODUCTO ==================== */

function getModalCurrentUnitPrice() {
  const { product, selectedSizeIndex } = modalState;
  if (!product) return 0;
  const opts = product.opciones_json || {};
  if (product.tipo === "bebida" && Array.isArray(opts.sizes) && opts.sizes.length > 0) {
    return opts.sizes[selectedSizeIndex]?.price || product.precio;
  }
  return product.precio;
}

function updateModalTotals() {
  const unit = getModalCurrentUnitPrice();
  const total = unit * modalState.qty;
  if (modalUnitPriceEl) modalUnitPriceEl.textContent = formatPrice(unit);
  if (modalQtyEl) modalQtyEl.textContent = String(modalState.qty);
  if (modalTotalEl) modalTotalEl.textContent = formatPrice(total);
}

function renderModalOptions() {
  const { product } = modalState;
  if (!product || !modalOptionsEl) return;

  const opts = product.opciones_json || {};
  let html = "";

  if (product.tipo === "plato" && Array.isArray(opts.sides) && opts.sides.length > 0) {
    html += `
      <div>
        <p class="text-xs font-bold uppercase tracking-wide text-ink-primary">
          Elige tu acompañante
        </p>
        <div class="mt-2 grid grid-cols-3 gap-2">
          ${opts.sides
            .map((side) => {
              const selected = modalState.selectedSide === side ? "is-selected" : "";
              return `
                <button
                  type="button"
                  data-side="${side}"
                  class="option-chip text-center ${selected}"
                >
                  ${side}
                </button>
              `;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  if (product.tipo === "entrada" && Array.isArray(opts.sauces) && opts.sauces.length > 0) {
    html += `
      <div>
        <p class="text-xs font-bold uppercase tracking-wide text-ink-primary">
          Elige la salsa
        </p>
        <div class="mt-2 grid grid-cols-3 gap-2">
          ${opts.sauces
            .map((sauce) => {
              const selected = modalState.selectedSauce === sauce ? "is-selected" : "";
              return `
                <button
                  type="button"
                  data-sauce="${sauce}"
                  class="option-chip text-center ${selected}"
                >
                  ${sauce}
                </button>
              `;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  if (product.tipo === "bebida") {
    if (Array.isArray(opts.sizes) && opts.sizes.length > 0) {
      html += `
        <div>
          <p class="text-xs font-bold uppercase tracking-wide text-ink-primary">
            Elige el tamaño
          </p>
          <div class="mt-2 grid grid-cols-3 gap-2">
            ${opts.sizes
              .map((sizeObj, idx) => {
                const selected = modalState.selectedSizeIndex === idx ? "is-selected" : "";
                return `
                  <button
                    type="button"
                    data-size-index="${idx}"
                    class="option-chip text-center ${selected}"
                  >
                    <span class="block font-bold">${sizeObj.label}</span>
                    <span class="font-price text-[11px] opacity-90">${formatPrice(sizeObj.price)}</span>
                  </button>
                `;
              })
              .join("")}
          </div>
        </div>
      `;
    }

    if (Array.isArray(opts.flavors) && opts.flavors.length > 0) {
      html += `
        <div>
          <p class="text-xs font-bold uppercase tracking-wide text-ink-primary">
            Elige el sabor
          </p>
          <div class="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
            ${opts.flavors
              .map((flavor) => {
                const selected = modalState.selectedFlavor === flavor ? "is-selected" : "";
                return `
                  <button
                    type="button"
                    data-flavor="${flavor}"
                    class="option-chip text-center ${selected}"
                  >
                    ${flavor}
                  </button>
                `;
              })
              .join("")}
          </div>
        </div>
      `;
    }
  }

  if (opts.allowNote) {
    html += `
      <div>
        <label class="block text-xs font-bold uppercase tracking-wide text-ink-primary">
          Nota adicional para este producto (opcional)
          <input
            type="text"
            value="${modalState.note.replace(/"/g, "&quot;")}"
            placeholder="${opts.notePlaceholder || "Ej. Sin vegetales, salsa aparte..."}"
            class="js-modal-note-input input-pop mt-1.5"
          />
        </label>
      </div>
    `;
  }

  modalOptionsEl.innerHTML = html;

  modalOptionsEl.querySelectorAll("[data-side]").forEach((btn) => {
    btn.addEventListener("click", () => {
      modalState.selectedSide = btn.dataset.side;
      renderModalOptions();
    });
  });

  modalOptionsEl.querySelectorAll("[data-sauce]").forEach((btn) => {
    btn.addEventListener("click", () => {
      modalState.selectedSauce = btn.dataset.sauce;
      renderModalOptions();
    });
  });

  modalOptionsEl.querySelectorAll("[data-size-index]").forEach((btn) => {
    btn.addEventListener("click", () => {
      modalState.selectedSizeIndex = Number(btn.dataset.sizeIndex);
      renderModalOptions();
      updateModalTotals();
    });
  });

  modalOptionsEl.querySelectorAll("[data-flavor]").forEach((btn) => {
    btn.addEventListener("click", () => {
      modalState.selectedFlavor = btn.dataset.flavor;
      renderModalOptions();
    });
  });

  const noteField = modalOptionsEl.querySelector(".js-modal-note-input");
  if (noteField) {
    noteField.addEventListener("input", (e) => {
      modalState.note = e.target.value;
    });
  }
}

function openProductModal(product) {
  if (!modalEl || !isBusinessOpen()) return;

  const opts = product.opciones_json || {};

  modalState = {
    product,
    qty: 1,
    selectedSide: Array.isArray(opts.sides) && opts.sides[0] ? opts.sides[0] : "",
    selectedSauce: Array.isArray(opts.sauces) && opts.sauces[0] ? opts.sauces[0] : "",
    selectedSizeIndex: 0,
    selectedFlavor: Array.isArray(opts.flavors) && opts.flavors[0] ? opts.flavors[0] : "",
    note: ""
  };

  if (modalImageBoxEl) modalImageBoxEl.innerHTML = buildImageMarkup(product.imagen_url, product.nombre);
  if (modalCategoryEl) modalCategoryEl.textContent = product.categoria;
  if (modalTitleEl) modalTitleEl.textContent = product.nombre;
  if (modalDescEl) modalDescEl.textContent = product.descripcion || "";

  renderModalOptions();
  updateModalTotals();

  modalEl.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeProductModal() {
  if (!modalEl) return;
  modalEl.classList.add("hidden");
  document.body.style.overflow = "";
}

if (closeModalBtn) closeModalBtn.addEventListener("click", closeProductModal);
if (modalEl) {
  modalEl.addEventListener("click", (e) => {
    if (e.target === modalEl) closeProductModal();
  });
}

if (modalDecBtn) {
  modalDecBtn.addEventListener("click", () => {
    if (modalState.qty > 1) {
      modalState.qty -= 1;
      updateModalTotals();
    }
  });
}

if (modalIncBtn) {
  modalIncBtn.addEventListener("click", () => {
    modalState.qty += 1;
    updateModalTotals();
  });
}

if (modalConfirmBtn) {
  modalConfirmBtn.addEventListener("click", () => {
    if (!isBusinessOpen()) return;

    const { product, qty, selectedSide, selectedSauce, selectedSizeIndex, selectedFlavor, note } = modalState;
    if (!product) return;

    const opts = product.opciones_json || {};
    const unitPrice = getModalCurrentUnitPrice();
    const cleanNote = opts.allowNote ? note.trim() : "";

    const details = [];
    if (product.tipo === "plato" && selectedSide) {
      details.push(`Acompañante: ${selectedSide}`);
    } else if (product.tipo === "entrada" && selectedSauce) {
      details.push(`Salsa: ${selectedSauce}`);
    } else if (product.tipo === "bebida") {
      const sizeLabel = opts.sizes?.[selectedSizeIndex]?.label || "";
      if (sizeLabel) details.push(`Tamaño: ${sizeLabel}`);
      if (selectedFlavor) details.push(`Sabor: ${selectedFlavor}`);
    }

    const detailText = details.join(" · ");
    const configKey = `${product.id}|${detailText}|${cleanNote}`;
    const existing = cartItems.find((item) => item.configKey === configKey);

    if (existing) {
      existing.qty += qty;
    } else {
      cartItems.push({
        uid: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        configKey,
        productId: product.id,
        name: product.nombre,
        unitPrice,
        qty,
        detailText,
        note: cleanNote
      });
    }

    closeProductModal();
    renderMenu();
    renderOrder();
  });
}

/* ==================== RENDER DE PEDIDO ==================== */

function renderOrder() {
  const totalCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const totalAmount = cartItems.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);

  if (headerCountEl) headerCountEl.textContent = String(totalCount);
  if (bannerCountEl) bannerCountEl.textContent = `(${totalCount})`;
  if (mobileCountEl) mobileCountEl.textContent = String(totalCount);
  if (mobileTotalEl) mobileTotalEl.textContent = formatPrice(totalAmount);
  if (orderTotalEl) orderTotalEl.textContent = formatPrice(totalAmount);

  updateSendButtonState();

  if (!orderItemsEl) return;

  if (cartItems.length === 0) {
    orderItemsEl.innerHTML = `
      <div class="rounded-xl border-2 border-dashed border-ink-primary/25 bg-canvas-bg p-5 text-center">
        <p class="text-xs sm:text-sm text-ink-muted">Aún no has seleccionado productos.</p>
        <button type="button" class="js-empty-go-menu btn-pop-primary-compact mt-3">
          Volver al menú
        </button>
      </div>
    `;
    const emptyBtn = orderItemsEl.querySelector(".js-empty-go-menu");
    if (emptyBtn) emptyBtn.addEventListener("click", () => setView("menu"));
    return;
  }

  orderItemsEl.innerHTML = cartItems
    .map((entry) => {
      const lineTotal = entry.unitPrice * entry.qty;
      return `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border-2 border-ink-primary bg-canvas-bg p-3">
          <div>
            <p class="text-sm font-bold text-ink-primary">${entry.name}</p>
            ${
              entry.detailText
                ? `<p class="mt-0.5 text-xs font-medium text-ink-muted">${entry.detailText}</p>`
                : ""
            }
            ${
              entry.note
                ? `<p class="mt-1 inline-block rounded-md bg-brand-blush/60 px-2 py-0.5 text-[11px] font-semibold text-ink-primary">Nota: ${entry.note}</p>`
                : ""
            }
            <p class="font-price mt-1 text-xs text-ink-muted">${formatPrice(entry.unitPrice)} c/u</p>
          </div>

          <div class="flex items-center justify-between sm:justify-end gap-3">
            <div class="flex items-center gap-1.5 rounded-xl border-2 border-ink-primary bg-surface-muted px-1.5 py-1">
              <button
                type="button"
                data-uid="${entry.uid}"
                data-order-delta="-1"
                aria-label="Restar ${entry.name}"
                class="flex h-6 w-6 items-center justify-center rounded-lg border border-ink-primary bg-surface-card text-xs font-bold text-ink-primary"
              >
                -
              </button>
              <span class="font-price px-1 text-xs font-bold text-ink-primary">${entry.qty}</span>
              <button
                type="button"
                data-uid="${entry.uid}"
                data-order-delta="1"
                aria-label="Sumar ${entry.name}"
                class="flex h-6 w-6 items-center justify-center rounded-lg border border-ink-primary bg-primary text-xs font-bold text-white"
              >
                +
              </button>
            </div>

            <span class="font-price text-xs sm:text-sm font-bold text-primary min-w-[5.5rem] text-right">
              ${formatPrice(lineTotal)}
            </span>
          </div>
        </div>
      `;
    })
    .join("");

  orderItemsEl.querySelectorAll("button[data-order-delta]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const uid = btn.dataset.uid;
      const delta = Number(btn.dataset.orderDelta);
      const index = cartItems.findIndex((item) => item.uid === uid);
      if (index === -1) return;

      cartItems[index].qty += delta;
      if (cartItems[index].qty <= 0) {
        cartItems.splice(index, 1);
      }

      renderMenu();
      renderOrder();
    });
  });
}

if (clearBtn) {
  clearBtn.addEventListener("click", () => {
    cartItems = [];
    renderMenu();
    renderOrder();
  });
}

if (sendBtn) {
  sendBtn.addEventListener("click", () => {
    if (!isBusinessOpen() || cartItems.length === 0) return;

    const customerName = nameInput ? nameInput.value.trim() : "";
    const totalAmount = cartItems.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);

    const lines = [
      "Hola *Mi Cochino Amor* (Barrio Obrero), quiero hacer este pedido:",
      ""
    ];

    cartItems.forEach((entry) => {
      const lineTotal = entry.unitPrice * entry.qty;
      lines.push(`• *${entry.qty}x ${entry.name}* — ${formatPrice(lineTotal)}`);
      if (entry.detailText) lines.push(`   _${entry.detailText}_`);
      if (entry.note) lines.push(`   Nota: ${entry.note}`);
    });

    lines.push("");
    lines.push(`*Subtotal:* ${formatPrice(totalAmount)}`);
    lines.push("_Dirección por WhatsApp para sumar el costo del delivery._");

    if (customerName) lines.push(`*Cliente:* ${customerName}`);

    const phone = businessConfig.whatsapp_numero || "584245737782";
    const encoded = encodeURIComponent(lines.join("\n"));
    window.open(`https://wa.me/${phone}?text=${encoded}`, "_blank", "noopener,noreferrer");
  });
}

/* ==================== CARGA DESDE SUPABASE ==================== */

async function initStorefront() {
  renderCategories();
  renderOrder();

  try {
    const [configRes, productsRes] = await Promise.all([
      supabaseClient.from("configuracion_negocio").select("*").eq("id", 1).single(),
      supabaseClient.from("productos").select("*").order("orden", { ascending: true }).order("creado_en", { ascending: true })
    ]);

    if (configRes.data) {
      businessConfig = configRes.data;
    }

    if (productsRes.data) {
      menuItems = productsRes.data;
    }
  } catch (err) {
    console.error("Error cargando datos de Supabase:", err);
  }

  renderBusinessStatus();
  renderMenu();
}

initStorefront();
