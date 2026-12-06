/** 每个宿主仅有一个待处理帧；取消后迟到的回调不再拥有绘制权。 */
export function createFrameQueue(active:()=>boolean,draw:(time:number)=>void,request=requestAnimationFrame,release=cancelAnimationFrame){
  let pending:number|undefined,epoch=0;
  function schedule(){
    if(pending!==undefined||!active())return;
    const token=++epoch;
    pending=request(time=>{
      if(token!==epoch||pending===undefined)return;
      pending=undefined;
      if(active())draw(time);
    });
  }
  function cancel(){
    epoch++;
    if(pending!==undefined)release(pending);
    pending=undefined;
  }
  return {schedule,cancel};
}
