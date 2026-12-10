"use strict";

// =====================================
// API CONFIGURATION
// =====================================

const API_URL = "/api/orders";
const PRODUCTS_API_URL = "/api/products";

// Store loaded data
let allOrders = [];
let allProducts = [];

// =====================================
// GENERAL HELPERS
// =====================================

// Safely display dynamic text inside HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

// Format money safely
function formatMoney(amount) {
    const number = Number(amount);

    return (
        (Number.isFinite(number) ? number : 0).toLocaleString() +
        " AFN"
    );
}

// Safely convert values to numbers
function safeNumber(value) {
    const number = Number(value);

    return Number.isFinite(number) ? number : 0;
}

// Calculate order total
function calculateOrderTotal(order) {
    const subtotal = (order.items || []).reduce(
        (sum, item) => {
            return sum +
                safeNumber(item.price) *
                safeNumber(item.quantity);
        },
        0
    );

    return subtotal + safeNumber(order.deliveryFee);
}

// Normalize category names
function normalizeCategory(category) {
    return String(category || "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

// Format complete delivery address
function getOrderAddress(order) {
    return [
        order.address,
        order.village,
        order.district,
        order.province
    ]
        .filter(Boolean)
        .map(value => String(value).trim())
        .filter(Boolean)
        .join(", ");
}

// Safely read JSON responses
async function readResponse(response) {
    const text = await response.text();

    let result = {};

    if (text) {
        try {
            result = JSON.parse(text);
        } catch {
            result = { message: text };
        }
    }

    if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
            window.location.href = "/login.html";

            throw new Error("Your admin session has expired.");
        }

        throw new Error(
            result.message || result.error || "Request failed."
        );
    }

    return result;
}

