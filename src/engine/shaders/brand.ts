/** 程序化摄影棚反射：宽软光源、冷暖反射条带及 Fresnel 边缘。并非光线追踪折射。 */
export const brandVertex = `
varying vec3 vNormal;
varying vec3 vEye;
void main() {
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vEye = -view.xyz;
  gl_Position = projectionMatrix * view;
}
`;
export const brandFragment = `
uniform vec3 uTint;
uniform float uGlass;
varying vec3 vNormal;
varying vec3 vEye;
void main() {
  vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 eye = normalize(vEye);
  vec3 r = reflect(-eye, n);
  float fresnel = pow(1.0 - abs(dot(n, eye)), 3.0);
  float key = max(dot(n, normalize(vec3(-0.65, 0.8, 1.0))), 0.0);
  float soft = pow(max(dot(r, normalize(vec3(-0.6, 0.55, 1.0))), 0.0), 7.0);
  float strip = pow(max(dot(r, normalize(vec3(0.85, 0.1, 0.7))), 0.0), 35.0);
  float rim = pow(max(dot(r, normalize(vec3(0.05, -0.9, -0.35))), 0.0), 12.0);
  vec3 color = uTint * (0.10 + key * mix(0.22, 0.5, uGlass));
  color += mix(uTint, vec3(0.97,0.99,1.0), 0.7) * (soft * 1.25 + strip * 1.8);
  color += vec3(0.21,0.50,0.9) * rim * 0.78 + uTint * fresnel * 0.48;
  color += uGlass * vec3(0.12,0.19,0.27) * (0.2 + fresnel);
  color = color / (vec3(0.65) + color);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;
