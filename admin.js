const loginSection = document.querySelector(".js-login-section");
const dashboardSection = document.querySelector(".js-dashboard-section");
const logoutBtn = document.querySelector(".js-logout-btn");
const toastEl = document.querySelector(".js-toast");

// Login
const loginForm = document.querySelector(".js-login-form");
const loginEmailInput = document.querySelector(".js-login-email");
const loginPassInput = document.querySelector(".js-login-pass");
const loginErrorEl = document.querySelector(".js-login-error");

// Config negocio
const configForm = document.querySelector(".js-config-form");
const adminStatusPill = document.querySelector(".js-admin-status-pill");
const cfgOpenCheckbox = document.querySelector(".js-cfg-open");
const cfgOpenLabel = document.querySelector(".js-cfg-open-label");
const cfgOpenTime = document.querySelector(".js-cfg-open-time");
const cfgCloseTime = document.querySelector(".js-cfg-close-time");
const cfgText = document.querySelector(".js-cfg-text");
const cfgWhatsapp = document.querySelector(".js-cfg-whatsapp");

// Producto form
const productForm = document.querySelector(".js-product-form");
const formHeadingEl = document.querySelector(".js-form-heading");
const cancelEditBtn = document.querySelector(".js-cancel-edit");
const prodIdInput = document.querySelector(".js-prod-id");
const prodNameInput = document.querySelector(".js-prod-name");
const prodCategorySelect = document.querySelector(".js-prod-category");
const prodPriceInput = document.querySelector(".js-prod-price");
const prodDescInput = document.querySelector(".js-prod-desc");
const prodExtraFieldsEl = document.querySelector(".js-prod-extra-fields");
const prodFileInput = document.querySelector(".js-prod-file");
const prodCurrentImgInput = document.querySelector(".js-prod-current-img");
const prodSubmitBtn = document.querySelector(".js-prod-submit");

const adminProductsListEl = document.querySelector(".js-admin-products-list");

let adminProducts = [];

function showToast(msg, isError = false) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.style.backgroundColor = isError ? "#C20062" : "#0E6F3A";
  toastEl.classList.remove("hidden");
  setTimeout(() => toastEl.classList.add("hidden"), 3200);
}

/* ==================== AUTENTICACIÓN ==================== */

async function checkSession() {
  const { data } = await supabaseClient.auth.getSession();
  const session = data?.session;

  if (session) {
    loginSection.classList.add("hidden");
    dashboardSection.classList.remove("hidden");
    logoutBtn.classList.remove("hidden");
    await loadAdminData();
  } else {
    loginSection.classList.remove("hidden");
    dashboardSection.classList.add("hidden");
    logoutBtn.classList.add("hidden");
  }
}

if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginErrorEl.classList.add("hidden");

    const email = loginEmailInput.value.trim();
    const password = loginPassInput.value;

    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) {
      loginErrorEl.textContent = "Correo o contraseña incorrectos.";
      loginErrorEl.classList.remove("hidden");
      return;
    }

    await checkSession();
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    await supabaseClient.auth.signOut();
    await checkSession();
  });
}

/* ==================== CONFIGURACIÓN DEL LOCAL ==================== */

function updateOpenCheckboxUI() {
  const isOpen = cfgOpenCheckbox.checked;
  cfgOpenLabel.textContent = isOpen ? "Abierto" : "Cerrado manualmente";
  adminStatusPill.classList.toggle("is-open", isOpen);
  adminStatusPill.classList.toggle("is-closed", !isOpen);
  adminStatusPill.textContent = isOpen ? "Abierto" : "Cerrado";
}

if (cfgOpenCheckbox) {
  cfgOpenCheckbox.addEventListener("change", updateOpenCheckboxUI);
}

