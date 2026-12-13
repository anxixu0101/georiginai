'use strict';
(() => {
  // The die cuts, panel coordinates and gameplay rules come from the EP
  // Block Workshop project. Preserve the native 10×16 board and 14 px pitch.
  const dies = [
    [[[0,0],[1,0],[2,0],[3,0]],[[0,0],[0,1],[0,2],[0,3]],[[0,0],[1,0],[2,0],[3,0]],[[0,0],[0,1],[0,2],[0,3]]], // rail
    [[[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[0,1],[1,1]]], // square
    [[[0,0],[1,0],[2,0],[1,1]],[[1,0],[0,1],[1,1],[1,2]],[[1,0],[0,1],[1,1],[2,1]],[[0,0],[0,1],[1,1],[0,2]]], // tee
    [[[0,0],[0,1],[1,1],[2,1]],[[0,0],[1,0],[0,1],[0,2]],[[0,0],[1,0],[2,0],[2,1]],[[1,0],[1,1],[0,2],[1,2]]], // left_corner
    [[[2,0],[0,1],[1,1],[2,1]],[[0,0],[0,1],[0,2],[1,2]],[[0,0],[1,0],[2,0],[0,1]],[[0,0],[1,0],[1,1],[1,2]]], // right_corner
    [[[1,0],[2,0],[0,1],[1,1]],[[0,0],[0,1],[1,1],[1,2]],[[1,0],[2,0],[0,1],[1,1]],[[0,0],[0,1],[1,1],[1,2]]], // left_step
    [[[0,0],[1,0],[1,1],[2,1]],[[1,0],[0,1],[1,1],[0,2]],[[0,0],[1,0],[1,1],[2,1]],[[1,0],[0,1],[1,1],[0,2]]], // right_step
    [[[0,0],[1,0]],[[0,0],[0,1]],[[0,0],[1,0]],[[0,0],[0,1]]], // link
    [[[0,0],[0,1],[1,1]],[[0,0],[1,0],[0,1]],[[0,0],[1,0],[1,1]],[[1,0],[0,1],[1,1]]], // elbow
    [[[0,0],[1,0],[0,1],[1,1],[0,2]],[[0,0],[1,0],[2,0],[1,1],[2,1]],[[1,0],[0,1],[1,1],[0,2],[1,2]],[[0,0],[1,0],[0,1],[1,1],[2,1]]], // wrench
  ].map(rotations => rotations.map(cells => ({
    cells,
    w:1+Math.max(...cells.map(([x])=>x)),
    h:1+Math.max(...cells.map(([,y])=>y))
  })));
  const columns=10, rows=16, pitch=14, left=50, ceiling=5;
  const blank=()=>Array(columns).fill(0);
  const dieFor=piece=>dies[piece.id][piece.r];
  const fit=(board,p)=>dieFor(p).cells.every(([x,y])=>board[p.y+y]?.[p.x+x]===0);
  const below=p=>({...p,y:p.y+1});
  const full=row=>row.every(Boolean);

  // Test each orientation and choose a low, even landing with few cavities.
  // The demo then operates the same step and turn functions as the visitor.
  function plan(board,piece) {
    let best=Infinity, target;
    for(let turns=0;turns<4;turns++){
      const p={...piece,r:(piece.r+turns)%4};
      const die=dieFor(p);
      for(p.x=0;p.x<=columns-die.w;p.x++){
        p.y=piece.y;
        if(!fit(board,p)) continue;
        while(fit(board,below(p))) p.y++;
        const copy=board.map(row=>row.slice());
        for(const [x,y] of die.cells) copy[p.y+y][p.x+x]=p.color;
        const pile=copy.filter(row=>!full(row)), count=rows-pile.length;
        let prev, holes=0, height=0, peak=0, rough=0;
        for(let x=0;x<columns;x++){
          let h=0;
          for(const row of pile) {
            if(row[x]) h++;
            else if(h) {h++;holes++;}
          }
          if(x) rough+=Math.abs(h-prev);
          prev=h;
          height+=h;
          peak=Math.max(peak,h);
        }
        const cost=holes*13+height+rough*1.1+peak*1.6-count*count*8+turns*.05+Math.abs(piece.x-p.x)*.02;
        if(cost<best) {best=cost;target={r:p.r,x:p.x};}
      }
    }
    return target;
  }

  function block(art) {
    let board, piece, next, shapes, paints, score, lines, combo;
    let clearing, elapsed, fall, lock, resets, goal, action, spin, lastAuto;
    let seed=3219, pending;
    function shuffled(count,first) {
      const bag=Array.from({length:count},(_,i)=>first+i);
      for(let i=bag.length-1;i>0;i--){
        seed=(seed*251+17)%65521;
        const j=Math.floor(seed*(i+1)/65521);
        [bag[i],bag[j]]=[bag[j],bag[i]];
      }
      return bag;
    }
    function spawn(){
      piece=next;
      piece.x=Math.floor((columns-dieFor(piece).w)/2);
      piece.y=0;
      if(!shapes.length) shapes=shuffled(10,0);
      if(!paints.length) paints=shuffled(16,1);
      next={id:shapes.shift(),color:paints.shift(),r:0};
      clearing=[];
      goal=null;
      spin=fall=lock=resets=elapsed=0;
      action=.14;
      if(!fit(board,piece)) start();
    }
    function start(){
      // Begin in the middle of a shift like the cartridge preview, ready
      // for either the next lever flick or the opening multi-line clear.
      board=Array.from({length:13},blank);
      board.push([0,0,8,8,0,12,11,11,14,14],[0,8,3,3,12,12,7,11,11,14],[0,1,1,3,3,12,7,7,15,14]);
      score=451; lines=2; combo=0;
      next={id:5,color:16,r:1};
      shapes=[3,0,9,2,7,8,4,6,1];
      paints=[2,4,10,7,3,11,6,1,8,14,9,5,15,12,13];
      spawn();
      piece.x=3;
    }
    function resetLock() {
      if(lock>0 && resets<5) {lock=0;resets++;}
    }
    function shift(dir) {
      const trial={...piece,x:piece.x+dir};
      if(!fit(board,trial)) return false;
      piece=trial;
      resetLock();
      return true;
    }
    function rotate(){
      const trial={...piece,r:(piece.r+1)%4};
      const die=dieFor(trial);
      for(const lift of [0,1]) for(const dx of [0,-1,1,-2,2]){
        trial.x=Math.min(piece.x,columns-die.w)+dx;
        trial.y=Math.min(piece.y,rows-die.h)-lift;
        if(!fit(board,trial)) continue;
        piece=trial;
        if(piece.id===1) spin=.16;
        resetLock();
        return true;
      }
      return false;
    }
    function weld(){
      const die=dieFor(piece);
      for(const [x,y] of die.cells) board[piece.y+y][piece.x+x]=piece.color;
      score+=die.cells.length*2;
      for(let y=piece.y;y<piece.y+die.h;y++) if(full(board[y])) clearing.push(y);
      if(clearing.length) elapsed=0;
      else {combo=0;spawn();}
    }
    function finishRows(){
      const count=clearing.length;
      board=board.filter(row=>!full(row));
      while(board.length<rows) board.unshift(blank());
      score+=(100*count*count+50*combo++)*(1+Math.floor(lines/8));
      lines+=count;
      spawn();
      if(pending) {const fn=pending;pending=null;fn();}
    }
    function manual(fn) {
      goal=null;
      if(clearing.length) pending=fn;
      else fn();
    }
    function move(dir) {manual(()=>shift(dir));}
    function top() {manual(rotate);}
    function drop(){
      manual(()=>{
        while(fit(board,below(piece))) {piece.y++;score++;}
        weld();
      });
    }

    function update(dt,auto) {
      if(auto!==lastAuto){
        goal=null;
        action=.12;
        fall=0;
        lastAuto=auto;
      }
      spin=Math.max(0,spin-dt);
      if(clearing.length){
        elapsed+=dt;
        if(elapsed>=8/24) finishRows();
        return;
      }
      if(auto){
        if(!goal) goal=plan(board,piece);
        action-=dt;
        if(action<=0) {
          action+=.17;
          const dir=Math.sign(goal.x-piece.x);
          if(piece.r!==goal.r) {if(!rotate()) goal={r:piece.r,x:piece.x};}
          else if(dir && !shift(dir)) goal={r:piece.r,x:piece.x};
        }
      }
      fall+=dt;
      const interval=auto ? .112 : Math.max(.13,.73-Math.floor(lines/8)*.065);
      if(fall>=interval){
        fall%=interval;
        if(fit(board,below(piece))) piece.y++;
      }
      if(fit(board,below(piece))) lock=0;
      else if((lock+=dt)>=(auto ? .18 : .38)) weld();
    }
    function draw(ctx){
      ctx.drawImage(art.panel,0,0);
      function chip(color,x,y){
        const i=color-1;
        ctx.drawImage(art.tiles,(i%8)*14,Math.floor(i/8)*14,14,14,x,y,14,14);
      }
      function counter(n,right,y){
        do {
          ctx.drawImage(art.digits,(n%10)*7,0,7,11,right-6,y,7,11);
          right-=8;
          n=Math.floor(n/10);
        } while(n);
      }
      const frame=Math.min(7,Math.floor(elapsed*24));
      for(let y=0;y<rows;y++) {
        if(frame && clearing.includes(y)) continue;
        board[y].forEach((value,x)=>{ if(value) chip(value,left+x*pitch,ceiling+y*pitch); });
      }
      if(clearing.length) {
        const sheet=clearing.length>1?art.multi:art.single;
        for(const y of clearing) ctx.drawImage(sheet,frame*140,0,140,30,left,Math.min(199,Math.max(ceiling,ceiling+y*pitch-8)),140,30);
      } else {
        const x0=left+piece.x*pitch, y0=ceiling+piece.y*pitch;
        if(spin>0) {
          ctx.save();
          ctx.beginPath();ctx.rect(left,ceiling,140,224);ctx.clip();
          ctx.translate(x0+14,y0+14);
          ctx.rotate(-Math.PI*.5*(spin/.16)**2);
          ctx.translate(-x0-14,-y0-14);
        }
        for(const [x,y] of dieFor(piece).cells) chip(piece.color,x0+x*pitch,y0+y*pitch);
        if(spin>0) ctx.restore();
      }
      const preview=dieFor(next);
      for(const [x,y] of preview.cells) chip(next.color,254-preview.w*7+x*pitch,116-preview.h*7+y*pitch);
      counter(Math.min(999999,score),309,157);
      counter(Math.min(9999,lines),298,185);
    }
    start();
    return {update,move,top,drop,draw};
  }
  const base='assets/live/block/';
  block.files={
    panel:base+'workshop_background.png',tiles:base+'paint_tiles_14.png',
    digits:base+'workshop_digits.png',single:base+'single.png',multi:base+'multi.png'
  };
  window.EPGames.block=block;
})();