// Download CSV data
function downloadCSV(filename, rows) {
    const csvContent = rows.map(row =>
        row.map(value => {

            let safeValue = String(value ?? "");

            // Reduce spreadsheet formula injection risk
            if (/^[=+\-@\t\r]/.test(safeValue)) {
                safeValue = "'" + safeValue;
            }

            return '"' + safeValue.replace(/"/g, '""') + '"';

        }).join(",")
    ).join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// =====================================
// LOAD ORDERS
// =====================================

async function loadOrders() {

    try {
        const response = await fetch(API_URL, {
            credentials: "same-origin"
        });

        const orders = await readResponse(response);

        allOrders = Array.isArray(orders) ? orders : [];

        displayOrders(allOrders);

        displayCustomers(allOrders);

        updateStatistics(allOrders);

        displayRecentOrders(allOrders);

        displayMonthlySalesChart(allOrders);

        displayTopProductsChart(allOrders);

        displayPaymentMethodsChart(allOrders);

    } catch (error) {
        console.error("Error loading orders:", error);
    }
}

// =====================================
// LOAD PRODUCTS
// =====================================

async function loadProducts() {

    try {
        const response = await fetch(PRODUCTS_API_URL, {
            credentials: "same-origin"
        });

        const products = await readResponse(response);

        allProducts = Array.isArray(products) ? products : [];

        updateInventoryStatistics(allProducts);

        // Preserve the current search, category and sorting filters
        filterAdminProducts();

    } catch (error) {
        console.error("Error loading products:", error);
    }
}

// =====================================
// INVENTORY STATISTICS
// =====================================

function updateInventoryStatistics(products) {

    const lowStockCount = products.filter(product =>
        safeNumber(product.stock) > 0 &&
        safeNumber(product.stock) <= 10
    ).length;

    const totalStock = products.reduce(
        (sum, product) =>
            sum + safeNumber(product.stock),
        0
    );

    const outOfStock = products.filter(product =>
        safeNumber(product.stock) <= 0
    ).length;

    const inventoryValue = products.reduce(
        (sum, product) =>
            sum +
            safeNumber(product.price) *
            safeNumber(product.stock),
        0
    );

    const lowStockElement = document.getElementById(
        "lowStockProducts"
    );

    const totalStockElement = document.getElementById(
        "totalStockItems"
    );

    const outOfStockElement = document.getElementById(
        "outOfStockProducts"
    );

    const inventoryValueElement = document.getElementById(
        "inventoryValue"
    );

    const totalProductsElement = document.getElementById(
        "totalProducts"
    );

    if (lowStockElement) {
        lowStockElement.textContent = lowStockCount;
    }

    if (totalStockElement) {
        totalStockElement.textContent =
            totalStock.toLocaleString();
    }

    if (outOfStockElement) {
        outOfStockElement.textContent = outOfStock;
    }

    if (inventoryValueElement) {
        inventoryValueElement.textContent =
            formatMoney(inventoryValue);
    }

    if (totalProductsElement) {
        totalProductsElement.textContent = products.length;
    }
}

// =====================================
// DISPLAY PRODUCTS
// =====================================

function displayProducts(products) {

    const tableBody = document.getElementById(
        "productsTableBody"
    );

    if (!tableBody) return;

    tableBody.innerHTML = "";

    if (products.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="6">No products found.</td>
            </tr>
        `;

        return;
    }

    products.forEach(product => {

        const stock = safeNumber(product.stock);

        let stockStatus;

        if (stock <= 0) {

            stockStatus = `
                <span class="stock-out">Out of Stock</span>
            `;

        } else if (stock <= 10) {

            stockStatus = `
                <span class="stock-low">Low Stock</span>
            `;

        } else {

            stockStatus = `
                <span class="stock-good">In Stock</span>
            `;
        }

        const availability = product.isAvailable
            ? "Available"
            : "Unavailable";

        const toggleText = product.isAvailable
            ? "Mark Out of Stock"
            : "Mark Available";

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHTML(product.name)}</td>

            <td>${escapeHTML(product.category)}</td>

            <td>${formatMoney(product.price)}</td>

            <td>
                ${stockStatus}
                <br>
                (${stock} items)
            </td>

            <td>${availability}</td>

            <td>
                <button type="button"
                    data-action="edit-product"
                    data-id="${escapeHTML(product._id)}">
                    Edit
                </button>

                <button type="button"
                    data-action="delete-product"
                    data-id="${escapeHTML(product._id)}">
                    Delete
                </button>

                <button type="button"
                    data-action="restock-product"
                    data-id="${escapeHTML(product._id)}">
                    Restock
                </button>

                <button type="button"
                    data-action="toggle-product"
                    data-id="${escapeHTML(product._id)}"
                    data-status="${Boolean(product.isAvailable)}">
                    ${toggleText}
                </button>
            </td>
        `;

        tableBody.appendChild(row);
    });
}

// =====================================
// PRODUCT SEARCH, FILTER AND SORT
// =====================================

function filterAdminProducts() {

    const searchElement = document.getElementById(
        "productSearch"
    );

    const categoryElement = document.getElementById(
        "adminCategoryFilter"
    );

    const sortElement = document.getElementById(
        "adminSort"
    );

    const searchText = searchElement
        ? searchElement.value.toLowerCase().trim()
        : "";

    const selectedCategory = categoryElement
        ? categoryElement.value
        : "all";

    const selectedSort = sortElement
        ? sortElement.value
        : "";

    const filteredProducts = allProducts.filter(product => {

        const matchesName = String(product.name || "")
            .toLowerCase()
            .includes(searchText);

        const matchesCategory =
            selectedCategory === "all" ||
            normalizeCategory(product.category) ===
            normalizeCategory(selectedCategory);

        return matchesName && matchesCategory;
    });

    switch (selectedSort) {

        case "name-asc":

            filteredProducts.sort((a, b) =>
                String(a.name || "").localeCompare(
                    String(b.name || "")
                )
            );

            break;

        case "name-desc":

            filteredProducts.sort((a, b) =>
                String(b.name || "").localeCompare(
                    String(a.name || "")
                )
            );

            break;

        case "price-asc":

            filteredProducts.sort((a, b) =>
                safeNumber(a.price) - safeNumber(b.price)
            );

            break;

        case "price-desc":

            filteredProducts.sort((a, b) =>
                safeNumber(b.price) - safeNumber(a.price)
            );

            break;

        case "stock-asc":

            filteredProducts.sort((a, b) =>
                safeNumber(a.stock) - safeNumber(b.stock)
            );

            break;

        case "stock-desc":

            filteredProducts.sort((a, b) =>
                safeNumber(b.stock) - safeNumber(a.stock)
            );

            break;
    }

    displayProducts(filteredProducts);
}

// =====================================
// ADD NEW PRODUCT
// =====================================

const productForm = document.getElementById("productForm");

if (productForm) {

    productForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const productData = {

            name: document.getElementById("productName")
                .value.trim(),

            category: document.getElementById("productCategory")
                .value,

            price: Number(
                document.getElementById("productPrice").value
            ),

            image: document.getElementById("productImage")
                .value.trim(),

            description: document.getElementById("productDescription")
                .value.trim(),

            stock: Number(
                document.getElementById("productStock").value
            )
        };

        if (
            !productData.name ||
            !productData.category ||
            !Number.isFinite(productData.price) ||
            productData.price < 0 ||
            !Number.isInteger(productData.stock) ||
            productData.stock < 0
        ) {

            alert("Please enter valid product information.");

            return;
        }

        try {

            const response = await fetch(PRODUCTS_API_URL, {

                method: "POST",

                credentials: "same-origin",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(productData)
            });

            await readResponse(response);

            alert("Product added successfully!");

            productForm.reset();

            await loadProducts();

        } catch (error) {

            console.error("Product error:", error);

            alert("Could not add product: " + error.message);
        }
    });
}