async function loadConfig() {
  const { data, error } = await supabaseClient
    .from("configuracion_negocio")
    .select("*")
    .eq("id", 1)
    .single();

  if (error || !data) return;

  cfgOpenCheckbox.checked = Boolean(data.abierto_manual);
  cfgOpenTime.value = (data.hora_apertura || "11:30:00").slice(0, 5);
  cfgCloseTime.value = (data.hora_cierre || "23:30:00").slice(0, 5);
  cfgText.value = data.texto_horario || "";
  cfgWhatsapp.value = data.whatsapp_numero || "";
  updateOpenCheckboxUI();
}

if (configForm) {
  configForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const payload = {
      abierto_manual: cfgOpenCheckbox.checked,
      hora_apertura: `${cfgOpenTime.value}:00`,
      hora_cierre: `${cfgCloseTime.value}:00`,
      texto_horario: cfgText.value.trim(),
      whatsapp_numero: cfgWhatsapp.value.trim().replace(/\D/g, ""),
      actualizado_en: new Date().toISOString()
    };

    const { error } = await supabaseClient
      .from("configuracion_negocio")
      .update(payload)
      .eq("id", 1);

    if (error) {
      showToast("Error al guardar configuración", true);
      return;
    }

    showToast("Horario y estado actualizados");
  });
}

/* ==================== OPCIONES POR CATEGORÍA ==================== */

function renderExtraFields(existingOpts = {}) {
  const cat = prodCategorySelect.value;

  if (cat === "Platos") {
    const sidesText = Array.isArray(existingOpts.sides)
      ? existingOpts.sides.join(", ")
      : "Papas fritas, Puré de papa, Arepitas";
    prodExtraFieldsEl.innerHTML = `
      <label class="block text-xs font-bold uppercase text-ink-primary">
        Acompañantes disponibles (separados por coma)
        <input type="text" class="js-extra-sides input-pop mt-1" value="${sidesText}" />
      </label>
    `;
  } else if (cat === "Entradas") {
    const saucesText = Array.isArray(existingOpts.sauces)
      ? existingOpts.sauces.join(", ")
      : "Salsa de la casa, Tártara, Sin salsa";
    prodExtraFieldsEl.innerHTML = `
      <label class="block text-xs font-bold uppercase text-ink-primary">
        Salsas disponibles (separadas por coma)
        <input type="text" class="js-extra-sauces input-pop mt-1" value="${saucesText}" />
      </label>
    `;
  } else if (cat === "Refrescos") {
    const sizesText = Array.isArray(existingOpts.sizes)
      ? existingOpts.sizes.map((s) => `${s.label}:${s.price}`).join(", ")
      : "Chiquito:5000, 1 L:9000, 2 L:14000";
    const flavorsText = Array.isArray(existingOpts.flavors)
      ? existingOpts.flavors.join(", ")
      : "Coca-Cola, Pepsi, Chinotto, Frescolita, Uva";

    prodExtraFieldsEl.innerHTML = `
      <label class="block text-xs font-bold uppercase text-ink-primary">
        Tamaños y precios (Formato: Nombre:Precio, separados por coma)
        <input type="text" class="js-extra-sizes input-pop mt-1" value="${sizesText}" />
      </label>
      <label class="block text-xs font-bold uppercase text-ink-primary">
        Sabores disponibles (separados por coma)
        <input type="text" class="js-extra-flavors input-pop mt-1" value="${flavorsText}" />
      </label>
    `;
  }
}

if (prodCategorySelect) {
  prodCategorySelect.addEventListener("change", () => renderExtraFields());
}

