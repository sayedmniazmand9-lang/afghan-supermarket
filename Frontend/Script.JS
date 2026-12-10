"use strict";

// =====================================
// Afghan Supermarket - Main JavaScript
// =====================================

// =====================================
// Main Variables
// =====================================

const languageSelect = document.getElementById("language");
const productsGrid = document.getElementById("productsGrid");
const categoryFilter = document.getElementById("categoryFilter");
const cartItemsContainer = document.getElementById("cartItems");
const checkoutForm = document.getElementById("checkoutForm");

let products = [];
let cart = [];
let latestOrder = null;

// =====================================
// Language Translations
// =====================================

const translations = {
    en: {
        heading: "Welcome to Afghan Supermarket",
        categoryHeading: "Shop by Category",
        productHeading: "Our Products",
        productDescription: "Choose your favorite products",
        cartHeading: "Shopping Cart 🛒",
        emptyCart: "Your cart is empty.",
        totalLabel: "Total:",
        checkoutButton: "Proceed to Checkout",
        customerInfoHeading: "Customer Information",
        fullNameLabel: "Full Name",
        fullNamePlaceholder: "Enter your full name",
        phoneLabel: "Phone Number",
        phonePlaceholder: "Enter your phone number",
        provinceLabel: "Province",
        selectProvince: "Select Province",
        districtLabel: "District",
        districtPlaceholder: "Enter your district",
        villageLabel: "Village",
        villagePlaceholder: "Enter your village",
        addressLabel: "Detailed Address",
        addressPlaceholder: "Enter your complete address",
        deliveryLabel: "Delivery: FREE",
        paymentLabel: "Payment Method",
        choosePayment: "Choose Payment Method",
        cashOption: "Cash on Delivery",
        mobileMoneyOption: "Mobile Money",
        bankTransferOption: "Bank Transfer",
        placeOrder: "Place Order",
        successTitle: "🎉 Order Successful!",
        successMessage: "Your order has been placed successfully.",
        yourOrderId: "Your Order ID:",
        copyOrder: "Copy Order ID",
        continueShopping: "Continue Shopping",
        copySuccess: "Order ID copied successfully!",
        copyError: "Unable to copy Order ID.",
        categoryFilter: "Select Category:",
        allProducts: "All Products",
        vegetables: "Vegetables",
        fruits: "Fruits",
        dairy: "Dairy Products",
        essentials: "Food Essentials",
        drinks: "Drinks",
        snacks: "Snacks",
        meat: "Meat",
        household: "Household Products",
        bakery: "Bakery Products",
        personalCare: "Personal Care",
        babyProducts: "Baby Products",
        cleaning: "Cleaning Supplies",
        stationery: "Stationery & School Supplies",
        kitchen: "Kitchen Supplies",
        spices: "Spices & Seasonings",
        frozen: "Frozen Foods",
        description: "Your local supermarket, now online! Order your favorite products from home.",
        delivery: "FREE DELIVERY",
        button: "Shop Now",
        home: "Home",
        products: "Products",
        categories: "Categories",
        contact: "Contact",
        track: "Track Order",
        loading: "Loading products...",
        noProducts: "No products found.",
        loadError: "Could not load products. Please try again.",
        inStock: "In Stock:",
        outOfStock: "Out of Stock",
        addToCart: "Add to Cart",
        unavailable: "Unavailable",
        remove: "Remove",
        emptyCartAlert: "Your shopping cart is empty!",
        unavailableAlert: "This product is currently unavailable.",
        stockLimit: "You cannot order more than the available stock.",
        reachedStock: "You have reached the available stock limit.",
        orderFailed: "Order failed.",
        orderError: "Could not place order: ",
        orderSuccess: "Order ID copied successfully!"
    },

    ps: {
        heading: "افغان سوپرمارکېټ ته ښه راغلاست",
        categoryHeading: "د کټګورۍ له مخې پېرود",
        productHeading: "زموږ محصولات",
        productDescription: "خپل د خوښې محصولات وټاکئ",
        cartHeading: "د پېرودلو ټوکرۍ 🛒",
        emptyCart: "ستاسو د پېرودلو ټوکرۍ تشه ده.",
        totalLabel: "ټولټال:",
        checkoutButton: "د پېرودلو بشپړول",
        customerInfoHeading: "د پېرودونکي معلومات",
        fullNameLabel: "بشپړ نوم",
        fullNamePlaceholder: "خپل بشپړ نوم ولیکئ",
        phoneLabel: "د ټیلیفون شمېره",
        phonePlaceholder: "خپل د ټیلیفون شمېره ولیکئ",
        provinceLabel: "ولایت",
        selectProvince: "ولایت وټاکئ",
        districtLabel: "ولسوالي",
        districtPlaceholder: "خپله ولسوالي ولیکئ",
        villageLabel: "کلی",
        villagePlaceholder: "خپل کلی ولیکئ",
        addressLabel: "بشپړه پته",
        addressPlaceholder: "خپله بشپړه پته ولیکئ",
        deliveryLabel: "لېږدونه: وړیا",
        paymentLabel: "د پیسو ورکړې طریقه",
        choosePayment: "د پیسو ورکړې طریقه وټاکئ",
        cashOption: "د توکو د ترلاسه کولو پر مهال نغدې پیسې",
        mobileMoneyOption: "موبایل پیسې",
        bankTransferOption: "بانکي لېږد",
        placeOrder: "سفارش ثبت کړئ",
        successTitle: "🎉 ستاسو فرمایش بریالی شو!",
        successMessage: "ستاسو فرمایش په بریالیتوب ثبت شو.",
        yourOrderId: "ستاسو د فرمایش شمېره:",
        copyOrder: "د فرمایش شمېره کاپي کړئ",
        continueShopping: "پېرودلو ته دوام ورکړئ",
        copySuccess: "د فرمایش شمېره کاپي شوه!",
        copyError: "د فرمایش شمېره کاپي نه شوه.",
        categoryFilter: "کټګوري وټاکئ:",
        allProducts: "ټول محصولات",
        vegetables: "سبزيجات",
        fruits: "مېوې",
        dairy: "لبنیات",
        essentials: "خوراکي توکي",
        drinks: "څښاک",
        snacks: "سپک خوراکونه",
        meat: "غوښه",
        household: "د کور توکي",
        bakery: "د نانوایۍ محصولات",
        personalCare: "د شخصي پاملرنې توکي",
        babyProducts: "د ماشومانو محصولات",
        cleaning: "د پاکوالي توکي",
        stationery: "د قرطاسیې او ښوونځي توکي",
        kitchen: "د پخلنځي توکي",
        spices: "مصالحې او مسالې",
        frozen: "کنګل شوي خوراکي توکي",
        description: "ستاسو سیمه ییز سوپرمارکېټ اوس آنلاین دی! خپل د خوښې محصولات له کوره وغواړئ.",
        delivery: "وړیا لېږد",
        button: "همدا اوس پېرود وکړئ",
        home: "کور",
        products: "محصولات",
        categories: "کټګورۍ",
        contact: "اړیکه",
        track: "د فرمایش تعقیب",
        loading: "محصولات لوډ کېږي...",
        noProducts: "هیڅ محصول ونه موندل شو.",
        loadError: "محصولات نه لوډ کېږي. بیا هڅه وکړئ.",
        inStock: "موجود:",
        outOfStock: "موجود نه دی",
        addToCart: "ټوکرۍ ته اضافه کړئ",
        unavailable: "موجود نه دی",
        remove: "لرې کول",
        emptyCartAlert: "ستاسو د پېرودلو ټوکرۍ تشه ده!",
        unavailableAlert: "دا محصول اوس مهال موجود نه دی.",
        stockLimit: "تاسو له موجودې زېرمې څخه زیات فرمایش نه شئ ورکولی.",
        reachedStock: "تاسو د موجودې زېرمې حد ته رسېدلي یاست.",
        orderFailed: "فرمایش ناکام شو.",
        orderError: "فرمایش ثبت نه شو: ",
        orderSuccess: "د فرمایش شمېره کاپي شوه!"
    },

    fa: {
        heading: "به افغان سوپرمارکیت خوش آمدید",
        categoryHeading: "خرید بر اساس دسته‌بندی",
        productHeading: "محصولات ما",
        productDescription: "محصولات مورد علاقه خود را انتخاب کنید",
        cartHeading: "سبد خرید 🛒",
        emptyCart: "سبد خرید شما خالی است.",
        totalLabel: "مجموع:",
        checkoutButton: "تکمیل خرید",
        customerInfoHeading: "معلومات مشتری",
        fullNameLabel: "نام کامل",
        fullNamePlaceholder: "نام کامل خود را وارد کنید",
        phoneLabel: "شماره تلفن",
        phonePlaceholder: "شماره تلفن خود را وارد کنید",
        provinceLabel: "ولایت",
        selectProvince: "ولایت را انتخاب کنید",
        districtLabel: "ولسوالی",
        districtPlaceholder: "ولسوالی خود را وارد کنید",
        villageLabel: "قریه",
        villagePlaceholder: "قریه خود را وارد کنید",
        addressLabel: "آدرس مکمل",
        addressPlaceholder: "آدرس مکمل خود را وارد کنید",
        deliveryLabel: "انتقال: رایگان",
        paymentLabel: "روش پرداخت",
        choosePayment: "روش پرداخت را انتخاب کنید",
        cashOption: "پرداخت نقدی هنگام تحویل",
        mobileMoneyOption: "پول موبایلی",
        bankTransferOption: "انتقال بانکی",
        placeOrder: "ثبت سفارش",
        successTitle: "🎉 سفارش شما موفقانه ثبت شد!",
        successMessage: "سفارش شما با موفقیت ثبت گردید.",
        yourOrderId: "شماره سفارش شما:",
        copyOrder: "کاپی کردن شماره سفارش",
        continueShopping: "ادامه خرید",
        copySuccess: "شماره سفارش کاپی شد!",
        copyError: "کاپی کردن شماره سفارش انجام نشد.",
        categoryFilter: "دسته‌بندی را انتخاب کنید:",
        allProducts: "همه محصولات",
        vegetables: "سبزیجات",
        fruits: "میوه‌جات",
        dairy: "محصولات لبنی",
        essentials: "مواد غذایی ضروری",
        drinks: "نوشیدنی‌ها",
        snacks: "تنقلات",
        meat: "گوشت",
        household: "لوازم خانه",
        bakery: "محصولات نانوایی",
        personalCare: "مراقبت شخصی",
        babyProducts: "محصولات کودک",
        cleaning: "مواد پاک‌کننده",
        stationery: "لوازم‌التحریر و وسایل مکتب",
        kitchen: "لوازم آشپزخانه",
        spices: "ادویه و چاشنی‌ها",
        frozen: "مواد غذایی منجمد",
        description: "سوپرمارکیت محلی شما اکنون آنلاین است! محصولات مورد علاقه خود را از خانه سفارش دهید.",
        delivery: "ارسال رایگان",
        button: "اکنون خرید کنید",
        home: "خانه",
        products: "محصولات",
        categories: "دسته‌بندی‌ها",
        contact: "تماس با ما",
        track: "پیگیری سفارش",
        loading: "محصولات در حال بارگذاری...",
        noProducts: "هیچ محصولی یافت نشد.",
        loadError: "بارگذاری محصولات انجام نشد. دوباره تلاش کنید.",
        inStock: "موجود:",
        outOfStock: "ناموجود",
        addToCart: "افزودن به سبد خرید",
        unavailable: "ناموجود",
        remove: "حذف",
        emptyCartAlert: "سبد خرید شما خالی است!",
        unavailableAlert: "این محصول در حال حاضر موجود نیست.",
        stockLimit: "نمی‌توانید بیشتر از موجودی سفارش دهید.",
        reachedStock: "به محدودیت موجودی رسیده‌اید.",
        orderFailed: "سفارش ناموفق بود.",
        orderError: "ثبت سفارش انجام نشد: ",
        orderSuccess: "شماره سفارش کاپی شد!"
    }
};

