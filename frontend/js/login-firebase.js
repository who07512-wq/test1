import {
  auth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  onAuthStateChanged,
  updateProfile
} from "./auth-config.js";

const provider = new GoogleAuthProvider();

// Listen for auth state changes (Handles Redirect Back & Already Logged In)
onAuthStateChanged(auth, (user) => {
  if (user) {
    console.log("User detected, redirecting to index...");
    location.href = "/index.html";
  }
});

// UI HELPERS
const errorEl = document.getElementById("error");

function showError(msg) {
  if (errorEl) {
    errorEl.textContent = msg;
    errorEl.classList.remove("d-none");
  } else {
    alert(msg);
  }
}

function clearError() {
  if (errorEl) {
    errorEl.textContent = "";
    errorEl.classList.add("d-none");
  }
}

function setLoading(btn, isLoading) {
  if (!btn) return;
  if (isLoading) {
    btn.dataset.originalText = btn.innerHTML;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> Processing...`;
    btn.disabled = true;
  } else {
    btn.innerHTML = btn.dataset.originalText || "Submit";
    btn.disabled = false;
  }
}

// LOGIN
window.login = async function () {
  const btn = event.target; // Get clicked button
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  if (!email || !password) {
    showError("Please enter both email and password.");
    return;
  }

  clearError();
  setLoading(btn, true);

  try {
    await signInWithEmailAndPassword(auth, email, password);
    // onAuthStateChanged will handle the redirect
  } catch (e) {
    showError(e.code ? `${e.code}: ${e.message}` : e.message);
    setLoading(btn, false);
  }
};

// SIGNUP
window.signup = async function () {
  const btn = event.target;
  const username = document.getElementById("username").value;
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  if (!email || !password || !username) {
    showError("Please enter name, email and password to create account.");
    return;
  }

  clearError();
  setLoading(btn, true);

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    // Update the profile with the display name
    await updateProfile(userCredential.user, {
      displayName: username
    });
    // onAuthStateChanged will handle the redirect
  } catch (e) {
    showError(e.message);
    setLoading(btn, false);
  }
};

// GOOGLE LOGIN (POPUP MODE)
window.googleLogin = async function () {
  const btn = event.target.closest("button");
  clearError();
  setLoading(btn, true);

  try {
    // Switch back to Popup (Works better on localhost with 3rd party cookie blocking)
    await signInWithPopup(auth, provider);
    location.href = "/index.html";
  } catch (e) {
    console.error(e);
    // Handle "Popup closed by user" separate from other errors
    if (e.code === 'auth/popup-closed-by-user') {
      showError("Login cancelled. Please try again (don't close the popup).");
    } else {
      showError(e.message);
    }
    setLoading(btn, false);
  }
};

