/** 仅保留当前及最近一个相邻雕塑；离屏清空，保证资源占用有上界。 */
export function createBrandCache<T>(create:(key:string)=>T,release:(value:T)=>void) {
  const entries=new Map<string,T>();
  return {
    get(key:string) {
      let value=entries.get(key);
      if(value!==undefined) entries.delete(key);
      else value=create(key);
      entries.set(key,value);
      if(entries.size>2){
        const oldest=entries.keys().next().value;
        if(oldest!==undefined){
          const entry=entries.get(oldest)!;
          entries.delete(oldest);
          release(entry);
        }
      }
      return value;
    },
    clear(){
      for(const value of entries.values()) release(value);
      entries.clear();
    },
  };
}
