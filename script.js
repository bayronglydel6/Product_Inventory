
const STORAGE_KEY = "productInventoryItems";

let products = JSON.parse(
  localStorage.getItem(STORAGE_KEY) || "[]"
);

const $ = (id) => document.getElementById(id);

const modal = $("modalBackdrop");
const form = $("productForm");
const tableBody = $("productTableBody");

let toastTimer;

// Save products to browser storage
function saveToStorage() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(products)
  );
}

// Format Philippine peso
function money(value) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2
  }).format(value);
}

// Determine product stock status
function getStatus(product) {
  if (product.quantity === 0) {
    return "Out of Stock";
  }

  if (product.quantity <= product.threshold) {
    return "Low Stock";
  }

  return "In Stock";
}

// Display notification
function showToast(message) {
  const toast = $("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

// Update dashboard statistics
function renderStats() {
  $("totalProducts").textContent = products.length;

  $("totalStock").textContent = products.reduce(
    (sum, product) => sum + product.quantity,
    0
  );

  $("lowStock").textContent = products.filter(
    product => getStatus(product) === "Low Stock"
  ).length;

  const totalValue = products.reduce(
    (sum, product) =>
      sum + product.price * product.quantity,
    0
  );

  $("inventoryValue").textContent = money(totalValue);
}

// Create category filter options
function renderCategoryFilter() {
  const filter = $("categoryFilter");
  const current = filter.value;

  const categories = [
    ...new Set(products.map(product => product.category))
  ].sort();

  filter.innerHTML =
    '<option value="">All Categories</option>';

  categories.forEach(category => {
    const option = document.createElement("option");

    option.value = category;
    option.textContent = category;

    filter.appendChild(option);
  });

  filter.value = categories.includes(current)
    ? current
    : "";
}

// Create table cell
function createCell(text, className = "") {
  const td = document.createElement("td");

  td.textContent = text;

  if (className) {
    td.className = className;
  }

  return td;
}

// Display products in table
function renderProducts() {
  const search = $("searchInput")
    .value.trim().toLowerCase();

  const category = $("categoryFilter").value;
  const status = $("statusFilter").value;

  const filtered = products.filter(product => {
    const matchesSearch =
      product.name.toLowerCase().includes(search) ||
      product.sku.toLowerCase().includes(search);

    return (
      matchesSearch &&
      (!category || product.category === category) &&
      (!status || getStatus(product) === status)
    );
  });

  tableBody.replaceChildren();

  if (filtered.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 7;
    cell.className = "empty-state";

    cell.textContent = products.length
      ? "No products match your search."
      : "No products yet. Click Add Product to get started.";

    row.appendChild(cell);
    tableBody.appendChild(row);
  } else {
    filtered.forEach(product => {
      const row = document.createElement("tr");

      // Product name
      const productCell = document.createElement("td");
      const productWrap = document.createElement("div");
      const thumb = document.createElement("span");
      const name = document.createElement("span");

      productWrap.className = "product-cell";
      thumb.className = "product-thumb";

      thumb.textContent = "▤";
      name.textContent = product.name;

      productWrap.append(thumb, name);
      productCell.appendChild(productWrap);
      row.appendChild(productCell);

      // Product information
      row.appendChild(createCell(product.sku, "sku"));
      row.appendChild(createCell(product.category));
      row.appendChild(createCell(money(product.price)));
      row.appendChild(
        createCell(product.quantity.toLocaleString())
      );

      // Stock status
      const statusCell = document.createElement("td");
      const statusBadge = document.createElement("span");

      const productStatus = getStatus(product);

      statusBadge.className =
        "status " +
        productStatus.toLowerCase().replaceAll(" ", "-");

      statusBadge.textContent = productStatus;

      statusCell.appendChild(statusBadge);
      row.appendChild(statusCell);

      // Edit and delete buttons
      const actionCell = document.createElement("td");
      const actions = document.createElement("div");

      actions.className = "actions";

      const editBtn = document.createElement("button");
      editBtn.className = "action-btn";
      editBtn.textContent = "Edit";

      editBtn.addEventListener("click", () => {
        openEditModal(product.id);
      });

      const deleteBtn = document.createElement("button");
      deleteBtn.className = "action-btn delete";
      deleteBtn.textContent = "Delete";

      deleteBtn.addEventListener("click", () => {
        deleteProduct(product.id);
      });

      actions.append(editBtn, deleteBtn);
      actionCell.appendChild(actions);
      row.appendChild(actionCell);

      tableBody.appendChild(row);
    });
  }

  $("tableFooter").textContent =
    `Showing ${filtered.length} of ${products.length} products`;
}

// Refresh all website information
function renderAll() {
  renderStats();
  renderCategoryFilter();
  renderProducts();
}

// Open add product modal
function openAddModal() {
  form.reset();

  $("productId").value = "";
  $("productThreshold").value = 5;

  $("modalTitle").textContent = "Add New Product";
  $("saveProductBtn").textContent = "Save Product";

  modal.classList.add("show");

  $("productName").focus();
}

// Open edit product modal
function openEditModal(id) {
  const product = products.find(p => p.id === id);

  if (!product) return;

  $("productId").value = product.id;
  $("productName").value = product.name;
  $("productSku").value = product.sku;
  $("productCategory").value = product.category;
  $("productPrice").value = product.price;
  $("productQuantity").value = product.quantity;
  $("productThreshold").value = product.threshold;

  $("modalTitle").textContent = "Edit Product";
  $("saveProductBtn").textContent = "Update Product";

  modal.classList.add("show");
}

// Close modal
function closeModal() {
  modal.classList.remove("show");
  form.reset();
}

// Add or update product
form.addEventListener("submit", event => {
  event.preventDefault();

  const id = $("productId").value;
  const name = $("productName").value.trim();
  const sku = $("productSku").value.trim().toUpperCase();
  const category = $("productCategory").value;

  const price = Number($("productPrice").value);
  const quantity = Number($("productQuantity").value);
  const threshold = Number($("productThreshold").value);

  // Validate inputs
  if (
    !name ||
    !sku ||
    !category ||
    price < 0 ||
    quantity < 0 ||
    threshold < 0 ||
    !Number.isFinite(price) ||
    !Number.isInteger(quantity) ||
    !Number.isInteger(threshold)
  ) {
    showToast("Please enter valid product details.");
    return;
  }

  // Check duplicate SKU
  const duplicateSku = products.some(
    product =>
      product.sku.toLowerCase() === sku.toLowerCase() &&
      product.id !== id
  );

  if (duplicateSku) {
    showToast("That SKU already exists.");
    $("productSku").focus();
    return;
  }

  const product = {
    id: id || crypto.randomUUID(),
    name,
    sku,
    category,
    price,
    quantity,
    threshold
  };

  if (id) {
    products = products.map(p =>
      p.id === id ? product : p
    );

    showToast("Product updated successfully.");
  } else {
    products.push(product);

    showToast("Product added successfully.");
  }

  saveToStorage();
  closeModal();
  renderAll();
});

// Delete product
function deleteProduct(id) {
  const product = products.find(p => p.id === id);

  if (!product) return;

  const confirmed = confirm(
    `Delete "${product.name}" from inventory?`
  );

  if (!confirmed) return;

  products = products.filter(p => p.id !== id);

  saveToStorage();
  renderAll();

  showToast("Product deleted.");
}

// Event listeners
$("addProductBtn").addEventListener(
  "click",
  openAddModal
);

$("closeModalBtn").addEventListener(
  "click",
  closeModal
);

$("cancelBtn").addEventListener(
  "click",
  closeModal
);

modal.addEventListener("click", event => {
  if (event.target === modal) {
    closeModal();
  }
});

document.addEventListener("keydown", event => {
  if (
    event.key === "Escape" &&
    modal.classList.contains("show")
  ) {
    closeModal();
  }
});

// Search and filters
$("searchInput").addEventListener(
  "input",
  renderProducts
);

$("categoryFilter").addEventListener(
  "change",
  renderProducts
);

$("statusFilter").addEventListener(
  "change",
  renderProducts
);

// Initial display
renderAll();
