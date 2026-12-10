import { supabase } from "./supabase.js";

const form = document.getElementById("createTripForm");
const message = document.getElementById("tripMessage");
const submitButton = document.getElementById("createTripButton");

const startDateInput = document.getElementById("startDate");
const endDateInput = document.getElementById("endDate");

let currentUser = null;


// ==============================
// SHOW MESSAGE
// ==============================

function showMessage(text, type) {
  message.textContent = text;
  message.className = `trip-message ${type}`;
}


// ==============================
// GET TODAY'S DATE
// ==============================

function getTodayDate() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}


// ==============================
// CHECK LOGIN
// ==============================

async function checkLogin() {
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    window.location.href = "index.html";
    return false;
  }

  currentUser = data.user;
  return true;
}


// ==============================
// SET DATE LIMIT
// ==============================

function setupDateInputs() {
  const today = getTodayDate();

  startDateInput.min = today;
  endDateInput.min = today;

  startDateInput.addEventListener("change", () => {
    endDateInput.min = startDateInput.value;

    if (
      endDateInput.value &&
      endDateInput.value < startDateInput.value
    ) {
      endDateInput.value = "";
    }
  });
}


// ==============================
// CREATE TRIP
// ==============================

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUser) {
    showMessage("Please login before creating a trip.", "error");
    return;
  }

  const title = document.getElementById("tripTitle").value.trim();

  const destination = document
    .getElementById("destination")
    .value.trim();

  const startDate = startDateInput.value;
  const endDate = endDateInput.value || null;

  const budget = Number(
    document.getElementById("budget").value
  );

  const maxParticipants = Number(
    document.getElementById("maxParticipants").value
  );

  const description = document
    .getElementById("description")
    .value.trim();


  // ============================
  // VALIDATION
  // ============================

  if (!title || !destination || !startDate) {
    showMessage("Please fill in all required fields.", "error");
    return;
  }

  if (!Number.isInteger(budget) || budget < 0) {
    showMessage("Please enter a valid budget.", "error");
    return;
  }

  if (
    endDate &&
    endDate < startDate
  ) {
    showMessage("End date cannot be earlier than start date.", "error");
    return;
  }

  if (
    !Number.isInteger(maxParticipants) ||
    maxParticipants < 2
  ) {
    showMessage("Please select a valid number of participants.", "error");
    return;
  }


  // ============================
  // DISABLE BUTTON
  // ============================

  submitButton.disabled = true;
  submitButton.textContent = "CREATING...";


  try {

    // ==========================
    // INSERT INTO SUPABASE
    // ==========================

    const { data, error } = await supabase
      .from("travel_posts")
      .insert({
        host_id: currentUser.id,
        title: title,
        destination: destination,
        start_date: startDate,
        end_date: endDate,
        budget: budget,
        max_participants: maxParticipants,
        description: description || null,
        status: "open"
      })
      .select()
      .single();


    if (error) {
      throw error;
    }


    // ==========================
    // SUCCESS
    // ==========================

    showMessage(
      "Your trip has been created successfully!",
      "success"
    );

    form.reset();

    setupDateInputs();

    console.log("Created trip:", data);

  } catch (error) {

    console.error("Create trip error:", error);

    showMessage(
      error.message || "Unable to create your trip. Please try again.",
      "error"
    );

  } finally {

    submitButton.disabled = false;
    submitButton.innerHTML = 'CREATE TRIP <span>→</span>';

  }

});


// ==============================
// LOGOUT
// ==============================

const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {

  logoutButton.addEventListener("click", async () => {

    logoutButton.disabled = true;

    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Logout error:", error);
      showMessage("Unable to logout. Please try again.", "error");
      logoutButton.disabled = false;
      return;
    }

    window.location.href = "index.html";

  });

}


// ==============================
// INITIALIZE
// ==============================

async function initializePage() {

  const loggedIn = await checkLogin();

  if (!loggedIn) {
    return;
  }

  setupDateInputs();

}

initializePage();
