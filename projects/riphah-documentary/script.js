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
        <input id="file-search" type="search" placeholder="Search exact name, subject, course or related keywords..." value="${escapeHTML(searchText)}" aria-label="Search files">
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
      pageResult = await storage.listFiles(BUCKET_ID,[Query.limit(100),Query.offset(offset)]);
      files = files.concat(pageResult.files || []);
      offset += (pageResult.files || []).length;
    } while ((pageResult.files || []).length === 100 && offset < (pageResult.total || 0));
    allFiles = files;
    renderFileList();
  } catch (error) {
    if (status) status.textContent = "Could not load files (" + (error.code || "Appwrite error") + "): " + (error.message || "Check bucket READ permission and website platform settings.");
  }
}

const relatedTerms = {
  "ai":["artificial intelligence","machine learning","ml","deep learning","neural network"],
  "artificial intelligence":["ai","machine learning","ml","deep learning"],
  "ml":["machine learning","ai","artificial intelligence"],
  "machine learning":["ml","ai","artificial intelligence","deep learning"],
  "dsa":["data structures","algorithms","data structure and algorithms"],
  "data structures":["dsa","algorithms","linked list","stack","queue","tree"],
  "pf":["programming fundamentals","programming","c++"],
  "programming fundamentals":["pf","programming","c++"],
  "oop":["object oriented programming","classes","inheritance","polymorphism"],
  "object oriented programming":["oop","classes","inheritance","polymorphism"],
  "dbms":["database","sql","db"],
  "math":["mathematics","calculus","algebra","derivatives","limits"],
  "calculus":["math","derivatives","integrals","limits"],
  "mid":["midterm","mid term"],"midterm":["mid","mid term"],
  "quiz":["quizzes","mcqs"],"assignment":["assignments","coursework"]
};
function searchScore(file, query) {
  const raw=(file.name||"").toLowerCase();
  const clean=raw.replace(/^\\[[^\\]]+\\]\\s*/,"");
  const category=getCategory(file.name||"").toLowerCase();
  const q=query.toLowerCase().trim();
  if(!q)return 1;
  if(raw.includes(q)||clean.includes(q))return 100;
  const tokens=q.split(/\\s+/).filter(Boolean), expanded=new Set(tokens);
  for(const [term,aliases] of Object.entries(relatedTerms)){
    if(q.includes(term)||tokens.includes(term))aliases.forEach(a=>expanded.add(a));
  }
  const haystack=raw+" "+category;
  let score=0;
  for(const term of expanded)if(term.length>1&&haystack.includes(term))score+=term.includes(" ")?5:3;
  if(tokens.length&&tokens.every(t=>haystack.includes(t)))score+=20;
  return score;
}
function previewFile(file) {
  const ext=(file.name||"").split(".").pop().toLowerCase();
  const url=storage.getFileView(BUCKET_ID,file.$id);
  let body="";
  if(["jpg","jpeg","png","gif","webp"].includes(ext)) body='<img class="preview-image" src="'+url+'" alt="'+escapeHTML(file.name)+'">';
  else if(ext==="pdf") body='<iframe class="preview-frame" src="'+url+'" title="'+escapeHTML(file.name)+'"></iframe>';
  else body='<div class="preview-unavailable"><div class="preview-file-icon">▤</div><h3>Preview not available</h3><p>This file type may not display inside the browser. Download it to open it.</p><a class="download-link" href="'+storage.getFileDownload(BUCKET_ID,file.$id)+'" target="_blank" rel="noopener">Download file ↓</a></div>';
  const modal=document.getElementById("file-preview-modal");
  modal.querySelector(".preview-title").textContent=file.name||"Document preview";
  modal.querySelector(".preview-content").innerHTML=body;
  modal.classList.add("open");modal.setAttribute("aria-hidden","false");document.body.classList.add("modal-open");
}
function closePreview(){
  const modal=document.getElementById("file-preview-modal");if(!modal)return;
  modal.classList.remove("open");modal.setAttribute("aria-hidden","true");
  modal.querySelector(".preview-content").innerHTML="";document.body.classList.remove("modal-open");
}
function renderFileList() {
  const list=document.getElementById("file-list"),status=document.getElementById("file-status");
  if(!list||!status)return;
  const filtered=allFiles.map(file=>({file,score:searchScore(file,searchText)}))
    .filter(x=>x.score>0&&(selectedCategory==="All"||getCategory(x.file.name||"").toLowerCase()===selectedCategory.toLowerCase()))
    .sort((a,b)=>b.score-a.score||new Date(b.file.$createdAt)-new Date(a.file.$createdAt)).map(x=>x.file);
  status.textContent=allFiles.length?filtered.length+" matching file(s) · "+allFiles.length+" total":"No files uploaded yet. Be the first to share a study document.";
  if(!filtered.length){list.innerHTML=allFiles.length?'<div class="empty-files">No matching documents found. Try a subject name, abbreviation or related keyword.</div>':"";return;}
  list.innerHTML=filtered.map(file=>{
    const name=escapeHTML(file.name||"Untitled file"),category=escapeHTML(getCategory(file.name||"")),id=escapeHTML(file.$id);
    return '<article class="file-card" data-open-file="'+id+'" tabindex="0" role="button" aria-label="Open '+name+'">'+
      '<div class="file-icon">▤</div><div class="file-info"><strong>'+name+'</strong><span>'+category+' · '+prettySize(file.sizeOriginal||0)+' · '+fileDate(file.$createdAt)+'</span><small>Click to preview</small></div>'+
      '<div class="file-actions"><a class="download-link" href="'+storage.getFileDownload(BUCKET_ID,file.$id)+'" target="_blank" rel="noopener">Download ↓</a>'+
      '<div class="more-wrap"><button class="more-button" type="button" aria-label="More options" aria-expanded="false">•••</button><div class="more-menu"><button class="delete-file" type="button" data-id="'+id+'" data-name="'+name+'">Delete file</button></div></div></div></article>';
  }).join("");
  list.querySelectorAll("[data-open-file]").forEach(card=>{
    const open=()=>{const file=allFiles.find(x=>x.$id===card.dataset.openFile);if(file)previewFile(file);};
    card.addEventListener("click",e=>{if(e.target.closest("a,button"))return;open();});
    card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open();}});
  });
  list.querySelectorAll(".more-button").forEach(button=>button.addEventListener("click",e=>{
    e.stopPropagation();const wrap=button.closest(".more-wrap");
    list.querySelectorAll(".more-wrap.menu-open").forEach(other=>{if(other!==wrap)other.classList.remove("menu-open");});
    wrap.classList.toggle("menu-open");button.setAttribute("aria-expanded",wrap.classList.contains("menu-open")?"true":"false");
  }));
  list.querySelectorAll(".delete-file").forEach(button=>button.addEventListener("click",e=>{e.stopPropagation();deleteFile(button.dataset.id,button.dataset.name);}));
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

      await storage.createFile(
        BUCKET_ID,
        fileId,
        safeFile,
        [
          Permission.read(Role.any()),
          Permission.delete(Role.any())
        ]
      );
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
    await storage.deleteFile(BUCKET_ID,fileId);
    allFiles = allFiles.filter(file=>file.$id!==fileId);
    renderFileList();
  } catch (error) {
    alert("Delete failed: " + (error.message || "Check Appwrite delete permissions."));
  }
}

document.addEventListener("click",e=>{if(!e.target.closest(".more-wrap"))document.querySelectorAll(".more-wrap.menu-open").forEach(x=>x.classList.remove("menu-open"));if(e.target.matches("[data-close-preview]")||e.target.closest("[data-close-preview]"))closePreview();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closePreview();});
if(!document.getElementById("file-preview-modal"))document.body.insertAdjacentHTML("beforeend",'<div class="preview-modal" id="file-preview-modal" aria-hidden="true"><div class="preview-backdrop" data-close-preview></div><section class="preview-dialog" role="dialog" aria-modal="true" aria-label="File preview"><header class="preview-header"><strong class="preview-title">Document preview</strong><button class="preview-close" type="button" data-close-preview aria-label="Close preview">×</button></header><div class="preview-content"></div></section></div>');
render();
