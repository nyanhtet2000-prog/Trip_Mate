
import { supabase } from "./supabase.js";

const loginForm = document.getElementById("loginForm");
const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const rememberMe = document.getElementById("rememberMe");
const loginMessage = document.getElementById("loginMessage");


// Show message
function showMessage(message, type = "error") {

    loginMessage.textContent = message;

    loginMessage.className =
        type === "success"
            ? "form-message success"
            : "form-message error";
}


// Check existing login
async function checkExistingLogin() {

    const {
        data: { user },
        error
    } = await supabase.auth.getUser();

    if (!error && user) {
        window.location.href = "app.html";
    }
}


// Login
loginForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const email = loginEmail.value.trim();
    const password = loginPassword.value;

    if (!email || !password) {

        showMessage("Please enter your email and password.");

        return;
    }

    const submitButton =
        loginForm.querySelector('button[type="submit"]');

    submitButton.disabled = true;
    submitButton.textContent = "SIGNING IN...";

    showMessage("");


    try {

        const { data, error } =
            await supabase.auth.signInWithPassword({

                email: email,
                password: password

            });


        if (error) {
            throw error;
        }


        if (!data.user) {

            showMessage("Login failed. Please try again.");

            return;
        }


        showMessage("Login successful! Welcome to Trip Mate.", "success");


        // Remember me is a UI preference only.
        // Supabase session persistence is controlled in supabase.js.

        setTimeout(() => {

            window.location.href = "app.html";

        }, 700);


    } catch (error) {

        console.error("Login error:", error);

        showMessage(error.message || "Unable to login. Please try again.");

    } finally {

        submitButton.disabled = false;
        submitButton.innerHTML = 'SIGN IN <span>→</span>';

    }

});


// Start
checkExistingLogin();