// =====================================
// EDIT PRODUCT
// =====================================

async function editProduct(productId) {

    const product = allProducts.find(item =>
        item._id === productId
    );

    if (!product) {

        alert("Product not found. Please refresh the page.");

        return;
    }

    const name = prompt(
        "Enter product name:",
        product.name
    );

    if (name === null) return;

    const category = prompt(
        "Enter category:",
        product.category
    );

    if (category === null) return;

    const price = prompt(
        "Enter price:",
        product.price
    );

    if (price === null) return;

    const stock = prompt(
        "Enter stock:",
        product.stock
    );

    if (stock === null) return;

    if (
        !name.trim() ||
        !category.trim() ||
        price.trim() === "" ||
        stock.trim() === "" ||
        !Number.isFinite(Number(price)) ||
        !Number.isInteger(Number(stock)) ||
        Number(price) < 0 ||
        Number(stock) < 0
    ) {

        alert("Please enter valid product information.");

        return;
    }

    try {

        const response = await fetch(
            `${PRODUCTS_API_URL}/${encodeURIComponent(productId)}`,
            {

                method: "PATCH",

                credentials: "same-origin",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    name: name.trim(),

                    category: category.trim(),

                    price: Number(price),

                    stock: Number(stock)
                })
            }
        );

        await readResponse(response);

        alert("Product updated successfully!");

        await loadProducts();

    } catch (error) {

        console.error("Edit product error:", error);

        alert("Could not update product: " + error.message);
    }
}

// =====================================
// DELETE PRODUCT
// =====================================

async function deleteProduct(productId) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this product?"
    );

    if (!confirmDelete) return;

    try {

        const response = await fetch(
            `${PRODUCTS_API_URL}/${encodeURIComponent(productId)}`,
            {

                method: "DELETE",

                credentials: "same-origin"
            }
        );

        await readResponse(response);

        alert("Product deleted successfully!");

        await loadProducts();

    } catch (error) {

        console.error("Delete product error:", error);

        alert("Could not delete product: " + error.message);
    }
}

// =====================================
// TOGGLE PRODUCT AVAILABILITY
// =====================================

async function toggleProductAvailability(
    productId,
    currentStatus
) {

    try {

        const response = await fetch(
            `${PRODUCTS_API_URL}/${encodeURIComponent(productId)}`,
            {

                method: "PATCH",

                credentials: "same-origin",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    isAvailable: !currentStatus
                })
            }
        );

        await readResponse(response);

        await loadProducts();

    } catch (error) {

        console.error("Availability update error:", error);

        alert("Could not update availability: " + error.message);
    }
}

// =====================================
// RESTOCK PRODUCT
// =====================================

async function restockProduct(productId) {

    const product = allProducts.find(item =>
        item._id === productId
    );

    if (!product) {

        alert("Product not found.");

        return;
    }

    const quantity = prompt(
        `Current stock: ${product.stock}\nHow many items do you want to add?`
    );

    if (quantity === null) return;

    const amount = Number(quantity);

    if (
        quantity.trim() === "" ||
        !Number.isInteger(amount) ||
        amount <= 0
    ) {

        alert("Please enter a valid positive quantity.");

        return;
    }

    const newStock = safeNumber(product.stock) + amount;

    if (!Number.isSafeInteger(newStock)) {

        alert("The stock quantity is too large.");

        return;
    }

    try {

        const response = await fetch(
            `${PRODUCTS_API_URL}/${encodeURIComponent(productId)}`,
            {

                method: "PATCH",

                credentials: "same-origin",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    stock: newStock
                })
            }
        );

        await readResponse(response);

        alert("Product restocked successfully!");

        await loadProducts();

    } catch (error) {

        console.error("Restock error:", error);

        alert("Could not restock product: " + error.message);
    }
}

// =====================================
// PRODUCT TABLE BUTTON EVENTS
// =====================================

const productsTableBody = document.getElementById(
    "productsTableBody"
);

