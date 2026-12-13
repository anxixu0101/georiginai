'use strict';
(() => {
  const rooms = ['WEST HALL', 'WAITING ROOM', 'LOST & FOUND', 'SERVICE ROOM', 'PLATFORM', 'EXIT GATE'];
  // Native frame lengths, in seconds. The final footprints stay visible.
  const lengths = [
    [.85, .26, 1.10, .35], null, null, [.40, .28, .32, .47, .22, .34],
    [1.07, .36, .68, .31], [.25, .25, .30, .50]
  ];
  const two = n => String(n).padStart(2, '0');
  const step = c => c === ':' ? 6 : ' I1'.includes(c) ? 8 : 12;
  function text(ctx, img, str, x, y, shade=0, center=false) {
    if (center) x -= Math.floor([...str].reduce((sum,c)=>sum+step(c),0)/2);
    const left = shade ? 1664 : 1472;
    const top = shade === 2 ? 854 : 1010;
    for (const char of str) {
      const cell = char.charCodeAt(0)-32;
      ctx.drawImage(img,left+(cell%16)*12,top+Math.floor(cell/16)*18,12,18,x,y,12,18);
      x+=step(char);
    }
  }

  function camera({watch}) {
    let channel=0, clock=0, autoAge=0, tune=0, reports=0, notice=0, accepted=false;
    // Keep anomaly times per camera so that leaving and returning never
    // starts the same event over. Successful reports clear just that feed.
    const events = [.62, 3.8, 11, 7, 1.4, 5.4].map(at=>({at, round:0}));
    function move(dir) {
      channel=(channel+Math.sign(dir)+rooms.length)%rooms.length;
      tune=.16;
      autoAge=notice=0;
    }
    function top() {
      tune=0;
      const event=events[channel];
      accepted=clock>=event.at;
      if (accepted) {
        reports++;
        event.round++;
        event.at=clock+8+channel*.5;
      }
      notice=1.18;
    }
    function update(dt, auto) {
      clock+=dt;
      for (const event of events) {
        if (clock-event.at>8) {
          event.round++;
          event.at=clock+5.5;
        }
      }
      notice=Math.max(0,notice-dt);
      tune=Math.max(0,tune-dt);
      // On hand-back, finish viewing the player's camera before advancing.
      if (!auto) { autoAge=0; return; }
      const last=autoAge;
      autoAge+=dt;
      if (last<1.87 && autoAge>=1.87 && clock>=events[channel].at) top();
      if (autoAge>=3.13) move(1);
    }
    function frame() {
      const event=events[channel];
      let age=clock-event.at;
      if (age<0) return 0;
      if (channel===0 && event.round%2) return 5;
      const times=lengths[channel];
      if (!times) return 1+event.round%2;
      if (channel!==5) age%=times.reduce((a,b)=>a+b,0);
      for (let i=0;i<times.length;i++) {
        age-=times[i];
        if (age<0) return i+1;
      }
      return times.length;
    }
    function draw(ctx) {
      ctx.save();
      ctx.imageSmoothingEnabled=false;
      const stamp=(sx,sy,w,h,x,y)=>ctx.drawImage(watch,sx,sy,w,h,x,y,w,h);
      const write=(...args)=>text(ctx,watch,...args);
      stamp(1152,972,320,240,0,0);
      if (tune>0) stamp(288*Math.min(3,Math.floor((.16-tune)/.04)),972,288,162,16,29);
      else stamp(288*frame(),162*channel,288,162,16,29);
      if (clock%1<.74) stamp(1780,992,16,16,10,5);
      write('CAM 0'+(channel+1),32,7);
      write(rooms[channel],124,7);
      if (notice>0) {
        stamp(1472,992,308,18,6,197);
        write(accepted?'REPORT ACCEPTED':'NO ANOMALY',160,200,accepted?0:2,true);
      } else {
        write('TOP / REPORT',15,199,1);
        write('FOUND '+two(reports%100),213,199,1);
      }
      for (let i=0;i<6;i++) {
        const x=11+i*51, selected=i===channel;
        const active=notice>0 && !accepted?1558:1472;
        stamp(selected?active:1515,972,43,17,x,217);
        write('0'+(i+1),x+21,219,selected?0:1,true);
      }
      ctx.restore();
    }
    return {update,move,top,draw};
  }
  camera.files={watch:'assets/live/camera/feeds.webp'};
  window.EPGames.camera=camera;
})();
