"use strict";

// =====================================
// Afghan Supermarket - Admin Login
// =====================================

const loginForm = document.getElementById("loginForm");

const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");

const message = document.getElementById("message");
const loginButton = document.getElementById("loginButton");

loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    message.textContent = "";
    message.classList.remove("success");

    if (!username || !password) {
        message.textContent = "Please enter your username and password.";
        return;
    }

    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";

    try {

        const response = await fetch("/api/admin/login", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            credentials: "same-origin",

            body: JSON.stringify({
                username,
                password
            })
        });

        const result = await response.json();

        if (!response.ok) {

            message.textContent =
                result.message || "Invalid username or password.";

            return;
        }

        message.classList.add("success");
        message.textContent = "Login successful! Redirecting...";

        window.location.href = "/admin.html";

    } catch (error) {

        console.error("Login error:", error);

        message.textContent =
            "Unable to connect to the server. Please try again.";

    } finally {

        loginButton.disabled = false;
        loginButton.textContent = "Login";

    }

});