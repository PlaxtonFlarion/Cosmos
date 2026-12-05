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
      let failure:unknown,failed=false;
      while(resources.length){
        try{resources.pop()!.dispose();}catch(error){if(!failed){failure=error;failed=true;}}
      }
      if(failed)throw failure;
    },
  };
}
