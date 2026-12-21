import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getFirestore, collection, getDocs, query, where, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
const firebaseConfig = { apiKey:"AIzaSyD_8Chv32EEbEB379TBWCyL-xK5LBX7fHk", authDomain:"pvavccseller-blog.firebaseapp.com", projectId:"pvavccseller-blog", storageBucket:"pvavccseller-blog.firebasestorage.app", messagingSenderId:"1071944440126", appId:"1:1071944440126:web:e7e4a5c8728a825b4f746f" };
const app=initializeApp(firebaseConfig), db=getFirestore(app), auth=getAuth(app);
let currentUser=null;
const defaultPosts = [
 {id:"guide-start",title:"A Simple Guide to Getting Started Online",category:"Guides",desc:"Useful starting points and practical ideas for building your online knowledge.",content:"This beginner-friendly guide introduces useful ideas for getting started online. Take time to learn the basics, compare reliable information and choose tools that suit your goals.",mark:"GUIDE"},
 {id:"business-basics",title:"Understanding Digital Business Basics",category:"Business",desc:"Explore key concepts that help explain how online businesses work.",content:"Digital businesses use online platforms to share information, connect with customers and provide services. A clear plan, honest communication and good support help build trust.",mark:"BIZ"},
 {id:"finance-basics",title:"Finance Basics: Planning and Managing Money",category:"Finance",desc:"An introductory overview of budgeting, planning and everyday financial concepts.",content:"A budget is a simple plan for income and spending. Understanding needs, setting priorities and keeping clear records can make everyday financial decisions easier.",mark:"FIN"},
 {id:"service-guide",title:"How to Choose a Service That Fits Your Needs",category:"Service",desc:"A practical checklist for comparing services and understanding what is included.",content:"Before choosing a service, read its terms, check what is included, understand the support process and compare reliable information. Avoid sharing sensitive information with untrusted providers.",mark:"HELP"},
 {id:"online-tips",title:"Helpful Tips for Working Online",category:"Guides",desc:"Simple habits and tools that can make online work more organised.",content:"Keep your files organised, use strong unique passwords, check information before relying on it and make time for regular breaks.",mark:"TIPS"},
 {id:"digital-growth",title:"Business Ideas and Digital Growth",category:"Business",desc:"Learn about common approaches to developing a digital business presence.",content:"A useful digital presence starts with clear information about what you offer and who it helps. Publish accurate content and keep contact details current.",mark:"GROW"},
 {id:"finance-terms",title:"Personal Finance Terms Explained",category:"Finance",desc:"A beginner-friendly introduction to common personal finance terms.",content:"Income is money received, expenses are money spent, and savings are money set aside. These basic terms can help when reading about personal finance.",mark:"MONEY"},
 {id:"service-support",title:"Service Information and Support Updates",category:"Service",desc:"Read general information about service features, support and updates.",content:"Check service descriptions carefully and use the official support channel when you need clarification. Keep a record of important service information.",mark:"INFO"},
 {id:"blog-updates",title:"What's New on PvaVccSeller Blog",category:"Updates",desc:"News and updates about articles and improvements on the blog.",content:"Welcome to PvaVccSeller Blog. New articles and helpful updates will be shared here as the site grows.",mark:"NEWS"}
];
const storageKey="pvavccseller_blog_posts_v1";
function slugify(value){return String(value||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,80)||"post"}
function postSlug(post){return post.slug||slugify(post.title)||String(post.id)}
function postUrl(post){return "/Blog/"+encodeURIComponent(postSlug(post))}
function goToBlog(){history.pushState({},"","/Blog/");route();}
function loadPosts(){try{const saved=JSON.parse(localStorage.getItem(storageKey));return Array.isArray(saved)?saved:defaultPosts.slice()}catch(e){return defaultPosts.slice()}}
let posts=[],active="All",page=1;const perPage=9;
const grid=document.getElementById("postGrid"),search=document.getElementById("search"),empty=document.getElementById("empty"),pagination=document.getElementById("pagination");
async function loadCloudPosts(){
 try{const q=query(collection(db,"posts"),where("status","==","published"));const snap=await getDocs(q);posts=snap.docs.map(d=>({id:d.id,...d.data()})).map(p=>({...p,slug:p.slug||slugify(p.title)})).sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));if(posts.length===0)posts=defaultPosts.slice();render();}
 catch(err){console.error(err);document.getElementById("empty").textContent="Could not load posts. Please check Firestore Rules and internet connection.";document.getElementById("empty").classList.remove("hidden");}
}
function firstContentImage(content){const match=String(content||"").match(/<img\b[^>]*src=["'](data:image\/[^"']+|https?:\/\/[^"']+)["'][^>]*>/i);return match?match[1]:""}
function render(){const q=search.value.trim().toLowerCase();const filtered=posts.filter(p=>(active==="All"||p.category===active)&&(`${p.title} ${p.desc} ${p.category}`).toLowerCase().includes(q));const pages=Math.max(1,Math.ceil(filtered.length/perPage));page=Math.min(page,pages);const shown=filtered.slice((page-1)*perPage,page*perPage);grid.innerHTML=shown.map(p=>{const preview=p.image||firstContentImage(p.content);return `<article class="post-card"><a class="post-cover-link" href="${postUrl(p)}"><div class="post-cover">${preview?`<img src="${preview}" alt="${escapeHTML(p.title)}">`:escapeHTML(p.mark||"POST")}</div></a><div class="post-body"><span class="tag">${escapeHTML(p.category)}</span><h3><a class="post-title-link" href="${postUrl(p)}">${escapeHTML(p.title)}</a></h3><p>${escapeHTML(p.desc)}</p><a class="read-more" href="${postUrl(p)}">Read Article →</a></div></article>`}).join("");empty.classList.toggle("hidden",filtered.length!==0);pagination.innerHTML=Array.from({length:pages},(_,i)=>`<button class="page-btn ${page===i+1?"active":""}" data-page="${i+1}">${i+1}</button>`).join("")}
function escapeHTML(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderArticleContent(value){
 const parser=new DOMParser();
 const doc=parser.parseFromString(String(value??""),"text/html");
 const allowed=new Set(["P","BR","STRONG","B","EM","I","U","UL","OL","LI","H2","H3","BLOCKQUOTE","A"]);
 function clean(node){
  [...node.childNodes].forEach(child=>{
   if(child.nodeType===Node.TEXT_NODE)return;
   if(child.nodeType!==Node.ELEMENT_NODE){child.remove();return}
   if(child.tagName==="IMG"){
    const src=child.getAttribute("src")||"";
    if(!src.startsWith("data:image/"))child.remove();
    return;
   }
   if(!allowed.has(child.tagName)){
    child.replaceWith(...child.childNodes);return;
   }
   if(child.tagName==="A"){
    const href=child.getAttribute("href")||"";
    if(!/^(https?:|mailto:|tel:)/i.test(href)){child.replaceWith(...child.childNodes);return}
    child.setAttribute("target","_blank");child.setAttribute("rel","noopener noreferrer");
   }
   [...child.attributes].forEach(attr=>{if(!(child.tagName==="A"&&["href","target","rel"].includes(attr.name)))child.removeAttribute(attr.name)});
   clean(child);
  });
 }
 clean(doc.body);
 return doc.body.innerHTML;
}
function showArticle(slug){
 const p=posts.find(x=>postSlug(x)===slug||x.id===slug);if(!p){document.querySelector("main").classList.remove("hidden");document.getElementById("articleView").classList.add("hidden");return}
 document.querySelector("main").classList.add("hidden");document.getElementById("articleView").classList.remove("hidden");
 document.getElementById("articleCategory").textContent=p.category;
 document.getElementById("articleTitle").textContent=p.title;
 document.getElementById("articleDescription").textContent=p.desc;
 const date=p.date?new Date(p.date):new Date();document.getElementById("articleDate").textContent=date.toLocaleDateString(undefined,{year:"numeric",month:"long",day:"numeric"});
 const words=(p.content||p.desc||"").replace(/<[^>]+>/g," ").trim().split(/\s+/).filter(Boolean).length;document.getElementById("articleReadTime").textContent=Math.max(1,Math.ceil(words/200))+" min read";
 const articleImage=document.getElementById("articleImage");
 const coverImage=p.image||firstContentImage(p.content);
 if(coverImage){articleImage.src=coverImage;articleImage.classList.remove("hidden")}else{articleImage.removeAttribute("src");articleImage.classList.add("hidden")}
 const content=document.getElementById("articleContent");content.innerHTML=renderArticleContent(p.content||p.desc);
 const url=location.href;document.getElementById("shareWhatsApp").href="https://wa.me/?text="+encodeURIComponent(p.title+" "+url);document.getElementById("shareTelegram").href="https://t.me/share/url?url="+encodeURIComponent(url)+"&text="+encodeURIComponent(p.title);
 document.getElementById("copyArticleLink").onclick=async()=>{try{await navigator.clipboard.writeText(location.href);document.getElementById("copyArticleLink").textContent="Copied!"}catch(e){prompt("Copy this article link:",location.href)}};
 const index=posts.findIndex(x=>x.id===p.id),prev=posts[index+1],next=posts[index-1];document.getElementById("articlePrevNext").innerHTML=`${prev?`<a href="${postUrl(prev)}"><small>PREVIOUS ARTICLE</small><b>${escapeHTML(prev.title)}</b></a>`:"<span></span>"}${next?`<a class="next" href="${postUrl(next)}"><small>NEXT ARTICLE</small><b>${escapeHTML(next.title)}</b></a>`:"<span></span>"}`;
 const related=posts.filter(x=>x.id!==p.id).sort((a,b)=>(a.category===p.category?0:1)-(b.category===p.category?0:1)).slice(0,3);document.getElementById("relatedPosts").innerHTML=related.map(x=>{const img=x.image||firstContentImage(x.content);return `<a class="related-card" href="${postUrl(x)}"><div class="related-cover">${img?`<img src="${img}" alt="">`:escapeHTML(x.mark||"POST")}</div><div><small>${escapeHTML(x.category)}</small><b>${escapeHTML(x.title)}</b></div></a>`}).join("");
 window.scrollTo(0,0)
}
function route(){
 const hash=decodeURIComponent(location.hash),path=decodeURIComponent(location.pathname);
 if(hash.startsWith("#admin")){document.querySelector("main").classList.remove("hidden");document.getElementById("articleView").classList.add("hidden");if(currentUser){document.getElementById("admin").classList.remove("hidden");document.getElementById("admin").scrollIntoView({behavior:"smooth"})}else{document.getElementById("admin").classList.add("hidden");openModal("signin")}return}
 document.getElementById("admin").classList.add("hidden");
 const match=path.match(/^\/Blog\/([^/]+)\/?$/i);
 if(match){showArticle(decodeURIComponent(match[1]));return}
 document.querySelector("main").classList.remove("hidden");document.getElementById("articleView").classList.add("hidden");
 if(path==="/"||path==="/index.html"){history.replaceState({},"","/Blog/ ".trim());}
 if(hash==="#posts"||hash==="#about"||hash==="#contact"){const target=document.querySelector(hash);if(target)target.scrollIntoView({behavior:"smooth"})}
}
document.getElementById("categories").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(!b)return;active=b.dataset.category;page=1;document.querySelectorAll(".category").forEach(x=>x.classList.toggle("active",x===b));render()});
search.addEventListener("input",()=>{page=1;render()});pagination.addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(!b)return;page=Number(b.dataset.page);render()});
document.getElementById("backToPosts").onclick=()=>{history.pushState({},"","/Blog/");route();window.scrollTo(0,0)};
document.getElementById("postForm").addEventListener("submit",async e=>{
 e.preventDefault();
 const button=document.getElementById("publishPost"), message=document.getElementById("adminMessage");
 const title=document.getElementById("postTitle").value.trim(),category=document.getElementById("postCategory").value,desc=document.getElementById("postDesc").value.trim(),editor=document.getElementById("postContentEditor");
 const content=editor.innerHTML.trim();document.getElementById("postContent").value=content;
 const file=document.getElementById("postImage").files[0];
 if(!title||!desc||!editor.innerText.trim()){message.textContent="Please fill in the title, description and article content.";return}
 if(file&&file.size>1500000){message.textContent="Choose an image smaller than 1.5 MB.";return}
 button.disabled=true;button.textContent="Saving...";
 try{
  if(!currentUser)throw new Error("Please sign in with your admin account first.");
  let image="";
  if(file){if(file.size>500000)throw new Error("Please use a featured image smaller than 500 KB.");image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error("Could not read the image."));reader.readAsDataURL(file)})}
  let slug=slugify(title);if(posts.some(p=>postSlug(p)===slug))slug+="-"+Date.now().toString(36);
  const newPost={title,slug,category,desc,content,image,date:new Date().toISOString(),mark:category.toUpperCase(),status:"published",authorUid:currentUser.uid,createdAt:serverTimestamp()};
  await addDoc(collection(db,"posts"),newPost);
  await loadCloudPosts();e.target.reset();editor.innerHTML="";document.getElementById("inlineImageUpload").value="";message.textContent="Published successfully. Everyone can now view this post.";
 }catch(err){message.textContent=err.message||"Could not save. Please try again."}
 finally{button.disabled=false;button.textContent="Save Post"}
});
const contentEditor=document.getElementById("postContentEditor");
const inlineImageButton=document.getElementById("addInlineImage");
const inlineImageInput=document.getElementById("inlineImageUpload");
// Keep the editor selection when the toolbar image button is pressed.
inlineImageButton.addEventListener("mousedown",e=>e.preventDefault());
inlineImageButton.addEventListener("click",()=>inlineImageInput.click());
inlineImageInput.addEventListener("change",()=>{
 const file=inlineImageInput.files&&inlineImageInput.files[0];
 if(!file)return;
 const message=document.getElementById("adminMessage");
 if(!file.type.startsWith("image/")){message.textContent="Please choose an image file.";inlineImageInput.value="";return;}
 if(file.size>300000){message.textContent="Choose an image smaller than 300 KB.";inlineImageInput.value="";return;}
 const reader=new FileReader();
 reader.onload=()=>{
  contentEditor.focus();
  document.execCommand("insertHTML",false,`<img src="${reader.result}" alt="Article image" style="max-width:100%;height:auto">`);
  message.textContent="Image added to the article. Save the post to keep it.";
  inlineImageInput.value="";
 };
 reader.onerror=()=>{message.textContent="Could not read the selected image.";inlineImageInput.value="";};
 reader.readAsDataURL(file);
});
document.querySelectorAll(".editor-toolbar [data-command]").forEach(button=>{
 button.addEventListener("click",()=>{contentEditor.focus();document.execCommand(button.dataset.command,false,null)});
});
document.getElementById("insertLink").addEventListener("click",()=>{
 contentEditor.focus();
 const url=prompt("Paste a full link (https://..., https://wa.me/..., or https://t.me/...):");
 if(!url)return;
 let href=url.trim();
 if(/^www\./i.test(href))href="https://"+href;
 if(!/^(https?:|mailto:|tel:)/i.test(href)){alert("Please enter a valid https://, mailto: or tel: link.");return}
 const selection=window.getSelection();
 const label=selection&&selection.toString().trim();
 const text=label||href;
 document.execCommand("insertHTML",false,`<a href="${href.replace(/&/g,"&amp;").replace(/"/g,"&quot;")}" target="_blank" rel="noopener noreferrer">${text.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}</a>`);
});
document.getElementById("removeFormat").addEventListener("click",()=>{contentEditor.focus();document.execCommand("removeFormat",false,null)});
const modal=document.getElementById("authModal");let authMode="signin";
function openModal(mode){authMode=mode;document.getElementById("modalTitle").textContent=mode==="signup"?"Create Account":"Sign In";document.getElementById("authSubmit").textContent=mode==="signup"?"Create Account":"Sign In";document.getElementById("authMessage").textContent="";modal.classList.remove("hidden");}
document.getElementById("signIn").onclick=()=>openModal("signin");document.getElementById("signUp").onclick=()=>openModal("signup");document.getElementById("closeModal").onclick=()=>modal.classList.add("hidden");
document.getElementById("authForm").addEventListener("submit",async e=>{e.preventDefault();const msg=document.getElementById("authMessage"),email=document.getElementById("authEmail").value.trim(),password=document.getElementById("authPassword").value;const btn=document.getElementById("authSubmit");btn.disabled=true;try{if(authMode==="signup"){await createUserWithEmailAndPassword(auth,email,password);msg.textContent="Account created. Admin publishing access is limited to the UID allowed in Firestore Rules.";}else{await signInWithEmailAndPassword(auth,email,password);msg.textContent="Signed in successfully.";setTimeout(()=>modal.classList.add("hidden"),700);}}catch(err){msg.textContent=err.code==="auth/invalid-credential"?"Email or password is incorrect.":err.message;}finally{btn.disabled=false;}});
onAuthStateChanged(auth,user=>{currentUser=user;const adminLink=document.querySelector('nav a[href="#admin"]');adminLink.style.display="inline-block";document.getElementById("admin").classList.toggle("hidden",!user);const authBox=document.querySelector(".auth");authBox.innerHTML=user?'<span style="font-size:12px;color:inherit">'+escapeHTML(user.email||"Signed in")+'</span><button class="ghost" id="signOut">Sign Out</button>':'<button class="ghost" id="signIn">Sign In</button><button class="gold" id="signUp">Sign Up</button>';const si=document.getElementById("signIn"),su=document.getElementById("signUp"),so=document.getElementById("signOut");if(si)si.onclick=()=>openModal("signin");if(su)su.onclick=()=>openModal("signup");if(so)so.onclick=async()=>{await signOut(auth);location.hash="posts";};});
document.getElementById("year").textContent=new Date().getFullYear();window.addEventListener("hashchange",route);window.addEventListener("popstate",route);render();route();loadCloudPosts().then(route);