/** 每个宿主仅有一个待处理帧；取消后迟到的回调不再拥有绘制权。 */
export function createFrameQueueCore(active:()=>boolean,draw:(time:number)=>void,request:(callback:(time:number)=>void)=>number,release:(id:number)=>void){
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
