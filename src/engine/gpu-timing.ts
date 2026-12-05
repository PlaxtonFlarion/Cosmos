/** 无阻塞 GPU 计时：最多一个未完成查询，只在真实绘制期间采样。 */
type TimerExtension={TIME_ELAPSED_EXT:number;GPU_DISJOINT_EXT:number};
export function createGpuTiming(gl:WebGL2RenderingContext){
  let extension:TimerExtension|null=null;
  let pending:WebGLQuery|null=null,started=false,submitted=0,cpuStart=0,epoch=0;
  const release=()=>{
    const query=pending,active=started;pending=null;started=false;
    if(!query||gl.isContextLost())return;
    // 先解除所有权；活动查询必须结束后才能删除，即便结束异常也尝试删除。
    try{if(active&&extension)gl.endQuery(extension.TIME_ELAPSED_EXT);}
    finally{gl.deleteQuery(query);}
  };
  function reset(){
    release();
    extension=gl.isContextLost()?null:gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExtension|null;
    epoch=0;
  }
  reset();
  return {
    get source(){return extension?'gpu':'cpu-submit';},
    reset,
    begin(now:number):number|null{
      cpuStart=now;
      if(!extension||gl.isContextLost())return null;
      let result:number|null=null;
      if(gl.getParameter(extension.GPU_DISJOINT_EXT)){release();epoch=0;return null;}
      if(pending){
        if(gl.getQueryParameter(pending,gl.QUERY_RESULT_AVAILABLE)){
          const ns=gl.getQueryParameter(pending,gl.QUERY_RESULT) as number;
          result=ns/1e6;release();
        }else if(now-submitted>2000&&++epoch>3){
          // 查询长时间不返回时停用本周期扩展，避免形成轮询或无界积压。
          release();extension=null;
          return null;
        }
      }
      if(!pending){
        pending=gl.createQuery();
        if(pending){gl.beginQuery(extension.TIME_ELAPSED_EXT,pending);started=true;}
        else extension=null;
      }
      return result;
    },
    end(now:number):number|null{
      if(started&&extension&&!gl.isContextLost()){gl.endQuery(extension.TIME_ELAPSED_EXT);started=false;submitted=now;epoch=0;}
      return extension||gl.isContextLost()?null:Math.max(0,now-cpuStart);
    },
    dispose(){try{release();}finally{extension=null;}},
  };
}
