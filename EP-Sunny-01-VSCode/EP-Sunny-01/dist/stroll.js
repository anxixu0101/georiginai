'use strict';
(() => {
  function alto({town,neighbor,actor}) {

    // Build the lane once at EP's native pixel scale. The house, stalls, trees
    // and paving are tiles from the same town map as the original Alto demo.
    const lane = document.createElement('canvas');
    lane.width = 992;
    lane.height = 240;
    function buildLane(map, neighbor) {
      const g = lane.getContext('2d', {alpha:false});
      const tile = (sx,sy,w,h,x,y) => g.drawImage(map,sx,sy,w,h,x,y,w,h);
      for (let x=360; x<640; x+=96) {
        tile(464,2016,96,84,x,0);
        tile(464,2016,96,84,x,84);
      }
      for (let x=0; x<lane.width; x+=128) tile(256,2216,128,72,x,168);
      // Home, evergreens, card shop, and the café.
      tile(1276,176,360,168,0,0);
      tile(304,2016,256,160,376,0);
      tile(480,2048,48,32,376,136);
      tile(466,2166,12,8,538,160);
      tile(672,2048,352,168,640,0);
      // Align the café curb with the rest of the street.
      tile(464,2020,105,8,640,160);
      tile(464,2020,10,8,745,160);
      tile(464,2020,98,8,894,160);
      tile(847,2216,16,10,815,168);
      g.drawImage(neighbor,430,101);
    }

    buildLane(town,neighbor);
    const first=156,last=840;
    let x=first, facing=1, stride=0, rest=0, step=0, greeting=0, moving=false;
    function move(direction) {
      facing=direction;
      rest=greeting=0;
      step=.18;
    }
    function top() {
      step=0;
      greeting=1.35;
    }
    function update(dt,auto,dir) {
      greeting=Math.max(0,greeting-dt);
      rest=Math.max(0,rest-dt);
      step=Math.max(0,step-dt);
      if (auto) {
        if ((x>=last && facing>0)||(x<=first && facing<0)) {
          facing*=-1;
          rest=.62;
        }
      } else if(dir) facing=dir;
      const before=x;
      if((auto && !rest)||dir||step) {
        x=Math.max(72,Math.min(924,x+facing*dt*(auto?76:106)));
      }
      moving=x!==before;
      stride=moving?stride+Math.abs(x-before):0;
    }
    function draw(ctx) {
      const px=Math.round(x);
      const camera=Math.max(0,Math.min(lane.width-320,Math.round(12+(px-first)*.97)));
      ctx.drawImage(lane,camera,0,320,240,0,0,320,240);
      const row=moving?(facing>0?0:1):3;
      const frame=moving?1+Math.floor(stride/11)%4:0;
      const center=px-camera;
      ctx.drawImage(actor,64*frame,64*row,64,64,center-32,152,64,64);
      if (greeting>0) {
        const message=x<338?'Hello!':x<627?'Game time?':'Coffee?';
        ctx.font='15px Signal,monospace';
        ctx.textAlign='center';
        ctx.textBaseline='middle';
        const w=Math.ceil(ctx.measureText(message).width/2)+12;
        const y=120+Math.round(Math.max(0,greeting-1.22)*30);
        for(const inset of [0,2]) {
          ctx.fillStyle=inset?'#fff9df':'#231e27';
          ctx.fillRect(center-w+inset,y+4+inset,2*w-2*inset,21-2*inset);
          ctx.fillRect(center-w+4+inset,y+inset,2*w-8-2*inset,29-2*inset);
          ctx.fillRect(center-4+inset,y+26-inset,9-inset*2,9);
        }
        ctx.fillStyle='#231e27';
        ctx.fillText(message,center,y+15);
      }
    }
    return {update,draw,move,top};
  }
  alto.files={town:'assets/alto/town.webp',neighbor:'assets/alto/neighbor.webp',actor:'assets/alto/alto.webp'};
  window.EPGames.alto=alto;
})();
