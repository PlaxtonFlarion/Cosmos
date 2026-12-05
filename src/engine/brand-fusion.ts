import {BufferGeometry,Float32BufferAttribute,Mesh,ShaderMaterial,DoubleSide,Color,Vector4,DynamicDrawUsage} from 'three';
import type {LightRig} from './brand-world';
import type {Radiance} from './radiance';
import {radianceGLSL} from './shaders/radiance';
import {releaseAll} from './render-resources';
import {fusionCount,fusionPhase} from './brand-fusion-model';
/** 一张可复用的三角面流；端点来自真实实体，不增加纹理或独立上下文。 */
export function createBrandFusion(){
  const geometry=new BufferGeometry();
  const from=new Float32BufferAttribute(new Float32Array(fusionCount*9),3).setUsage(DynamicDrawUsage);
  const to=new Float32BufferAttribute(new Float32Array(fusionCount*9),3).setUsage(DynamicDrawUsage);
  const centerFrom=new Float32BufferAttribute(new Float32Array(fusionCount*9),3).setUsage(DynamicDrawUsage),centerTo=new Float32BufferAttribute(new Float32Array(fusionCount*9),3).setUsage(DynamicDrawUsage);
  const arcs=new Float32Array(fusionCount*9);
  for(let i=0;i<fusionCount;i++){
    const a=i*2.399963229728653;
    for(let j=0;j<3;j++)arcs.set([.65*Math.cos(a),.65*Math.sin(a),.75*Math.sin(a*2.7)],i*9+j*3);
  }
  geometry.setAttribute('position',from);geometry.setAttribute('aTo',to);
  geometry.setAttribute('aArc',new Float32BufferAttribute(arcs,3));
  geometry.setAttribute('aCenterFrom',centerFrom);geometry.setAttribute('aCenterTo',centerTo);
  const material=new ShaderMaterial({
    side:DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    uniforms:{uMix:{value:0},uArc:{value:0},uOpacity:{value:0},uFocus:{value:5.8},uAperture:{value:.5},uRig:{value:new Vector4(0,0,1,.25)},uRadiance:{value:new Vector4(.08,.2,.4,1)},uDetail:{value:1},uFrom:{value:new Color()},uTo:{value:new Color()}},
    vertexShader:`
      attribute vec3 aTo;attribute vec3 aArc;attribute vec3 aCenterFrom;attribute vec3 aCenterTo;
      uniform float uMix;uniform float uArc;
      varying vec3 vView;
      void main(){vec3 center=mix(aCenterFrom,aCenterTo,uMix);vec3 p=mix(position,aTo,uMix);vec4 view=modelViewMatrix*vec4(center+(p-center)*(1.+2.2*uArc)+aArc*uArc,1.);vView=view.xyz;gl_Position=projectionMatrix*view;}
    `,
    fragmentShader:`
      ${radianceGLSL}
      uniform float uMix;uniform float uOpacity;uniform float uFocus;uniform float uAperture;uniform vec4 uRig;uniform vec3 uFrom;uniform vec3 uTo;
      varying vec3 vView;
      void main(){
        vec3 crossN=cross(dFdx(vView),dFdy(vView));
        vec3 n=crossN*inversesqrt(max(dot(crossN,crossN),1e-12));
        float light=.22+.68*abs(dot(n,uRig.xyz))+.22*uRig.w;
        float facing=abs(dot(n,normalize(-vView)));
        vec3 color=mix(uFrom,uTo,uMix)*light+vec3(.35)*pow(abs(n.z),4.);
        color+=radianceSpectrum(facing,.5)*radianceFresnel(facing,uRadiance.x)*.22;
        float defocus=smoothstep(.1,1.5,abs(-vView.z-uFocus))*uAperture;
        color=mix(color,color*.64+mix(uFrom,uTo,uMix)*.08,defocus*.4);
        gl_FragColor=vec4(radianceTone(color,.85),uOpacity*(1.0-defocus*.20));
        #include <colorspace_fragment>
      }
    `,
  });
  const root=new Mesh(geometry,material);root.frustumCulled=false;root.visible=false;
  return {root,from:from.array as Float32Array,to:to.array as Float32Array,
    prepare(a:string,b:string){
      for(const [vertices,centers] of [[from,centerFrom],[to,centerTo]]){
        for(let i=0;i<fusionCount;i++)for(let axis=0;axis<3;axis++){
          const offset=i*9+axis,center=(vertices.array[offset]+vertices.array[offset+3]+vertices.array[offset+6])/3;
          for(let j=0;j<3;j++)centers.array[offset+j*3]=center;
        }
        vertices.needsUpdate=true;centers.needsUpdate=true;
      }
      material.uniforms.uFrom.value.set(a);material.uniforms.uTo.value.set(b);},
    focus(distance:number,aperture:number){material.uniforms.uFocus.value=distance;material.uniforms.uAperture.value=aperture;},
    light(rig:LightRig,radiance:Radiance,detail:number){material.uniforms.uRig.value.set(...rig);material.uniforms.uRadiance.value.set(...radiance);material.uniforms.uDetail.value=detail;},
    pose(progress:number){const p=fusionPhase(progress);material.uniforms.uMix.value=p.mix;material.uniforms.uArc.value=p.arc;material.uniforms.uOpacity.value=p.opacity;root.visible=p.opacity>.001;return p;},
    dispose(){releaseAll([()=>geometry.dispose(),()=>material.dispose()]);}
  };
}
