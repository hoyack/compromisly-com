window.plausible=window.plausible||function(){(window.plausible.q=window.plausible.q||[]).push(arguments);};
const trackConversion=(event)=>window.plausible(event,{props:{path:location.pathname}});
const toggle=document.querySelector('[data-nav-toggle]');
const menu=document.querySelector('[data-nav-menu]');
if(toggle&&menu){toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!open));menu.classList.toggle('open',!open);});}
document.querySelectorAll('[data-year]').forEach(el=>el.textContent=String(new Date().getFullYear()));
document.querySelectorAll('[data-conversion]').forEach(el=>el.addEventListener('click',()=>trackConversion(el.dataset.conversion)));
const conversionParams=new URLSearchParams(location.search);
let trackedView=false;
document.querySelectorAll('[data-conversion-view]').forEach(el=>{if(conversionParams.get(el.dataset.conversionParam)==='1'){trackConversion(el.dataset.conversionView);trackedView=true;}});
if(trackedView)history.replaceState(null,'',location.pathname+location.hash);
