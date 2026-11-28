/** Deterministic cross-credit. Round each direct source once; never recycle bonus points or credit a voter's own ballot back to them. */
export function similarityCredit(options,tally,votes,links) {
 const normalize=s=>String(s).normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ').replace(/[.!?]+$/,'').trim();
 const key=(a,b)=>JSON.stringify([a,b].sort());
 const approved=new Set(links.map(x=>key(x.author_a,x.author_b)));
 const direct=Object.fromEntries(options.map(o=>[o.id,tally[o.id].sum]));
 for(const o of options){
  const transfers=[];
  for(const other of options){
   if(other.author===o.author)continue;
   const a=normalize(o.text),b=normalize(other.text);
   if(!(a&&a===b)&&!approved.has(key(o.author,other.author)))continue;
   const ownRank=(votes[o.author]||[]).indexOf(other.id);
   const eligible=Math.max(0,direct[other.id]-(ownRank>=0&&ownRank<3?3-ownRank:0));
   const points=Math.round(eligible*1.32)/2;
   if(points>0)transfers.push({author:other.author,points});
  }
  const bonus=transfers.reduce((sum,x)=>sum+x.points,0);
  Object.assign(tally[o.id],{direct:direct[o.id],similarity:bonus,transfers,sum:direct[o.id]+bonus});
 }
}
