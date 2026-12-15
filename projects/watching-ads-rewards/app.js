import { Client, Storage, ID, Query } from "https://cdn.jsdelivr.net/npm/appwrite@17.0.0/+esm";

const CONFIG = { endpoint: "https://sgp.cloud.appwrite.io/v1", projectId: "watchloop-ads", bucketId: "nature-gallery" };
const client = new Client().setEndpoint(CONFIG.endpoint).setProject(CONFIG.projectId);
const storage = new Storage(client);
const $ = (s) => document.querySelector(s);
let files = [];
let activeFilter = "all";
let selectedPhoto = null;
const safe = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const previewUrl = (id) => storage.getFilePreview({bucketId:CONFIG.bucketId,fileId:id,width:900,height:720,quality:82});
const downloadUrl = (id) => storage.getFileDownload({bucketId:CONFIG.bucketId,fileId:id});
function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),3000);}
function categoryOf(file){const m=(file.name||"").match(/^\[(landscape|flowers|wildlife|other)\]/i);return m?m[1].toLowerCase():"other";}
function captionOf(file){return (file.name||"Nature photograph").replace(/^\[(landscape|flowers|wildlife|other)\]\s*/i,"").replace(/\.[^.]+$/,"").replace(/[-_]/g," ")||"Nature photograph";}
function render(){
 const visible=files.filter(f=>activeFilter==="all"||categoryOf(f)===activeFilter);
 $("#photoCount").textContent=files.length+" "+(files.length===1?"photo":"photos");
 if(!visible.length){$("#galleryGrid").innerHTML='<div class="empty-state"><div class="empty-icon">✿</div><h3>'+(files.length?'No photos in this category yet':'The gallery is waiting for its first photo')+'</h3><p>Be the first to share a beautiful moment from nature.</p><a href="#upload" class="secondary-btn">Upload a photo</a></div>';return;}
 $("#galleryGrid").innerHTML=visible.map(f=>{const cat=categoryOf(f),caption=captionOf(f);return '<button class="photo-card" type="button" data-id="'+safe(f.$id)+'" aria-label="Open '+safe(caption)+'"><img loading="lazy" src="'+previewUrl(f.$id)+'" alt="'+safe(caption)+'"><span class="photo-overlay"><small>'+safe(cat)+'</small><strong>'+safe(caption)+'</strong></span></button>';}).join("");
 document.querySelectorAll(".photo-card").forEach(card=>card.addEventListener("click",()=>openPhoto(card.dataset.id)));
}
async function loadGallery(){
 try{const result=await storage.listFiles({bucketId:CONFIG.bucketId,queries:[Query.limit(100),Query.orderDesc("$createdAt")]});files=result.files||[];render();}
 catch(error){console.error(error);$("#photoCount").textContent="Gallery unavailable";$("#galleryGrid").innerHTML='<div class="empty-state"><div class="empty-icon">!</div><h3>Could not load photos</h3><p>Please refresh the page and try again.</p></div>';}
}
function openPhoto(id){const f=files.find(x=>x.$id===id);if(!f)return;selectedPhoto=f;$("#lightboxImage").src=previewUrl(id);$("#lightboxImage").alt=captionOf(f);$("#lightboxCaption").textContent=captionOf(f);$("#lightbox").hidden=false;document.body.classList.add("modal-open");}
function closePhoto(){$("#lightbox").hidden=true;$("#lightboxImage").src="";document.body.classList.remove("modal-open");selectedPhoto=null;}
$("#closeLightbox").addEventListener("click",closePhoto);
$("#lightbox").addEventListener("click",e=>{if(e.target.id==="lightbox")closePhoto();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closePhoto();});
$("#downloadPhoto").addEventListener("click",()=>{if(selectedPhoto)window.open(downloadUrl(selectedPhoto.$id),"_blank","noopener");});
document.querySelectorAll(".filter").forEach(btn=>btn.addEventListener("click",()=>{document.querySelectorAll(".filter").forEach(b=>b.classList.remove("active"));btn.classList.add("active");activeFilter=btn.dataset.filter;render();}));
$("#photoFile").addEventListener("change",()=>{$("#fileLabel").textContent=$("#photoFile").files[0]?.name||"Choose a photo to upload";});
$("#uploadForm").addEventListener("submit",async e=>{
 e.preventDefault();const file=$("#photoFile").files[0],caption=$("#photoCaption").value.trim(),category=$("#photoCategory").value;
 if(!file)return;
 if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)){ $("#uploadStatus").textContent="Please choose a JPG, PNG, WebP or GIF image.";return;}
 if(file.size>10*1024*1024){$("#uploadStatus").textContent="This file is larger than 10 MB. Please choose a smaller image.";return;}
 const btn=$("#uploadButton");btn.disabled=true;btn.textContent="Uploading…";$("#uploadStatus").textContent="Uploading your photo securely…";
 try{
  const extension=(file.name.split(".").pop()||"jpg").replace(/[^a-z0-9]/gi,"").toLowerCase();
  const renamed=new File([file],"["+category+"] "+caption.replace(/[\\/:*?"<>|]/g,"-")+"."+extension,{type:file.type});
  await storage.createFile({bucketId:CONFIG.bucketId,fileId:ID.unique(),file:renamed});
  $("#uploadForm").reset();$("#fileLabel").textContent="Choose a photo to upload";$("#uploadStatus").textContent="Your photo has been added to the public gallery.";
  activeFilter="all";document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b.dataset.filter==="all"));
  await loadGallery();location.hash="#gallery";toast("Photo uploaded successfully.");
 }catch(error){console.error(error);$("#uploadStatus").textContent=error?.message||"Upload failed. Please try again later.";}
 finally{btn.disabled=false;btn.innerHTML='Upload photo <span>↑</span>';}
});
$("#year").textContent=new Date().getFullYear();
loadGallery();
