// The bookmark the player drags to their bookmarks bar.
//
// BGA's pages only run scripts from BGA's own sites, inline code and blob:
// URLs (their Content-Security-Policy), so the bookmark can't load bga-link.js
// from the tracker's site. Instead it opens the tracker tab (or finds the one it
// opened before) while the click still counts as the player's, asks the tracker
// for the script by postMessage, and runs the code the tracker's site sends as a
// blob: script. A fix to the script still never needs a new bookmark.
export function bookmarkletFor(trackerUrl) {
  const url = `'${trackerUrl.replace(/['\\]/g, '')}'`
  const code = `(()=>{var u=${url},o=new URL(u).origin,a='iberia-infection-tracker',w=window.open('',a);` +
    `if(!w)return alert('Allow pop-ups from BGA, then click the bookmark again.');` +
    `try{if(w.location.href==='about:blank')w.location.href=u}catch(e){}` +
    `window.iberiaTrackerTab=w;window.iberiaTrackerUrl=u;` +
    `if(window.iberiaTrackerLink)return window.iberiaTrackerLink.relink();` +
    `if(!window.iberiaTrackerLoading){window.iberiaTrackerLoading=1;` +
    `window.addEventListener('message',function l(e){var d=e.data;if(e.origin!==o||!d||d.app!==a)return;` +
    `if(d.kind==='ready')e.source.postMessage({app:a,kind:'want-script'},o);` +
    `if(d.kind==='script'){window.removeEventListener('message',l);var s=document.createElement('script');` +
    `s.src=URL.createObjectURL(new Blob([d.code],{type:'text/javascript'}));document.head.appendChild(s)}})}` +
    `w.postMessage({app:a,kind:'want-script'},o)})()`
  return `javascript:${encodeURIComponent(code)}`
}
