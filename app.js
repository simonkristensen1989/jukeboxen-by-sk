// Jukeboxen by SK v0.8 — Spotify playback on the iPad, shared queue in Supabase.
const CLIENT_ID = "54382174c6dd45c5926fb1325ecb9a5e";
const REDIRECT_URI = window.location.origin + window.location.pathname;
const SCOPES = ["user-read-private","user-read-email","streaming","user-read-playback-state","user-modify-playback-state"];
const $ = id => document.getElementById(id);
let token=null, player=null, deviceId=null, searchTimer=null;
let queueItems=[], currentTrackUri=null, endHandledFor=null, advancing=false, queuePoll=null;
const welcome=$("welcome"), app=$("app");
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$ ("toast").classList.remove("show"),2600)}
function escapeHtml(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function b64url(bytes){return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"")}
async function sha256(v){return await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v))}
async function login(){
  const verifier=b64url(crypto.getRandomValues(new Uint8Array(64))), challenge=b64url(await sha256(verifier)), state=b64url(crypto.getRandomValues(new Uint8Array(16)));
  sessionStorage.setItem("pkce_verifier",verifier);sessionStorage.setItem("oauth_state",state);
  const p=new URLSearchParams({client_id:CLIENT_ID,response_type:"code",redirect_uri:REDIRECT_URI,code_challenge_method:"S256",code_challenge:challenge,state,scope:SCOPES.join(" ")});
  location.href="https://accounts.spotify.com/authorize?"+p.toString();
}
async function handleCallback(){
  const p=new URLSearchParams(location.search), code=p.get("code"), state=p.get("state");
  if(p.get("error")){toast("Spotify-login blev afbrudt: "+p.get("error"));history.replaceState({},"",location.pathname);return}
  if(!code)return;
  if(state!==sessionStorage.getItem("oauth_state")){toast("Sikkerhedskontrollen fejlede. Prøv igen.");return}
  const body=new URLSearchParams({client_id:CLIENT_ID,grant_type:"authorization_code",code,redirect_uri:REDIRECT_URI,code_verifier:sessionStorage.getItem("pkce_verifier")||""});
  const r=await fetch("https://accounts.spotify.com/api/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body});
  const data=await r.json();if(!r.ok)throw new Error(data.error_description||"Kunne ikke hente Spotify-token");
  token=data.access_token;sessionStorage.setItem("spotify_token",token);sessionStorage.setItem("spotify_expiry",Date.now()+data.expires_in*1000);
  history.replaceState({},"",location.pathname);showApp();initPlayer();
}
async function api(path,opts={}){
  if(!token)throw new Error("Forbind Spotify først");
  const r=await fetch("https://api.spotify.com/v1"+path,{...opts,headers:{Authorization:"Bearer "+token,"Content-Type":"application/json",...(opts.headers||{})}});
  if(r.status===204)return null;const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error?.message||"Spotify API-fejl ("+r.status+")");return d;
}
async function loadSharedQueue(){
  const {data,error}=await supabaseClient.from("queue_items").select("id,spotify_uri,title,artist,album_image,duration_ms,position,added_at").order("position",{ascending:true}).order("added_at",{ascending:true});
  if(error)throw error;
  queueItems=(data||[]).map(row=>({id:row.id,uri:row.spotify_uri,name:row.title,artists:row.artist,image:row.album_image||"",duration_ms:row.duration_ms||0,position:row.position}));
  renderQueue();
}
async function startQueuePolling(){if(queuePoll)clearInterval(queuePoll);await loadSharedQueue();queuePoll=setInterval(()=>loadSharedQueue().catch(e=>console.warn("Queue refresh:",e.message)),2500)}
function showApp(){welcome.classList.add("hidden");app.classList.remove("hidden");$("connection").textContent="SPOTIFY TILSLUTTET";$("connection").className="pill online";startQueuePolling().catch(e=>toast("Supabase-kø: "+e.message));listenForAdminControls()}
async function search(q){
  if(!q.trim()){$("results").innerHTML='<div class="empty">Søg efter en kunstner, et nummer eller et album.</div>';return}
  try{$("results").innerHTML='<div class="empty">Søger i Spotify…</div>';const d=await api("/search?"+new URLSearchParams({q,type:"track",limit:"10"}));$("results").innerHTML="";
    if(!d.tracks.items.length){$("results").innerHTML='<div class="empty">Ingen numre fundet.</div>';return}
    d.tracks.items.forEach(t=>{const el=document.createElement("div");el.className="track";const img=t.album.images?.[2]?.url||t.album.images?.[0]?.url||"";el.innerHTML=`<img src="${escapeHtml(img)}" alt=""><div class="track-info"><b></b><small></small></div><button class="add">+ TILFØJ</button>`;el.querySelector("b").textContent=t.name;el.querySelector("small").textContent=t.artists.map(a=>a.name).join(", ")+" · "+t.album.name;const btn=el.querySelector("button");btn.onclick=()=>addTrack({uri:t.uri,name:t.name,artists:t.artists.map(a=>a.name).join(", "),album:t.album.name,image:img,duration_ms:t.duration_ms},btn);$("results").appendChild(el)});
  }catch(e){$("results").innerHTML='<div class="empty">Søgningen fejlede: '+escapeHtml(e.message)+'</div>';toast("Spotify-søgning: "+e.message)}
}
async function addTrack(track,btn){
  if(queueItems.length>=100){toast("Køen er fuld (maks. 100 numre)");return}
  btn.disabled=true;btn.textContent="…";
  const {error}=await supabaseClient.from("queue_items").insert({spotify_uri:track.uri,title:track.name,artist:track.artists,album_image:track.image||null,duration_ms:track.duration_ms||null});
  if(error){btn.disabled=false;btn.textContent="+ TILFØJ";toast("Kunne ikke tilføje nummer: "+error.message);return}
  btn.textContent="✓ TILFØJET";toast("Lagt i fælles kø: "+track.name);loadSharedQueue().catch(()=>{});
}
function renderQueue(){
  $("queue-count").textContent=queueItems.length;const q=$("queue");q.innerHTML="";
  if(!queueItems.length){q.innerHTML='<div class="empty">Køen er tom. Find et nummer ovenfor.</div>';return}
  queueItems.forEach((t,i)=>{const el=document.createElement("div");el.className="track";el.innerHTML=`<img src="${escapeHtml(t.image)}" alt=""><div class="track-info"><b></b><small></small></div><span class="muted">${i+1}</span>`;el.querySelector("b").textContent=t.name;el.querySelector("small").textContent=t.artists;q.appendChild(el)});
}
async function playItem(item,fromUser=false){
  if(!player||!deviceId)throw new Error("Spotify-afspilleren er ikke klar endnu. Vent et øjeblik.");if(fromUser)await player.activateElement();
  await api("/me/player/play?"+new URLSearchParams({device_id:deviceId}),{method:"PUT",body:JSON.stringify({uris:[item.uri]})});currentTrackUri=item.uri;endHandledFor=null;$("now-title").textContent=item.name;$("now-artist").textContent=item.artists;
  if(item.image){$("now-cover").src=item.image;$("now-cover").classList.add("visible");$("cover-empty").style.display="none"}
}
async function playNextFromQueue(fromUser=false){
  if(advancing)return;advancing=true;
  try{
    const {data,error}=await supabaseClient.rpc("jukebox_take_next");if(error)throw error;
    const next=Array.isArray(data)?data[0]:data;
    if(!next){await loadSharedQueue();toast("Køen er tom.");return}
    const item={uri:next.spotify_uri,name:next.title,artists:next.artist,image:next.album_image||""};
    try{await playItem(item,fromUser);toast("Starter: "+item.name)}catch(e){
      const {error:restoreError}=await supabaseClient.from("queue_items").insert({spotify_uri:next.spotify_uri,title:next.title,artist:next.artist,album_image:next.album_image,duration_ms:next.duration_ms});
      if(restoreError)console.error("Kunne ikke lægge nummer tilbage:",restoreError);throw e;
    }
    await loadSharedQueue();
  }catch(e){toast("Kunne ikke starte næste nummer: "+e.message)}finally{advancing=false}
}
async function startQueue(){await playNextFromQueue(true)}
function updateNow(state){if(!state||!state.track_window?.current_track)return;const t=state.track_window.current_track;$("now-title").textContent=t.name;$("now-artist").textContent=t.artists.map(a=>a.name).join(", ");const img=t.album.images?.[0]?.url||"";$("now-cover").src=img;$("now-cover").classList.toggle("visible",!!img);$("cover-empty").style.display=img?"none":"block";const pct=state.duration?100*state.position/state.duration:0;$("progress").style.width=pct+"%";if(currentTrackUri!==t.uri){currentTrackUri=t.uri;endHandledFor=null}}
async function monitorTrack(){if(!player||!currentTrackUri||advancing||endHandledFor===currentTrackUri)return;try{const s=await player.getCurrentState();if(!s||!s.track_window?.current_track)return;const t=s.track_window.current_track;if(t.uri!==currentTrackUri){currentTrackUri=t.uri;endHandledFor=null;return}if(!s.paused&&s.duration>0&&s.position>=s.duration-1100){endHandledFor=t.uri;if(queueItems.length)await playNextFromQueue(false)}}catch(_){}}
function initPlayer(){
  window.onSpotifyWebPlaybackSDKReady=()=>{player=new Spotify.Player({name:"Jukeboxen by SK",getOAuthToken:cb=>cb(token),volume:.8});player.addListener("ready",async({device_id})=>{deviceId=device_id;try{await api("/me/player",{method:"PUT",body:JSON.stringify({device_ids:[deviceId],play:false})});toast("Jukebox-afspilleren er klar")}catch(e){toast("Afspilleren er klar – vælg den som aktiv enhed i Spotify")}});player.addListener("player_state_changed",updateNow);player.addListener("initialization_error",e=>toast("Afspiller: "+e.message));player.addListener("authentication_error",e=>toast("Spotify-login skal fornyes: "+e.message));player.addListener("account_error",e=>toast("Spotify Premium kræves til webafspilleren"));player.addListener("autoplay_failed",()=>toast("Browseren kræver et tryk på Afspil for at fortsætte."));player.connect();setInterval(monitorTrack,700)};
  if(!window.Spotify){const s=document.createElement("script");s.src="https://sdk.scdn.co/spotify-player.js";document.head.appendChild(s)}else window.onSpotifyWebPlaybackSDKReady();
}
$("login").onclick=login;$("query").addEventListener("input",e=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>search(e.target.value),350)});$("clear-search").onclick=()=>{$("query").value="";search("")};$("refresh-queue").onclick=()=>loadSharedQueue().catch(e=>toast(e.message));
$("start-queue").onclick=startQueue;
let controlChannel=null;
function listenForAdminControls(){if(controlChannel)return;controlChannel=supabaseClient.channel("jukebox-control",{config:{private:true}}).on("broadcast",{event:"skip"},()=>{if(player&&deviceId)playNextFromQueue(false);}).subscribe(status=>{if(status==="CHANNEL_ERROR")console.warn("Kunne ikke oprette admin-kontrolkanal")});}

(async()=>{try{await handleCallback();if(!token&&sessionStorage.getItem("spotify_token")&&Number(sessionStorage.getItem("spotify_expiry"))>Date.now()){token=sessionStorage.getItem("spotify_token");showApp();initPlayer()}}catch(e){toast(e.message)}})();
