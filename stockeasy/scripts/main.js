
const STORAGE_KEY = "stockEasyProducts_v3";

let products = [];
let currentPhoto = "";

// ----------------------------------
// STORAGE
// ----------------------------------

function loadProducts() {
    try {
        const storedProducts = localStorage.getItem(STORAGE_KEY);
        products = storedProducts ? JSON.parse(storedProducts) : [];

        if (!Array.isArray(products)) products = [];

        products = products.map(product => {
            const imeis = Array.isArray(product.imeis)
                ? product.imeis.map(value => String(value).trim()).filter(Boolean)
                : (product.imei ? [String(product.imei).trim()] : []);

            const isSmartphone = product.category === "Smartphone";

            return {
                ...product,
                id: String(product.id),
                imeis: isSmartphone ? [...new Set(imeis)] : [],
                imei: isSmartphone ? (imeis[0] || "") : "",
                color: product.color || "",
                ram: product.ram || "",
                storage: product.storage || "",
                photo: product.photo || "",
                stock: isSmartphone ? [...new Set(imeis)].length : Number(product.stock) || 0,
                minStock: Number(product.minStock) || 0,
                price: Number(product.price) || 0
            };
        });

        saveProducts();

    } catch (error) {
        console.error("Error loading inventory:", error);
        products = [];
    }
}

function saveProducts() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
        return true;
    } catch (error) {
        console.error("Error saving inventory:", error);
        return false;
    }
}

// ----------------------------------
// DEMO PRODUCTS
// ----------------------------------

function loadDemoProducts() {
    // Do not add demo products if the inventory already has products.
    if (products.length > 0) return;

    products = [
        {
            id: "demo-smartphone-001",
            name: "Redmi Note 17",
            brand: "Xiaomi",
            category: "Smartphone",
            imeis: [
                "869123456789012",
                "869123456789020",
                "869123456789038"
            ],
            imei: "869123456789012",
            color: "Black",
            ram: "6 GB",
            storage: "256 GB",
            price: 220,
            stock: 3,
            minStock: 1,
            photo: "./images/note-17.jpg"
        },
        {
            id: "demo-smartphone-002",
            name: "Galaxy A17",
            brand: "Samsung",
            category: "Smartphone",
            imeis: ["357841793571457",
                "357197868531112",
                "359878889321458"],
            imei: "357841793571457",
            color: "Gray",
            ram: "6 GB",
            storage: "128 GB",
            price: 180,
            stock: 5,
            minStock: 1,
            photo: "./images/samsung-a17.png"
        },
        {
            id: "demo-accessory-001",
            name: "Redmi Buds",
            brand: "Xiaomi",
            category: "Accessory",
            imeis: [],
            imei: "",
            color: "White",
            ram: "",
            storage: "",
            price: 35,
            stock: 10,
            minStock: 3,
            photo: "./images/buds-8-pro.png"
        }
    ];

    saveProducts();
}

// ----------------------------------
// GENERAL FUNCTIONS
// ----------------------------------

function formatMoney(value) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD"
    }).format(value);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

