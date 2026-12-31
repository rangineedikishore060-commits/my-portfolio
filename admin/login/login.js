import { requireSupabase, supabase } from "../../portfolio-db.js";

const form = document.getElementById("login-form");
const status = document.getElementById("login-status");
const button = document.getElementById("login-button");
const setupNote = document.getElementById("setup-note");

function showStatus(message, success = false) {
  status.textContent = message;
  status.className = success ? "status success" : "status";
}

async function isAdmin() {
  const { data, error } = await requireSupabase().rpc("is_portfolio_admin");
  if (error) throw error;
  return data === true;
}

if (!supabase) {
  setupNote.hidden = false;
  setupNote.textContent = "Connect a Supabase project to enable administrator sign-in. See the setup instructions in README.md.";
  button.disabled = true;
} else {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (data.session && await isAdmin()) window.location.replace("../dashboard/");
  } catch (error) {
    showStatus(`Could not verify the administrator session: ${error.message}`);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase) return;
  button.disabled = true;
  button.textContent = "Signing in...";
  showStatus("");
  try {
    const values = new FormData(form);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(values.get("email")).trim(),
      password: String(values.get("password")),
    });
    if (error) throw error;
    if (!await isAdmin()) {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      throw new Error("This account is not authorized to manage this portfolio.");
    }
    window.location.replace("../dashboard/");
  } catch (error) {
    showStatus(error.message || "Sign-in failed. Check your credentials and try again.");
  } finally {
    button.disabled = false;
    button.textContent = "Sign in";
  }
});