// =====================================
// Helper Functions
// =====================================

function getCurrentLanguage() {
    if (
        languageSelect &&
        translations[languageSelect.value]
    ) {
        return languageSelect.value;
    }

    return "en";
}

function getContent() {
    return translations[getCurrentLanguage()];
}

function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

function setPlaceholder(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.placeholder = value;
    }
}

function createElement(tag, className = "", text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

function formatMoney(value) {
    const number = Number(value);

    return Number.isFinite(number)
        ? number.toLocaleString()
        : "0";
}

// =====================================
// Category Normalization
// =====================================

function normalizeCategory(category) {
    const value = String(category || "")
        .trim()
        .toLowerCase()
        .replace(/[_\s]+/g, "-");

    const categoryAliases = {
        "food-essentials": "essentials",
        "food-essential": "essentials",
        "essential": "essentials",
        "personal-care": "personal-care",
        "personalcare": "personal-care",
        "baby-products": "baby-products",
        "baby-product": "baby-products",
        "household-products": "household",
        "household-product": "household",
        "cleaning-supplies": "cleaning",
        "stationery-school-supplies": "stationery",
        "kitchen-supplies": "kitchen",
        "spices-seasonings": "spices",
        "frozen-foods": "frozen",
        "dairy-products": "dairy",
        "bakery-products": "bakery"
    };

    return categoryAliases[value] || value;
}

// =====================================
// Change Website Language
// =====================================

function changeLanguage() {
    const selectedLanguage = getCurrentLanguage();
    const content = getContent();

    try {
        localStorage.setItem("selectedLanguage", selectedLanguage);
    } catch (error) {
        console.warn("Could not save language preference:", error);
    }

    document.documentElement.lang = selectedLanguage;
    document.documentElement.dir =
        selectedLanguage === "en" ? "ltr" : "rtl";

    const textElements = {
        heading: content.heading,
        description: content.description,
        delivery: content.delivery,
        shopBtn: content.button,
        homeLink: content.home,
        productsLink: content.products,
        categoriesLink: content.categories,
        contactLink: content.contact,
        trackLink: content.track,
        categoryHeading: content.categoryHeading,
        productHeading: content.productHeading,
        productDescription: content.productDescription,
        cartHeading: content.cartHeading,
        emptyCartMessage: content.emptyCart,
        totalLabel: content.totalLabel,
        checkoutBtn: content.checkoutButton,
        customerInfoHeading: content.customerInfoHeading,
        fullNameLabel: content.fullNameLabel,
        phoneLabel: content.phoneLabel,
        provinceLabel: content.provinceLabel,
        districtLabel: content.districtLabel,
        villageLabel: content.villageLabel,
        addressLabel: content.addressLabel,
        deliveryLabel: content.deliveryLabel,
        paymentLabel: content.paymentLabel,
        placeOrderBtn: content.placeOrder,
        categoryFilterLabel: content.categoryFilter,
        successTitle: content.successTitle,
        successMessage: content.successMessage,
        yourOrderIdLabel: content.yourOrderId,
        copyOrderLabel: content.copyOrder,
        continueShoppingLabel: content.continueShopping
    };

    Object.entries(textElements).forEach(([id, value]) => {
        setText(id, value);
    });

    const placeholders = {
        customerName: content.fullNamePlaceholder,
        customerPhone: content.phonePlaceholder,
        district: content.districtPlaceholder,
        village: content.villagePlaceholder,
        address: content.addressPlaceholder
    };

    Object.entries(placeholders).forEach(([id, value]) => {
        setPlaceholder(id, value);
    });

    const categoryOptions = {
        allProductsOption: content.allProducts,
        vegetablesOption: content.vegetables,
        fruitsOption: content.fruits,
        dairyOption: content.dairy,
        essentialsOption: content.essentials,
        drinksOption: content.drinks,
        snacksOption: content.snacks,
        meatOption: content.meat,
        householdOption: content.household,
        bakeryOption: content.bakery,
        personalCareOption: content.personalCare,
        babyProductsOption: content.babyProducts,
        cleaningOption: content.cleaning,
        stationeryOption: content.stationery,
        kitchenOption: content.kitchen,
        spicesOption: content.spices,
        frozenOption: content.frozen
    };

    Object.entries(categoryOptions).forEach(([id, value]) => {
        setText(id, value);
    });

    displayProducts();
    displayCart();
}

// =====================================
// Products from MongoDB
// =====================================

async function loadProducts() {
    if (!productsGrid) {
        console.error("Products container #productsGrid was not found.");
        return;
    }

    productsGrid.textContent = getContent().loading;

    try {
        const response = await fetch("/api/products");

        if (!response.ok) {
            throw new Error(`Products request failed: ${response.status}`);
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("The products API did not return an array.");
        }

        products = data;

        // Remove cart items that are no longer available.
        cart = cart.filter(cartItem => {
            const currentProduct = products.find(
                product => product._id === cartItem._id
            );

            return (
                currentProduct &&
                currentProduct.isAvailable &&
                Number(currentProduct.stock) > 0
            );
        });

        // Update cart item details using the latest product data.
        cart = cart.map(cartItem => {
            const currentProduct = products.find(
                product => product._id === cartItem._id
            );

            return {
                ...currentProduct,
                quantity: Math.min(
                    cartItem.quantity,
                    Number(currentProduct.stock)
                )
            };
        });

        displayProducts();
        displayCart();

        console.log(`Loaded ${products.length} products.`);

    } catch (error) {
        console.error("Error loading products:", error);

        productsGrid.textContent = getContent().loadError;
    }
}

// =====================================
// Display Products
// =====================================

function displayProducts(category = null) {
    if (!productsGrid) return;

    productsGrid.innerHTML = "";

    const selectedCategory = category !== null
        ? category
        : categoryFilter
            ? categoryFilter.value
            : "all";

    const normalizedSelectedCategory =
        normalizeCategory(selectedCategory);

    const filteredProducts =
        normalizedSelectedCategory === "all"
            ? products
            : products.filter(product =>
                normalizeCategory(product.category) ===
                normalizedSelectedCategory
            );

    if (filteredProducts.length === 0) {
        productsGrid.textContent = getContent().noProducts;
        return;
    }

    filteredProducts.forEach(product => {
        const card = createElement("div", "product-card");

        const image = document.createElement("img");
        const imageURL = String(product.image || "").trim();

        if (
            imageURL.startsWith("https://") ||
            imageURL.startsWith("http://")
        ) {
            image.src = imageURL;
        } else {
            image.src = "https://placehold.co/400x300?text=No+Image";
        }

        image.alt = product.name || "Product";
        image.loading = "lazy";

        image.onerror = function () {
            this.onerror = null;
            this.src = "https://placehold.co/400x300?text=No+Image";
        };

        const name = createElement(
            "h3",
            "",
            product.name || "Unnamed Product"
        );

        const description = createElement(
            "p",
            "",
            product.description || ""
        );

        const price = createElement("p", "product-price");

        const priceStrong = document.createElement("strong");
        priceStrong.textContent =
            `${formatMoney(product.price)} AFN`;

        price.appendChild(priceStrong);

        const stockNumber = Number(product.stock) || 0;
        const available =
            product.isAvailable === true && stockNumber > 0;

        const stock = createElement(
            "p",
            "product-stock",
            available
                ? `${getContent().inStock} ${stockNumber}`
                : getContent().outOfStock
        );

        const button = createElement(
            "button",
            "add-to-cart-btn",
            available
                ? getContent().addToCart
                : getContent().unavailable
        );

        button.type = "button";
        button.disabled = !available;

        button.addEventListener("click", () => {
            addToCart(product._id);
        });

        card.appendChild(image);
        card.appendChild(name);
        card.appendChild(description);
        card.appendChild(price);
        card.appendChild(stock);
        card.appendChild(button);

        productsGrid.appendChild(card);
    });
}

// =====================================
// Category Filter
// =====================================

if (categoryFilter) {
    categoryFilter.addEventListener("change", function () {
        displayProducts(this.value);
    });
}

// =====================================
// Shopping Cart
// =====================================

function addToCart(productId) {
    const product = products.find(
        item => item._id === productId
    );

    if (
        !product ||
        product.isAvailable !== true ||
        Number(product.stock) <= 0
    ) {
        alert(getContent().unavailableAlert);
        return;
    }

    const cartItem = cart.find(
        item => item._id === productId
    );

    if (cartItem) {
        if (cartItem.quantity >= Number(product.stock)) {
            alert(getContent().stockLimit);
            return;
        }

        cartItem.quantity++;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }

    displayCart();
}

// =====================================
// Display Shopping Cart
// =====================================

function displayCart() {
    if (!cartItemsContainer) return;

    cartItemsContainer.innerHTML = "";

    let total = 0;

    if (cart.length === 0) {
        cartItemsContainer.textContent = getContent().emptyCart;

        setText("cartTotal", "0");
        return;
    }

    cart.forEach(item => {
        const subtotal =
            Number(item.price) * Number(item.quantity);

        total += subtotal;

        const cartItem = createElement("div", "cart-item");

        const name = createElement(
            "span",
            "cart-item-name",
            item.name || "Product"
        );

        const quantityControls = createElement(
            "div",
            "quantity-controls"
        );

        const decreaseButton = createElement("button", "", "−");
        decreaseButton.type = "button";
        decreaseButton.setAttribute("aria-label", "Decrease quantity");

        decreaseButton.addEventListener("click", () => {
            decreaseQuantity(item._id);
        });

        const quantity = createElement(
            "span",
            "",
            String(item.quantity)
        );

        const increaseButton = createElement("button", "", "+");
        increaseButton.type = "button";
        increaseButton.setAttribute("aria-label", "Increase quantity");

        increaseButton.addEventListener("click", () => {
            increaseQuantity(item._id);
        });

        quantityControls.appendChild(decreaseButton);
        quantityControls.appendChild(quantity);
        quantityControls.appendChild(increaseButton);

        const itemSubtotal = createElement(
            "span",
            "cart-item-price",
            `${formatMoney(subtotal)} AFN`
        );

        const removeButton = createElement(
            "button",
            "remove-cart-item",
            getContent().remove
        );

        removeButton.type = "button";

        removeButton.addEventListener("click", () => {
            removeFromCart(item._id);
        });

        cartItem.appendChild(name);
        cartItem.appendChild(quantityControls);
        cartItem.appendChild(itemSubtotal);
        cartItem.appendChild(removeButton);

        cartItemsContainer.appendChild(cartItem);
    });

    setText("cartTotal", formatMoney(total));
}

// =====================================
// Increase Quantity
// =====================================

function increaseQuantity(productId) {
    const item = cart.find(
        product => product._id === productId
    );

    if (!item) return;

    const currentProduct = products.find(
        product => product._id === productId
    );

    if (
        !currentProduct ||
        currentProduct.isAvailable !== true ||
        item.quantity >= Number(currentProduct.stock)
    ) {
        alert(getContent().reachedStock);
        return;
    }

    item.quantity++;

    displayCart();
}

// =====================================
// Decrease Quantity
// =====================================

function decreaseQuantity(productId) {
    const item = cart.find(
        product => product._id === productId
    );

    if (!item) return;

    item.quantity--;

    if (item.quantity <= 0) {
        removeFromCart(productId);
        return;
    }

    displayCart();
}

// =====================================
// Remove Product from Cart
// =====================================

function removeFromCart(productId) {
    cart = cart.filter(
        item => item._id !== productId
    );

    displayCart();
}

// =====================================
// Navigation Buttons
// =====================================

const shopButton = document.getElementById("shopBtn");

if (shopButton) {
    shopButton.addEventListener("click", function () {
        document.getElementById("products")?.scrollIntoView({
            behavior: "smooth"
        });
    });
}

const checkoutButton = document.getElementById("checkoutBtn");

if (checkoutButton) {
    checkoutButton.addEventListener("click", function () {
        if (cart.length === 0) {
            alert(getContent().emptyCartAlert);
            return;
        }

        document.getElementById("checkout")?.scrollIntoView({
            behavior: "smooth"
        });
    });
}

// =====================================
// Receipt Functions
// =====================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const replacements = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return replacements[character];
    });
}