function buildOptionsJsonFromForm() {
  const cat = prodCategorySelect.value;

  if (cat === "Platos") {
    const raw = prodExtraFieldsEl.querySelector(".js-extra-sides")?.value || "";
    const sides = raw.split(",").map((s) => s.trim()).filter(Boolean);
    return {
      sides,
      allowNote: true,
      notePlaceholder: "Ej. Sin vegetales, sin cebolla, salsa aparte..."
    };
  }

  if (cat === "Entradas") {
    const raw = prodExtraFieldsEl.querySelector(".js-extra-sauces")?.value || "";
    const sauces = raw.split(",").map((s) => s.trim()).filter(Boolean);
    return {
      sauces,
      allowNote: true,
      notePlaceholder: "Ej. Bien tostadas, salsa aparte..."
    };
  }

  const rawSizes = prodExtraFieldsEl.querySelector(".js-extra-sizes")?.value || "";
  const sizes = rawSizes
    .split(",")
    .map((pair) => {
      const [label, price] = pair.split(":");
      if (!label || !price) return null;
      return { label: label.trim(), price: Number(price.trim()) || 0 };
    })
    .filter(Boolean);

  const rawFlavors = prodExtraFieldsEl.querySelector(".js-extra-flavors")?.value || "";
  const flavors = rawFlavors.split(",").map((f) => f.trim()).filter(Boolean);

  return {
    sizes,
    flavors,
    allowNote: false
  };
}

function getTipoFromCategoria(cat) {
  if (cat === "Platos") return "plato";
  if (cat === "Entradas") return "entrada";
  return "bebida";
}

/* ==================== SUBIDA DE IMAGEN A STORAGE ==================== */

async function uploadProductImage(file) {
  const ext = file.name.split(".").pop() || "jpg";
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabaseClient.storage
    .from("fotos-menu")
    .upload(fileName, file, { cacheControl: "3600", upsert: false });

  if (error) throw error;

  const { data } = supabaseClient.storage.from("fotos-menu").getPublicUrl(fileName);
  return data.publicUrl;
}

/* ==================== CRUD PRODUCTOS ==================== */

function resetProductForm() {
  prodIdInput.value = "";
  prodNameInput.value = "";
  prodCategorySelect.value = "Platos";
  prodPriceInput.value = "";
  prodDescInput.value = "";
  prodFileInput.value = "";
  prodCurrentImgInput.value = "";
  formHeadingEl.textContent = "AGREGAR NUEVO PRODUCTO";
  prodSubmitBtn.textContent = "Guardar producto";
  cancelEditBtn.classList.add("hidden");
  renderExtraFields();
}

if (cancelEditBtn) {
  cancelEditBtn.addEventListener("click", resetProductForm);
}

if (productForm) {
  productForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    prodSubmitBtn.disabled = true;
    prodSubmitBtn.textContent = "Guardando...";

    try {
      let imageUrl = prodCurrentImgInput.value || "";
      const file = prodFileInput.files?.[0];
      if (file) {
        imageUrl = await uploadProductImage(file);
      }

      const categoria = prodCategorySelect.value;
      const payload = {
        nombre: prodNameInput.value.trim(),
        categoria,
        tipo: getTipoFromCategoria(categoria),
        precio: Number(prodPriceInput.value) || 0,
        descripcion: prodDescInput.value.trim(),
        imagen_url: imageUrl,
        opciones_json: buildOptionsJsonFromForm()
      };

      const editId = prodIdInput.value;
      if (editId) {
        const { error } = await supabaseClient.from("productos").update(payload).eq("id", editId);
        if (error) throw error;
        showToast("Producto actualizado");
      } else {
        payload.disponible = true;
        payload.orden = adminProducts.length + 1;
        const { error } = await supabaseClient.from("productos").insert(payload);
        if (error) throw error;
        showToast("Producto agregado al menú");
      }

      resetProductForm();
      await loadProducts();
    } catch (err) {
      console.error(err);
      showToast("Error al guardar producto", true);
    } finally {
      prodSubmitBtn.disabled = false;
      prodSubmitBtn.textContent = prodIdInput.value ? "Actualizar producto" : "Guardar producto";
    }
  });
}

async function loadProducts() {
  const { data, error } = await supabaseClient
    .from("productos")
    .select("*")
    .order("orden", { ascending: true })
    .order("creado_en", { ascending: true });

  if (error) return;
  adminProducts = data || [];
  renderProductsList();
}

