import {releaseAll} from './render-resources.ts';

/** 最多两个实体；成组预约先保留命中的端点，再释放非本组资源，绝不临时持有第三个。 */
export function createBrandCache<T>(create:(key:string)=>T,release:(value:T)=>void) {
  const entries=new Map<string,T>();
  function evict(key:string){
    const value=entries.get(key)!;entries.delete(key);release(value);
  }
  function acquire(keys:readonly string[]){
    if(keys.length<1||keys.length>2||new Set(keys).size!==keys.length)throw new Error('雕塑预约必须为一至两个独立身份');
    const needed=new Set(keys);
    const result:T[]=[];
    for(const key of keys){
      if(!entries.has(key)){
        if(entries.size===2){
          const oldest=[...entries.keys()].find(k=>!needed.has(k));
          if(oldest===undefined)throw new Error('没有可释放的雕塑槽位');
          evict(oldest);
        }
        entries.set(key,create(key));
      }
      const value=entries.get(key)!;
      entries.delete(key);entries.set(key,value);result.push(value);
    }
    return result;
  }
  return {
    get size(){return entries.size;},
    acquire,
    get(key:string){return acquire([key])[0];},
    clear(){releaseAll([...entries.keys()].map(key=>()=>evict(key)));},
  };
}
