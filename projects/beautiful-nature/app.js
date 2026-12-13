const photos=[
 {src:"https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1800&q=90",title:"Where the earth meets the sky"},
 {src:"https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1800&q=90",title:"A quiet woodland"},
 {src:"https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1800&q=90",title:"Rhythm of the ocean"},
 {src:"https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1800&q=90",title:"Above the clouds"},
 {src:"https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=1800&q=90",title:"Into the green"},
 {src:"https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=1800&q=90",title:"Nature in motion"},
 {src:"https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1800&q=90",title:"A world of stillness"},
 {src:"https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1800&q=90",title:"Where the sea begins"}
];
const viewer=document.getElementById("viewer"),viewerImage=document.getElementById("viewerImage"),caption=document.getElementById("viewerCaption"),download=document.getElementById("downloadPhoto");
let current=0;
function showPhoto(index){current=(index+photos.length)%photos.length;const p=photos[current];viewerImage.src=p.src;viewerImage.alt=p.title;caption.textContent=p.title;download.href=p.src;if(!viewer.open)viewer.showModal();}
document.querySelectorAll(".photo-open").forEach(btn=>btn.addEventListener("click",()=>showPhoto(Number(btn.dataset.index))));
document.getElementById("closeViewer").addEventListener("click",()=>viewer.close());
document.getElementById("prevPhoto").addEventListener("click",()=>showPhoto(current-1));
document.getElementById("nextPhoto").addEventListener("click",()=>showPhoto(current+1));
viewer.addEventListener("click",e=>{if(e.target===viewer)viewer.close();});
document.addEventListener("keydown",e=>{if(!viewer.open)return;if(e.key==="ArrowLeft")showPhoto(current-1);if(e.key==="ArrowRight")showPhoto(current+1);});
document.querySelectorAll(".filter").forEach(btn=>btn.addEventListener("click",()=>{document.querySelectorAll(".filter").forEach(b=>b.classList.remove("active"));btn.classList.add("active");const filter=btn.dataset.filter;document.querySelectorAll(".photo-card").forEach(card=>card.hidden=filter!=="all"&&card.dataset.category!==filter);}));
document.getElementById("year").textContent=new Date().getFullYear();