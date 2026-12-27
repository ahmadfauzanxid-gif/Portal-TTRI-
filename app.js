import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getFirestore,collection,addDoc,getDocs,query,orderBy,serverTimestamp,deleteDoc,doc,getDoc} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {getAuth,signInWithEmailAndPassword,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {firebaseConfig} from "./firebase-config.js";
const categories=[["sejarah","Sejarah Perusahaan"],["portal","Portal Perusahaan"],["organisasi","Struktur Organisasi"],["unit","Unit Kerja dan Divisi Perusahaan"],["pengumuman","Pengumuman dan Pemberitahuan Perusahaan"],["k3","Informasi Keselamatan dan Kesehatan Kerja (K3)"],["kegiatan","Kegiatan Perusahaan dan MCU Tahunan"],["score","Score dan Pencapaian"]];
const $=id=>document.getElementById(id);$("year").textContent=new Date().getFullYear();
$("menuGrid").innerHTML=categories.map(([id,n],i)=>`<button class="menu-card ${i===4?'active':''}" data-cat="${id}"><span class="num">0${i+1}</span><b>${n}</b></button>`).join("");
$("category").innerHTML=categories.map(([id,n])=>`<option value="${id}">${n}</option>`).join("");
let db,auth,posts=[],currentCategory="pengumuman",isAdmin=false;
const configured=firebaseConfig.apiKey&&!firebaseConfig.apiKey.startsWith("ISI_")&&firebaseConfig.projectId&&!firebaseConfig.projectId.startsWith("ISI_");
if(!configured){$("connection").textContent="Firebase belum dikonfigurasi";$("contentList").innerHTML='<p class="muted">Hubungkan proyek Firebase untuk menampilkan informasi online.</p>';}
else{try{const app=initializeApp(firebaseConfig);db=getFirestore(app);auth=getAuth(app);$("connection").textContent="Database online";await loadPosts();onAuthStateChanged(auth,async user=>{
  isAdmin=false;
  if(user){
    try{
      const profile=await getDoc(doc(db,"users",user.uid));
      isAdmin=profile.exists() && profile.data().role==="admin";
      if(!isAdmin) await signOut(auth);
    }catch(e){console.error(e);isAdmin=false;}
  }
  $("loginView").classList.toggle("hidden",isAdmin);
  $("adminView").classList.toggle("hidden",!isAdmin);
  if(isAdmin)renderAdmin();
});}catch(e){$("connection").textContent="Gagal menghubungkan Firebase";console.error(e);}}
async function loadPosts(){if(!db)return;try{const snap=await getDocs(query(collection(db,"portalPosts"),orderBy("createdAt","desc")));posts=snap.docs.map(d=>({id:d.id,...d.data()}));renderPosts();}catch(e){console.error(e);$("contentList").innerHTML='<p class="muted">Belum ada data atau aturan Firestore belum dipasang.</p>';}}
function renderPosts(){const list=posts.filter(p=>p.category===currentCategory);$("contentList").innerHTML=list.length?list.map(p=>`<article class="post"><h3>${esc(p.title||"")}</h3><p>${esc(p.body||"")}</p>${p.imageUrl?`<img src="${esc(p.imageUrl)}" alt="">`:""}<small class="muted">${p.createdAt?.toDate?p.createdAt.toDate().toLocaleString("id-ID"):""}</small></article>`).join(""):'<p class="muted">Belum ada informasi pada menu ini.</p>';$("contentTitle").textContent=categories.find(c=>c[0]===currentCategory)?.[1]||"Informasi";document.querySelectorAll(".menu-card").forEach(b=>b.classList.toggle("active",b.dataset.cat===currentCategory));}
function renderAdmin(){$("adminPosts").innerHTML=posts.map(p=>`<div class="admin-row"><div><b>${esc(p.title||"")}</b><small>${categories.find(c=>c[0]===p.category)?.[1]||p.category||""}</small></div><button class="delete" data-delete="${p.id}">Hapus</button></div>`).join("")||'<p class="muted">Belum ada konten.</p>';}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
document.querySelectorAll(".menu-card").forEach(b=>b.onclick=()=>{currentCategory=b.dataset.cat;renderPosts();});
$("adminOpen").onclick=()=>$("adminModal").classList.remove("hidden");$("closeModal").onclick=()=>$("adminModal").classList.add("hidden");$("adminModal").onclick=e=>{if(e.target===$("adminModal"))$("adminModal").classList.add("hidden");};
$("loginForm").onsubmit=async e=>{e.preventDefault();$("loginError").textContent="";try{await signInWithEmailAndPassword(auth,$("email").value,$("password").value);}catch(err){$("loginError").textContent="Login gagal. Periksa email, password, dan akun admin.";console.error(err);}};
$("logout").onclick=()=>signOut(auth);
$("postForm").onsubmit=async e=>{e.preventDefault();if(!isAdmin)return;const b=e.submitter;b.disabled=true;$("saveStatus").textContent="Menyimpan…";try{await addDoc(collection(db,"portalPosts"),{category:$("category").value,title:$("postTitle").value.trim(),body:$("postBody").value.trim(),imageUrl:$("imageUrl").value.trim(),createdAt:serverTimestamp()});$("postForm").reset();$("saveStatus").textContent="Informasi berhasil disimpan.";await loadPosts();renderAdmin();}catch(err){$("saveStatus").textContent="Gagal menyimpan. Periksa hak akses admin.";console.error(err);}finally{b.disabled=false;}};
$("adminPosts").onclick=async e=>{const id=e.target.dataset.delete;if(!id||!isAdmin)return;if(!confirm("Hapus informasi ini?"))return;try{await deleteDoc(doc(db,"portalPosts",id));await loadPosts();renderAdmin();}catch(err){alert("Tidak dapat menghapus. Periksa hak akses admin.");console.error(err);}};
