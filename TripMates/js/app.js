import { supabase } from "./supabase.js";

// HTML ELEMENTS
const currentUserName =
  document.getElementById("currentUserName");

const logoutButton =
  document.getElementById("logoutButton");

const travelCards =
  document.getElementById("travelCards");

const myTravelCards =
  document.getElementById("myTravelCards");

const travelMessage =
  document.getElementById("travelMessage");

const destinationInput =
  document.getElementById("destinationInput");

const travelDate =
  document.getElementById("travelDate");

const searchButton =
  document.getElementById("searchButton");

// CURRENT USER
let currentUser = null;

// ALL TRAVEL POSTS
let allTravelPosts = [];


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

  if (data && data.name) {
    currentUserName.textContent = data.name;
  } else {
    currentUserName.textContent =
      currentUser.email || "Traveler";
  }
}


// LOAD ALL TRAVEL POSTS
async function loadTravelPosts() {
  travelCards.innerHTML =
    "<p>Loading travel posts...</p>";

  const { data, error } = await supabase
    .from("travel_posts")
    .select(`
      id,
      host_id,
      title,
      destination,
      start_date,
      end_date,
      budget,
      max_participants,
      description,
      status,
      created_at,
      profiles (
        name
      )
    `)
    .eq("status", "open")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Travel posts error:", error);

    travelCards.innerHTML =
      "<p>Unable to load travel posts. Please check your Supabase settings.</p>";

    return;
  }

  allTravelPosts = data || [];

  displayTravelPosts(allTravelPosts);

  // My Trips ကို သီးခြား Supabase Function ကနေ ယူမယ်
  await loadMyTrips();
}


// DISPLAY DISCOVER TRAVEL POSTS
function displayTravelPosts(posts) {
  travelCards.innerHTML = "";

  if (!posts || posts.length === 0) {
    travelCards.innerHTML = `
      <div class="empty-message">
        <h3>No travel posts yet</h3>
        <p>Be the first person to create a trip!</p>
        <a href="create-trip.html" class="primary-button">
          Create Trip
        </a>
      </div>
    `;
    return;
  }

  posts.forEach((trip) => {
    const hostName =
      trip.profiles?.name || "Traveler";

    const startDate =
      formatDate(trip.start_date);

    const endDate =
      trip.end_date
        ? formatDate(trip.end_date)
        : "Not specified";

    const card = document.createElement("div");

    card.className = "travel-card";

    card.innerHTML = `
      <div class="travel-card-content">

        <p class="eyebrow">TRAVEL OPPORTUNITY</p>

        <h3>${escapeHTML(trip.title)}</h3>

        <p class="trip-destination">
          📍 ${escapeHTML(trip.destination)}
        </p>

        <div class="trip-information">

          <p>
            <strong>Host:</strong>
            ${escapeHTML(hostName)}
          </p>

          <p>
            <strong>Start:</strong>
            ${startDate}
          </p>

          <p>
            <strong>End:</strong>
            ${endDate}
          </p>

          <p>
            <strong>Budget:</strong>
            ¥${Number(trip.budget).toLocaleString("ja-JP")}
          </p>

          <p>
            <strong>Participants:</strong>
            ${trip.max_participants} people
          </p>

        </div>

        <p class="trip-description">
          ${escapeHTML(
            trip.description || "No description provided."
          )}
        </p>

        <p class="trip-status">
          ${escapeHTML(trip.status.toUpperCase())}
        </p>

        ${
          trip.host_id === currentUser.id
            ? `<p class="host-label">Your Trip</p>`
            : `<button
                class="primary-button"
                type="button"
                data-trip-id="${trip.id}">
                View Trip
              </button>`
        }

      </div>
    `;

    travelCards.appendChild(card);
  });

  // VIEW TRIP BUTTONS
  document.querySelectorAll("[data-trip-id]").forEach(button => {
    button.addEventListener("click", () => {
      const tripId = button.dataset.tripId;

      window.location.href =
        `trip-details.html?id=${tripId}`;
    });
  });
}