if (productsTableBody) {

    productsTableBody.addEventListener("click", function(event) {

        const button = event.target.closest(
            "button[data-action]"
        );

        if (!button) return;

        const productId = button.dataset.id;

        const action = button.dataset.action;

        if (action === "edit-product") {
            editProduct(productId);
        }

        if (action === "delete-product") {
            deleteProduct(productId);
        }

        if (action === "restock-product") {
            restockProduct(productId);
        }

        if (action === "toggle-product") {

            toggleProductAvailability(
                productId,
                button.dataset.status === "true"
            );
        }
    });
}

// =====================================
// DISPLAY ORDERS
// =====================================

function displayOrders(orders) {

    const tableBody = document.getElementById(
        "ordersTableBody"
    );

    if (!tableBody) return;

    tableBody.innerHTML = "";

    const searchElement = document.getElementById(
        "orderSearch"
    );

    const statusElement = document.getElementById(
        "orderStatusFilter"
    );

    const sortElement = document.getElementById(
        "orderSort"
    );

    const searchText = searchElement
        ? searchElement.value.toLowerCase().trim()
        : "";

    const selectedStatus = statusElement
        ? statusElement.value
        : "all";

    const selectedSort = sortElement
        ? sortElement.value
        : "newest";

    const filteredOrders = orders.filter(order => {

        const orderId = String(order._id || "").toLowerCase();

        const customerName = String(
            order.customerName || ""
        ).toLowerCase();

        const customerPhone = String(
            order.customerPhone || ""
        ).toLowerCase();

        const matchesSearch =
            orderId.includes(searchText) ||
            customerName.includes(searchText) ||
            customerPhone.includes(searchText);

        const matchesStatus =
            selectedStatus === "all" ||
            order.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    filteredOrders.sort((a, b) => {

        const dateA = new Date(a.createdAt).getTime() || 0;

        const dateB = new Date(b.createdAt).getTime() || 0;

        return selectedSort === "newest"
            ? dateB - dateA
            : dateA - dateB;
    });

    if (filteredOrders.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="8">No orders found.</td>
            </tr>
        `;

        return;
    }

    filteredOrders.forEach(order => {

        const productsList = (order.items || []).map(item => `
            <div>
                ${escapeHTML(item.name)}
                × ${safeNumber(item.quantity)}
                (${formatMoney(item.price)})
            </div>
        `).join("");

        const orderId = escapeHTML(order._id);

        const statusOptions = [
            "Pending",
            "Confirmed",
            "Preparing",
            "Out for Delivery",
            "Delivered",
            "Cancelled"
        ];

        const optionsHTML = statusOptions.map(status => `

            <option
                value="${status}"
                ${order.status === status ? "selected" : ""}>
                ${status}
            </option>

        `).join("");

        const row = document.createElement("tr");

        row.innerHTML = `

            <td>
                ${escapeHTML(
                    new Date(order.createdAt).toLocaleDateString()
                )}
            </td>

            <td>${escapeHTML(order.customerName)}</td>

            <td>${escapeHTML(order.customerPhone)}</td>

            <td>${escapeHTML(getOrderAddress(order))}</td>

            <td>${productsList}</td>

            <td>${escapeHTML(order.paymentMethod)}</td>

            <td>${escapeHTML(order.status)}</td>

            <td>

                <select id="status-${orderId}">
                    ${optionsHTML}
                </select>

                <button type="button"
                    data-action="update-order"
                    data-id="${orderId}">
                    Update
                </button>

                <button type="button"
                    data-action="view-order"
                    data-id="${orderId}">
                    View Details
                </button>

            </td>
        `;

        tableBody.appendChild(row);
    });
}

// =====================================
// UPDATE ORDER STATUS
// =====================================

async function updateOrderStatus(orderId) {

    const statusSelect = document.getElementById(
        `status-${orderId}`
    );

    if (!statusSelect) {

        alert("Order status selector not found.");

        return;
    }

    const newStatus = statusSelect.value;

    try {

        const response = await fetch(
            `${API_URL}/${encodeURIComponent(orderId)}/status`,
            {

                method: "PATCH",

                credentials: "same-origin",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    status: newStatus
                })
            }
        );

        await readResponse(response);

        alert("Order status updated successfully!");

        await loadOrders();

    } catch (error) {

        console.error("Update error:", error);

        alert("Could not update order status: " + error.message);
    }
}

// =====================================
// ORDER TABLE BUTTON EVENTS
// =====================================

const ordersTableBody = document.getElementById(
    "ordersTableBody"
);

if (ordersTableBody) {

    ordersTableBody.addEventListener("click", function(event) {

        const button = event.target.closest(
            "button[data-action]"
        );

        if (!button) return;

        const orderId = button.dataset.id;

        if (button.dataset.action === "update-order") {
            updateOrderStatus(orderId);
        }

        if (button.dataset.action === "view-order") {
            viewOrderDetails(orderId);
        }
    });
}

// =====================================
// DASHBOARD STATISTICS
// =====================================

function updateStatistics(orders) {

    const totalOrders = orders.length;

    const pending = orders.filter(order =>
        order.status === "Pending"
    ).length;

    const completed = orders.filter(order =>
        order.status === "Delivered"
    ).length;

    const cancelled = orders.filter(order =>
        order.status === "Cancelled"
    ).length;

    const customers = new Set(
        orders.map(order => order.customerPhone).filter(Boolean)
    );

    const setText = (id, value) => {

        const element = document.getElementById(id);

        if (element) {
            element.textContent = value;
        }
    };

    setText("totalOrders", totalOrders);

    setText("pendingOrders", pending);

    setText("totalCustomers", customers.size);

    setText("completedOrders", completed);

    setText("cancelledOrders", cancelled);

    // Revenue excludes cancelled orders
    const validOrders = orders.filter(order =>
        order.status !== "Cancelled"
    );

    const revenue = validOrders.reduce(
        (sum, order) =>
            sum + calculateOrderTotal(order),
        0
    );

    const average = validOrders.length > 0
        ? revenue / validOrders.length
        : 0;

    setText("totalRevenue", formatMoney(revenue));

    setText(
        "averageOrderValue",
        formatMoney(Math.round(average))
    );

    // Today's report
    const now = new Date();

    const todayOrdersList = orders.filter(order => {

        const date = new Date(order.createdAt);

        return (
            !isNaN(date.getTime()) &&
            date.getDate() === now.getDate() &&
            date.getMonth() === now.getMonth() &&
            date.getFullYear() === now.getFullYear()
        );
    });

    const validTodayOrders = todayOrdersList.filter(order =>
        order.status !== "Cancelled"
    );

    const todayRevenue = validTodayOrders.reduce(
        (sum, order) =>
            sum + calculateOrderTotal(order),
        0
    );

    const todayAverage = validTodayOrders.length > 0
        ? todayRevenue / validTodayOrders.length
        : 0;

    setText("todaySales", formatMoney(todayRevenue));

    setText("todayOrders", todayOrdersList.length);

    setText(
        "todayAverage",
        formatMoney(Math.round(todayAverage))
    );

    // Monthly report
    const monthlyOrdersList = orders.filter(order => {

        const date = new Date(order.createdAt);

        return (
            !isNaN(date.getTime()) &&
            date.getMonth() === now.getMonth() &&
            date.getFullYear() === now.getFullYear()
        );
    });

    const validMonthlyOrders = monthlyOrdersList.filter(order =>
        order.status !== "Cancelled"
    );

    const monthlyRevenue = validMonthlyOrders.reduce(
        (sum, order) =>
            sum + calculateOrderTotal(order),
        0
    );

    const monthlyAverage = validMonthlyOrders.length > 0
        ? monthlyRevenue / validMonthlyOrders.length
        : 0;

    setText("monthlySales", formatMoney(monthlyRevenue));

    setText("monthlyOrders", monthlyOrdersList.length);

    setText(
        "monthlyAverage",
        formatMoney(Math.round(monthlyAverage))
    );
}

// =====================================
// DISPLAY RECENT ORDERS
// =====================================

function displayRecentOrders(orders) {

    const tableBody = document.getElementById(
        "recentOrders"
    );

    if (!tableBody) return;

    tableBody.innerHTML = "";

    const latestOrders = [...orders]
        .sort((a, b) =>
            (new Date(b.createdAt).getTime() || 0) -
            (new Date(a.createdAt).getTime() || 0)
        )
        .slice(0, 5);

    if (latestOrders.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="5">No recent orders.</td>
            </tr>
        `;

        return;
    }

    latestOrders.forEach(order => {

        const row = document.createElement("tr");

        const values = [
            String(order._id || ""),
            order.customerName || "",
            order.customerPhone || "",
            formatMoney(calculateOrderTotal(order)),
            order.status || ""
        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);
        });

        tableBody.appendChild(row);
    });
}

