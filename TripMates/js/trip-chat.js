import { supabase } from "./supabase.js";

// HTML elements
const tripTitle = document.getElementById("tripTitle");
const tripDestination = document.getElementById("tripDestination");
const memberRole = document.getElementById("memberRole");
const chatMessages = document.getElementById("chatMessages");
const messageForm = document.getElementById("messageForm");
const messageInput = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");
const chatError = document.getElementById("chatError");

// Get trip ID from URL
const urlParams = new URLSearchParams(window.location.search);
const tripId = urlParams.get("id");

let currentUser = null;
let currentRole = null;
let chatChannel = null;


// Escape HTML to prevent unsafe message content
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// Format message time using Japan time
function formatMessageTime(dateValue) {
    return new Date(dateValue).toLocaleString("ja-JP", {
        timeZone: "Asia/Tokyo",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    });
}


// Show error
function showError(message) {
    chatError.textContent = message;
}


// Check login
async function checkLogin() {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
        window.location.href = "index.html";
        return false;
    }

    currentUser = data.user;
    return true;
}


// Check whether user is host or approved member
async function checkTripPermission() {
    if (!tripId || !/^\d+$/.test(tripId)) {
        showError("Invalid trip ID.");
        return false;
    }

    // Get trip information
    const { data: trip, error: tripError } = await supabase
        .from("travel_posts")
        .select("id, title, destination, host_id")
        .eq("id", Number(tripId))
        .single();

    if (tripError || !trip) {
        showError("Trip not found or you do not have permission.");
        return false;
    }

    tripTitle.textContent = trip.title;
    tripDestination.textContent = trip.destination;

    // Host permission
    if (trip.host_id === currentUser.id) {
        currentRole = "host";
        memberRole.textContent = "HOST";
        return true;
    }

    // Approved member permission
    const { data: request, error: requestError } = await supabase
        .from("trip_requests")
        .select("status")
        .eq("trip_id", Number(tripId))
        .eq("requester_id", currentUser.id)
        .maybeSingle();

    if (requestError) {
        showError("Could not check your membership permission.");
        return false;
    }

    if (!request || request.status !== "approved") {
        showError("Only the host and approved members can access this group chat.");
        messageForm.style.display = "none";
        chatMessages.innerHTML = "";
        return false;
    }

    currentRole = "member";
    memberRole.textContent = "JOINED";

    return true;
}


// Display messages
function displayMessages(messages) {
    if (!messages || messages.length === 0) {
        chatMessages.innerHTML = `
            <p class="empty-message">
                No messages yet. Start the conversation!
            </p>
        `;
        return;
    }

    chatMessages.innerHTML = messages.map(message => {
        const isMine = message.sender_id === currentUser.id;

        const senderName = isMine
            ? "You"
            : "Trip member";

        return `
            <div class="message-row ${isMine ? "mine" : ""}">
                <span class="sender-name">
                    ${senderName}
                </span>

                <div class="message-bubble">
                    ${escapeHTML(message.message)}
                </div>

                <span class="message-time">
                    ${formatMessageTime(message.created_at)}
                </span>
            </div>
        `;
    }).join("");

    // Scroll to latest message
    chatMessages.scrollTop = chatMessages.scrollHeight;
}


// Load messages from Supabase
async function loadMessages() {
    const { data, error } = await supabase
        .from("trip_messages")
        .select("id, trip_id, sender_id, message, created_at")
        .eq("trip_id", Number(tripId))
        .order("created_at", { ascending: true });

    if (error) {
        showError("Unable to load messages: " + error.message);
        return;
    }

    displayMessages(data);
}


// Send a message
async function sendMessage(event) {
    event.preventDefault();

    const message = messageInput.value.trim();

    if (!message) {
        return;
    }

    sendButton.disabled = true;
    chatError.textContent = "";

    const { error } = await supabase
        .from("trip_messages")
        .insert({
            trip_id: Number(tripId),
            sender_id: currentUser.id,
            message: message
        });

    sendButton.disabled = false;

    if (error) {
        showError("Message could not be sent: " + error.message);
        return;
    }

    messageInput.value = "";
    messageInput.focus();

    await loadMessages();
}


// Subscribe to new messages
function subscribeToMessages() {
    chatChannel = supabase
        .channel(`trip-chat-${tripId}`)
        .on(
            "postgres_changes",
            {
                event: "INSERT",
                schema: "public",
                table: "trip_messages",
                filter: `trip_id=eq.${tripId}`
            },
            async () => {
                await loadMessages();
            }
        )
        .subscribe();
}


// Initialize
async function initializeChat() {
    const loggedIn = await checkLogin();

    if (!loggedIn) {
        return;
    }

    const permitted = await checkTripPermission();

    if (!permitted) {
        return;
    }

    await loadMessages();

    subscribeToMessages();

    messageForm.addEventListener("submit", sendMessage);
}


// Start
initializeChat();


// Clean up subscription when leaving page
window.addEventListener("beforeunload", () => {
    if (chatChannel) {
        supabase.removeChannel(chatChannel);
    }
});