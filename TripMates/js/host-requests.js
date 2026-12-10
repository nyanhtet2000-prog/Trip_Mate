import { supabase } from "./supabase.js";

const requestsContainer = document.getElementById("requestsContainer");
const requestsMessage = document.getElementById("requestsMessage");
const currentUserName = document.getElementById("currentUserName");
const logoutButton = document.getElementById("logoutButton");

let currentUser = null;

// HTML ထဲမှာ ထည့်မယ့် text တွေကို safe ဖြစ်အောင် ပြောင်းပေးခြင်း
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Login စစ်ဆေးခြင်း
async function checkLogin() {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
        window.location.href = "index.html";
        return false;
    }

    currentUser = data.user;
    return true;
}

// User name ပြခြင်း
async function loadProfile() {
    const { data, error } = await supabase
        .from("profiles")
        .select("name")
        .eq("id", currentUser.id)
        .maybeSingle();

    if (!error && data) {
        currentUserName.textContent = data.name || "User";
    } else {
        currentUserName.textContent = "User";
    }
}

// Join Requests အားလုံးကို ရယူခြင်း
async function loadRequests() {
    requestsContainer.innerHTML =
        '<p class="loading">Loading requests...</p>';

    const { data, error } = await supabase.rpc(
        "get_host_trip_requests"
    );

    if (error) {
        console.error(error);
        requestsContainer.innerHTML =
            '<p class="empty-message">Unable to load requests. Please try again.</p>';
        return;
    }

    displayRequests(data || []);
}

// Request များကို HTML မှာ ပြခြင်း
function displayRequests(requests) {
    if (requests.length === 0) {
        requestsContainer.innerHTML = `
            <p class="empty-message">
                You don't have any join requests yet.
            </p>
        `;
        return;
    }

    requestsContainer.innerHTML = requests.map(request => {
        const status = request.request_status;
        const isPending = status === "pending";

        return `
            <div class="request-card">

                <h2 class="trip-title">
                    ${escapeHTML(request.trip_title)}
                </h2>

                <p class="trip-destination">
                    📍 ${escapeHTML(request.destination)}
                </p>

                <div class="requester-info">

                    <p>
                        <strong>Requester:</strong>
                        ${escapeHTML(request.requester_name)}
                    </p>

                    <p>
                        <strong>Travel Date:</strong>
                        ${escapeHTML(request.start_date)}
                    </p>

                    <p>
                        <strong>Request Date:</strong>
                        ${escapeHTML(
                            new Date(request.request_created_at)
                                .toLocaleString("ja-JP", {
                                    timeZone: "Asia/Tokyo"
                                })
                        )}
                    </p>

                    <p><strong>Message:</strong></p>

                    <div class="request-message">
                        ${escapeHTML(
                            request.request_message || "No message"
                        )}
                    </div>

                    <p>
                        <strong>Status:</strong>
                        <span class="request-status status-${escapeHTML(status)}">
                            ${escapeHTML(status)}
                        </span>
                    </p>

                </div>

                ${
                    isPending
                    ? `
                        <div class="request-actions">

                            <button
                                class="approve-button"
                                data-request-id="${request.request_id}"
                                data-decision="approved">
                                Approve
                            </button>

                            <button
                                class="reject-button"
                                data-request-id="${request.request_id}"
                                data-decision="rejected">
                                Reject
                            </button>

                        </div>
                    `
                    : ""
                }

            </div>
        `;
    }).join("");

    // Approve / Reject button event
    document.querySelectorAll("[data-request-id]").forEach(button => {
        button.addEventListener("click", async () => {
            const requestId = button.dataset.requestId;
            const decision = button.dataset.decision;

            await respondToRequest(requestId, decision);
        });
    });
}

// Approve / Reject လုပ်ခြင်း
async function respondToRequest(requestId, decision) {
    const actionName = decision === "approved" ? "approve" : "reject";

    const confirmed = confirm(
        `Are you sure you want to ${actionName} this request?`
    );

    if (!confirmed) {
        return;
    }

    requestsMessage.textContent = "Processing...";

    const buttons = document.querySelectorAll(
        `[data-request-id="${requestId}"]`
    );

    buttons.forEach(button => {
        button.disabled = true;
    });

    const { data, error } = await supabase.rpc(
        "respond_to_trip_request",
        {
            p_request_id: Number(requestId),
            p_decision: decision
        }
    );

    if (error) {
        console.error(error);

        requestsMessage.textContent =
            error.message || "Unable to update request.";

        await loadRequests();
        return;
    }

    requestsMessage.textContent =
        decision === "approved"
            ? "Join request approved successfully!"
            : "Join request rejected successfully!";

    await loadRequests();
}

// Logout
logoutButton.addEventListener("click", async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    window.location.href = "index.html";
});

// Initialize
async function initialize() {
    const loggedIn = await checkLogin();

    if (!loggedIn) {
        return;
    }

    await loadProfile();
    await loadRequests();
}

initialize();