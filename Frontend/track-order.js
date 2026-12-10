"use strict";

// =====================================
// Afghan Supermarket - Order Tracking
// =====================================

const trackingForm = document.getElementById("trackingForm");

const savedOrderId = localStorage.getItem("lastOrderId");

if (savedOrderId) {
    document.getElementById("orderId").value = savedOrderId;
}

const message = document.getElementById("message");
const trackBtn = document.getElementById("trackBtn");
const orderResult = document.getElementById("orderResult");
const copyOrderBtn = document.getElementById("copyOrderBtn");

let currentOrderId = "";

// Safely convert values into numbers
function safeNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
}

// Display order progress
function updateOrderProgress(status) {

    const progressSteps = [
        "stepPending",
        "stepConfirmed",
        "stepPreparing",
        "stepDelivery",
        "stepDelivered"
    ];

    const statusOrder = [
        "Pending",
        "Confirmed",
        "Preparing",
        "Out for Delivery",
        "Delivered"
    ];

    const currentIndex = statusOrder.indexOf(status);

    progressSteps.forEach((stepId, index) => {

        const step = document.getElementById(stepId);

        step.classList.remove("active", "completed");

        if (currentIndex === -1) {
            return;
        }

        if (index < currentIndex) {
            step.classList.add("completed");
        } else if (index === currentIndex) {
            step.classList.add("active");
        }

    });

    document.getElementById("orderProgress").style.display =
        status === "Cancelled" ? "none" : "flex";
}

// Copy Order ID
async function copyOrderId() {

    if (!currentOrderId) {
        alert("No Order ID available.");
        return;
    }

    try {

        if (navigator.clipboard && window.isSecureContext) {

            await navigator.clipboard.writeText(currentOrderId);

        } else {

            const temporaryInput = document.createElement("textarea");

            temporaryInput.value = currentOrderId;
            temporaryInput.style.position = "fixed";
            temporaryInput.style.opacity = "0";

            document.body.appendChild(temporaryInput);

            temporaryInput.select();

            const copied = document.execCommand("copy");

            temporaryInput.remove();

            if (!copied) {
                throw new Error("Copy failed");
            }

        }

        copyOrderBtn.textContent = "Copied!";

        setTimeout(() => {
            copyOrderBtn.textContent = "Copy Order ID";
        }, 2000);

    } catch (error) {

        alert("Unable to copy Order ID. Please copy it manually.");

    }
}

copyOrderBtn.addEventListener("click", copyOrderId);

// Display order information
function displayOrder(order) {

    if (!order || !order._id) {
        throw new Error("Invalid order information received.");
    }

    const items = Array.isArray(order.items) ? order.items : [];

    currentOrderId = String(order._id);

    document.getElementById("customerName").textContent =
        "Customer: " + (order.customerName || "Not available");

    document.getElementById("displayOrderId").textContent =
        "Order ID: " + currentOrderId;

    const addressParts = [
        order.province,
        order.district,
        order.village,
        order.address
    ].filter(value => value && String(value).trim());

    document.getElementById("deliveryAddress").textContent =
        "Address: " + (addressParts.join(", ") || "Not available");

    document.getElementById("paymentMethod").textContent =
        "Payment Method: " + (order.paymentMethod || "Not available");

    const deliveryFee = safeNumber(order.deliveryFee);

    document.getElementById("deliveryFee").textContent =
        "Delivery Fee: " + deliveryFee + " AFN";

    const productsTotal = items.reduce((total, item) => {

        const price = safeNumber(item.price);
        const quantity = safeNumber(item.quantity);

        return total + (price * quantity);

    }, 0);

    const totalAmount = productsTotal + deliveryFee;

    document.getElementById("totalAmount").textContent =
        "Total Order Amount: " + totalAmount + " AFN";

    const status = order.status || "Pending";

    document.getElementById("orderStatus").textContent = status;

    const statusBox = document.querySelector(".status");

    const allowedStatuses = [
        "Pending",
        "Confirmed",
        "Preparing",
        "Out for Delivery",
        "Delivered",
        "Cancelled"
    ];

    const safeStatus = allowedStatuses.includes(status)
        ? status
        : "Pending";

    statusBox.className =
        "status " + safeStatus.toLowerCase().replace(/\s+/g, "-");

    updateOrderProgress(safeStatus);

    const itemsContainer = document.getElementById("orderItems");

    itemsContainer.innerHTML = "";

    if (items.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.textContent = "No products found for this order.";

        itemsContainer.appendChild(emptyMessage);

    } else {

        items.forEach(item => {

            const itemElement = document.createElement("div");

            itemElement.className = "order-item";

            const name = item.name || "Unnamed Product";
            const quantity = safeNumber(item.quantity);
            const price = safeNumber(item.price);

            itemElement.textContent =
                `${name} × ${quantity} — ${price} AFN`;

            itemsContainer.appendChild(itemElement);

        });

    }

    const orderDate = order.createdAt
        ? new Date(order.createdAt)
        : null;

    document.getElementById("orderDate").textContent =
        orderDate && !Number.isNaN(orderDate.getTime())
            ? "Order Date: " + orderDate.toLocaleString()
            : "Order Date: Not available";

    orderResult.style.display = "block";
}

// Track order
trackingForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const orderId = document.getElementById("orderId").value.trim();

    const customerPhone =
        document.getElementById("customerPhone").value.trim();

    if (!orderId || !customerPhone) {

        message.textContent =
            "Please enter your Order ID and phone number.";

        message.style.color = "red";

        return;
    }

    message.textContent = "Searching for your order...";
    message.style.color = "#666";

    orderResult.style.display = "none";

    currentOrderId = "";

    trackBtn.disabled = true;
    trackBtn.textContent = "Searching...";

    try {

        const response = await fetch("/api/orders/track", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                orderId,
                customerPhone
            })

        });

        let result;

        try {
            result = await response.json();
        } catch (error) {
            throw new Error("The server returned an invalid response.");
        }

        if (!response.ok) {

            throw new Error(
                result.message || "Unable to find your order."
            );

        }

        if (!result.order) {
            throw new Error("Order information was not found.");
        }

        displayOrder(result.order);

        message.textContent = "Order found successfully!";
        message.style.color = "green";

    } catch (error) {

        message.textContent =
            error.message || "Unable to track your order.";

        message.style.color = "red";

    } finally {

        trackBtn.disabled = false;
        trackBtn.textContent = "Track Order";

    }

});