import { Client, Storage, ID, Query, Permission, Role } from "https://cdn.jsdelivr.net/npm/appwrite@17.0.0/+esm";

const APPWRITE_ENDPOINT = "https://sgp.cloud.appwrite.io/v1";
const APPWRITE_PROJECT_ID = "6b19636c000facdae95f";
const BUCKET_ID = "6b1965ef0001d1331d35";
const client = new Client().setEndpoint(APPWRITE_ENDPOINT).setProject(APPWRITE_PROJECT_ID);
const storage = new Storage(client);
const app = document.getElementById("app");
let page = "home";
let allFiles = [];
let searchText = "";
let selectedCategory = "All";

const categories = ["Past Papers", "Midterm", "Final", "Quizzes", "Assignments", "Notes", "Other"];
const allowedExtensions = ["pdf","doc","docx","ppt","pptx","xls","xlsx","jpg","jpeg","png"];
const escapeHTML = (value="") => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const prettySize = bytes => bytes < 1024*1024 ? (bytes/1024).toFixed(0)+" KB" : (bytes/1024/1024).toFixed(2)+" MB";
const getCategory = name => {
  const match = name.match(/^\[([^\]]+)\]/);
  return match ? match[1] : "Other";
};
const fileDate = value => value ? new Date(value).toLocaleDateString() : "";

function openPage(next) {
  page = next;
  render();
  window.scrollTo({top:0,behavior:"smooth"});
}
document.querySelectorAll("nav a").forEach(a => a.addEventListener("click", e => {
  e.preventDefault();
  openPage(a.dataset.page);
}));

function homeMarkup() {
  return `
  <section class="hero"><div class="hero-inner">
    <div class="eyebrow">Riphah International University · Sahiwal</div>
    <h1>Riphah Documentary</h1>
    <p>A student resource collection for Riphah Sahiwal documents, past papers, quizzes and assignments. Upload and access study material in one place.</p>
    <div class="hint">Past Papers · Midterm · Final · Quizzes · Assignments</div>
  </div></section>
  <main><section class="section">
    <div class="kicker">Study documents</div>
    <h2>Riphah Sahiwal Past Papers, Quizzes & Assignments</h2>
    <p class="intro">Upload, browse, search and download shared academic documents. No account is required.</p>
    <div class="material"><div><h3>Upload Study Material</h3><p>Share past papers, quizzes, assignments and notes with fellow students.</p></div>
      <div class="actions"><button class="primary" id="choose-upload">Upload Files ↑</button><button class="primary" id="browse-files">Browse / Download ↓</button><input id="file-picker" type="file" multiple hidden accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png"></div>
    </div>
    <div class="file-tools" id="file-tools">
      <div class="kicker">Student library</div><h2>Browse & Download Files</h2>
      <div class="file-filters">
        <input id="file-search" type="search" placeholder="Search by file name or subject..." value="${escapeHTML(searchText)}" aria-label="Search files">
        <select id="category-filter" aria-label="Filter by category">${["All",...categories].map(c=>`<option ${selectedCategory===c?"selected":""}>${c}</option>`).join("")}</select>
        <button class="primary" id="refresh-files">Refresh</button>
      </div>
      <p class="drive-note" id="file-status" role="status">Loading files from the student library…</p>
      <div class="file-list" id="file-list"></div>
      <p class="public-warning">Public student library: uploaded files can be viewed, downloaded and deleted by any visitor. Do not upload private or sensitive documents.</p>
    </div>
    <div class="features">
      <article class="feature"><strong>Riphah Quizzes & Assignments</strong><p>Find shared coursework, class quizzes and assignment documents.</p></article>
      <article class="feature"><strong>Riphah Midterm Past Papers</strong><p>Browse previous midterm examination papers and revision material.</p></article>
      <article class="feature"><strong>Riphah Final Past Papers</strong><p>Browse final examination papers and other student study documents.</p></article>
    </div>
    <div style="margin-top:38px"><h2>About Riphah Documentary</h2><p class="intro">Riphah Documentary is an independent student-created website. It is designed to help students find and share academic resources for Riphah Sahiwal. The website is not an official university website.</p></div>
  </section></main>`;
}

function render() {
  document.querySelectorAll("nav a").forEach(a => a.classList.toggle("active",a.dataset.page===page));
  if (page === "home") {
    app.innerHTML = homeMarkup();
    document.getElementById("choose-upload").addEventListener("click",()=>document.getElementById("file-picker").click());
    document.getElementById("browse-files").addEventListener("click",()=>document.getElementById("file-tools")?.scrollIntoView({behavior:"smooth"}));
    document.getElementById("file-picker").addEventListener("change",uploadSelectedFiles);
    document.getElementById("file-search").addEventListener("input",e=>{searchText=e.target.value;renderFileList();});
    document.getElementById("category-filter").addEventListener("change",e=>{selectedCategory=e.target.value;renderFileList();});
    document.getElementById("refresh-files").addEventListener("click",loadFiles);
    renderFileList();
    if (!allFiles.length) loadFiles();
  } else if (page === "about") {
    app.innerHTML = `<section class="page-hero"><div class="eyebrow">About Riphah Documentary</div><h1>A student-made collection for study resources.</h1><p>Riphah Documentary is an independent student-created website intended to make shared academic documents easier to access. It is not an official Riphah University website.</p></section><main><section class="section"><div class="kicker">Riphah Sahiwal</div><h2>Learning, research and student life.</h2><p class="intro">This website is a simple companion for finding and sharing study resources and documents for students.</p><div class="kicker" style="margin-top:38px">Riphah Sahiwal Library</div><h2>A space for reading and research.</h2><p class="intro">Library photograph supplied for this student website.</p><div class="library"><img src="assets/riphah-library.webp" alt="Riphah Sahiwal library interior"></div></section></main>`;
  } else {
    app.innerHTML = `<section class="page-hero"><div class="eyebrow">The person behind this project</div><h1>Owner / Creator</h1><p>A student-created project to make academic resources easier to access.</p></section><main><section class="section"><div class="owner"><img src="assets/kashif-ali.webp" alt="Kashif Ali"><div><div class="kicker">Founder & Creator</div><h2>Kashif Ali</h2><p class="intro">BS Artificial Intelligence student at Riphah International University, Sahiwal. Full Stack Website Developer, Singer and Writer.</p><div class="chips"><span>BS Artificial Intelligence</span><span>Full Stack Website Developer</span><span>Singer</span><span>Writer</span></div><p class="intro">Created Riphah Documentary to help fellow students access shared study documents in one convenient place.</p></div></div></section></main>`;
  }
}

