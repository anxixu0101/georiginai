'use strict';
(() => {
  const q = new URLSearchParams(location.search);
  const demo = "https://youtu.be/BEP0GLvBCOI?si=4J8rt4viF4SBDhs2";
  const external = `href="${demo}" target="_blank" rel="noopener noreferrer"`;
  const $ = s => document.querySelector(s);
  const icon = (content, size=22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
  const email = icon('<rect x="2.2" y="4.8" width="19.6" height="14.4" rx="2.7"/><path d="m3 6 9 7 9-7"/>');
  const play = icon('<circle cx="12" cy="12" r="10.1"/><path stroke="none" fill="currentColor" d="M9.35 7.3v9.4L17 12z"/>',24);
  const close = icon('<path d="m6 6 12 12m0-12L6 18"/>');

  const logo = `<a class="logo" href="#top" aria-label="GeOrigin home"><span class="symbol"></span><span>GeOrigin</span></a>`;
  const waitlistLabel = 'Join the Waitlist';
  const waitlistLink = `<a class="action" href="#signup">${email}${waitlistLabel}</a>`;
  const waitlistNav = `<a class="rim" href="#signup">${waitlistLabel}</a>`;
  const watch = (t='Watch on YouTube') => `<a class="watch" ${external} aria-label="Watch the Easing-Point gameplay demo on YouTube in a new tab">${play}${t}</a>`;
  const nav = (left, center, right='') => `<header class="mast"><div class="start">${left}</div>
    <nav id="nav" aria-label="Main">${center}</nav>
    <div class="end">${right}</div></header>`;
  const more = '<a href="#games">Games</a><a href="#demo">Hands-on</a>';
  const otter = (cls='') => `<img class="sprite ${cls}" src="assets/alto/alto-idle.webp" alt="" width="64" height="64">`;
  const screen = '<canvas class="scene" width="320" height="240" aria-hidden="true"></canvas>';
  const ep = () => `<div class="device" role="group" aria-label="Playable Easing-Point">
      <span class="plug"></span>
      <button type="button" class="top-key" aria-label="TOP" aria-keyshortcuts="Space"><span>TOP</span></button>
      <span class="shell"></span>
      <button type="button" class="rocker" aria-label="Move left or right" aria-keyshortcuts="ArrowLeft ArrowRight"><span class="pointer"><span></span></span><span class="cap-ring"></span></button>
      <span class="label" aria-hidden="true">Easing<span>-</span>Po<b>ı</b>nt</span>
      <div class="bezel"></div><div class="display" role="img" aria-label="Alto walking along the town’s market street">${screen}</div>
    </div>`;
  const sparkle = `<svg class="spark" viewBox="0 0 50 62" fill="none" aria-hidden="true"><path d="M25 3C24 22 21 29 3 32C21 34 23 39 25 59C26 40 32 34 47 31C32 29 27 21 25 3Z" fill="#fffef2" stroke="currentColor" stroke-linejoin="round" stroke-width="3.8"/></svg>`;

  // id must match the playable engine in window.EPGames.
  const games = [
    {id:'acid',seconds:12,move:"Move",action:"Fire",name:'Acid Front',genre:'Action',text:'Move through the rail yard. Tap TOP to fire or hold it for repeated shots.'},
    {id:'camera',seconds:10,move:"Switch",action:"Report",name:'Ghost Town Watch',genre:'Observation horror',text:'Switch between six cameras at an abandoned station. Spot what changed and tap to report it.'},
    {id:'block',seconds:10,move:"Slide",action:"Rotate",name:'Block Workshop',genre:'Puzzle',text:'Tap TOP to rotate the piece. Hold TOP to drop it straight down.'}
  ];
  const gamePath = 'assets/games/';
  const alto = {id:'alto',name:'Alto',seconds:9.7,move:'Walk',action:'Say hi'};
  const lineup = [alto,...games];
  window.EPGames = {};
  window.EPshelf = {games,lineup};
  function reel(){
    return `<div class="reel" role="group" aria-label="Game previews">
      ${['Alto', ...games.map(g=>g.name)].map((name,i)=>`<button type="button" aria-label="Show ${name}" data-reel="${i}" title="${name}" aria-pressed="${i===0}"><i></i></button>`).join('')}
      <span class="control-hint"><span class="direction" aria-hidden="true">↔</span> <span data-move>Walk</span> <button type="button" class="hint-top" data-input="top"><b>TOP</b> <span data-action>Say hi</span></button></span>
    </div>`;
  }
  function cartridge(g,i){
    let face = '';
    if(g.id==='camera') face='<img class="desk" src="assets/games/camera-desk.webp" alt=""><img class="camera-type" src="assets/games/camera-type.png" alt="">';
    else face=`<img src="${gamePath}${g.id}-cover.png" alt="">`;
    return `<button type="button" data-game="${i}" class="pick ${g.id}" aria-label="Preview ${g.name}" aria-haspopup="dialog">
       <span class="cart" aria-hidden="true">
         <span class="bodywork">
           <span class="grip"><span class="ridge"></span><b>EP</b><span class="ridge"></span></span>
           <span class="print">${face}</span>
           <span class="feet"><i></i><em></em><i></i></span>
         </span>
       </span>
       <span class="game-name">${g.name}</span>
       <span class="kind">${g.genre}</span>
    </button>`;
  }
  function gameShelf(){
    return `<section id="games" aria-labelledby="shelf-title" class="cartridges">
      <div class="wrap">
       <div class="shelf-top">
        <h2 id="shelf-title">Alto is just the start.</h2>
        <p>Pick a digital cartridge to play. After three seconds without input, the demo takes over.</p>
       </div>
       <div class="collection">${games.map(cartridge).join('')}</div>
      </div>
    </section>`;
  }
  function theater(){
    return `<dialog id="screening" aria-labelledby="screening-title">
      <div class="screening-head">
        <span class="mode"><i></i><span>Auto demo</span></span>
        <div class="play-tools">
          <button class="zoom" aria-label="Enlarge screen" title="Enlarge screen">${icon('<path d="M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6"/>',19)}</button>
          <button data-close aria-label="Close game preview">${close}</button>
        </div>
      </div>
      <div class="projection">${ep()}</div>
      <div class="pad" role="group" aria-label="Game controls">
        <div><button data-input="left" aria-label="Left">←</button><button data-input="right" aria-label="Right">→</button><span data-move></span></div>
        <div><button data-input="top">TOP</button><span data-action></span></div>
      </div>
      <div class="film-notes" aria-live="polite">
        <h2 id="screening-title"></h2><p></p>
      </div>
      <div class="film-list" role="group" aria-label="Change game">${games.map((g,i)=>`<button type="button" class="${g.id}" data-film="${i}"><i></i>${g.name}</button>`).join('')}</div>
    </dialog>`;
  }

  function sunny(){
    return `<section class="hero sunny" id="console">
    ${nav(logo,more,waitlistNav)}
    <div class="blast">
     <div class="pop-copy">
      <h1 aria-label="Easing-Point"><span>Eas<span class="idot">ı</span>ng-</span><span>Point<span class="stop">.</span></span></h1>
      <p>A tiny handheld with original games, a switch to flick, and a little otter named Alto.</p>
      <div class="duo">${waitlistLink}${watch()}</div>
     </div>
     <div class="pop-art">
      <div class="pop-ep">${ep()}</div>${reel()}
      <svg class="rays" viewBox="0 0 99 87" aria-hidden="true"><g stroke="currentColor" fill="none" stroke-width="7" stroke-linecap="round"><path d="M56 56 19 23m65 16-8-34M39 78 6 73"/></g></svg>
      <div class="stars">${sparkle}${sparkle}</div>
      <div class="jot" aria-hidden="true"><svg viewBox="0 0 235 277" preserveAspectRatio="none"><path d="M229 258C48 310 -66 58 84 12M59 5Q71 7 86 11Q76 24 69 34" stroke="currentColor" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Try the switch!</span></div>
     </div>
    </div>
    <div class="tideline" aria-hidden="true">${otter('mascot')}<svg viewBox="0 0 1440 80" preserveAspectRatio="none"><path fill="currentColor" d="M0 33C210 -18 366 11 570 41S970 65 1144 28Q1308 -7 1440 30V80H0Z"/></svg></div>
    </section>`;
  }

  const youtubeLogo = '<svg width="28" height="20" viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" rx="5" fill="#ff0033"/><path fill="white" d="M11 5.5V14.5L19 10Z"/></svg>';
  function handsOn(){
    return `<section id="demo" class="showcase"><div class="wrap">
      <a class="footage" ${external} aria-label="Watch Easing-Point on YouTube in a new tab">
        <img width="1920" height="1080" src="assets/hands-on.webp" loading="lazy" alt="Playing an original game on an Easing-Point prototype">
        <span class="playback" aria-hidden="true">${play}</span>
      </a>
      <div class="instructions">
        <h2>A flick and a tap.</h2>
        <p>Try the switch and the yellow TOP button on this page. You can also play with the arrow keys and space bar.</p>
        <a class="on-air" ${external}>${youtubeLogo} Watch on YouTube</a>
      </div>
    </div></section>`;
  }

  function rest(){
    return `<div class="rest">
    ${gameShelf()}
    ${handsOn()}
    <section class="mail" id="signup" aria-labelledby="waitlist-title">
      <div class="wrap" id="updates"><div>
        <h2 id="waitlist-title">${waitlistLabel}</h2>
        <p>Be the first to know when Easing-Point launches <span class="launch-platform">on <span class="ks-wordmark"><img src="assets/kickstarter.svg" alt="Kickstarter" width="512" height="55"></span>.</span> <span class="early-bird">Early bird spots are limited — get notified the moment we go live.</span></p>
      </div>
      <form data-signup novalidate>
        <div class="fields"><input type="email" aria-label="Your email address" id="email" placeholder="Your email address" required autocomplete="email" aria-describedby="result"><button type="submit">${waitlistLabel}</button></div>
        <p class="form-status" id="result" aria-live="polite"></p>
      </form>
      </div>
    </section>
    <footer class="wrap"><div>${logo}<small>© GeOrigin</small></div><nav aria-label="Footer"><a href="https://discord.gg/s8bqAQeaXa">Discord</a><a href="#top">Back to top</a></nav></footer>
    </div>
    `;
  }
  // A single, self-contained landing page. Keep the original public deep links.
  $('#app').innerHTML = `<main>${sunny()}${rest()}</main>${theater()}`;

  const dialog = $('#screening');
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientY < r.top || event.clientY > r.bottom || event.clientX < r.left || event.clientX > r.right) {
      dialog.close();
    }
  };

  const target = location.hash || (q.get('section') === 'games' ? '#games' : '');
  if (['#demo', '#signup', '#games', '#updates', '#console'].includes(target)) {
    requestAnimationFrame(() => $(target).scrollIntoView({behavior:'instant'}));
  }
})();