// =====================================
// GET CUSTOMER RECORDS
// =====================================

function getCustomerRecords(orders) {

    const customers = {};

    orders.forEach(order => {

        const phone = String(order.customerPhone || "").trim();

        if (!phone) return;

        if (!customers[phone]) {

            customers[phone] = {

                name: order.customerName || "",

                phone: phone,

                totalOrders: 0,

                totalSpending: 0
            };
        }

        customers[phone].totalOrders++;

        if (order.status !== "Cancelled") {

            customers[phone].totalSpending +=
                calculateOrderTotal(order);
        }
    });

    return Object.values(customers);
}

// =====================================
// DISPLAY CUSTOMERS
// =====================================

function displayCustomers(orders) {

    const tableBody = document.getElementById(
        "customersTableBody"
    );

    if (!tableBody) return;

    const searchElement = document.getElementById(
        "customerSearch"
    );

    const searchText = searchElement
        ? searchElement.value.toLowerCase().trim()
        : "";

    tableBody.innerHTML = "";

    const filteredCustomers = getCustomerRecords(orders).filter(
        customer => {

            return (
                customer.name.toLowerCase().includes(searchText) ||
                customer.phone.toLowerCase().includes(searchText)
            );
        }
    );

    if (filteredCustomers.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="5">No customers found.</td>
            </tr>
        `;

        return;
    }

    filteredCustomers.forEach(customer => {

        const row = document.createElement("tr");

        row.innerHTML = `

            <td>${escapeHTML(customer.name)}</td>

            <td>${escapeHTML(customer.phone)}</td>

            <td>${customer.totalOrders}</td>

            <td>${formatMoney(customer.totalSpending)}</td>

            <td>

                <button type="button"
                    data-action="view-customer"
                    data-phone="${escapeHTML(customer.phone)}">
                    View Details
                </button>

            </td>
        `;

        tableBody.appendChild(row);
    });
}

// =====================================
// CUSTOMER TABLE BUTTON EVENTS
// =====================================

const customersTableBody = document.getElementById(
    "customersTableBody"
);

if (customersTableBody) {

    customersTableBody.addEventListener("click", function(event) {

        const button = event.target.closest(
            'button[data-action="view-customer"]'
        );

        if (!button) return;

        viewCustomerDetails(button.dataset.phone);
    });
}

// =====================================
// VIEW CUSTOMER ORDER HISTORY
// =====================================

async function viewCustomerDetails(phone) {

    const customerOrders = allOrders.filter(order =>
        String(order.customerPhone || "").trim() === phone
    );

    if (customerOrders.length === 0) {

        alert("No orders found for this customer.");

        return;
    }

    let details = "CUSTOMER ORDER HISTORY\n\n";

    customerOrders.forEach((order, index) => {

        const items = (order.items || []).map(item =>
            `${item.name} x ${item.quantity}`
        ).join("\n");

        details +=
            `Order ${index + 1}\n` +
            `Order ID: ${order._id}\n` +
            `Status: ${order.status}\n` +
            `Products:\n${items}\n` +
            `Total: ${formatMoney(calculateOrderTotal(order))}\n\n`;
    });

    alert(details);
}

// =====================================
// EXPORT CUSTOMERS TO CSV
// =====================================

function exportCustomers() {

    // Export ALL customers, not just visible search results
    const customers = getCustomerRecords(allOrders);

    if (customers.length === 0) {

        alert("There are no customers to export.");

        return;
    }

    const rows = [

        [
            "Customer Name",
            "Phone Number",
            "Total Orders",
            "Total Spending (AFN)"
        ]
    ];

    customers.forEach(customer => {

        rows.push([

            customer.name,

            customer.phone,

            customer.totalOrders,

            customer.totalSpending
        ]);
    });

    downloadCSV(
        "Afghan-Supermarket-Customers.csv",
        rows
    );
}


// =====================================
// SHOW LOW STOCK PRODUCTS
// =====================================

function showLowStockProducts() {

    const lowStockProducts = allProducts.filter(product =>
        safeNumber(product.stock) <= 10
    );

    if (lowStockProducts.length === 0) {

        alert("Great! All products have sufficient stock.");

        return;
    }

    let message = "PRODUCTS NEEDING RESTOCK:\n\n";

    lowStockProducts.forEach(product => {

        message +=
            `${product.name} - ${product.stock} items\n`;
    });

    alert(message);
}

// =====================================
// CREATE OR UPDATE CHART
// =====================================

function createAdminChart(canvasId, configuration) {

    if (typeof Chart === "undefined") {

        console.error("Chart.js is not loaded.");

        return;
    }

    const canvas = document.getElementById(canvasId);

    if (!canvas) {

        console.error(`Chart canvas not found: ${canvasId}`);

        return;
    }

    const existingChart = Chart.getChart(canvas);

    if (existingChart) {
        existingChart.destroy();
    }

    new Chart(canvas, configuration);
}

// =====================================
// MONTHLY SALES CHART
// =====================================

function displayMonthlySalesChart(orders) {

    const now = new Date();

    const daysInMonth = new Date(
        now.getFullYear(),
        now.getMonth() + 1,
        0
    ).getDate();

    const dailySales = Array(daysInMonth).fill(0);

    orders.forEach(order => {

        if (order.status === "Cancelled") return;

        const date = new Date(order.createdAt);

        if (
            !isNaN(date.getTime()) &&
            date.getMonth() === now.getMonth() &&
            date.getFullYear() === now.getFullYear()
        ) {

            const day = date.getDate() - 1;

            dailySales[day] += calculateOrderTotal(order);
        }
    });

    const labels = dailySales.map((_, index) =>
        `Day ${index + 1}`
    );

    createAdminChart("monthlySalesChart", {

        type: "bar",

        data: {

            labels: labels,

            datasets: [{

                label: "Daily Sales (AFN)",

                data: dailySales,

                borderWidth: 1
            }]
        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            scales: {

                y: {

                    beginAtZero: true,

                    title: {

                        display: true,

                        text: "Sales (AFN)"
                    }
                },

                x: {

                    title: {

                        display: true,

                        text: "Days of the Month"
                    }
                }
            }
        }
    });
}

// =====================================
// TOP-SELLING PRODUCTS CHART
// =====================================

function displayTopProductsChart(orders) {

    const productSales = {};

    orders.forEach(order => {

        if (order.status === "Cancelled") return;

        (order.items || []).forEach(item => {

            const name = item.name || "Unknown Product";

            if (!productSales[name]) {
                productSales[name] = 0;
            }

            productSales[name] += safeNumber(item.quantity);
        });
    });

    const sortedProducts = Object.entries(productSales)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

    const labels = sortedProducts.map(item => item[0]);

    const quantities = sortedProducts.map(item => item[1]);

    createAdminChart("topProductsChart", {

        type: "bar",

        data: {

            labels: labels,

            datasets: [{

                label: "Quantity Sold",

                data: quantities,

                borderWidth: 1
            }]
        },

        options: {

            indexAxis: "y",

            responsive: true,

            maintainAspectRatio: false,

            scales: {

                x: {

                    beginAtZero: true,

                    title: {

                        display: true,

                        text: "Quantity Sold"
                    }
                }
            }
        }
    });
}

// =====================================
// PAYMENT METHODS CHART
// =====================================

function displayPaymentMethodsChart(orders) {

    const paymentData = {};

    orders.forEach(order => {

        if (order.status === "Cancelled") return;

        const method = order.paymentMethod || "Unknown";

        if (!paymentData[method]) {

            paymentData[method] = {

                orders: 0,

                revenue: 0
            };
        }

        paymentData[method].orders++;

        paymentData[method].revenue +=
            calculateOrderTotal(order);
    });

    const labels = Object.keys(paymentData);

    const orderCounts = labels.map(
        method => paymentData[method].orders
    );

    createAdminChart("paymentMethodsChart", {

        type: "bar",

        data: {

            labels: labels,

            datasets: [{

                label: "Number of Orders",

                data: orderCounts,

                borderWidth: 1
            }]
        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            scales: {

                y: {

                    beginAtZero: true,

                    ticks: {

                        precision: 0
                    }
                }
            },

            plugins: {

                tooltip: {

                    callbacks: {

                        afterLabel: function(context) {

                            const method = context.label;

                            return "Revenue: " +
                                formatMoney(
                                    paymentData[method].revenue
                                );
                        }
                    }
                }
            }
        }
    });
}

// =====================================
// SEARCH AND FILTER EVENTS
// =====================================

const productSearch = document.getElementById(
    "productSearch"
);

if (productSearch) {

    productSearch.addEventListener(
        "input",
        filterAdminProducts
    );
}

const adminCategoryFilter = document.getElementById(
    "adminCategoryFilter"
);

if (adminCategoryFilter) {

    adminCategoryFilter.addEventListener(
        "change",
        filterAdminProducts
    );
}

const adminSort = document.getElementById("adminSort");

if (adminSort) {

    adminSort.addEventListener(
        "change",
        filterAdminProducts
    );
}

const orderSearch = document.getElementById("orderSearch");

if (orderSearch) {

    orderSearch.addEventListener("input", () => {
        displayOrders(allOrders);
    });
}

const orderStatusFilter = document.getElementById(
    "orderStatusFilter"
);

if (orderStatusFilter) {

    orderStatusFilter.addEventListener("change", () => {
        displayOrders(allOrders);
    });
}

const orderSort = document.getElementById("orderSort");

if (orderSort) {

    orderSort.addEventListener("change", () => {
        displayOrders(allOrders);
    });
}

const customerSearch = document.getElementById(
    "customerSearch"
);

if (customerSearch) {

    customerSearch.addEventListener("input", () => {
        displayCustomers(allOrders);
    });
}

// =====================================
// EXPORT ORDERS TO CSV
// =====================================

async function exportOrders() {

    try {

        const response = await fetch(API_URL, {
            credentials: "same-origin"
        });

        const orders = await readResponse(response);

        if (!Array.isArray(orders) || orders.length === 0) {

            alert("No orders available to export.");

            return;
        }

        const headers = [

            "Order ID",

            "Date",

            "Customer Name",

            "Phone",

            "Address",

            "Products",

            "Payment Method",

            "Delivery Fee",

            "Status",

            "Total (AFN)"
        ];

        const rows = orders.map(order => {

            const products = (order.items || []).map(item =>
                `${item.name} x ${item.quantity}`
            ).join("; ");

            return [

                order._id,

                new Date(order.createdAt).toLocaleDateString(),

                order.customerName,

                order.customerPhone,

                getOrderAddress(order),

                products,

                order.paymentMethod,

                safeNumber(order.deliveryFee),

                order.status,

                calculateOrderTotal(order)
            ];
        });

        downloadCSV(
            "Afghan-Supermarket-Orders.csv",
            [headers, ...rows]
        );

        alert("Orders exported successfully!");

    } catch (error) {

        console.error("Export error:", error);

        alert("Could not export orders: " + error.message);
    }
}

// =====================================
// VIEW ORDER DETAILS
// =====================================

async function viewOrderDetails(orderId) {

    const order = allOrders.find(item =>
        item._id === orderId
    );

    if (!order) {

        alert("Order not found.");

        return;
    }

    let details = `

ORDER DETAILS

Order ID: ${order._id}
Customer: ${order.customerName}
Phone: ${order.customerPhone}
Address: ${getOrderAddress(order)}
Payment: ${order.paymentMethod}
Status: ${order.status}

PRODUCTS:
`;

    (order.items || []).forEach(item => {

        details +=
            `\n${item.name} × ${item.quantity} = ` +
            `${formatMoney(
                safeNumber(item.price) *
                safeNumber(item.quantity)
            )}`;
    });

    const subtotal = (order.items || []).reduce(
        (sum, item) =>
            sum +
            safeNumber(item.price) *
            safeNumber(item.quantity),
        0
    );

    const deliveryFee = safeNumber(order.deliveryFee);

    details += `

Subtotal: ${formatMoney(subtotal)}
Delivery Fee: ${formatMoney(deliveryFee)}
Total: ${formatMoney(subtotal + deliveryFee)}
`;

    alert(details);
}

// =====================================
// LOGOUT
// =====================================

const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {

    logoutBtn.addEventListener("click", async function(event) {

        event.preventDefault();

        try {

            const response = await fetch("/api/admin/logout", {

                method: "POST",

                credentials: "same-origin"
            });

            if (response.ok) {

                window.location.href = "/login.html";

            } else {

                alert("Logout failed. Please try again.");
            }

        } catch (error) {

            console.error("Logout error:", error);

            alert("Unable to connect to the server.");
        }
    });
}

// =====================================
// INITIALIZE ADMIN DASHBOARD
// =====================================

async function initializeDashboard() {

    await Promise.all([

        loadOrders(),

        loadProducts()
    ]);
}

initializeDashboard();

// =====================================
// ADMIN BUTTON EVENT LISTENERS
// =====================================

const showLowStockBtn = document.getElementById("showLowStockBtn");
const exportOrdersBtn = document.getElementById("exportOrdersBtn");
const exportCustomersBtn = document.getElementById("exportCustomersBtn");

if (showLowStockBtn) {
    showLowStockBtn.addEventListener("click", showLowStockProducts);
}

if (exportOrdersBtn) {
    exportOrdersBtn.addEventListener("click", exportOrders);
}

if (exportCustomersBtn) {
    exportCustomersBtn.addEventListener("click", exportCustomers);
}
