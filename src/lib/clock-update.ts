// Synchronous store-notification provenance. It does not change timeline values
// or the saved scientific/display state envelope. Observers can distinguish a
// clock frame from a manual seek of any size without guessing from its delta.
let advancing=false;
export function isClockUpdate(){return advancing;}
export function clockUpdate(change:()=>void){
  const previous=advancing;advancing=true;
  try{change();}finally{advancing=previous;}
}
