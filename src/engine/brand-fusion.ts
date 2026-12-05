import {BufferGeometry,Float32BufferAttribute,Mesh,ShaderMaterial,DoubleSide,Color} from 'three';
import {fusionCount,fusionPhase} from './brand-fusion-model';
/** 一张可复用的三角面流；端点来自真实实体，不增加纹理或独立上下文。 */
export function createBrandFusion(){
  const geometry=new BufferGeometry();
  const from=new Float32BufferAttribute(new Float32Array(fusionCount*9),3);
  const to=new Float32BufferAttribute(new Float32Array(fusionCount*9),3);
  const arcs=new Float32Array(fusionCount*9);
  for(let i=0;i<fusionCount;i++){
    const a=i*2.399963229728653;
    for(let j=0;j<3;j++)arcs.set([.65*Math.cos(a),.65*Math.sin(a),.75*Math.sin(a*2.7)],i*9+j*3);
  }
  geometry.setAttribute('position',from);geometry.setAttribute('aTo',to);
  geometry.setAttribute('aArc',new Float32BufferAttribute(arcs,3));
  const material=new ShaderMaterial({
    side:DoubleSide,transparent:true,depthWrite:false,
    uniforms:{uMix:{value:0},uArc:{value:0},uOpacity:{value:0},uFrom:{value:new Color()},uTo:{value:new Color()}},
    vertexShader:`
      attribute vec3 aTo;attribute vec3 aArc;
      uniform float uMix;uniform float uArc;
      varying vec3 vView;
      void main(){vec4 view=modelViewMatrix*vec4(mix(position,aTo,uMix)+aArc*uArc,1.);vView=view.xyz;gl_Position=projectionMatrix*view;}
    `,
    fragmentShader:`
      uniform float uMix;uniform float uOpacity;uniform vec3 uFrom;uniform vec3 uTo;
      varying vec3 vView;
      void main(){
        vec3 crossN=cross(dFdx(vView),dFdy(vView));
        vec3 n=crossN*inversesqrt(max(dot(crossN,crossN),1e-12));
        float light=.36+.64*abs(dot(n,normalize(vec3(-.4,.7,1.))));
        vec3 color=mix(uFrom,uTo,uMix)*light+vec3(.35)*pow(abs(n.z),4.);
        gl_FragColor=vec4(color,uOpacity);
        #include <colorspace_fragment>
      }
    `,
  });
  const root=new Mesh(geometry,material);root.frustumCulled=false;root.visible=false;
  return {root,from:from.array as Float32Array,to:to.array as Float32Array,
    prepare(a:string,b:string){from.needsUpdate=true;to.needsUpdate=true;material.uniforms.uFrom.value.set(a);material.uniforms.uTo.value.set(b);},
    pose(progress:number){const p=fusionPhase(progress);material.uniforms.uMix.value=p.mix;material.uniforms.uArc.value=p.arc;material.uniforms.uOpacity.value=p.opacity;root.visible=p.opacity>.001;return p;},
    dispose(){geometry.dispose();material.dispose();}
  };
}
