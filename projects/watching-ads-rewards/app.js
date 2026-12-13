import { Client, Account, TablesDB, Query, ID } from "https://cdn.jsdelivr.net/npm/appwrite@17.0.0/+esm";

const CONFIG = {
  endpoint: "https://sgp.cloud.appwrite.io/v1",
  projectId: "watchloop-ads",
  databaseId: "adsdb",
  tableId: "ad_completions"
};

const client = new Client().setEndpoint(CONFIG.endpoint).setProject(CONFIG.projectId);
const account = new Account(client);
const tablesDB = new TablesDB(client);
const $ = (selector) => document.querySelector(selector);
let mode = "login";
let currentUser = null;

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  window.setTimeout(() => el.classList.remove("show"), 2600);
}
function setError(message = "") { $("#authError").textContent = message; }
function setBusy(busy) {
  $("#authSubmit").disabled = busy;
  $("#authSubmit").textContent = busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account";
}
function setMode(nextMode) {
  mode = nextMode;
  document.querySelectorAll(".tab").forEach((button) => button.classList.toggle("active", button.dataset.tab === mode));
  $("#nameLabel").hidden = mode === "login";
  $("#nameInput").required = mode === "signup";
  $("#passwordInput").autocomplete = mode === "login" ? "current-password" : "new-password";
  $("#authHint").textContent = mode === "login"
    ? "Sign in with your Ads Watch account."
    : "Your account is created securely by Appwrite. Use a valid email and a password of at least 8 characters.";
  setError();
  setBusy(false);
}
document.querySelectorAll(".tab").forEach((button) => button.addEventListener("click", () => setMode(button.dataset.tab)));

function showAuth() {
  currentUser = null;
  $("#appView").hidden = true;
  $("#authView").hidden = false;
  $("#logoutBtn").hidden = true;
}
async function showDashboard(user) {
  currentUser = user;
  $("#authView").hidden = true;
  $("#appView").hidden = false;
  $("#logoutBtn").hidden = false;
  $("#welcomeTitle").textContent = "Welcome, " + (user.name || "User");
  $("#userEmail").textContent = user.email;
  $("#avatar").textContent = (user.name || user.email || "U").slice(0, 1).toUpperCase();
  await loadVerifiedActivity();
}
function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}
async function loadVerifiedActivity() {
  if (!currentUser) return;
  try {
    const result = await tablesDB.listRows({
      databaseId: CONFIG.databaseId,
      tableId: CONFIG.tableId,
      queries: [Query.equal("userId", currentUser.$id), Query.limit(100)]
    });
    const rows = result.rows || [];
    const verified = rows.filter((row) => row.status === "verified");
    const pending = rows.filter((row) => row.status === "pending");
    $("#verifiedCount").textContent = String(verified.length);
    $("#pendingCount").textContent = String(pending.length);
    $("#history").innerHTML = verified.length
      ? verified.slice(-8).reverse().map((row) => {
          const date = row.completedAt ? new Date(row.completedAt).toLocaleString() : "—";
          return '<div class="history-item"><span>' + safeText(row.campaignId || "Ad completion") + '</span><span>' + safeText(date) + '</span><span>Verified</span></div>';
        }).join("")
      : '<div class="empty-history">No verified activity records yet.</div>';
  } catch (error) {
    // Rows remain private. A trusted provider callback must create per-user read permissions.
    $("#verifiedCount").textContent = "0";
    $("#pendingCount").textContent = "0";
    $("#history").innerHTML = '<div class="empty-history">Verified records will appear here when secure provider verification is configured.</div>';
    console.info("Activity is not available yet:", error?.message || error);
  }
}
$("#authForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  setError();
  const email = $("#emailInput").value.trim().toLowerCase();
  const password = $("#passwordInput").value;
  const name = $("#nameInput").value.trim();
  if (password.length < 8) { setError("Password must contain at least 8 characters."); return; }
  setBusy(true);
  try {
    if (mode === "signup") await account.create({ userId: ID.unique(), email, password, name });
    await account.createEmailPasswordSession({ email, password });
    const user = await account.get();
    $("#passwordInput").value = "";
    await showDashboard(user);
    toast(mode === "signup" ? "Account created successfully." : "Signed in successfully.");
  } catch (error) {
    setError(error?.message || "Something went wrong. Please try again.");
  } finally { setBusy(false); }
});
$("#logoutBtn").addEventListener("click", async () => {
  try { await account.deleteSession({ sessionId: "current" }); }
  catch (error) { console.info("Session was already closed:", error?.message || error); }
  showAuth();
  toast("You have been logged out.");
});
async function initialize() {
  setMode("login");
  try { await showDashboard(await account.get()); }
  catch { showAuth(); }
}
initialize();
