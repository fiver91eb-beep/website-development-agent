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
let selectedCategory = "";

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
        <input id="file-search" type="search" placeholder="Search quizzes, assignments, past papers..." value="${escapeHTML(searchText)}" aria-label="Search documents">
        <button class="primary" id="refresh-files">Refresh</button>
      </div>
      <p class="drive-note" id="file-status" role="status">Loading files from the student library…</p>
      <div class="file-list" id="file-list"></div>
      <p class="public-warning">Public student library: uploaded files can be viewed, downloaded and deleted by any visitor. Do not upload private or sensitive documents.</p>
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
  "quiz":["quizzes","mcq","mcqs"],"quizzes":["quiz","mcq","mcqs"],
  "assignment":["assignments","coursework"],"assignments":["assignment","coursework"],
  "final":["final exam","final paper"],"past paper":["past papers","previous paper","previous papers"]
};
function normalizeSearchText(value="") {
  return String(value).toLowerCase()
    .replace(/^\\[[^\\]]+\\]\\s*/,"")
    .replace(/\\.(pdf|docx?|pptx?|xlsx?|jpe?g|png)$/i,"")
    .replace(/[^a-z0-9+#]+/g," ")
    .trim()
    .replace(/\\s+/g," ");
}
function editDistance(a,b) {
  if(Math.abs(a.length-b.length)>1)return 2;
  let prev=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const row=[i];
    for(let j=1;j<=b.length;j++){
      row[j]=Math.min(row[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
    }
    if(Math.min(...row)>1)return 2;
    prev=row;
  }
  return prev[b.length];
}
function searchScore(file, query) {
  const original=String(file.name||"");
  const title=normalizeSearchText(original);
  const legacyCategory=normalizeSearchText(getCategory(original));
  const q=normalizeSearchText(query);
  if(!q)return 1;
  const haystack=(title+" "+legacyCategory).trim();
  if(haystack.includes(q))return 1000+q.length;

  const queryTokens=q.split(" ").filter(Boolean);
  const titleTokens=[...new Set(haystack.split(" ").filter(Boolean))];
  const expanded=new Set(queryTokens);
  for(const token of queryTokens){
    for(const [term,aliases] of Object.entries(relatedTerms)){
      if(token===term || term.split(" ").includes(token)) aliases.forEach(alias=>{
        normalizeSearchText(alias).split(" ").forEach(word=>expanded.add(word));
      });
    }
  }

  let matched=0,score=0;
  for(const token of expanded){
    if(token.length<2)continue;
    let best=0;
    for(const word of titleTokens){
      if(word===token){best=10;break;}
      if(word.startsWith(token)||token.startsWith(word)){best=Math.max(best,6);continue;}
      if(token.length>=4&&word.length>=4&&editDistance(token,word)===1)best=Math.max(best,3);
    }
    if(best){matched++;score+=best;}
  }
  const originalTokenCount=queryTokens.length;
  const directMatches=queryTokens.filter(token=>titleTokens.some(word=>word===token||word.startsWith(token)||token.startsWith(word))).length;
  if(directMatches===originalTokenCount)score+=originalTokenCount*12;
  if(directMatches===0&&matched===0)return 0;
  // Require the main words in a multi-word query to match; aliases may improve ranking but cannot create unrelated results.
  if(originalTokenCount>1&&directMatches<originalTokenCount)return 0;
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
  modal.querySelector(".preview-download").href=storage.getFileDownload(BUCKET_ID,file.$id);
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
  const query=searchText.trim();
  const filtered=allFiles
    .map(file=>({file,score:searchScore(file,query)}))
    .filter(x=>x.score>0)
    .sort((a,b)=>b.score-a.score||new Date(b.file.$createdAt)-new Date(a.file.$createdAt))
    .map(x=>x.file);
  status.textContent=query
    ? (filtered.length ? filtered.length+" matching document(s) found." : "No document found.")
    : (filtered.length ? "Showing uploaded documents. Type to search." : "No documents uploaded yet.");
  if(!filtered.length){
    list.innerHTML='<div class="empty-files">'+(query?'No document found. Try a different search.':'No documents uploaded yet.')+'</div>';
    return;
  }
  list.innerHTML=filtered.map(file=>{
    const visibleName=String(file.name||"Untitled file").replace(/^\\[[^\\]]+\\]\\s*/,"");
    const name=escapeHTML(visibleName),id=escapeHTML(file.$id);
    return '<article class="file-card" data-open-file="'+id+'" tabindex="0" role="button" aria-label="Open '+name+'"><div class="file-icon">▤</div><div class="file-info"><strong>'+name+'</strong><span>'+prettySize(file.sizeOriginal||0)+' · '+fileDate(file.$createdAt)+'</span><small>Click to open</small></div><span class="file-open-arrow">Open ›</span></article>';
  }).join("");
  list.querySelectorAll("[data-open-file]").forEach(card=>{const open=()=>{const file=allFiles.find(x=>x.$id===card.dataset.openFile);if(file)previewFile(file);};card.addEventListener("click",open);card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open();}});});
}
function askDocumentName(file) {
  return new Promise(resolve => {
    let modal = document.getElementById("document-name-modal");
    if (!modal) {
      document.body.insertAdjacentHTML("beforeend", `
        <div class="name-modal" id="document-name-modal" aria-hidden="true">
          <div class="name-modal-backdrop"></div>
          <section class="name-modal-card" role="dialog" aria-modal="true" aria-labelledby="document-name-heading">
            <div class="name-modal-kicker">Before uploading</div>
            <h3 id="document-name-heading">Document ka naam likhein</h3>
            <p>File upload hone se pehle uska naam yahan enter karein.</p>
            <label class="name-modal-label" for="document-custom-name">Document name</label>
            <div class="name-input-wrap"><input id="document-custom-name" type="text" autocomplete="off" placeholder="e.g. Quiz DSA Midterm"><span id="document-name-extension"></span></div>
            <div class="name-modal-error" id="document-name-error" role="alert"></div>
            <div class="name-modal-actions">
              <button type="button" class="name-cancel" id="document-name-cancel">Cancel</button>
              <button type="button" class="name-confirm" id="document-name-confirm">Continue to upload</button>
            </div>
          </section>
        </div>`);
      modal = document.getElementById("document-name-modal");
    }
    const field = modal.querySelector("#document-custom-name");
    const extensionLabel = modal.querySelector("#document-name-extension");
    const error = modal.querySelector("#document-name-error");
    const extension = (file.name.split(".").pop() || "").toLowerCase();
    field.value = file.name.replace(/\\.[^.]+$/, "");
    extensionLabel.textContent = "." + extension;
    error.textContent = "";
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("name-modal-open");
    const finish = value => {
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("name-modal-open");
      document.getElementById("document-name-confirm").removeEventListener("click", confirm);
      document.getElementById("document-name-cancel").removeEventListener("click", cancel);
      field.removeEventListener("keydown", keydown);
      resolve(value);
    };
    const confirm = () => {
      const clean = field.value.trim().replace(/[\\\\/:*?"<>|]+/g, " ").replace(/\\s+/g, " ");
      if (!clean) {
        error.textContent = "Please document ka naam likhein.";
        field.focus();
        return;
      }
      finish(clean);
    };
    const cancel = () => finish(null);
    const keydown = e => {
      if (e.key === "Enter") { e.preventDefault(); confirm(); }
      if (e.key === "Escape") { e.preventDefault(); cancel(); }
    };
    document.getElementById("document-name-confirm").addEventListener("click", confirm);
    document.getElementById("document-name-cancel").addEventListener("click", cancel);
    field.addEventListener("keydown", keydown);
    setTimeout(() => { field.focus(); field.select(); }, 50);
  });
}

async function uploadSelectedFiles(event) {
  const input = event.target;
  const files = Array.from(input.files || []);
  if (!files.length) return;
  const status = document.getElementById("file-status");
  for (const file of files) {
    const extension = (file.name.split(".").pop() || "").toLowerCase();
    if (!allowedExtensions.includes(extension)) {
      alert("File type not allowed: " + file.name);
      continue;
    }

    // Pause here until the user enters and confirms a document name.
    const cleanTitle = await askDocumentName(file);
    if (cleanTitle === null) continue;
    const namedFile = new File([file], cleanTitle + "." + extension, {
      type: file.type,
      lastModified: file.lastModified
    });

    if (status) status.textContent = "Uploading " + namedFile.name + "…";
    try {
      const fileId = ID.unique();
      if (typeof fileId !== "string" || !fileId.trim()) {
        throw new Error("Appwrite ID.unique() did not return a valid file ID.");
      }
      await storage.createFile(
        BUCKET_ID,
        fileId,
        namedFile,
        [
          Permission.read(Role.any()),
          Permission.delete(Role.any())
        ]
      );
    } catch (error) {
      alert("Upload failed for " + namedFile.name + ": " + (error.message || "Check Appwrite permissions."));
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
if(!document.getElementById("file-preview-modal"))document.body.insertAdjacentHTML("beforeend",'<div class="preview-modal" id="file-preview-modal" aria-hidden="true"><div class="preview-backdrop" data-close-preview></div><section class="preview-dialog" role="dialog" aria-modal="true" aria-label="File preview"><header class="preview-header"><strong class="preview-title">Document preview</strong><div class="preview-controls"><a class="preview-download" href="#" download>Download ↓</a><button class="preview-close" type="button" data-close-preview aria-label="Close preview">×</button></div></header><div class="preview-content"></div></section></div>');
render();
