import { supabase } from "./supabase.js";


// HTML ELEMENTS
const currentUserName =
    document.getElementById("currentUserName");

const logoutButton =
    document.getElementById("logoutButton");

const tripContent =
    document.getElementById("tripContent");

const joinSection =
    document.getElementById("joinSection");

const joinTripForm =
    document.getElementById("joinTripForm");

const joinMessage =
    document.getElementById("joinMessage");

const joinTripButton =
    document.getElementById("joinTripButton");

const joinMessageStatus =
    document.getElementById("joinMessageStatus");


// CURRENT USER AND TRIP
let currentUser = null;
let currentTrip = null;


// GET TRIP ID FROM URL
const urlParams = new URLSearchParams(
    window.location.search
);

const tripId = urlParams.get("id");


// ESCAPE HTML
function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return characters[character];

    });

}


// FORMAT DATE
function formatDate(dateString) {

    if (!dateString) {
        return "Not specified";
    }

    return new Date(dateString + "T00:00:00")
        .toLocaleDateString("ja-JP");

}


// SHOW MESSAGE
function showMessage(message, type = "error") {

    joinMessageStatus.textContent = message;

    joinMessageStatus.className =
        type === "success"
            ? "form-message success"
            : "form-message error";

}


// CHECK LOGIN
async function checkLogin() {

    const {
        data: { user },
        error
    } = await supabase.auth.getUser();

    if (error || !user) {

        window.location.href = "index.html";

        return false;
    }

    currentUser = user;

    return true;
}


// LOAD USER PROFILE
async function loadUserProfile() {

    const { data, error } = await supabase
        .from("profiles")
        .select("name")
        .eq("id", currentUser.id)
        .maybeSingle();

    if (error) {
        console.error("Profile error:", error);
    }

    currentUserName.textContent =
        data?.name || currentUser.email || "Traveler";

}


// LOAD TRIP DETAILS
async function loadTripDetails() {

    if (!tripId || !/^\d+$/.test(tripId)) {

        tripContent.innerHTML =
            "<h2>Invalid trip ID</h2>";

        joinSection.style.display = "none";

        return;
    }


    const { data, error } = await supabase
        .from("travel_posts")
        .select("*")
        .eq("id", tripId)
        .maybeSingle();


    if (error) {

        console.error("Trip loading error:", error);

        tripContent.innerHTML =
            "<h2>Unable to load trip details.</h2>";

        joinSection.style.display = "none";

        return;
    }


    if (!data) {

        tripContent.innerHTML =
            "<h2>Trip not found.</h2>";

        joinSection.style.display = "none";

        return;
    }


    currentTrip = data;


    // LOAD HOST PROFILE
    const { data: hostProfile, error: hostError } =
        await supabase
            .from("profiles")
            .select("name")
            .eq("id", data.host_id)
            .maybeSingle();


    if (hostError) {
        console.error("Host profile error:", hostError);
    }


    const hostName =
        hostProfile?.name || "Traveler";


    // DISPLAY TRIP
    tripContent.innerHTML = `

        <p class="eyebrow">TRIP DETAILS</p>

        <h1>${escapeHTML(data.title)}</h1>

        <span class="trip-status-label">
            ${escapeHTML(data.status.toUpperCase())}
        </span>

        <p>
            <span class="trip-detail-label">Destination:</span>
            ${escapeHTML(data.destination)}
        </p>

        <p>
            <span class="trip-detail-label">Host:</span>
            ${escapeHTML(hostName)}
        </p>

        <p>
            <span class="trip-detail-label">Start Date:</span>
            ${formatDate(data.start_date)}
        </p>

        <p>
            <span class="trip-detail-label">End Date:</span>
            ${formatDate(data.end_date)}
        </p>

        <p>
            <span class="trip-detail-label">Budget:</span>
            ¥${Number(data.budget).toLocaleString("ja-JP")}
        </p>

        <p>
            <span class="trip-detail-label">Maximum Participants:</span>
            ${Number(data.max_participants)} people
        </p>

        <div class="trip-description">
            <strong>Description</strong>
            <p>${escapeHTML(data.description || "No description provided.")}</p>
        </div>

    `;


    // CHECK WHETHER USER IS HOST
    if (data.host_id === currentUser.id) {

        joinSection.innerHTML = `
            <h2>This is your trip</h2>
            <p>You cannot send a join request to your own trip.</p>
        `;

        return;
    }


    // CHECK TRIP STATUS
    if (data.status !== "open") {

        joinSection.innerHTML = `
            <h2>Join Request Unavailable</h2>
            <p>This trip is currently ${escapeHTML(data.status)}.</p>
        `;

        return;
    }


    // CHECK EXISTING REQUEST
    await checkExistingRequest();

}


// CHECK EXISTING REQUEST
async function checkExistingRequest() {

    const { data, error } = await supabase
        .from("trip_requests")
        .select("id, status")
        .eq("trip_id", tripId)
        .eq("requester_id", currentUser.id)
        .maybeSingle();


    if (error) {

        console.error("Request checking error:", error);

        showMessage(
            "Unable to check your existing request."
        );

        joinTripButton.disabled = true;

        return;
    }


    if (data) {

        joinTripButton.disabled = true;

        joinTripButton.textContent =
            "REQUEST ALREADY SENT";

        showMessage(
            "Your request status: " +
            data.status.toUpperCase(),
            "success"
        );

    }

}


// SEND JOIN REQUEST
joinTripForm.addEventListener("submit", async function(event) {

    event.preventDefault();


    if (!currentUser || !currentTrip) {
        showMessage("Please try again.");
        return;
    }


    if (currentTrip.host_id === currentUser.id) {

        showMessage("You cannot join your own trip.");

        return;
    }


    if (currentTrip.status !== "open") {

        showMessage("This trip is not open for requests.");

        return;
    }


    const message = joinMessage.value.trim();


    joinTripButton.disabled = true;

    joinTripButton.textContent = "SENDING...";

    showMessage("");


    const { data, error } = await supabase
        .from("trip_requests")
        .insert({

            trip_id: currentTrip.id,

            requester_id: currentUser.id,

            message: message,

            status: "pending"

        })
        .select()
        .single();


    if (error) {

        console.error("Join request error:", error);

        if (error.code === "23505") {

            showMessage(
                "You have already sent a request for this trip."
            );

        } else {

            showMessage(error.message);

        }

        joinTripButton.disabled = false;

        joinTripButton.textContent =
            "SEND JOIN REQUEST →";

        return;
    }


    if (data) {

        showMessage(
            "Your join request has been sent successfully!",
            "success"
        );

        joinMessage.value = "";

        joinTripButton.textContent =
            "REQUEST SENT";

        joinTripButton.disabled = true;

    }

});


// LOGOUT
logoutButton.addEventListener("click", async () => {

    const { error } = await supabase.auth.signOut();

    if (error) {

        alert(error.message);

        return;
    }

    window.location.href = "index.html";

});


// INITIALIZE
async function initializePage() {

    const loggedIn = await checkLogin();

    if (!loggedIn) {
        return;
    }

    await loadUserProfile();

    await loadTripDetails();

}


initializePage();
