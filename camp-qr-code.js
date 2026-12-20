/* QR Model 2, version 6-L, byte mode, fixed mask 0. UTF-8 up to 134 bytes. */
function campQrMatrix(value){
 const bytes=Array.from(value,ch=>ch.charCodeAt(0));if(bytes.length>134||bytes.some(b=>b>127))throw Error('QR link is too long');
 const bits=[];const put=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1)};put(4,4);put(bytes.length,8);for(const b of bytes)put(b,8);put(0,Math.min(4,1088-bits.length));while(bits.length%8)bits.push(0);
 const data=[];for(let i=0;i<bits.length;i+=8){let v=0;for(let j=0;j<8;j++)v=v*2+bits[i+j];data.push(v)}for(let p=0;data.length<136;p++)data.push(p%2?17:236);
 const mul=(a,b)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11d);z^=((b>>>i)&1)*a}return z};
 let poly=Array(18).fill(0);poly[17]=1;let root=1;for(let i=0;i<18;i++){for(let j=0;j<18;j++){poly[j]=mul(poly[j],root);if(j<17)poly[j]^=poly[j+1]}root=mul(root,2)}
 const blocks=[data.slice(0,68),data.slice(68)];const ecc=blocks.map(block=>{let out=Array(18).fill(0);for(const b of block){const factor=b^out.shift();out.push(0);for(let i=0;i<18;i++)out[i]^=mul(poly[i],factor)}return out});
 const stream=[];for(let i=0;i<68;i++)for(const b of blocks)stream.push(b[i]);for(let i=0;i<18;i++)for(const b of ecc)stream.push(b[i]);
 const n=41,m=Array.from({length:n},()=>Array(n).fill(null));const set=(x,y,v)=>{if(x>=0&&x<n&&y>=0&&y<n)m[y][x]=!!v};for(const [cx,cy] of [[3,3],[37,3],[3,37]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,d!==2&&d!==4)}
 for(let i=8;i<n-8;i++){set(i,6,i%2===0);set(6,i,i%2===0)}for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(34+dx,34+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
 const fmtData=8;let rem=fmtData;for(let i=0;i<10;i++)rem=(rem<<1)^((rem>>>9)*0x537);const fmt=((fmtData<<10)|rem)^0x5412;const bit=i=>((fmt>>>i)&1)!==0;
 for(let i=0;i<=5;i++)set(8,i,bit(i));set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));for(let i=9;i<15;i++)set(14-i,8,bit(i));for(let i=0;i<8;i++)set(n-1-i,8,bit(i));for(let i=8;i<15;i++)set(8,n-15+i,bit(i));set(8,n-8,true);
 let k=0,up=true;for(let r=n-1;r>=1;r-=2){if(r===6)r=5;for(let i=0;i<n;i++){const y=up?n-1-i:i;for(let x=r;x>=r-1;x--)if(m[y][x]===null){const v=k<stream.length*8?((stream[k>>>3]>>>(7-(k&7)))&1):0;k++;set(x,y,v^((x+y)%2===0?1:0))}}up=!up}return m;
}
function campQrCanvas(canvas,value){const m=campQrMatrix(value),scale=8,border=4;canvas.width=canvas.height=(m.length+border*2)*scale;const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#000';for(let y=0;y<m.length;y++)for(let x=0;x<m.length;x++)if(m[y][x])ctx.fillRect((x+border)*scale,(y+border)*scale,scale,scale);}