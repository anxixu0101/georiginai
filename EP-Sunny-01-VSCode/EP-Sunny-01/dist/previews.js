'use strict';
(() => {
  const {games,lineup} = window.EPshelf;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const dialog=$('#screening');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const idleSeconds=3;
  const images=new Map();
  function preload(id) {
    if(!images.has(id)){
      const entries=Object.entries(window.EPGames[id].files);
      const ready=Promise.all(entries.map(async ([name,url])=>{
        const img=new Image();
        img.src=url;
        await img.decode();
        return [name,img];
      })).then(Object.fromEntries);
      images.set(id,ready);
      ready.catch(()=>images.delete(id));
    }
    return images.get(id);
  }
  function createDevice(root,isHero) {
    const device=root.querySelector('.device');
    const display=device.querySelector('.display');
    const ctx=device.querySelector('canvas').getContext('2d');
    const topKey=device.querySelector('.top-key');
    const rocker=device.querySelector('.rocker');
    const directionSlots=new Map(), topSlots=new Set();
    const triggers=new Map();
    let index=0, current, game, token=0, pending=[];
    let manual=false, handBack, elapsed=0, repeat=0, topStart=0, nextFire=0, dropped=false;
    let direction=0, pressedFor=0, turnedFor=0;

    function draw() {
      if(!game) return;
      ctx.save();
      ctx.imageSmoothingEnabled=false;
      game.draw(ctx);
      ctx.restore();
    }
    function action(fn,...args) {
      if(game) {game[fn](...args);draw();}
      else pending.push([fn,args]);
    }
    function mode(controlled) {
      manual=controlled;
      root.classList.toggle('in-control',manual);
      if (!isHero) {
        root.querySelector('.mode span').textContent=manual ? 'You’re playing'
          : reduced.matches ? 'Ready to play' : 'Auto demo';
      }
    }
    if (!isHero) reduced.addEventListener('change',()=>mode(manual));
    function claim() {
      // Retry the artwork without losing the pointer that initiated the retry.
      if(display.getAttribute('aria-busy')==='true') loadGame();
      if (!manual) mode(true);
      clearTimeout(handBack);
      elapsed=0;
    }
    // Wall-clock time starts after the last input, even on a slow phone.
    function startIdleTimer() {
      clearTimeout(handBack);
      if(!manual || topSlots.size || directionSlots.size || triggers.size) return;
      handBack=setTimeout(()=>mode(false),idleSeconds*1000);
    }
    function showInput() {
      const turn=direction||turnedFor>0;
      if(!turn) rocker.style.removeProperty('--twist');
      rocker.classList.toggle('engaged',!!turn);
      topKey.classList.toggle('pressed',topSlots.size>0||pressedFor>0);
    }
    function changeDirection(d) {
      if (direction===d) return;
      direction=d;
      if(d) {
        rocker.style.setProperty('--twist',(-d*30)+'deg');
        turnedFor=.16;
        repeat=current.id==='camera' ? .43:.25;
        action('move',d);
      }
      showInput();
    }
    function press(source,kind) {
      claim();
      if(kind==='top'){
        if(topSlots.has(source)) return;
        topSlots.add(source);
        if(topSlots.size===1) {
          pressedFor=.16;
          topStart=performance.now();
          dropped=false;
          nextFire=.21;
          if(current.id!=='block') action('top');
        }
      } else {
        directionSlots.delete(source);
        directionSlots.set(source,kind);
        changeDirection(kind);
      }
      showInput();
    }
    function release(source,cancel=false) {
      if(topSlots.delete(source)) {
        if(topSlots.size===0 && current.id==='block' && !dropped && !cancel) {
          action(performance.now()-topStart>=300?'drop':'top');
        }
      } else if(directionSlots.delete(source)) {
        changeDirection([...directionSlots.values()].pop()||0);
      } else if (!triggers.has(source) && !cancel) return;
      startIdleTimer();
      showInput();
    }
    function clearInput() {
      directionSlots.clear();
      topSlots.clear();
      triggers.forEach(contact=>clearTimeout(contact.delay));
      triggers.clear();
      startIdleTimer();
      pressedFor=turnedFor=direction=0;
      showInput();
    }
    function select(n) {
      clearInput();
      mode(false);
      clearTimeout(handBack);
      elapsed=0;
      index=n;
      current=isHero ? lineup[n] : games[n];
      const {id,name,move,action:verb}=current;
      root.dataset.preview=id;
      root.querySelector('[data-move]').textContent=move;
      root.querySelector('[data-action]').textContent=verb;
      const movement=id==='camera'?'Switch cameras left or right':move+' left or right';
      rocker.setAttribute('aria-label',movement);
      rocker.title=movement+' · tap a side, drag, or use the arrow keys';
      topKey.setAttribute('aria-label','TOP · '+verb);
      topKey.title='TOP · '+verb+' (Space)';
      display.setAttribute('aria-label',name+' interactive demo');
      if(isHero) {
        root.querySelectorAll('[data-reel]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
      } else {
        $('#screening-title').textContent=name;
        $('.film-notes p').textContent=current.text;
        root.querySelectorAll('[data-film]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
      }
      return loadGame();
    }
    async function loadGame() {
      const ticket=++token;
      const {id,name}=current;
      display.removeAttribute('aria-busy');
      pending=[];
      game=null;
      try {
        const assets=await preload(id);
        if(ticket!==token) return;
        game=window.EPGames[id](assets);
        pending.forEach(([fn,args])=>game[fn](...args));
        pending=[];
        draw();
      } catch(err) {
        if (ticket!==token) return;
        console.error('Could not start '+name,err);
        ctx.fillStyle='#101932';ctx.fillRect(0,0,320,240);
        ctx.fillStyle='#ffed9a';ctx.font='15px monospace';
        ctx.fillText('Tap a control to retry',55,126);
        display.setAttribute('aria-busy','true');
      }
    }
    function tick(dt) {
      if(!game) return;
      if(manual && direction && ['block','camera'].includes(current.id)) {
        repeat-=dt;
        if(repeat<=0) {
          game.move(direction);
          repeat=current.id==='camera' ? .42:.135;
        }
      }
      if(manual && topSlots.size) {
        const topTime=(performance.now()-topStart)/1000;
        if(current.id==='block' && !dropped && topTime>=.30) {
          game.drop();
          dropped=true;
        }
        if(current.id==='acid' && topTime>=nextFire) {
          game.top();
          nextFire=topTime+.19;
        }
      }
      if(pressedFor>0||turnedFor>0) {
        pressedFor-=dt; turnedFor-=dt;
        if(pressedFor<=0||turnedFor<=0) showInput();
      }
      if(!manual && reduced.matches) return;
      if(!manual && isHero && (elapsed+=dt)>=current.seconds) {
        select((index+1)%lineup.length);
        return;
      }
      game.update(dt,!manual,direction);
      draw();
    }
    function bind(el,value) {
      el.addEventListener('contextmenu',e=>e.preventDefault());
      el.addEventListener('pointerdown',e=>{
        if(e.button!==0) return;
        const id=e.pointerId;
        el.setPointerCapture(id);
        const rect=el.getBoundingClientRect();
        const center=rect.left+rect.width/2;
        const offset=e.clientX-center;
        const d=value==='rocker' ? (Math.abs(offset)<rect.width*.12 ? 0 : Math.sign(offset)) : value;
        const contact={x:d?center:e.clientX,d,rocker:value==='rocker'};
        triggers.set(id,contact);
        if(d) press(id,d);
        else {
          claim();
          // A center press leaves room to start a drag in either direction.
          contact.delay=setTimeout(()=>{
            if(!contact.d && triggers.get(id)===contact) press(id,contact.d=1);
          },135);
        }
      });
      el.addEventListener('pointermove',e=>{
        const contact=triggers.get(e.pointerId);
        if(!contact?.rocker) return;
        const dx=e.clientX-contact.x;
        if(Math.abs(dx)<5) return;
        clearTimeout(contact.delay);
        const d=Math.sign(dx);
        if(d!==contact.d) {
          contact.d=d;
          press(e.pointerId,d);
        }
      });
      function finish(e) {
        const id=e.pointerId, contact=triggers.get(id);
        if(!contact) return;
        clearTimeout(contact.delay);
        triggers.delete(id);
        const cancel=e.type!=='pointerup';
        if(!contact.d && !cancel) press(id,1);
        release(id,cancel);
      }
      ['pointerup','pointercancel','lostpointercapture'].forEach(type=>el.addEventListener(type,finish));
      el.addEventListener('click',e=>{
        // Assistive technology and the keyboard can activate a button without a pointer.
        if(e.detail!==0 || e.pointerType) return;
        press('activate',value==='rocker'?1:value);
        release('activate');
      });
    }
    bind(rocker,'rocker');
    bind(topKey,'top');
    root.querySelectorAll('[data-input]').forEach(b=>bind(b,{left:-1,right:1,top:'top'}[b.dataset.input]));
    return {select,tick,press,release,clearInput};
  }

  const home=createDevice(hero,true);
  const enlarged=createDevice(dialog,false);
  let inView=true, active=null, lastTime=0, request=0;
  function loop(now) {
    request=0;
    if(!active) return;
    const dt=lastTime?Math.min(.1,Math.max(0,(now-lastTime)/1000)):0;
    lastTime=now;
    active.tick(dt);
    request=requestAnimationFrame(loop);
  }
  function visibility() {
    const next=document.hidden ? null : dialog.open ? enlarged : inView ? home : null;
    if(active!==next) {
      active?.clearInput();
      active=next;
      lastTime=0;
    }
    if(!active) {
      cancelAnimationFrame(request);
      request=0;
    } else if(!request) request=requestAnimationFrame(loop);
  }
  new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting;
    visibility();
  }).observe(hero);
  document.addEventListener('visibilitychange',visibility);
  home.select(0);
  visibility();

  if(!navigator.connection?.saveData) {
    for(const game of games) preload(game.id).catch(()=>{});
  }
  $$('.reel [data-reel]').forEach(button=>{
    button.onclick=()=>home.select(+button.dataset.reel);
  });
  const zoom=$('.zoom'), expand=zoom.innerHTML;
  function enlarge(on) {
    dialog.classList.toggle('large',on);
    const name=on?'Show handheld':'Enlarge screen';
    zoom.title=name;
    zoom.setAttribute('aria-label',name);
    zoom.innerHTML=on?'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6"/></svg>':expand;
  }
  function showCartridge(i) {
    dialog.showModal();
    enlarged.select(i);
    $('.projection .rocker').focus({preventScroll:true});
    visibility();
  }
  $$('.pick').forEach(button=>button.onclick=()=>showCartridge(+button.dataset.game));
  const requested = new URLSearchParams(location.search).get('play');
  const requestedIndex=games.findIndex(g=>g.id===requested);
  if(requestedIndex>=0) showCartridge(requestedIndex);
  $$('.film-list button').forEach(b=>b.onclick=()=>enlarged.select(+b.dataset.film));
  zoom.onclick=$('.projection .display').onclick=event=>{
    enlarge(!dialog.classList.contains('large'));
    // Keep Space mapped to TOP after a pointer click on the zoom button.
    if(event.detail) $('.pad [data-input=top]').focus({preventScroll:true});
  };
  dialog.addEventListener('close',()=>{enlarge(false);visibility();});

  const commands={ArrowLeft:-1,ArrowRight:1,Space:'top'};
  document.addEventListener('keydown',e=>{
    if(!active || e.ctrlKey||e.altKey||e.metaKey || !(e.code in commands)) return;
    if(e.target.closest('input,textarea,select,[contenteditable]')) return;
    if(e.code==='Space' && e.target.closest('button:focus-visible,a:focus-visible') &&
       !e.target.closest('.rocker,.top-key,[data-reel],[data-film],[data-input=top]')) return;
    e.preventDefault();
    if(!e.repeat) active.press(e.code,commands[e.code]);
  });
  document.addEventListener('keyup',e=>active?.release(e.code));
  window.addEventListener('blur',()=>active?.clearInput());
})();