// LOAD MY TRIPS
async function loadMyTrips() {
  myTravelCards.innerHTML =
    "<p>Loading your trips...</p>";

  const { data, error } = await supabase.rpc(
    "get_my_trips"
  );

  if (error) {
    console.error("My Trips error:", error);

    myTravelCards.innerHTML = `
      <div class="empty-message">
        <h3>Unable to load your trips.</h3>
        <p>${escapeHTML(error.message)}</p>
      </div>
    `;

    return;
  }

  displayMyTravelPosts(data || []);
}


// DISPLAY MY TRIPS
function displayMyTravelPosts(trips) {
  myTravelCards.innerHTML = "";

  if (!trips || trips.length === 0) {
    myTravelCards.innerHTML = `
      <div class="empty-message">
        <h3>You haven't joined or created a trip yet.</h3>
        <p>Create a trip or request to join another trip!</p>

        <a href="create-trip.html" class="primary-button">
          Create Trip
        </a>
      </div>
    `;

    return;
  }

  trips.forEach(trip => {
    const card = document.createElement("div");

    card.className = "travel-card";

    const isHost = trip.member_role === "host";

    const roleLabel = isHost ? "HOST" : "JOINED";

    const roleClass = isHost
      ? "host-label"
      : "joined-label";

    card.innerHTML = `
      <div class="travel-card-content">

        <p class="eyebrow">
          ${isHost ? "MY TRAVEL PLAN" : "APPROVED TRIP"}
        </p>

        <span class="${roleClass}">
          ${roleLabel}
        </span>

        <h3>${escapeHTML(trip.trip_title)}</h3>

        <p class="trip-destination">
          📍 ${escapeHTML(trip.destination)}
        </p>

        <div class="trip-information">

          <p>
            <strong>Host:</strong>
            ${escapeHTML(trip.host_name || "Traveler")}
          </p>

          <p>
            <strong>Start:</strong>
            ${formatDate(trip.start_date)}
          </p>

          <p>
            <strong>End:</strong>
            ${formatDate(trip.end_date)}
          </p>

          <p>
            <strong>Budget:</strong>
            ¥${Number(trip.budget).toLocaleString("ja-JP")}
          </p>

          <p>
            <strong>Participants:</strong>
            ${trip.max_participants} people
          </p>

          <p>
            <strong>Trip Status:</strong>
            ${escapeHTML(trip.trip_status)}
          </p>

        </div>

        <p class="trip-description">
          ${escapeHTML(
            trip.description || "No description provided."
          )}
        </p>

        <button
          class="primary-button"
          type="button"
          data-my-trip-id="${trip.trip_id}">
          View Trip
        </button>

      </div>
    `;

    myTravelCards.appendChild(card);
  });

  // MY TRIPS VIEW BUTTONS
  document.querySelectorAll("[data-my-trip-id]").forEach(button => {
    button.addEventListener("click", () => {
      const tripId = button.dataset.myTripId;

      window.location.href =
        `trip-details.html?id=${tripId}`;
    });
  });
}


// SEARCH TRIPS
function searchTrips() {
  const destination =
    destinationInput.value.trim().toLowerCase();

  const selectedDate =
    travelDate.value;

  const filteredPosts = allTravelPosts.filter(trip => {
    const matchesDestination =
      !destination ||
      trip.destination.toLowerCase().includes(destination) ||
      trip.title.toLowerCase().includes(destination);

    const matchesDate =
      !selectedDate ||
      trip.start_date === selectedDate;

    return matchesDestination && matchesDate;
  });

  displayTravelPosts(filteredPosts);

  travelMessage.textContent =
    filteredPosts.length +
    " travel post(s) found.";
}


// FORMAT DATE
function formatDate(dateString) {
  if (!dateString) {
    return "Not specified";
  }

  return new Date(dateString + "T00:00:00")
    .toLocaleDateString("ja-JP");
}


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


// LOGOUT
logoutButton.addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    alert("Logout failed: " + error.message);
    return;
  }

  window.location.href = "index.html";
});


// SEARCH BUTTON
searchButton.addEventListener("click", searchTrips);


// ENTER KEY SEARCH
destinationInput.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    searchTrips();
  }
});


// INITIALIZE APP
async function initializeApp() {
  const loggedIn = await checkLogin();

  if (!loggedIn) {
    return;
  }

  await loadUserProfile();

  await loadTravelPosts();
}


// START
initializeApp();