function createProductId() {
    return `product-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getProductImeis(product) {
    if (Array.isArray(product.imeis)) return product.imeis;
    return product.imei ? [product.imei] : [];
}

function getStockStatus(product) {
    if (Number(product.stock) === 0) {
        return { text: "Out of Stock", className: "out" };
    }

    if (Number(product.stock) <= Number(product.minStock)) {
        return { text: "Low Stock", className: "low" };
    }

    return { text: "In Stock", className: "available" };
}

function createProductImage(product) {
    if (product.photo) {
        return `
            <img class="product-thumb"
                src="${product.photo}"
                alt="${escapeHTML(product.name)}"
                loading="lazy">
        `;
    }

    return `
        <span class="product-thumb-placeholder"
            aria-label="No product photo">▣</span>
    `;
}

function getProductCell(product) {
    return `
        <div class="product-cell">
            ${createProductImage(product)}
            <div>
                <strong>${escapeHTML(product.name)}</strong>
                <small>${escapeHTML(product.color || "No color specified")}</small>
            </div>
        </div>
    `;
}

// ----------------------------------
// DASHBOARD
// ----------------------------------

function renderDashboard() {
    const totalProducts = products.length;

    const availableStock = products.reduce((total, product) => {
        return total + Number(product.stock);
    }, 0);

    const lowStock = products.filter(product => {
        return Number(product.stock) <= Number(product.minStock);
    }).length;

    const inventoryValue = products.reduce((total, product) => {
        return total + (Number(product.price) * Number(product.stock));
    }, 0);

    document.getElementById("total-products").textContent = totalProducts;
    document.getElementById("available-stock").textContent = availableStock;
    document.getElementById("low-stock").textContent = lowStock;
    document.getElementById("inventory-value").textContent =
        formatMoney(inventoryValue);

    const recentProducts = [...products].slice(-5).reverse();
    const table = document.getElementById("recent-products");

    if (recentProducts.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    No products registered yet.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = recentProducts.map(product => {
        const status = getStockStatus(product);

        return `
            <tr>
                <td>${getProductCell(product)}</td>
                <td>${escapeHTML(product.brand)}</td>
                <td>${escapeHTML(product.category)}</td>
                <td>${Number(product.stock)}</td>
                <td>
                    <span class="status ${status.className}">
                        ${status.text}
                    </span>
                </td>
            </tr>
        `;
    }).join("");
}

// ----------------------------------
// DYNAMIC BRAND AND CATEGORY OPTIONS
// ----------------------------------

function updateFilterOptions() {
    const categoryFilter = document.getElementById("category-filter");
    const brandFilter = document.getElementById("brand-filter");
    const brandSuggestions = document.getElementById("brand-suggestions");

    const selectedCategory = categoryFilter.value;
    const selectedBrand = brandFilter.value;

    const categories = [...new Set(
        products.map(product => product.category).filter(Boolean)
    )].sort((a, b) => a.localeCompare(b));

    const brands = [...new Set(
        products.map(product => product.brand.trim()).filter(Boolean)
    )].sort((a, b) => a.localeCompare(b));

    categoryFilter.innerHTML = `
        <option value="">All Categories</option>
        ${categories.map(category => `
            <option value="${escapeHTML(category)}">
                ${escapeHTML(category)}
            </option>
        `).join("")}
    `;

    brandFilter.innerHTML = `
        <option value="">All Brands</option>
        ${brands.map(brand => `
            <option value="${escapeHTML(brand)}">
                ${escapeHTML(brand)}
            </option>
        `).join("")}
    `;

    brandSuggestions.innerHTML = brands.map(brand => `
        <option value="${escapeHTML(brand)}"></option>
    `).join("");

    categoryFilter.value = categories.includes(selectedCategory)
        ? selectedCategory : "";

    brandFilter.value = brands.includes(selectedBrand)
        ? selectedBrand : "";
}

// ----------------------------------
// RENDER PRODUCTS
// ----------------------------------

function renderProducts(list = products) {
    const table = document.getElementById("products-list");
    const resultCount = document.getElementById("result-count");

    resultCount.textContent =
        `${list.length} ${list.length === 1 ? "product" : "products"}`;

    if (list.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="8" class="empty-state">
                    No products found. Add a product to get started.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = list.map(product => {
        const status = getStockStatus(product);
        const imeis = getProductImeis(product);

        const imeiDisplay = product.category === "Smartphone"
            ? (imeis.length
                ? imeis.map(imei => `<small>${escapeHTML(imei)}</small>`).join("<br>")
                : "—")
            : "—";

        return `
            <tr>
                <td>${getProductCell(product)}</td>
                <td>${escapeHTML(product.brand)}</td>
                <td>${escapeHTML(product.category)}</td>
                <td>${imeiDisplay}</td>
                <td>${formatMoney(product.price)}</td>
                <td>${Number(product.stock)}</td>
                <td>
                    <span class="status ${status.className}">
                        ${status.text}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button type="button"
                            class="action-button edit-button"
                            data-action="edit"
                            data-id="${escapeHTML(product.id)}">
                            Edit
                        </button>

                        <button type="button"
                            class="action-button delete-button"
                            data-action="delete"
                            data-id="${escapeHTML(product.id)}">
                            Delete
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

// ----------------------------------
// SEARCH AND FILTERS
// ----------------------------------

function applyProductFilters() {
    const search = document.getElementById("search-products")
        .value.trim().toLowerCase();

    const category = document.getElementById("category-filter").value;
    const brand = document.getElementById("brand-filter").value;

    const filteredProducts = products.filter(product => {
        const allImeis = getProductImeis(product).join(" ");

        const matchesSearch =
            product.name.toLowerCase().includes(search) ||
            product.brand.toLowerCase().includes(search) ||
            allImeis.includes(search) ||
            String(product.color || "").toLowerCase().includes(search);

        const matchesCategory =
            !category || product.category === category;

        const matchesBrand =
            !brand || product.brand === brand;

        return matchesSearch && matchesCategory && matchesBrand;
    });

    renderProducts(filteredProducts);
}

function refreshInventory() {
    updateFilterOptions();
    applyProductFilters();
    renderDashboard();
}

// ----------------------------------
// IMEI INPUTS
// ----------------------------------

function renderImeiInputs(imeis = []) {
    const container = document.getElementById("imei-list");

    container.innerHTML = imeis.map((imei, index) => `
        <div class="imei-entry">
            <input
                type="text"
                class="imei-input"
                inputmode="numeric"
                maxlength="15"
                pattern="[0-9]{15}"
                value="${escapeHTML(imei)}"
                placeholder="IMEI ${index + 1} - 15 digits"
                aria-label="IMEI ${index + 1}">
            <button type="button"
                class="imei-remove-button"
                aria-label="Remove IMEI ${index + 1}"
                title="Remove IMEI">×</button>
        </div>
    `).join("");

    updateSmartphoneStock();
}

function addImeiInput(value = "") {
    const currentImeis = [...document.querySelectorAll(".imei-input")]
        .map(input => input.value.trim());

    currentImeis.push(value);
    renderImeiInputs(currentImeis);
}

function updateSmartphoneStock() {
    const category = document.getElementById("product-category").value;

    if (category !== "Smartphone") return;

    const quantity = document.querySelectorAll(".imei-entry").length;
    const stockInput = document.getElementById("product-stock");

    stockInput.value = quantity;
    stockInput.readOnly = true;

    document.getElementById("stock-help").textContent =
        "Automatically calculated from the number of registered IMEIs.";
}

function handleImeiListClick(event) {
    const removeButton = event.target.closest(".imei-remove-button");

    if (!removeButton) return;

    removeButton.closest(".imei-entry").remove();

    // Rebuild the remaining fields to update their numbering.
    const remainingImeis = [...document.querySelectorAll(".imei-input")]
        .map(input => input.value.trim());

    renderImeiInputs(remainingImeis);
}

function handleImeiInput(event) {
    if (!event.target.classList.contains("imei-input")) return;

    // Only allow numeric characters.
    event.target.value = event.target.value.replace(/\D/g, "").slice(0, 15);
}

// ----------------------------------
// PRODUCT FORM
// ----------------------------------

function showProductForm(product = null) {
    const section = document.getElementById("product-form-section");
    const form = document.getElementById("product-form");

    form.reset();
    currentPhoto = "";

    document.getElementById("product-id").value = "";
    document.getElementById("form-message").textContent = "";
    document.getElementById("form-message").className = "form-message";

    document.getElementById("image-preview").hidden = true;
    document.getElementById("image-preview").src = "";
    document.getElementById("image-placeholder").hidden = false;

    renderImeiInputs([]);

    if (product) {
        document.getElementById("form-title").textContent = "Edit Product";
        document.getElementById("save-product-button").textContent = "Update Product";

        document.getElementById("product-id").value = product.id;
        document.getElementById("product-name").value = product.name;
        document.getElementById("product-brand").value = product.brand;
        document.getElementById("product-category").value = product.category;
        document.getElementById("product-color").value = product.color || "";
        document.getElementById("product-ram").value = product.ram || "";
        document.getElementById("product-storage").value = product.storage || "";
        document.getElementById("product-price").value = product.price;
        document.getElementById("product-stock").value = product.stock;
        document.getElementById("product-minimum").value = product.minStock;

        if (product.category === "Smartphone") {
            renderImeiInputs(getProductImeis(product));
        }

        currentPhoto = product.photo || "";

        if (currentPhoto) {
            document.getElementById("image-preview").src = currentPhoto;
            document.getElementById("image-preview").hidden = false;
            document.getElementById("image-placeholder").hidden = true;
        }

    } else {
        document.getElementById("form-title").textContent = "Add New Product";
        document.getElementById("save-product-button").textContent = "Save Product";
    }

    updateCategoryFields();

    section.hidden = false;
    section.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function hideProductForm() {
    document.getElementById("product-form-section").hidden = true;
    document.getElementById("product-form").reset();

    renderImeiInputs([]);
    currentPhoto = "";
}

// ----------------------------------
// CATEGORY-DEPENDENT FIELDS
// ----------------------------------

function updateCategoryFields() {
    const category = document.getElementById("product-category").value;

    const isSmartphone = category === "Smartphone";
    const hasMemory = isSmartphone || category === "Tablet";

    document.getElementById("imei-group").hidden = !isSmartphone;
    document.getElementById("ram-group").hidden = !hasMemory;
    document.getElementById("storage-group").hidden = !hasMemory;

    document.getElementById("product-ram").required = isSmartphone;
    document.getElementById("product-storage").required = isSmartphone;

    const stockInput = document.getElementById("product-stock");

    if (isSmartphone) {
        stockInput.readOnly = true;

        if (document.querySelectorAll(".imei-entry").length === 0) {
            addImeiInput();
        } else {
            updateSmartphoneStock();
        }
    } else {
        stockInput.readOnly = false;
        document.getElementById("stock-help").textContent =
            "Enter the number of units available.";
        document.getElementById("product-stock").value =
            document.getElementById("product-stock").value || 0;
    }

    if (!hasMemory) {
        document.getElementById("product-ram").value = "";
        document.getElementById("product-storage").value = "";
    }

    if (!isSmartphone) {
        renderImeiInputs([]);
    }
}

// ----------------------------------
// PRODUCT PHOTO
// ----------------------------------

function compressImage(file) {
    return new Promise((resolve, reject) => {
        if (!file.type.startsWith("image/")) {
            reject(new Error("Please select a valid image file."));
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            reject(new Error("The image must not exceed 5 MB."));
            return;
        }

        const reader = new FileReader();

        reader.onload = event => {
            const image = new Image();

            image.onload = () => {
                const maxDimension = 700;

                const scale = Math.min(
                    1,
                    maxDimension / Math.max(image.width, image.height)
                );

                const canvas = document.createElement("canvas");

                canvas.width = Math.round(image.width * scale);
                canvas.height = Math.round(image.height * scale);

                const context = canvas.getContext("2d");

                if (!context) {
                    reject(new Error("Unable to process the image."));
                    return;
                }

                context.drawImage(
                    image, 0, 0, canvas.width, canvas.height
                );

                resolve(canvas.toDataURL("image/jpeg", 0.75));
            };

            image.onerror = () => reject(new Error("Unable to read the image."));
            image.src = event.target.result;
        };

        reader.onerror = () => reject(new Error("Error uploading the photo."));
        reader.readAsDataURL(file);
    });
}

async function handleImageChange(event) {
    const file = event.target.files[0];

    if (!file) return;

    const message = document.getElementById("form-message");

    try {
        message.textContent = "Processing image...";
        message.className = "form-message";

        currentPhoto = await compressImage(file);

        const preview = document.getElementById("image-preview");
        preview.src = currentPhoto;
        preview.hidden = false;

        document.getElementById("image-placeholder").hidden = true;
        message.textContent = "";

    } catch (error) {
        message.textContent = error.message;
        message.className = "form-message error";
        event.target.value = "";
    }
}

// ----------------------------------
// FORM VALIDATION AND SAVE
// ----------------------------------

function showFormMessage(message, type = "error") {
    const element = document.getElementById("form-message");
    element.textContent = message;
    element.className = `form-message ${type}`;
}

function handleProductSubmit(event) {
    event.preventDefault();

    const id = document.getElementById("product-id").value;
    const name = document.getElementById("product-name").value.trim();
    const brand = document.getElementById("product-brand").value.trim();
    const category = document.getElementById("product-category").value;
    const color = document.getElementById("product-color").value.trim();
    const ram = document.getElementById("product-ram").value;
    const storage = document.getElementById("product-storage").value;

    const price = Number(document.getElementById("product-price").value);
    const minStock = Number(document.getElementById("product-minimum").value);

    const isSmartphone = category === "Smartphone";
    const hasMemory = isSmartphone || category === "Tablet";

    const imeis = isSmartphone
        ? [...document.querySelectorAll(".imei-input")]
            .map(input => input.value.trim())
        : [];

    const stock = isSmartphone
        ? imeis.length
        : Number(document.getElementById("product-stock").value);

    if (!name || !brand || !category) {
        showFormMessage("Please complete all required fields.");
        return;
    }

    if (isSmartphone) {
        if (imeis.length === 0) {
            showFormMessage("Add at least one IMEI for the smartphone.");
            return;
        }

        if (imeis.some(imei => !/^\d{15}$/.test(imei))) {
            showFormMessage("Every IMEI must contain exactly 15 numeric digits.");
            return;
        }

        if (new Set(imeis).size !== imeis.length) {
            showFormMessage("There are duplicate IMEIs in this product.");
            return;
        }
    }

    if (isSmartphone && (!ram || !storage)) {
        showFormMessage("Please select RAM and storage for the smartphone.");
        return;
    }

    if (!Number.isFinite(price) || price <= 0) {
        showFormMessage("Unit price must be greater than zero.");
        return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
        showFormMessage("Stock quantity must be a whole number equal to or greater than zero.");
        return;
    }

    if (!Number.isInteger(minStock) || minStock < 0) {
        showFormMessage("Minimum stock must be a whole number equal to or greater than zero.");
        return;
    }

    // Check each IMEI against all other registered smartphones.
    if (isSmartphone) {
        const registeredImeis = products
            .filter(product => product.id !== id && product.category === "Smartphone")
            .flatMap(product => getProductImeis(product));

        const duplicate = imeis.find(imei => registeredImeis.includes(imei));

        if (duplicate) {
            showFormMessage(`IMEI ${duplicate} is already registered in another product.`);
            return;
        }
    }

    const existingProduct = id
        ? products.find(product => product.id === id)
        : null;

    const product = {
        id: existingProduct ? existingProduct.id : createProductId(),
        name,
        brand,
        category,
        imeis,
        // Keep the first IMEI as a compatibility field for older records.
        imei: imeis[0] || "",
        color,
        ram: hasMemory ? ram : "",
        storage: hasMemory ? storage : "",
        price,
        stock,
        minStock,
        photo: currentPhoto || ""
    };

    const updatedProducts = existingProduct
        ? products.map(item => item.id === id ? product : item)
        : [...products, product];

    const previousProducts = products;
    products = updatedProducts;

    if (!saveProducts()) {
        products = previousProducts;

        showFormMessage(
            "Unable to save the product. Your browser storage may be full."
        );
        return;
    }

    // Update the inventory list and dashboard, then close the form immediately.
    refreshInventory();
    hideProductForm();
}

// ----------------------------------
// EDIT AND DELETE
// ----------------------------------

function handleProductActions(event) {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    const product = products.find(item => item.id === id);

    if (!product) return;

    if (action === "edit") {
        showProductForm(product);
    }

    if (action === "delete") {
        const confirmation = confirm(
            `Are you sure you want to delete "${product.name}"?`
        );

        if (!confirmation) return;

        const previousProducts = products;
        products = products.filter(item => item.id !== id);

        if (!saveProducts()) {
            products = previousProducts;
            alert("Unable to delete the product.");
            return;
        }

        refreshInventory();
    }
}

// ----------------------------------
// INITIALIZE PAGES
// ----------------------------------

function initializeDashboard() {
    renderDashboard();
}

function initializeProductsPage() {
    const form = document.getElementById("product-form");

    document.getElementById("show-form-button")
        .addEventListener("click", () => showProductForm());

    document.getElementById("close-form-button")
        .addEventListener("click", hideProductForm);

    document.getElementById("cancel-form-button")
        .addEventListener("click", hideProductForm);

    document.getElementById("product-category")
        .addEventListener("change", updateCategoryFields);

    document.getElementById("product-image")
        .addEventListener("change", handleImageChange);

    document.getElementById("add-imei-button")
        .addEventListener("click", () => addImeiInput());

    document.getElementById("imei-list")
        .addEventListener("click", handleImeiListClick);

    document.getElementById("imei-list")
        .addEventListener("input", handleImeiInput);

    document.getElementById("product-stock")
        .addEventListener("input", () => {
            if (document.getElementById("product-category").value !== "Smartphone") {
                return;
            }
            updateSmartphoneStock();
        });

    form.addEventListener("submit", handleProductSubmit);

    document.getElementById("products-list")
        .addEventListener("click", handleProductActions);

    document.getElementById("search-products")
        .addEventListener("input", applyProductFilters);

    document.getElementById("category-filter")
        .addEventListener("change", applyProductFilters);

    document.getElementById("brand-filter")
        .addEventListener("change", applyProductFilters);

    refreshInventory();
}

// ----------------------------------
// APPLICATION START
// ----------------------------------

document.addEventListener("DOMContentLoaded", () => {
    loadProducts();
    loadDemoProducts();

    const currentPage = document.body.dataset.page;

    if (currentPage === "dashboard") {
        initializeDashboard();
    }

    if (currentPage === "products") {
        initializeProductsPage();
    }
});


// ----------------------------------
// LIGHT / DARK MODE
// ----------------------------------

function initializeTheme() {
    const themeButton = document.getElementById("theme-toggle");

    if (!themeButton) return;

    // Recover the saved theme.
    const savedTheme = localStorage.getItem("stockEasyTheme") || "light";

    applyTheme(savedTheme);

    // Change theme when clicking the button.
    themeButton.addEventListener("click", () => {
        const currentTheme = document.body.dataset.theme || "light";

        const newTheme = currentTheme === "dark" ? "light" : "dark";

        applyTheme(newTheme);

        localStorage.setItem("stockEasyTheme", newTheme);
    });
}

function applyTheme(theme) {
    document.body.dataset.theme = theme;

    const themeButton = document.getElementById("theme-toggle");

    if (themeButton) {
        themeButton.textContent = theme === "dark"
            ? "☀ Modo claro"
            : "☾ Modo oscuro";
    }
}

document.addEventListener("DOMContentLoaded", initializeTheme);