function createReceipt(order) {
    if (!order || !Array.isArray(order.items)) {
        alert("Receipt information is unavailable.");
        return;
    }

    const subtotal = order.items.reduce(
        (sum, item) =>
            sum + Number(item.price) * Number(item.quantity),
        0
    );

    const deliveryFee = Number(order.deliveryFee) || 0;
    const total = subtotal + deliveryFee;

    const receiptWindow = window.open("", "_blank");

    if (!receiptWindow) {
        alert("Please allow pop-ups to open your receipt.");
        return;
    }

    const rows = order.items.map(item => `
        <tr>
            <td>${escapeHTML(item.name)}</td>
            <td>${escapeHTML(item.quantity)}</td>
            <td>${escapeHTML(formatMoney(item.price))} AFN</td>
            <td>${escapeHTML(formatMoney(
                Number(item.price) * Number(item.quantity)
            ))} AFN</td>
        </tr>
    `).join("");

    receiptWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Afghan Supermarket Receipt</title>
            <link rel="stylesheet" href="receipt.css">
        </head>

        <body>
            <div class="receipt">
                <h1>Afghan Supermarket</h1>
                <h2>Order Receipt</h2>

                <p>Order ID: ${escapeHTML(order._id)}</p>

                <p>
                    Date:
                    ${escapeHTML(new Date(
                        order.createdAt || Date.now()
                    ).toLocaleString())}
                </p>

                <hr>

                <h3>Customer Information</h3>

                <p>Customer: ${escapeHTML(order.customerName)}</p>
                <p>Phone: ${escapeHTML(order.customerPhone)}</p>

                <p>
                    Address:
                    ${escapeHTML([
                        order.address,
                        order.village,
                        order.district,
                        order.province
                    ].filter(Boolean).join(", "))}
                </p>

                <h3>Ordered Products</h3>

                <table>
                    <tr>
                        <th>Product</th>
                        <th>Qty</th>
                        <th>Price</th>
                        <th>Total</th>
                    </tr>

                    ${rows}
                </table>

                <p>Subtotal: ${formatMoney(subtotal)} AFN</p>
                <p>Delivery Fee: ${formatMoney(deliveryFee)} AFN</p>
                <p class="total">Total: ${formatMoney(total)} AFN</p>
                <p>Payment: ${escapeHTML(order.paymentMethod)}</p>

                <hr>

                <p>Thank you for shopping with us!</p>

                <button type="button" id="printInvoiceBtn">
                    Print / Save as PDF
                </button>
            </div>
        </body>
        </html>
    `);

    receiptWindow.document.close();

    // Print button event listener
    const printInvoiceBtn =
        receiptWindow.document.getElementById("printInvoiceBtn");

    if (printInvoiceBtn) {
        printInvoiceBtn.addEventListener("click", function() {
            receiptWindow.print();
        });
    }
}

// =====================================
// Copy Order ID
// =====================================

async function copyOrderId(orderId) {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(orderId);
            alert(getContent().copySuccess);
            return;
        }

        throw new Error("Clipboard API unavailable.");

    } catch (error) {
        const copiedValue = prompt(
            "Copy your Order ID:",
            orderId
        );

        if (copiedValue !== null) {
            return;
        }

        alert(getContent().copyError);
    }
}

// =====================================
// Checkout and Place Order
// =====================================

if (checkoutForm) {
    checkoutForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        if (cart.length === 0) {
            alert(getContent().emptyCartAlert);
            return;
        }

        const orderData = {
            customerName:
                document.getElementById("customerName").value.trim(),

            customerPhone:
                document.getElementById("customerPhone").value.trim(),

            province:
                document.getElementById("province").value,

            district:
                document.getElementById("district").value.trim(),

            village:
                document.getElementById("village").value.trim(),

            address:
                document.getElementById("address").value.trim(),

            items: cart.map(item => ({
                productId: item._id,
                name: item.name,
                price: item.price,
                quantity: item.quantity
            })),

            paymentMethod:
                document.getElementById("paymentMethod").value,

            deliveryFee: 0
        };

        const placeOrderButton =
            document.getElementById("placeOrderBtn");

        if (placeOrderButton) {
            placeOrderButton.disabled = true;
        }

        try {
            const response = await fetch("/api/orders", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(orderData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || getContent().orderFailed
                );
            }

            if (!result.order || !result.order._id) {
                throw new Error(
                    "The server did not return a valid order."
                );
            }

            const order = result.order;
const orderId = String(order._id);

latestOrder = order;

// Save the latest Order ID in this browser.
localStorage.setItem("lastOrderId", orderId);

            setText("successTitle", getContent().successTitle);
            setText("successMessage", getContent().successMessage);
            setText("yourOrderIdLabel", getContent().yourOrderId);
            setText("copyOrderLabel", getContent().copyOrder);
            setText(
                "continueShoppingLabel",
                getContent().continueShopping
            );
            setText("successOrderId", orderId);

            const successModal =
                document.getElementById("successModal");

            if (successModal) {
                successModal.style.display = "flex";
            }

            // Copy Order ID
            const copyButton =
                document.getElementById("copySuccessOrderBtn");

            if (copyButton) {
                copyButton.onclick = function () {
                    copyOrderId(orderId);
                };
            }

            // WhatsApp Order Notification
            const whatsappButton =
                document.getElementById("whatsappOrderBtn");

            if (whatsappButton) {
                whatsappButton.onclick = function () {
                    const phoneNumber = "93794936213";

                    const productsMessage = order.items.map(item =>
                        `${item.name} - ${item.quantity} x ${item.price} AFN`
                    ).join("\n");

                    const subtotal = order.items.reduce(
                        (sum, item) =>
                            sum + Number(item.price) * Number(item.quantity),
                        0
                    );

                    const deliveryFee =
                        Number(order.deliveryFee) || 0;

                    const totalAmount = subtotal + deliveryFee;

                    const deliveryAddress = [
                        order.address,
                        order.village,
                        order.district,
                        order.province
                    ].filter(Boolean).join(", ");

                    const message = `Hello Afghan Supermarket!

New Order Details:

Customer: ${order.customerName}
Phone: ${order.customerPhone}

Order ID: ${order._id}

Products:
${productsMessage}

Subtotal: ${formatMoney(subtotal)} AFN
Delivery Fee: ${formatMoney(deliveryFee)} AFN
Total Amount: ${formatMoney(totalAmount)} AFN

Delivery Address:
${deliveryAddress}

Payment Method: ${order.paymentMethod}

Thank you!`;

                    const whatsappURL =
                        `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

                    window.open(whatsappURL, "_blank");
                };
            }

            // Print Receipt
            const printButton =
                document.getElementById("printReceiptBtn");

            if (printButton) {
                printButton.onclick = function () {
                    createReceipt(order);
                };
            }

            // Download / Save Receipt
            const downloadButton =
                document.getElementById("downloadReceiptBtn");

            if (downloadButton) {
                downloadButton.onclick = function () {
                    createReceipt(order);
                };
            }

            // Continue Shopping
            const continueButton =
                document.getElementById("continueShoppingBtn");

            if (continueButton) {
                continueButton.onclick = function () {
                    if (successModal) {
                        successModal.style.display = "none";
                    }

                    document.getElementById("products")?.scrollIntoView({
                        behavior: "smooth"
                    });
                };
            }

            // Clear cart and form
            cart = [];
            displayCart();
            checkoutForm.reset();

            // Reload products to get updated stock
            await loadProducts();

            console.log("New Order:", order);

        } catch (error) {
            console.error("Checkout error:", error);

            alert(getContent().orderError + error.message);

        } finally {
            if (placeOrderButton) {
                placeOrderButton.disabled = false;
            }
        }
    });
}

// =====================================
// Start Website
// =====================================

// IMPORTANT:
// Products and cart are initialized at the top.
// Language can now safely be changed before products load.

if (languageSelect) {
    try {
        const savedLanguage =
            localStorage.getItem("selectedLanguage");

        if (savedLanguage && translations[savedLanguage]) {
            languageSelect.value = savedLanguage;
        }
    } catch (error) {
        console.warn("Could not read saved language:", error);
    }

    languageSelect.addEventListener("change", changeLanguage);
}

changeLanguage();
displayCart();
loadProducts();