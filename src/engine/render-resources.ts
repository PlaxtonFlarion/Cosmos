/** 单个清理异常不得阻断剩余资源释放；结束后保留首个错误。 */
export function releaseAll(actions:readonly (()=>void)[]){
  let failure:unknown,failed=false;
  for(const action of actions){try{action();}catch(error){if(!failed){failure=error;failed=true;}}}
  if(failed)throw failure;
}
/** 单一所有权；先移交资源再释放，重复关闭不会再次调用 dispose。 */
export function resourceScope(){
  const resources:{dispose:()=>void}[]=[];
  let closed=false;
  return {
    own<T extends {dispose:()=>void}>(value:T):T{
      if(closed){value.dispose();throw new Error('资源作用域已经关闭');}
      resources.push(value);return value;
    },
    close(){
      if(closed)return;
      closed=true;
      const owned=resources.splice(0).reverse();
      releaseAll(owned.map(value=>()=>value.dispose()));
    },
  };
}