function renderProductsList() {
  if (!adminProductsListEl) return;

  if (adminProducts.length === 0) {
    adminProductsListEl.innerHTML = `<p class="text-xs text-ink-muted">No hay productos registrados.</p>`;
    return;
  }

  adminProductsListEl.innerHTML = adminProducts
    .map((prod) => {
      const badgeClass = prod.disponible
        ? "bg-secondary text-white"
        : "bg-ink-primary text-white";
      const badgeText = prod.disponible ? "Disponible" : "Agotado / Oculto";

      return `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border-2 border-ink-primary bg-canvas-bg p-3">
          <div class="flex items-center gap-3">
            <img
              src="${prod.imagen_url || "img/placeholder.jpg"}"
              alt="${prod.nombre}"
              onerror="this.style.display='none'"
              class="h-14 w-14 rounded-lg border border-ink-primary object-cover bg-surface-muted shrink-0"
            />
            <div>
              <div class="flex flex-wrap items-center gap-1.5">
                <p class="text-sm font-bold text-ink-primary">${prod.nombre}</p>
                <span class="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${badgeClass}">
                  ${badgeText}
                </span>
              </div>
              <p class="text-xs text-ink-muted">
                ${prod.categoria} · <span class="font-price font-bold text-primary">${Number(prod.precio).toLocaleString("es-CO")} COP</span>
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-toggle-id="${prod.id}"
              class="btn-volver-menu text-xs"
            >
              ${prod.disponible ? "Marcar agotado" : "Activar"}
            </button>

            <button
              type="button"
              data-edit-id="${prod.id}"
              class="btn-pop-primary-compact text-xs"
            >
              Editar
            </button>

            <button
              type="button"
              data-delete-id="${prod.id}"
              class="rounded-xl border-2 border-ink-primary bg-surface-muted px-2.5 py-1.5 text-xs font-bold text-primary hover:bg-brand-blush"
            >
              Eliminar
            </button>
          </div>
        </div>
      `;
    })
    .join("");

  // Toggle disponible / agotado
  adminProductsListEl.querySelectorAll("[data-toggle-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.toggleId;
      const item = adminProducts.find((p) => String(p.id) === String(id));
      if (!item) return;

      const { error } = await supabaseClient
        .from("productos")
        .update({ disponible: !item.disponible })
        .eq("id", id);

      if (error) {
        showToast("No se pudo cambiar estado", true);
        return;
      }

      showToast(item.disponible ? "Producto marcado como agotado" : "Producto activado");
      await loadProducts();
    });
  });

  // Cargar datos para editar
  adminProductsListEl.querySelectorAll("[data-edit-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.editId;
      const item = adminProducts.find((p) => String(p.id) === String(id));
      if (!item) return;

      prodIdInput.value = item.id;
      prodNameInput.value = item.nombre;
      prodCategorySelect.value = item.categoria;
      prodPriceInput.value = item.precio;
      prodDescInput.value = item.descripcion || "";
      prodCurrentImgInput.value = item.imagen_url || "";
      prodFileInput.value = "";

      renderExtraFields(item.opciones_json || {});
      formHeadingEl.textContent = `EDITANDO: ${item.nombre.toUpperCase()}`;
      prodSubmitBtn.textContent = "Actualizar producto";
      cancelEditBtn.classList.remove("hidden");
      productForm.scrollIntoView({ behavior: "smooth" });
    });
  });

  // Eliminar producto
  adminProductsListEl.querySelectorAll("[data-delete-id]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.deleteId;
      if (!confirm("¿Seguro que quieres eliminar este producto del menú?")) return;

      const { error } = await supabaseClient.from("productos").delete().eq("id", id);
      if (error) {
        showToast("Error al eliminar producto", true);
        return;
      }

      showToast("Producto eliminado");
      await loadProducts();
    });
  });
}

async function loadAdminData() {
  renderExtraFields();
  await Promise.all([loadConfig(), loadProducts()]);
}

checkSession();