async function loadFiles() {
  const status = document.getElementById("file-status");
  if (status) status.textContent = "Loading files…";
  try {
    let offset = 0, files = [], pageResult;
    do {
      pageResult = await storage.listFiles({bucketId:BUCKET_ID,queries:[Query.limit(100),Query.offset(offset)]});
      files = files.concat(pageResult.files || []);
      offset += (pageResult.files || []).length;
    } while ((pageResult.files || []).length === 100 && offset < (pageResult.total || 0));
    allFiles = files;
    renderFileList();
  } catch (error) {
    if (status) status.textContent = "Could not load files (" + (error.code || "Appwrite error") + "): " + (error.message || "Check bucket READ permission and website platform settings.");
  }
}

function renderFileList() {
  const list = document.getElementById("file-list");
  const status = document.getElementById("file-status");
  if (!list || !status) return;
  const filtered = allFiles.filter(file => {
    const category = getCategory(file.name || "");
    const matchesText = (file.name || "").toLowerCase().includes(searchText.toLowerCase());
    const matchesCategory = selectedCategory === "All" || category.toLowerCase() === selectedCategory.toLowerCase();
    return matchesText && matchesCategory;
  });
  status.textContent = allFiles.length ? `${filtered.length} file(s) shown · ${allFiles.length} total` : "No files uploaded yet. Be the first to share a study document.";
  if (!filtered.length) {
    list.innerHTML = allFiles.length ? '<div class="empty-files">No matching files found. Try another search or category.</div>' : "";
    return;
  }
  list.innerHTML = filtered.map(file => {
    const safeName = escapeHTML(file.name || "Untitled file");
    const category = escapeHTML(getCategory(file.name || ""));
    return `<article class="file-card">
      <div class="file-icon">▤</div><div class="file-info"><strong>${safeName}</strong><span>${category} · ${prettySize(file.sizeOriginal || 0)} · ${fileDate(file.$createdAt)}</span></div>
      <div class="file-actions"><a class="download-link" href="${storage.getFileDownload({bucketId:BUCKET_ID,fileId:file.$id})}" target="_blank" rel="noopener">Download ↓</a><button class="delete-file" data-id="${escapeHTML(file.$id)}" data-name="${safeName}">Delete</button></div>
    </article>`;
  }).join("");
  list.querySelectorAll(".delete-file").forEach(button=>button.addEventListener("click",()=>deleteFile(button.dataset.id,button.dataset.name)));
}

async function uploadSelectedFiles(event) {
  const input = event.target;
  const files = Array.from(input.files || []);
  if (!files.length) return;
  const category = prompt("Choose category: Past Papers, Midterm, Final, Quizzes, Assignments, Notes, or Other", "Assignments");
  if (category === null) { input.value=""; return; }
  const normalized = categories.find(c=>c.toLowerCase()===category.trim().toLowerCase()) || "Other";
  const status = document.getElementById("file-status");
  for (const file of files) {
    const extension = (file.name.split(".").pop() || "").toLowerCase();
    if (!allowedExtensions.includes(extension)) {
      alert("File type not allowed: " + file.name);
      continue;
    }
    const safeFile = new File([file], `[${normalized}] ${file.name}`, {type:file.type,lastModified:file.lastModified});
    if (status) status.textContent = "Uploading " + file.name + "…";
    try {
      // Generate a fresh Appwrite file ID before every upload.
      const fileId = ID.unique();
      if (typeof fileId !== "string" || !fileId.trim()) {
        throw new Error("Appwrite ID.unique() did not return a valid file ID.");
      }

      await storage.createFile({
        bucketId: BUCKET_ID,
        fileId: fileId,
        file: safeFile,
        permissions: [
          Permission.read(Role.any()),
          Permission.delete(Role.any())
        ]
      });
    } catch (error) {
      alert("Upload failed for " + file.name + ": " + (error.message || "Check Appwrite permissions."));
    }
  }
  input.value = "";
  await loadFiles();
}

async function deleteFile(fileId, fileName) {
  if (!confirm(`Delete "${fileName}" permanently? Any visitor can delete files in this public library.`)) return;
  try {
    await storage.deleteFile({bucketId:BUCKET_ID,fileId});
    allFiles = allFiles.filter(file=>file.$id!==fileId);
    renderFileList();
  } catch (error) {
    alert("Delete failed: " + (error.message || "Check Appwrite delete permissions."));
  }
}

render();