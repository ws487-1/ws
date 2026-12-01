import{$ as e,B as t,H as n,J as r,X as i,d as a,g as o,i as s}from"./data-DU7iNz3S.js";import{A as c,C as l,E as u,M as d,N as f,O as p,T as m,_ as h,b as g,d as _,f as v,g as y,j as b,k as x,l as ee,m as te,p as S,u as ne,v as C,w as re,x as w,y as ie}from"./index-Duw5Q6eE.js";var T={name:`arrow-up`,size:24,node:[[`path`,{d:`m5 12 7-7 7 7`,key:`hav0vg`}],[`path`,{d:`M12 19V5`,key:`x0mq9r`}]]};T.node;var ae=c(T),E={name:`ellipsis`,size:24,node:[[`circle`,{cx:`12`,cy:`12`,r:`1`,key:`41hilf`}],[`circle`,{cx:`19`,cy:`12`,r:`1`,key:`1wjl8i`}],[`circle`,{cx:`5`,cy:`12`,r:`1`,key:`1pcz8c`}]],aliases:[`more-horizontal`]};E.node;var oe=c(E),D={name:`globe`,size:24,node:[[`circle`,{cx:`12`,cy:`12`,r:`10`,key:`1mglay`}],[`path`,{d:`M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20`,key:`13o1zl`}],[`path`,{d:`M2 12h20`,key:`9i4pu4`}]]};D.node;var O=c(D),k={name:`square`,size:24,node:[[`rect`,{width:`18`,height:`18`,x:`3`,y:`3`,rx:`2`,key:`afitv7`}]]};k.node;var se=c(k),ce=`#version 300 es
precision mediump float;

layout(location = 0) in vec4 a_position;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_imageAspectRatio;
uniform float u_originX;
uniform float u_originY;
uniform float u_worldWidth;
uniform float u_worldHeight;
uniform float u_fit;
uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;

out vec2 v_objectUV;
out vec2 v_objectBoxSize;
out vec2 v_responsiveUV;
out vec2 v_responsiveBoxGivenSize;
out vec2 v_patternUV;
out vec2 v_patternBoxSize;
out vec2 v_imageUV;

vec3 getBoxSize(float boxRatio, vec2 givenBoxSize) {
  vec2 box = vec2(0.);
  // fit = none
  box.x = boxRatio * min(givenBoxSize.x / boxRatio, givenBoxSize.y);
  float noFitBoxWidth = box.x;
  if (u_fit == 1.) { // fit = contain
    box.x = boxRatio * min(u_resolution.x / boxRatio, u_resolution.y);
  } else if (u_fit == 2.) { // fit = cover
    box.x = boxRatio * max(u_resolution.x / boxRatio, u_resolution.y);
  }
  box.y = box.x / boxRatio;
  return vec3(box, noFitBoxWidth);
}

void main() {
  gl_Position = a_position;

  vec2 uv = gl_Position.xy * .5;
  vec2 boxOrigin = vec2(.5 - u_originX, u_originY - .5);
  vec2 givenBoxSize = vec2(u_worldWidth, u_worldHeight);
  givenBoxSize = max(givenBoxSize, vec2(1.)) * u_pixelRatio;
  float r = u_rotation * 3.14159265358979323846 / 180.;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 graphicOffset = vec2(-u_offsetX, u_offsetY);


  // ===================================================

  float fixedRatio = 1.;
  vec2 fixedRatioBoxGivenSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );

  v_objectBoxSize = getBoxSize(fixedRatio, fixedRatioBoxGivenSize).xy;
  vec2 objectWorldScale = u_resolution.xy / v_objectBoxSize;

  v_objectUV = uv;
  v_objectUV *= objectWorldScale;
  v_objectUV += boxOrigin * (objectWorldScale - 1.);
  v_objectUV += graphicOffset;
  v_objectUV /= u_scale;
  v_objectUV = graphicRotation * v_objectUV;

  // ===================================================

  v_responsiveBoxGivenSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );
  float responsiveRatio = v_responsiveBoxGivenSize.x / v_responsiveBoxGivenSize.y;
  vec2 responsiveBoxSize = getBoxSize(responsiveRatio, v_responsiveBoxGivenSize).xy;
  vec2 responsiveBoxScale = u_resolution.xy / responsiveBoxSize;

  #ifdef ADD_HELPERS
  v_responsiveHelperBox = uv;
  v_responsiveHelperBox *= responsiveBoxScale;
  v_responsiveHelperBox += boxOrigin * (responsiveBoxScale - 1.);
  #endif

  v_responsiveUV = uv;
  v_responsiveUV *= responsiveBoxScale;
  v_responsiveUV += boxOrigin * (responsiveBoxScale - 1.);
  v_responsiveUV += graphicOffset;
  v_responsiveUV /= u_scale;
  v_responsiveUV.x *= responsiveRatio;
  v_responsiveUV = graphicRotation * v_responsiveUV;
  v_responsiveUV.x /= responsiveRatio;

  // ===================================================

  float patternBoxRatio = givenBoxSize.x / givenBoxSize.y;
  vec2 patternBoxGivenSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );
  patternBoxRatio = patternBoxGivenSize.x / patternBoxGivenSize.y;

  vec3 boxSizeData = getBoxSize(patternBoxRatio, patternBoxGivenSize);
  v_patternBoxSize = boxSizeData.xy;
  float patternBoxNoFitBoxWidth = boxSizeData.z;
  vec2 patternBoxScale = u_resolution.xy / v_patternBoxSize;

  v_patternUV = uv;
  v_patternUV += graphicOffset / patternBoxScale;
  v_patternUV += boxOrigin;
  v_patternUV -= boxOrigin / patternBoxScale;
  v_patternUV *= u_resolution.xy;
  v_patternUV /= u_pixelRatio;
  if (u_fit > 0.) {
    v_patternUV *= (patternBoxNoFitBoxWidth / v_patternBoxSize.x);
  }
  v_patternUV /= u_scale;
  v_patternUV = graphicRotation * v_patternUV;
  v_patternUV += boxOrigin / patternBoxScale;
  v_patternUV -= boxOrigin;
  // x100 is a default multiplier between vertex and fragmant shaders
  // we use it to avoid UV presision issues
  v_patternUV *= .01;

  // ===================================================

  vec2 imageBoxSize;
  if (u_fit == 1.) { // contain
    imageBoxSize.x = min(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else if (u_fit == 2.) { // cover
    imageBoxSize.x = max(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else {
    imageBoxSize.x = min(10.0, 10.0 / u_imageAspectRatio * u_imageAspectRatio);
  }
  imageBoxSize.y = imageBoxSize.x / u_imageAspectRatio;
  vec2 imageBoxScale = u_resolution.xy / imageBoxSize;

  v_imageUV = uv;
  v_imageUV *= imageBoxScale;
  v_imageUV += boxOrigin * (imageBoxScale - 1.);
  v_imageUV += graphicOffset;
  v_imageUV /= u_scale;
  v_imageUV.x *= u_imageAspectRatio;
  v_imageUV = graphicRotation * v_imageUV;
  v_imageUV.x /= u_imageAspectRatio;

  v_imageUV += .5;
  v_imageUV.y = 1. - v_imageUV.y;
}`,A=8294400,j=class{parentElement;canvasElement;gl;program=null;uniformLocations={};fragmentShader;rafId=null;lastRenderTime=0;currentFrame=0;speed=0;currentSpeed=0;providedUniforms;mipmaps=[];hasBeenDisposed=!1;resolutionChanged=!0;textures=new Map;minPixelRatio;maxPixelCount;isSafari=F();uniformCache={};textureUnitMap=new Map;ownerDocument;constructor(e,t,n,r,i=0,a=0,o=2,s=A,c=[]){if(e?.nodeType===1)this.parentElement=e;else throw Error(`Paper Shaders: parent element must be an HTMLElement`);if(this.ownerDocument=e.ownerDocument,!this.ownerDocument.querySelector(`style[data-paper-shader]`)){let e=this.ownerDocument.createElement(`style`);e.innerHTML=P,e.setAttribute(`data-paper-shader`,``),this.ownerDocument.head.prepend(e)}let l=this.ownerDocument.createElement(`canvas`);this.canvasElement=l,this.parentElement.prepend(l),this.fragmentShader=t,this.providedUniforms=n,this.mipmaps=c,this.currentFrame=a,this.minPixelRatio=o,this.maxPixelCount=s;let u=l.getContext(`webgl2`,{antialias:!1,depth:!1,stencil:!1,...r});if(!u)throw Error(`Paper Shaders: WebGL is not supported in this browser`);this.gl=u,this.initProgram(),this.setupPositionAttribute(),this.setupUniforms(),this.setUniformValues(this.providedUniforms),this.setupResizeObserver(),visualViewport?.addEventListener(`resize`,this.handleVisualViewportChange),this.setupIntersectionObserver(),this.setSpeed(i),this.parentElement.setAttribute(`data-paper-shader`,``),this.parentElement.paperShaderMount=this,this.ownerDocument.addEventListener(`visibilitychange`,this.handleDocumentVisibilityChange)}initProgram=()=>{let e=N(this.gl,ce,this.fragmentShader);e&&(this.program=e,this.gl.useProgram(e))};setupPositionAttribute=()=>{let e=this.gl.getAttribLocation(this.program,`a_position`),t=this.gl.createBuffer();this.gl.bindBuffer(this.gl.ARRAY_BUFFER,t),this.gl.bufferData(this.gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),this.gl.STATIC_DRAW),this.gl.enableVertexAttribArray(e),this.gl.vertexAttribPointer(e,2,this.gl.FLOAT,!1,0,0)};setupUniforms=()=>{let e={u_time:this.gl.getUniformLocation(this.program,`u_time`),u_pixelRatio:this.gl.getUniformLocation(this.program,`u_pixelRatio`),u_resolution:this.gl.getUniformLocation(this.program,`u_resolution`)};Object.entries(this.providedUniforms).forEach(([t,n])=>{if(e[t]=this.gl.getUniformLocation(this.program,t),n instanceof HTMLImageElement){let n=`${t}AspectRatio`;e[n]=this.gl.getUniformLocation(this.program,n)}}),this.uniformLocations=e};renderScale=1;parentWidth=0;parentHeight=0;parentDevicePixelWidth=0;parentDevicePixelHeight=0;devicePixelsSupported=!1;intersectionObserver=null;isInViewport=!0;resizeObserver=null;setupResizeObserver=()=>{this.resizeObserver=new ResizeObserver(([e])=>{if(e?.borderBoxSize[0]){let t=e.devicePixelContentBoxSize?.[0];t!==void 0&&(this.devicePixelsSupported=!0,this.parentDevicePixelWidth=t.inlineSize,this.parentDevicePixelHeight=t.blockSize),this.parentWidth=e.borderBoxSize[0].inlineSize,this.parentHeight=e.borderBoxSize[0].blockSize}this.handleResize()}),this.resizeObserver.observe(this.parentElement)};setupIntersectionObserver=()=>{let e=this.ownerDocument.defaultView;e?.IntersectionObserver&&(this.intersectionObserver=new e.IntersectionObserver(([e])=>{this.isInViewport=e?.isIntersecting??!0,this.updateCurrentSpeed()}),this.intersectionObserver.observe(this.parentElement))};handleVisualViewportChange=()=>{this.resizeObserver?.disconnect(),this.setupResizeObserver()};handleResize=()=>{let e=0,t=0,n=Math.max(1,window.devicePixelRatio),r=visualViewport?.scale??1;if(this.devicePixelsSupported){let i=Math.max(1,this.minPixelRatio/n);e=this.parentDevicePixelWidth*i*r,t=this.parentDevicePixelHeight*i*r}else{let i=Math.max(n,this.minPixelRatio)*r;if(this.isSafari){let e=le(this.ownerDocument);i*=Math.max(1,e)}e=Math.round(this.parentWidth)*i,t=Math.round(this.parentHeight)*i}let i=Math.sqrt(this.maxPixelCount)/Math.sqrt(e*t),a=Math.min(1,i),o=Math.round(e*a),s=Math.round(t*a),c=o/Math.round(this.parentWidth);(this.canvasElement.width!==o||this.canvasElement.height!==s||this.renderScale!==c)&&(this.renderScale=c,this.canvasElement.width=o,this.canvasElement.height=s,this.resolutionChanged=!0,this.gl.viewport(0,0,this.gl.canvas.width,this.gl.canvas.height),this.render(performance.now()))};render=e=>{if(this.hasBeenDisposed)return;if(this.program===null){console.warn(`Tried to render before program or gl was initialized`);return}let t=e-this.lastRenderTime;this.lastRenderTime=e,this.currentSpeed!==0&&(this.currentFrame+=t*this.currentSpeed),this.gl.clear(this.gl.COLOR_BUFFER_BIT),this.gl.uniform1f(this.uniformLocations.u_time,this.currentFrame*.001),this.resolutionChanged&&=(this.gl.uniform2f(this.uniformLocations.u_resolution,this.gl.canvas.width,this.gl.canvas.height),this.gl.uniform1f(this.uniformLocations.u_pixelRatio,this.renderScale),!1),this.gl.drawArrays(this.gl.TRIANGLES,0,6),this.currentSpeed===0?this.rafId=null:this.requestRender()};requestRender=()=>{this.rafId!==null&&cancelAnimationFrame(this.rafId),this.rafId=requestAnimationFrame(this.render)};setTextureUniform=(e,t)=>{if(!t.complete||t.naturalWidth===0)throw Error(`Paper Shaders: image for uniform ${e} must be fully loaded`);let n=this.textures.get(e);n&&this.gl.deleteTexture(n),this.textureUnitMap.has(e)||this.textureUnitMap.set(e,this.textureUnitMap.size);let r=this.textureUnitMap.get(e);this.gl.activeTexture(this.gl.TEXTURE0+r);let i=this.gl.createTexture();this.gl.bindTexture(this.gl.TEXTURE_2D,i),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,this.gl.RGBA,this.gl.UNSIGNED_BYTE,t),this.mipmaps.includes(e)&&(this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR));let a=this.gl.getError();if(a!==this.gl.NO_ERROR||i===null){console.error(`Paper Shaders: WebGL error when uploading texture:`,a);return}this.textures.set(e,i);let o=this.uniformLocations[e];if(o){this.gl.uniform1i(o,r);let n=`${e}AspectRatio`,i=this.uniformLocations[n];if(i){let e=t.naturalWidth/t.naturalHeight;this.gl.uniform1f(i,e)}}};areUniformValuesEqual=(e,t)=>e===t?!0:Array.isArray(e)&&Array.isArray(t)&&e.length===t.length?e.every((e,n)=>this.areUniformValuesEqual(e,t[n])):!1;setUniformValues=e=>{Object.entries(e).forEach(([e,t])=>{let n=t;if(t instanceof HTMLImageElement&&(n=`${t.src.slice(0,200)}|${t.naturalWidth}x${t.naturalHeight}`),this.areUniformValuesEqual(this.uniformCache[e],n))return;this.uniformCache[e]=n;let r=this.uniformLocations[e];if(!r)console.warn(`Uniform location for ${e} not found`);else if(t instanceof HTMLImageElement)this.setTextureUniform(e,t);else if(Array.isArray(t)){let n=null,i=null;if(t[0]!==void 0&&Array.isArray(t[0])){let r=t[0].length;if(t.every(e=>e.length===r))n=t.flat(),i=r;else{console.warn(`All child arrays must be the same length for ${e}`);return}}else n=t,i=n.length;switch(i){case 2:this.gl.uniform2fv(r,n);break;case 3:this.gl.uniform3fv(r,n);break;case 4:this.gl.uniform4fv(r,n);break;case 9:this.gl.uniformMatrix3fv(r,!1,n);break;case 16:this.gl.uniformMatrix4fv(r,!1,n);break;default:console.warn(`Unsupported uniform array length: ${i}`)}}else typeof t==`number`?this.gl.uniform1f(r,t):typeof t==`boolean`?this.gl.uniform1i(r,+!!t):console.warn(`Unsupported uniform type for ${e}: ${typeof t}`)})};getCurrentFrame=()=>this.currentFrame;setFrame=e=>{this.currentFrame=e,this.lastRenderTime=performance.now(),this.renderUnlessAnimating()};setSpeed=(e=1)=>{this.speed=e,this.updateCurrentSpeed()};updateCurrentSpeed=()=>{this.setCurrentSpeed(this.ownerDocument.hidden||!this.isInViewport?0:this.speed)};setCurrentSpeed=e=>{this.currentSpeed=e,this.rafId===null&&e!==0&&(this.lastRenderTime=performance.now(),this.rafId=requestAnimationFrame(this.render)),this.rafId!==null&&e===0&&(cancelAnimationFrame(this.rafId),this.rafId=null)};setMaxPixelCount=(e=A)=>{this.maxPixelCount=e,this.handleResize()};setMinPixelRatio=(e=2)=>{this.minPixelRatio=e,this.handleResize()};setUniforms=e=>{this.setUniformValues(e),this.providedUniforms={...this.providedUniforms,...e},this.renderUnlessAnimating()};renderUnlessAnimating=()=>{this.rafId===null&&this.render(performance.now())};handleDocumentVisibilityChange=()=>{this.updateCurrentSpeed()};dispose=()=>{this.hasBeenDisposed=!0,this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.gl&&this.program&&(this.textures.forEach(e=>{this.gl.deleteTexture(e)}),this.textures.clear(),this.gl.deleteProgram(this.program),this.program=null,this.gl.bindBuffer(this.gl.ARRAY_BUFFER,null),this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER,null),this.gl.bindRenderbuffer(this.gl.RENDERBUFFER,null),this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,null),this.gl.getError()),this.gl.getExtension(`WEBGL_lose_context`)?.loseContext(),this.resizeObserver&&=(this.resizeObserver.disconnect(),null),this.intersectionObserver&&=(this.intersectionObserver.disconnect(),null),visualViewport?.removeEventListener(`resize`,this.handleVisualViewportChange),this.ownerDocument.removeEventListener(`visibilitychange`,this.handleDocumentVisibilityChange),this.uniformLocations={},this.canvasElement.remove(),delete this.parentElement.paperShaderMount}};function M(e,t,n){let r=e.createShader(t);return r?(e.shaderSource(r,n),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(console.error(`An error occurred compiling the shaders: `+e.getShaderInfoLog(r)),e.deleteShader(r),null)):null}function N(e,t,n){let r=e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT),i=r?r.precision:null;i&&i<23&&(t=t.replace(/precision\s+(lowp|mediump)\s+float;/g,`precision highp float;`),n=n.replace(/precision\s+(lowp|mediump)\s+float/g,`precision highp float`).replace(/\b(uniform|varying|attribute)\s+(lowp|mediump)\s+(\w+)/g,`$1 highp $3`));let a=M(e,e.VERTEX_SHADER,t),o=M(e,e.FRAGMENT_SHADER,n);if(!a||!o)return null;let s=e.createProgram();return s?(e.attachShader(s,a),e.attachShader(s,o),e.linkProgram(s),e.getProgramParameter(s,e.LINK_STATUS)?(e.detachShader(s,a),e.detachShader(s,o),e.deleteShader(a),e.deleteShader(o),s):(console.error(`Unable to initialize the shader program: `+e.getProgramInfoLog(s)),e.deleteProgram(s),e.deleteShader(a),e.deleteShader(o),null)):null}var P=`@layer paper-shaders {
  :where([data-paper-shader]) {
    isolation: isolate;
    position: relative;

    & canvas {
      contain: strict;
      display: block;
      position: absolute;
      inset: 0;
      z-index: -1;
      width: 100%;
      height: 100%;
      border-radius: inherit;
      corner-shape: inherit;
    }
  }
}`;function F(){let e=navigator.userAgent.toLowerCase();return e.includes(`safari`)&&!e.includes(`chrome`)&&!e.includes(`android`)}function le(e){let t=visualViewport?.scale??1,n=visualViewport?.width??window.innerWidth,r=window.innerWidth-e.documentElement.clientWidth,i=t*n+r,a=outerWidth/i,o=Math.round(100*a);return o%5==0?o/100:o===33?1/3:o===67?2/3:o===133?4/3:a}var I={fit:`contain`,scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},ue={none:0,contain:1,cover:2},L={maxColorCount:10},de=`#version 300 es
precision highp float;

in mediump vec2 v_imageUV;
in mediump vec2 v_objectUV;
out vec4 fragColor;

uniform sampler2D u_image;
uniform float u_time;

uniform vec4 u_colorBack;
uniform vec4 u_colors[${L.maxColorCount}];
uniform float u_colorsCount;

uniform float u_angle;
uniform float u_noise;
uniform float u_innerGlow;
uniform float u_outerGlow;
uniform float u_contour;

#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846

float getImgFrame(vec2 uv, float th) {
  float frame = 1.;
  frame *= smoothstep(0., th, uv.y);
  frame *= 1. - smoothstep(1. - th, 1., uv.y);
  frame *= smoothstep(0., th, uv.x);
  frame *= 1. - smoothstep(1. - th, 1., uv.x);
  return frame;
}

float circle(vec2 uv, vec2 c, vec2 r) {
  return 1. - smoothstep(r[0], r[1], length(uv - c));
}

float lst(float edge0, float edge1, float x) {
  return clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
}

float sst(float edge0, float edge1, float x) {
  return smoothstep(edge0, edge1, x);
}

float shadowShape(vec2 uv, float t, float contour) {
  vec2 scaledUV = uv;

  // base shape tranjectory
  float posY = mix(-1., 2., t);

  // scaleX when it's moving down
  scaledUV.y -= .5;
  float mainCircleScale = sst(0., .8, posY) * lst(1.4, .9, posY);
  scaledUV *= vec2(1., 1. + 1.5 * mainCircleScale);
  scaledUV.y += .5;

  // base shape
  float innerR = .4;
  float outerR = 1. - .3 * (sst(.1, .2, t) * (1. - sst(.2, .5, t)));
  float s = circle(scaledUV, vec2(.5, posY - .2), vec2(innerR, outerR));
  float shapeSizing = sst(.2, .3, t) * sst(.6, .3, t);
  s = pow(s, 1.4);
  s *= 1.2;

  // flat gradient to take over the shadow shape
  float topFlattener = 0.;
  {
    float pos = posY - uv.y;
    float edge = 1.2;
    topFlattener = lst(-.4, 0., pos) * (1. - sst(.0, edge, pos));
    topFlattener = pow(topFlattener, 3.);
    float topFlattenerMixer = (1. - sst(.0, .3, pos));
    s = mix(topFlattener, s, topFlattenerMixer);
  }

  // apple right circle
  {
    float visibility = sst(.6, .7, t) * (1. - sst(.8, .9, t));
    float angle = -2. -t * TWO_PI;
    float rightCircle = circle(uv, vec2(.95 - .2 * cos(angle), .4 - .1 * sin(angle)), vec2(.15, .3));
    rightCircle *= visibility;
    s = mix(s, 0., rightCircle);
  }

  // apple top circle
  {
    float topCircle = circle(uv, vec2(.5, .19), vec2(.05, .25));
    topCircle += 2. * contour * circle(uv, vec2(.5, .19), vec2(.2, .5));
    float visibility = .55 * sst(.2, .3, t) * (1. - sst(.3, .45, t));
    topCircle *= visibility;
    s = mix(s, 0., topCircle);
  }

  float leafMask = circle(uv, vec2(.53, .13), vec2(.08, .19));
  leafMask = mix(leafMask, 0., 1. - sst(.4, .54, uv.x));
  leafMask = mix(0., leafMask, sst(.0, .2, uv.y));
  leafMask *= (sst(.5, 1.1, posY) * sst(1.5, 1.3, posY));
  s += leafMask;

  // apple bottom circle
  {
    float visibility = sst(.0, .4, t) * (1. - sst(.6, .8, t));
    s = mix(s, 0., visibility * circle(uv, vec2(.52, .92), vec2(.09, .25)));
  }

  // random balls that are invisible if apple logo is selected
  {
    float pos = sst(.0, .6, t) * (1. - sst(.6, 1., t));
    s = mix(s, .5, circle(uv, vec2(.0, 1.2 - .5 * pos), vec2(.1, .3)));
    s = mix(s, .0, circle(uv, vec2(1., .5 + .5 * pos), vec2(.1, .3)));

    s = mix(s, 1., circle(uv, vec2(.95, .2 + .2 * sst(.3, .4, t) * sst(.7, .5, t)), vec2(.07, .22)));
    s = mix(s, 1., circle(uv, vec2(.95, .2 + .2 * sst(.3, .4, t) * (1. - sst(.5, .7, t))), vec2(.07, .22)));
    s /= max(1e-4, sst(1., .85, uv.y));
  }

  s = clamp(0., 1., s);
  return s;
}

float blurEdge3x3(sampler2D tex, vec2 uv, vec2 dudx, vec2 dudy, float radius, float centerSample) {
  vec2 texel = 1.0 / vec2(textureSize(tex, 0));
  vec2 r = radius * texel;

  float w1 = 1.0, w2 = 2.0, w4 = 4.0;
  float norm = 16.0;
  float sum = w4 * centerSample;

  sum += w2 * textureGrad(tex, uv + vec2(0.0, -r.y), dudx, dudy).g;
  sum += w2 * textureGrad(tex, uv + vec2(0.0, r.y), dudx, dudy).g;
  sum += w2 * textureGrad(tex, uv + vec2(-r.x, 0.0), dudx, dudy).g;
  sum += w2 * textureGrad(tex, uv + vec2(r.x, 0.0), dudx, dudy).g;

  sum += w1 * textureGrad(tex, uv + vec2(-r.x, -r.y), dudx, dudy).g;
  sum += w1 * textureGrad(tex, uv + vec2(r.x, -r.y), dudx, dudy).g;
  sum += w1 * textureGrad(tex, uv + vec2(-r.x, r.y), dudx, dudy).g;
  sum += w1 * textureGrad(tex, uv + vec2(r.x, r.y), dudx, dudy).g;

  return sum / norm;
}

void main() {
  vec2 uv = v_objectUV + .5;
  uv.y = 1. - uv.y;

  vec2 imgUV = v_imageUV;
  imgUV -= .5;
  imgUV *= 0.5714285714285714;
  imgUV += .5;
  float imgSoftFrame = getImgFrame(imgUV, .03);

  vec4 img = texture(u_image, imgUV);
  vec2 dudx = dFdx(imgUV);
  vec2 dudy = dFdy(imgUV);

  if (img.a == 0.) {
    fragColor = u_colorBack;
    return;
  }

  float t = .1 * u_time;
  t -= .3;

  float tCopy = t + 1. / 3.;
  float tCopy2 = t + 2. / 3.;

  t = mod(t, 1.);
  tCopy = mod(tCopy, 1.);
  tCopy2 = mod(tCopy2, 1.);

  vec2 animationUV = imgUV - vec2(.5);
  float angle = -u_angle * PI / 180.;
  float cosA = cos(angle);
  float sinA = sin(angle);
  animationUV = vec2(
  animationUV.x * cosA - animationUV.y * sinA,
  animationUV.x * sinA + animationUV.y * cosA
  ) + vec2(.5);

  float shape = img[0];

  img[1] = blurEdge3x3(u_image, imgUV, dudx, dudy, 8., img[1]);

  float outerBlur = 1. - mix(1., img[1], shape);
  float innerBlur = mix(img[1], 0., shape);
  float contour = mix(img[2], 0., shape);

  outerBlur *= imgSoftFrame;

  float shadow = shadowShape(animationUV, t, innerBlur);
  float shadowCopy = shadowShape(animationUV, tCopy, innerBlur);
  float shadowCopy2 = shadowShape(animationUV, tCopy2, innerBlur);

  float inner = .8 + .8 * innerBlur;
  inner = mix(inner, 0., shadow);
  inner = mix(inner, 0., shadowCopy);
  inner = mix(inner, 0., shadowCopy2);

  inner *= mix(0., 2., u_innerGlow);

  inner += (u_contour * 2.) * contour;
  inner = min(1., inner);
  inner *= (1. - shape);

  float outer = 0.;
  {
    t *= 3.;
    t = mod(t - .1, 1.);

    outer = .9 * pow(outerBlur, .8);
    float y = mod(animationUV.y - t, 1.);
    float animatedMask = sst(.3, .65, y) * (1. - sst(.65, 1., y));
    animatedMask = .5 + animatedMask;
    outer *= animatedMask;
    outer *= mix(0., 5., pow(u_outerGlow, 2.));
    outer *= imgSoftFrame;
  }

  inner = pow(inner, 1.2);
  float heat = clamp(inner + outer, 0., 1.);

  heat += (.005 + .35 * u_noise) * (fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453123) - .5);

  float mixer = heat * u_colorsCount;
  vec4 gradient = u_colors[0];
  gradient.rgb *= gradient.a;
  float outerShape = 0.;
  for (int i = 1; i < ${L.maxColorCount+1}; i++) {
    if (i > int(u_colorsCount)) break;
    float m = clamp(mixer - float(i - 1), 0., 1.);
    if (i == 1) {
      outerShape = m;
    }
    vec4 c = u_colors[i - 1];
    c.rgb *= c.a;
    gradient = mix(gradient, c, m);
  }

  vec3 color = gradient.rgb * outerShape;
  float opacity = gradient.a * outerShape;

  vec3 bgColor = u_colorBack.rgb * u_colorBack.a;
  color = color + bgColor * (1.0 - opacity);
  opacity = opacity + u_colorBack.a * (1.0 - opacity);

  color += .02 * (fract(sin(dot(uv + 1., vec2(12.9898, 78.233))) * 43758.5453123) - .5);

  fragColor = vec4(color, opacity);
}
`;function fe(e){let t=document.createElement(`canvas`),n=1e3;return new Promise((r,i)=>{let a=new Image;a.crossOrigin=`anonymous`,a.addEventListener(`load`,()=>{(typeof e==`string`?e.endsWith(`.svg`):e.type===`image/svg+xml`)&&(a.width=n,a.height=n);let o=a.naturalWidth/a.naturalHeight,s=n,c=n;o>1?c=Math.floor(n/o):s=Math.floor(n*o),t.width=s+750,t.height=c+750;let l=t.getContext(`2d`,{willReadFrequently:!0});if(!l)throw Error(`Failed to get canvas 2d context`);l.fillStyle=`white`,l.fillRect(0,0,t.width,t.height),l.drawImage(a,375,375,s,c);let{width:u,height:d}=t,f=l.getImageData(0,0,u,d).data,p=u*d,m=new Uint8ClampedArray(p);for(let e=0;e<p;e++){let t=e*4,n=f[t]??0,r=f[t+1]??0,i=f[t+2]??0;m[e]=.299*n+.587*r+.114*i|0}let h=me(m,u,d,150,3),g=me(m,u,d,18,3),_=me(m,u,d,5,1),v=l.createImageData(u,d),y=v.data;for(let e=0;e<p;e++){let t=e*4;y[t]=_[e]??0,y[t+1]=h[e]??0,y[t+2]=g[e]??0,y[t+3]=255}l.putImageData(v,0,0),t.toBlob(e=>{e?r({blob:e}):i(Error(`Failed to create PNG blob`))},`image/png`)}),a.addEventListener(`error`,()=>{i(Error(`Failed to load image`))}),a.src=typeof e==`string`?e:URL.createObjectURL(e)})}function pe(e,t,n,r){if(r<=0)return e.slice();let i=new Uint8ClampedArray(t*n),a=new Uint32Array(t*n);for(let r=0;r<n;r++){let n=0;for(let i=0;i<t;i++){let o=r*t+i,s=e[o]??0;n+=s,a[o]=n+(r>0?a[o-t]??0:0)}}for(let e=0;e<n;e++){let o=Math.max(0,e-r),s=Math.min(n-1,e+r);for(let n=0;n<t;n++){let c=Math.max(0,n-r),l=Math.min(t-1,n+r),u=s*t+l,d=s*t+(c-1),f=(o-1)*t+l,p=(o-1)*t+(c-1),m=a[u]??0,h=c>0?a[d]??0:0,g=o>0?a[f]??0:0,_=c>0&&o>0?a[p]??0:0,v=m-h-g+_,y=(l-c+1)*(s-o+1);i[e*t+n]=Math.round(v/y)}}return i}function me(e,t,n,r,i){if(r<=0||i<=1)return pe(e,t,n,r);let a=e,o=e;for(let e=0;e<i;e++)o=pe(a,t,n,r),a=o;return o}function he(e){if(Array.isArray(e))return e.length===4?e:e.length===3?[...e,1]:z;if(typeof e!=`string`)return z;let t,n,r,i=1;if(e.startsWith(`#`))[t,n,r,i]=ge(e);else if(e.startsWith(`rgb`)){let a=_e(e);if(a===null)return z;[t,n,r,i]=a}else if(e.startsWith(`hsl`)){let a=ve(e);if(a===null)return z;[t,n,r,i]=ye(a)}else return console.error(`Unsupported color format`,e),z;return[R(t,0,1),R(n,0,1),R(r,0,1),R(i,0,1)]}function ge(e){return e=e.replace(/^#/,``),(e.length===3||e.length===4)&&(e=e.split(``).map(e=>e+e).join(``)),e.length===6&&(e+=`ff`),/^[0-9a-f]{8}$/i.test(e)?[parseInt(e.slice(0,2),16)/255,parseInt(e.slice(2,4),16)/255,parseInt(e.slice(4,6),16)/255,parseInt(e.slice(6,8),16)/255]:(console.warn(`Invalid hex color`),z)}function _e(e){let t=e.match(/^rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([0-9.]+))?\s*\)$/i);return t?[parseInt(t[1]??`0`)/255,parseInt(t[2]??`0`)/255,parseInt(t[3]??`0`)/255,t[4]===void 0?1:parseFloat(t[4])]:null}function ve(e){let t=e.match(/^hsla?\s*\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*(?:,\s*([0-9.]+))?\s*\)$/i);return t?[parseInt(t[1]??`0`),parseInt(t[2]??`0`),parseInt(t[3]??`0`),t[4]===void 0?1:parseFloat(t[4])]:null}function ye(e){let[t,n,r,i]=e,a=t/360,o=n/100,s=r/100,c,l,u;if(n===0)c=l=u=s;else{let e=(e,t,n)=>(n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<1/2?t:n<2/3?e+(t-e)*(2/3-n)*6:e),t=s<.5?s*(1+o):s+o-s*o,n=2*s-t;c=e(n,t,a+1/3),l=e(n,t,a),u=e(n,t,a-1/3)}return[c,l,u,i]}var R=(e,t,n)=>Math.min(Math.max(e,t),n),z=[.5,.5,.5,1],B=e(i(),1);function be(e){let t=B.useRef(void 0),n=B.useCallback(t=>{let n=e.map(e=>{if(e!=null){if(typeof e==`function`){let n=e,r=n(t);return typeof r==`function`?r:()=>{n(null)}}return e.current=t,()=>{e.current=null}}});return()=>{n.forEach(e=>e?.())}},e);return B.useMemo(()=>e.every(e=>e==null)?null:e=>{t.current&&=(t.current(),void 0),e!=null&&(t.current=n(e))},e)}function xe(e){if(e.naturalWidth<1024&&e.naturalHeight<1024){if(e.naturalWidth<1||e.naturalHeight<1)return;let t=e.naturalWidth/e.naturalHeight;e.width=Math.round(t>1?1024*t:1024),e.height=Math.round(t>1?1024:1024/t)}}var V=r();async function Se(e){let t={},n=[],r=e=>{try{return e.startsWith(`/`)||new URL(e),!0}catch{return!1}},i=e=>{try{return!e.startsWith(`/`)&&new URL(e,window.location.origin).origin!==window.location.origin}catch{return!1}};return Object.entries(e).forEach(([e,a])=>{if(typeof a==`string`){let o=a||`data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==`;if(!r(o)){console.warn(`Uniform "${e}" has invalid URL "${o}". Skipping image loading.`);return}let s=new Promise((n,r)=>{let a=new Image;i(o)&&(a.crossOrigin=`anonymous`),a.onload=()=>{xe(a),t[e]=a,n()},a.onerror=()=>{console.error(`Could not set uniforms. Failed to load image at ${o}`),r()},a.src=o});n.push(s)}else if(a instanceof HTMLImageElement){let r=a.decode().then(()=>{xe(a),t[e]=a});n.push(r)}else t[e]=a}),await Promise.all(n),t}var Ce=(0,B.forwardRef)(function({fragmentShader:e,uniforms:t,webGlContextAttributes:n,speed:r=0,frame:i=0,width:a,height:o,minPixelRatio:s,maxPixelCount:c,mipmaps:l,style:u,...d},f){let[p,m]=(0,B.useState)(!1),h=(0,B.useRef)(null),g=(0,B.useRef)(null),_=(0,B.useRef)(n);(0,B.useEffect)(()=>((async()=>{let n=await Se(t);h.current&&!g.current&&(g.current=new j(h.current,e,n,_.current,r,i,s,c,l),m(!0))})(),()=>{g.current?.dispose(),g.current=null}),[e]),(0,B.useEffect)(()=>{let e=!1;return(async()=>{let n=await Se(t);e||g.current?.setUniforms(n)})(),()=>{e=!0}},[t,p]),(0,B.useEffect)(()=>{g.current?.setSpeed(r)},[r,p]),(0,B.useEffect)(()=>{g.current?.setMaxPixelCount(c)},[c,p]),(0,B.useEffect)(()=>{g.current?.setMinPixelRatio(s)},[s,p]),(0,B.useEffect)(()=>{g.current?.setFrame(i)},[i,p]);let v=be([h,f]);return(0,V.jsx)(`div`,{ref:v,style:a!==void 0||o!==void 0?{width:typeof a==`string`&&isNaN(+a)===!1?+a:a,height:typeof o==`string`&&isNaN(+o)===!1?+o:o,...u}:u,...d})});Ce.displayName=`ShaderMount`;function we(e,t){if(Object.keys(e).length!==Object.keys(t).length)return!1;for(let n in e)if(n===`colors`){let n=Array.isArray(e.colors),r=Array.isArray(t.colors);if(!n||!r){if(Object.is(e.colors,t.colors)===!1)return!1;continue}if(e.colors?.length!==t.colors?.length||!e.colors?.every((e,n)=>e===t.colors?.[n]))return!1}else if(Object.is(e[n],t[n])===!1)return!1;return!0}var Te=`data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==`,Ee=e=>typeof e==`object`&&typeof e.then==`function`,De=[];function Oe(e,t){if(e===t)return!0;if(!e||!t)return!1;let n=e.length;if(t.length!==n)return!1;for(let r=0;r<n;r++)if(e[r]!==t[r])return!1;return!0}function ke(e,t=null){t===null&&(t=[e]);for(let e of De)if(Oe(t,e.keys)){if(Object.prototype.hasOwnProperty.call(e,`error`))throw e.error;if(Object.prototype.hasOwnProperty.call(e,`response`))return e.response;throw e.promise}let n={keys:t,promise:(Ee(e)?e:e(...t)).then(e=>{n.response=e}).catch(e=>n.error=e)};throw De.push(n),n.promise}var Ae=(e,t)=>ke(e,t),H={name:`Default`,params:{...I,scale:.75,speed:1,frame:0,contour:.5,angle:0,noise:0,innerGlow:.5,outerGlow:.5,colorBack:`#000000`,colors:[`#11206a`,`#1f3ba2`,`#2f63e7`,`#6bd7ff`,`#ffe679`,`#ff991e`,`#ff4c00`]}};({...I});var je=(0,B.memo)(function({speed:e=H.params.speed,frame:t=H.params.frame,image:n=``,contour:r=H.params.contour,angle:i=H.params.angle,noise:a=H.params.noise,innerGlow:o=H.params.innerGlow,outerGlow:s=H.params.outerGlow,colorBack:c=H.params.colorBack,colors:l=H.params.colors,suspendWhenProcessingImage:u=!1,fit:d=H.params.fit,offsetX:f=H.params.offsetX,offsetY:p=H.params.offsetY,originX:m=H.params.originX,originY:h=H.params.originY,rotation:g=H.params.rotation,scale:_=H.params.scale,worldHeight:v=H.params.worldHeight,worldWidth:y=H.params.worldWidth,...b}){let x=typeof n==`string`?n:n.src,[ee,te]=(0,B.useState)(Te),S;S=u&&typeof window<`u`?Ae(()=>fe(x).then(e=>URL.createObjectURL(e.blob)),[x,`heatmap`]):ee,(0,B.useLayoutEffect)(()=>{if(u)return;if(!x){te(Te);return}let e,t=!0;return fe(x).then(n=>{t&&(e=URL.createObjectURL(n.blob),te(e))}),()=>{t=!1}},[x,u]);let ne=(0,B.useMemo)(()=>({u_image:S,u_contour:r,u_angle:i,u_noise:a,u_innerGlow:o,u_outerGlow:s,u_colorBack:he(c),u_colors:l.map(he),u_colorsCount:l.length,u_fit:ue[d],u_offsetX:f,u_offsetY:p,u_originX:m,u_originY:h,u_rotation:g,u_scale:_,u_worldHeight:v,u_worldWidth:y}),[e,t,r,i,a,o,s,l,c,S,d,f,p,m,h,g,_,v,y]);return(0,V.jsx)(Ce,{...b,speed:e,frame:t,fragmentShader:de,mipmaps:[`u_image`],uniforms:ne})},we),Me=`data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22200%22%20r%3D%22150%22%20fill%3D%22%23000%22%2F%3E%3C%2Fsvg%3E`,Ne={sky:[`#c0e4fc`,`#a9c8fd`,`#7ea8f8`,`#7a9eeb`],mono:[`#ececee`,`#d6d6da`,`#b9b9c0`,`#a6a6ad`],night:[`#c4e4ff`,`#9ccaff`,`#6aa6f6`,`#4a86e4`],zuli:[`#8aa6d6`,`#5a7fbf`,`#3a63a6`,`#245091`],"zuli-night":[`#a9c1ea`,`#7d9fd9`,`#557fc4`,`#3a67b0`]},Pe={position:`absolute`,inset:0,width:`100%`,height:`100%`};function Fe(){return typeof performance>`u`?0:performance.now()}function Ie({size:e,palette:t}){let[n]=(0,B.useState)(Fe);return(0,V.jsx)(B.Suspense,{fallback:(0,V.jsx)(`span`,{className:`orbling-heat`}),children:(0,V.jsx)(je,{suspendWhenProcessingImage:!0,maxPixelCount:(e*2)**2,style:Pe,image:Me,colorBack:`#00000000`,colors:Ne[t],contour:.6,innerGlow:.5,outerGlow:1,noise:.2,scale:1.3,speed:.3,frame:n})})}function Le({size:e,heat:t,palette:n}){return(0,V.jsxs)(`span`,{className:`orbling-ball`,children:[t?(0,V.jsx)(Ie,{size:e,palette:n}):(0,V.jsx)(`span`,{className:`orbling-heat`}),(0,V.jsx)(`span`,{className:`orbling-gloss`}),(0,V.jsxs)(`span`,{className:`orbling-eyes`,children:[(0,V.jsx)(`i`,{}),(0,V.jsx)(`i`,{})]})]})}var Re=[0,1,2];function ze(){let e=(0,B.useId)();return(0,V.jsxs)(`svg`,{className:`orbling-q`,viewBox:`0 0 100 140`,children:[(0,V.jsx)(`defs`,{children:(0,V.jsxs)(`linearGradient`,{id:e,x1:`0`,y1:`0`,x2:`0`,y2:`1`,children:[(0,V.jsx)(`stop`,{offset:`0`,stopColor:`var(--blue)`}),(0,V.jsx)(`stop`,{offset:`1`,stopColor:`var(--blue-deep)`})]})}),(0,V.jsx)(`path`,{className:`orbling-q-hook`,pathLength:1,stroke:`url(#${e})`,d:`M24 40 C24 18 40 6 58 6 C78 6 92 20 92 38 C92 56 78 64 68 72 C61 78 58 84 58 96`}),(0,V.jsx)(`circle`,{className:`orbling-q-dot`,cx:`58`,cy:`122`,r:`10`})]})}function Be(){return(0,V.jsxs)(`svg`,{className:`orbling-bang`,viewBox:`0 0 40 100`,children:[(0,V.jsx)(`path`,{d:`M20 4 C27 4 31 9 30 16 L26 62 C25.5 67 23 69 20 69 C17 69 14.5 67 14 62 L10 16 C9 9 13 4 20 4 Z`}),(0,V.jsx)(`circle`,{cx:`20`,cy:`87`,r:`9`})]})}function Ve(){return(0,V.jsxs)(`span`,{className:`orbling-fx`,children:[(0,V.jsx)(`span`,{className:`orbling-dot`,"data-side":`l`}),(0,V.jsx)(`span`,{className:`orbling-dot`,"data-side":`r`}),Re.map(e=>(0,V.jsx)(`span`,{className:`orbling-z`,style:{"--i":e},children:`z`},e)),(0,V.jsx)(ze,{}),(0,V.jsx)(Be,{})]})}var He={idle:{label:`Idle`,loop:[`idle`]},thinking:{label:`Thinking…`,intro:`spin`,loop:[`ponder`]},reading:{label:`Reading…`,loop:[`read`]},typing:{label:`Typing…`,loop:[`dots`]},working:{label:`Working…`,loop:[`gear`]},asking:{label:`Asking…`,loop:[`wonder`,`stamp`]},waiting:{label:`Waiting…`,loop:[`down`]},watching:{label:`Watching`,loop:[`watch`]},surprised:{label:`Surprised`,loop:[`surprise`]},sleepy:{label:`Sleepy`,loop:[`sleep`]},error:{label:`Error`,loop:[`shake`]}};Object.keys(He);function Ue(e,t){let{intro:n,loop:r}=He[e];return n&&t===0?n:r[(n?t-1:t)%r.length]}function We(e){let[t,n]=(0,B.useState)({mood:e,step:0});t.mood!==e&&n({mood:e,step:0});function r(){n(e=>({...e,step:e.step+1}))}return[Ue(e,t.step),r]}var Ge=.3;function Ke(e){return Math.max(-1,Math.min(1,e))}function qe(e){let t=e.querySelector(`.orbling-eyes`),n=e.querySelector(`.orbling-body`),r={x:0,y:0},i={x:0,y:0},a={x:0,y:0,reach:0},o=0;function s(){let t=e.getBoundingClientRect();a={x:t.left+t.width/2,y:t.top+t.height/2,reach:Math.max(t.width*4,240)}}function c(){i.x+=(r.x-i.x)*Ge,i.y+=(r.y-i.y)*Ge,t.style.setProperty(`--ry`,`${i.x*28}deg`),t.style.setProperty(`--rx`,`${i.y*-24}deg`),n.style.rotate=`${i.x*6}deg`,n.style.translate=`${i.x*.02}em ${i.y*.015}em`,o=Math.abs(r.x-i.x)+Math.abs(r.y-i.y)>.002?requestAnimationFrame(c):0}function l(e){r.x=Ke((e.clientX-a.x)/a.reach),r.y=Ke((e.clientY-a.y)/a.reach),o||=requestAnimationFrame(c)}return s(),window.addEventListener(`pointermove`,l,{passive:!0}),window.addEventListener(`scroll`,s,{passive:!0}),window.addEventListener(`resize`,s),()=>{window.removeEventListener(`pointermove`,l),window.removeEventListener(`scroll`,s),window.removeEventListener(`resize`,s),cancelAnimationFrame(o),t.style.removeProperty(`--ry`),t.style.removeProperty(`--rx`),n.style.removeProperty(`rotate`),n.style.removeProperty(`translate`)}}function Je(e,t){(0,B.useEffect)(()=>{if(t&&e.current)return qe(e.current)},[e,t])}function U({mood:e=`idle`,size:t=72,palette:n=`sky`,hue:r=0,heat:i=!0,label:a,className:o=``}){let s=(0,B.useRef)(null),[c,l]=We(e),u={fontSize:t,"--hue":`${r}deg`};return Je(s,c===`watch`),(0,V.jsxs)(`span`,{ref:s,className:`orbling ${o}`.trim(),"data-act":c,"data-palette":n,style:u,role:a?`img`:void 0,"aria-label":a,"aria-hidden":!a,children:[(0,V.jsx)(`span`,{className:`orbling-clock`,onAnimationIteration:l},c),(0,V.jsx)(Ve,{}),(0,V.jsxs)(`span`,{className:`orbling-body`,children:[(0,V.jsxs)(`span`,{className:`orbling-mask`,children:[(0,V.jsx)(Le,{size:t,heat:i,palette:n}),(0,V.jsx)(`span`,{className:`orbling-shade`})]}),(0,V.jsx)(`span`,{className:`orbling-tint`})]})]})}function Ye(e,t,n){let r=[],i=/\*\*(.+?)\*\*|\[((?:x[A-Z0-9]{8}-)?(?:co|off|chg|o\d+|p\d+|f\d+))\]|\[([^\]]+)\]\((https?:[^)\s]+)\)/g,a=0,o,s=0;for(;o=i.exec(e);)o.index>a&&r.push(e.slice(a,o.index)),o[1]==null?o[2]==null?r.push((0,V.jsx)(`a`,{href:o[4],target:`_blank`,rel:`noreferrer`,className:`underline underline-offset-2`,children:o[3]},n+`l`+s++)):r.push((0,V.jsx)(B.Fragment,{children:t(o[2])},n+`m`+s++)):r.push((0,V.jsx)(`b`,{className:`font-semibold`,children:Ye(o[1],t,n+`i`+s)},n+`b`+s++)),a=i.lastIndex;return a<e.length&&r.push(e.slice(a)),r}var Xe=e=>e.replace(/\s+(\[(?:x[A-Z0-9]{8}-)?(?:co|off|chg|o\d+|p\d+|f\d+)\])/g,`$1`).replace(/^#{1,6}\s+/gm,``);function Ze({text:e,mark:t,tail:n=null}){let r=Xe(e).split(`
`),i=[],a=null,o=[],s=()=>{o.length&&(i.push({t:`p`,lines:o}),o=[])},c=()=>{a&&=(i.push({t:`ul`,items:a}),null)};for(let e of r){let t=e.trimEnd(),n=/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(t);n?(s(),(a||=[]).push(n[1])):t.trim()?(c(),o.push(t)):(s(),c())}return s(),c(),(0,V.jsx)(V.Fragment,{children:i.map((e,r)=>{let a=r===i.length-1;return e.t===`ul`?(0,V.jsx)(`ul`,{className:`zc-ul`,children:e.items.map((i,o)=>(0,V.jsxs)(`li`,{children:[Ye(i,t,r+`.`+o),a&&o===e.items.length-1?n:null]},o))},r):(0,V.jsxs)(`p`,{children:[e.lines.map((e,n)=>(0,V.jsxs)(B.Fragment,{children:[n?(0,V.jsx)(`br`,{}):null,Ye(e,t,r+`.`+n)]},n)),a?n:null]},r)})})}var Qe=`1 Dec 2026`,$e=`https://docs.claude.com/en/docs/about-claude/pricing`,W={"claude-haiku-5-5":{name:`Claude Haiku 5.5`,in:.1,w5m:.125,w1h:.2,read:.01,out:.5,long:{over:1e5,in:.5,w5m:.625,w1h:1,read:.05,out:2.5}},"claude-haiku-4-5-20251001":{name:`Claude Haiku 4.5`,in:1,w5m:1.25,w1h:2,read:.1,out:5},"claude-sonnet-5":{name:`Claude Sonnet 5`,in:2,w5m:2.5,w1h:4,read:.2,out:10}},et=10/1e3,tt=.76596,nt=`1 Dec 2026`;function rt(e,t){let n=W[e];if(!n)return null;let r=t.input_tokens||0,i=t.cache_read_input_tokens||0,a=t.output_tokens||0,o=t.cache_creation||null,s=o&&o.ephemeral_1h_input_tokens||0,c=o?o.ephemeral_5m_input_tokens||0:t.cache_creation_input_tokens||0,l=o?c+s:t.cache_creation_input_tokens||0,u=r+l+i,d=n.long&&u>n.long.over?n.long:n,f=t.server_tool_use&&t.server_tool_use.web_search_requests||0,p={input:r*d.in/1e6,cacheWrite:(c*d.w5m+s*d.w1h)/1e6,cacheRead:i*d.read/1e6,output:a*d.out/1e6,search:f*et};return{usd:p.input+p.cacheWrite+p.cacheRead+p.output+p.search,parts:p,tokens:{input:r,cacheWrite:l,cacheRead:i,output:a},searches:f,longTier:d!==n}}function it(e,t){if(!e)return t;if(!t)return e;let n=(e,t)=>Object.fromEntries(Object.keys(e).map(n=>[n,(e[n]||0)+(t[n]||0)]));return{usd:e.usd+t.usd,parts:n(e.parts,t.parts),tokens:n(e.tokens,t.tokens),searches:e.searches+t.searches,longTier:e.longTier||t.longTier,requests:(e.requests||1)+(t.requests||1)}}var G=e=>`$`+ot(e,8),at=e=>`£`+ot(e*tt,6);function ot(e,t){return e?e.toFixed(t).replace(/0+$/,``).replace(/\.$/,``):`0`}var st=`https://find-and-update.company-information.service.gov.uk`,ct=[`Jan`,`Feb`,`Mar`,`Apr`,`May`,`Jun`,`Jul`,`Aug`,`Sep`,`Oct`,`Nov`,`Dec`],K=e=>{let t=/^(\d{4})-(\d{2})-(\d{2})/.exec(e||``);return t?`${+t[3]} ${ct[t[2]-1]} ${t[1]}`:``},lt=e=>e&&e.year?`${ct[(e.month||1)-1]} ${e.year}`:``,q=e=>String(e||``).replace(/-/g,` `).replace(/^\w/,e=>e.toUpperCase()),J=(e,n)=>(t[e]||{})[n]||q(n);function ut(e,t={}){return String(e||``).replace(/\*\*/g,``).replace(/\{([a-z_]+)\}/g,(e,n)=>{let r=t[n];return r==null||r===``?``:/^\d{4}-\d{2}-\d{2}$/.test(r)?K(r):String(r)}).replace(/\s+/g,` `).replace(/\s([,.])/g,`$1`).trim()}var dt=e=>{let n=e.description,r=e.description_values||{};if(!n||n===`legacy`)return r.description||e.type||`Filing`;let i=t.fh_description&&t.fh_description[n];return i?ut(i,r):r.description||q(n)},ft=e=>e?[e.care_of,e.po_box,e.premises,e.address_line_1,e.address_line_2,e.locality,e.region,e.postal_code,e.country].filter(Boolean).join(`, `):``,pt=e=>String(e||``).split(`/`).filter(Boolean).pop(),mt=new Map,Y=(e,t)=>(mt.set(e,t),e);function ht(e,r=``){let i=e.profile,a=i.company_number,o=i.company_name,s=[],c=e=>r+e,l=i.accounts||{},u=i.confirmation_statement||{};Y(c(`co`),{kind:`ch`,label:o,sub:`Company profile`,href:n.company(a,o),ext:st+`/company/`+a}),s.push(`[${c(`co`)}] ${o}, company number ${a}. Status: ${J(`company_status`,i.company_status)}${i.company_status_detail?` (`+J(`company_status_detail`,i.company_status_detail)+`)`:``}. Type: ${J(`company_type`,i.type)}. Incorporated ${K(i.date_of_creation)}${i.date_of_cessation?`, dissolved `+K(i.date_of_cessation):``}. Jurisdiction: ${J(`jurisdiction`,i.jurisdiction)}.`),s.push(`[${c(`co`)}] Registered office: ${ft(i.registered_office_address)}.`),i.sic_codes&&s.push(`[${c(`co`)}] SIC codes: ${i.sic_codes.map(e=>e+` `+(t.sic_descriptions&&t.sic_descriptions[e]||``)).join(`; `)}.`),i.previous_company_names&&i.previous_company_names.length&&s.push(`[${c(`co`)}] Previous names: ${i.previous_company_names.map(e=>`${e.name} (${K(e.effective_from)} to ${K(e.ceased_on)})`).join(`; `)}.`),s.push(`[${c(`co`)}] Accounts: last made up to ${K(l.last_accounts&&l.last_accounts.made_up_to)||`none filed`}${l.last_accounts&&l.last_accounts.type?` (`+J(`account_type`,l.last_accounts.type)+`)`:``}; next accounts made up to ${K(l.next_made_up_to)}, due by ${K(l.next_due)}${l.overdue?` (OVERDUE)`:``}. Confirmation statement: last made up to ${K(u.last_made_up_to)}, next due by ${K(u.next_due)}${u.overdue?` (OVERDUE)`:``}.`),i.has_insolvency_history&&s.push(`[${c(`co`)}] Has insolvency history.`);let d=e.officers&&e.officers.items||[],f=d.filter(e=>!e.resigned_on),p=d.filter(e=>e.resigned_on);Y(c(`off`),{kind:`ch`,label:`Officers`,sub:`${f.length} active, ${p.length} former`,href:n.officers(a,``,o)}),s.push(`[${c(`off`)}] Officers: ${f.length} active, ${p.length} former.`);let m=new Set([...f,...p.slice().sort((e,t)=>String(t.resigned_on).localeCompare(String(e.resigned_on))).slice(0,5)].slice(0,30));d.forEach((e,t)=>{if(!m.has(e))return;let r=c(`o`+(t+1)),i=pt(e.links&&e.links.officer&&e.links.officer.appointments&&e.links.officer.appointments.replace(/\/appointments$/,``));Y(r,{kind:`ch`,label:e.name,sub:J(`officer_role`,e.officer_role),href:i?n.person(i,e.name):n.officers(a,``,o)}),s.push(`[${r}] ${J(`officer_role`,e.officer_role)}: ${e.name}; appointed ${K(e.appointed_on)||`unknown`}${e.resigned_on?`; resigned `+K(e.resigned_on):` (active)`}${e.occupation?`; occupation `+e.occupation:``}${e.nationality?`; nationality `+e.nationality:``}${e.country_of_residence?`; lives in `+e.country_of_residence:``}${lt(e.date_of_birth)?`; born `+lt(e.date_of_birth):``}.`)});let h=e.psc&&e.psc.items||[];h.forEach((e,r)=>{let i=c(`p`+(r+1)),l=pt(e.links&&e.links.self);Y(i,{kind:`ch`,label:e.name,sub:`Person with significant control`,href:l?n.psc(l,e.name):n.company(a,o)});let u=e.identification?`; registered as ${[e.identification.legal_form,e.identification.registration_number&&`no. `+e.identification.registration_number,e.identification.place_registered].filter(Boolean).join(`, `)}`:``;s.push(`[${i}] PSC (${q(e.kind).replace(/ person with significant control/i,``)}): ${e.name}; notified ${K(e.notified_on)}${e.ceased_on?`; ceased `+K(e.ceased_on):` (current)`}; control: ${(e.natures_of_control||[]).map(e=>t.psc_description&&t.psc_description[e]||q(e)).join(`; `)}${u}.`)}),h.length||s.push(`[${c(`co`)}] No persons with significant control are listed.`);let g=e.filings&&e.filings.items||[];e.filings&&e.filings.total_count!=null&&s.push(`[${c(`co`)}] Filing history: ${e.filings.total_count} filings in total; the latest ${Math.min(g.length,15)} are listed below (newest first).`),g.slice(0,15).forEach((e,t)=>{let n=c(`f`+(t+1));Y(n,{kind:`filing`,label:e.type||`Filing`,sub:K(e.date),title:dt(e),href:e.links&&e.links.self?st+e.links.self+`/document?format=pdf&download=0`:st+`/company/`+a+`/filing-history`}),s.push(`[${n}] Filed ${K(e.date)}: ${e.type} ${dt(e)}.`)});let _=e.charges&&!e.charges._http?e.charges:null;if(_){Y(c(`chg`),{kind:`ch`,label:`Charges`,sub:`${_.total_count||0} registered`,href:n.charges(a,o)});let e=(_.items||[])[0];s.push(`[${c(`chg`)}] Charges: ${_.total_count||0} in total; ${_.unfiltered_count,``}${_.satisfied_count||0} satisfied, ${_.part_satisfied_count||0} part satisfied, ${(_.total_count||0)-(_.satisfied_count||0)-(_.part_satisfied_count||0)} outstanding.${e?` Latest created ${K(e.created_on)}${e.persons_entitled?` for `+e.persons_entitled.map(e=>e.name).join(`, `):``}; status ${q(e.status)}${e.satisfied_on?` on `+K(e.satisfied_on):``}.`:``}`)}else s.push(`[${c(`co`)}] No charges are registered.`);return s.join(`
`)}async function gt(e){let{raw:t}=await a(o(e));return{name:t.profile.company_name,number:t.profile.company_number,text:ht(t)}}var _t={name:`companies_house`,description:`Look up UK companies on Companies House. action "search" finds companies by name (returns up to 5 with numbers). action "company" returns the full record (profile, officers, PSCs, recent filings, charges) for one company number, with source ids to cite. Use this for a company other than the one on the page.`,input_schema:{type:`object`,properties:{action:{type:`string`,enum:[`search`,`company`]},query:{type:`string`,description:`Company name, for search`},number:{type:`string`,description:`Company number, for company`}},required:[`action`]}};async function vt(e){if(e.action===`search`){let t=((await s(`/search/companies?items_per_page=5&q=`+encodeURIComponent(e.query||``))).items||[]).slice(0,5);return{label:`Searched Companies House for “${e.query}”`,text:t.length?t.map(e=>`${e.company_number} ${e.title} (${q(e.company_status)}, ${q(e.company_type)}, incorporated ${K(e.date_of_creation)}) ${e.address_snippet||``}`).join(`
`):`No matches.`}}let t=o(e.number),{raw:n}=await a(t);return{label:`Read ${n.profile.company_name===n.profile.company_name.toUpperCase()?n.profile.company_name.toLowerCase().replace(/\b([a-z])/g,e=>e.toUpperCase()).replace(/\b(Plc|Llp)\b/g,e=>e.toUpperCase()):n.profile.company_name}’s Companies House record`,text:ht(n,`x`+t+`-`)}}function yt(e){return`You are Zuli's assistant, inside Zuli, a UK company and director lookup app. The user is on the page for ${e.name} (${e.number}). Today is ${K(new Date().toISOString().slice(0,10))}.

How to answer:
- Use the Companies House record below first. After every claim taken from it, add the id of the line it came from in square brackets, e.g. "Accounts are due by **30 Sep 2027** [co]". Use only ids that appear below or in companies_house tool results. Never invent ids.
- Companies House can't tell you what a company actually does, its brand, products, customers, size or news. Only for those, use web_search, once. Web facts are cited automatically, so don't add brackets to them.
- For a different UK company's officers, owners or filings, use the companies_house tool rather than the web.
- Simple filing questions (directors, owners, dates, charges, address) must be answered from the record without searching.
- British English. Be brief: two to five short sentences, or a short list. No headings, no preamble, no sign-off, no follow-up offers.
- Put every date and every figure in **bold**.
- Say "Likely" for inferences, never "Probably". A corporate PSC with 75% or more is likely the parent company.
- Never mention where the data comes from in general terms (no "according to Companies House data" disclaimers); the source chips show it.
- If the question has nothing to do with companies, say in one sentence what you can help with.

Companies House record for ${e.name}:
${e.text}`}var X=`claude-haiku-5-5`,bt=`prosper.key.claude`,xt=()=>{let e=null;try{e=localStorage.getItem(bt)}catch{return``}if(!e)return``;try{let t=JSON.parse(e);return typeof t==`string`?t.trim():``}catch{return e.trim()}},St=e=>{try{e?localStorage.setItem(bt,JSON.stringify(String(e).trim())):localStorage.removeItem(bt)}catch{}},Z=class extends Error{constructor(e,t,n){super(t),this.kind=e,this.status=n}};function Ct(e,t){let n=t&&t.error&&t.error.message||``;return/credit balance is too low/i.test(n)?new Z(`credit`,`Your Claude credit has run out, so Anthropic refused the request. Top up at platform.claude.com/settings/billing and ask again.`,e):e===401?new Z(`key`,`Anthropic rejected the key (401). Check it and save it again.`,e):e===403?new Z(`key`,`This key isn’t allowed to use the API (403).`,e):e===429?new Z(`rate`,`Anthropic’s rate limit was hit. Wait a moment and ask again.`,e):e===529||e>=500?new Z(`busy`,`Anthropic is overloaded right now. Try again in a minute.`,e):new Z(`api`,n||`Claude returned an error (`+e+`).`,e)}var wt=[{type:`web_search_20250305`,name:`web_search`,max_uses:1,user_location:{type:`approximate`,country:`GB`,timezone:`Europe/London`}},_t];async function*Tt(e){let t=e.body.getReader(),n=new TextDecoder,r=``;for(;;){let{value:e,done:i}=await t.read();if(i)break;r+=n.decode(e,{stream:!0});let a;for(;(a=r.indexOf(`

`))>=0;){let e=r.slice(0,a);r=r.slice(a+2);let t=e.split(`
`).filter(e=>e.startsWith(`data:`)).map(e=>e.slice(5).trim()).join(``);if(t)try{yield JSON.parse(t)}catch{}}}}var Et=!0;async function Dt({key:e,model:t,system:n,messages:r,signal:i,emit:a,step:o}){let s;for(let a=0;a<2;a++){let a={model:t,max_tokens:2048,stream:!0,output_config:{effort:`low`},system:[{type:`text`,text:n}],tools:wt,messages:r};Et&&(a.cache_control={type:`ephemeral`});try{s=await fetch(`https://api.anthropic.com/v1/messages`,{method:`POST`,signal:i,headers:{"content-type":`application/json`,"x-api-key":e,"anthropic-version":`2023-06-01`,"anthropic-dangerous-direct-browser-access":`true`},body:JSON.stringify(a)})}catch(e){throw e.name===`AbortError`?e:new Z(`network`,`Couldn’t reach Anthropic. Check your connection and try again.`)}if(s.ok)break;let o=null;try{o=await s.json()}catch{}if(s.status===400&&Et&&/cache_control/i.test(o&&o.error&&o.error.message||``))Et=!1;else throw Ct(s.status,o)}let c=[],l={},u={},d=null;for await(let e of Tt(s))if(e.type===`message_start`)u=Object.assign({},e.message.usage);else if(e.type===`content_block_start`){let t=Object.assign({},e.content_block);c[e.index]=t,t.type===`text`&&(t.text=t.text||``,a({type:`text_start`,step:o,index:e.index})),t.type===`thinking`&&(t.thinking=t.thinking||``,a({type:`thinking`,step:o})),(t.type===`server_tool_use`||t.type===`tool_use`)&&(l[e.index]=``,a({type:t.type===`tool_use`?`tool_start`:`search_start`,step:o,index:e.index,name:t.name})),t.type===`web_search_tool_result`&&a({type:`search_results`,step:o,id:t.tool_use_id,results:Array.isArray(t.content)?t.content.map(e=>({url:e.url,title:e.title})):[],error:Array.isArray(t.content)?null:t.content&&t.content.error_code})}else if(e.type===`content_block_delta`){let t=c[e.index],n=e.delta;n.type===`text_delta`?(t.text+=n.text,a({type:`text`,step:o,index:e.index,text:n.text})):n.type===`citations_delta`?((t.citations=t.citations||[]).push(n.citation),a({type:`citation`,step:o,index:e.index,citation:n.citation})):n.type===`input_json_delta`?l[e.index]+=n.partial_json:n.type===`thinking_delta`?t.thinking+=n.thinking:n.type===`signature_delta`&&(t.signature=(t.signature||``)+n.signature)}else if(e.type===`content_block_stop`){let t=c[e.index];if(t&&(t.type===`server_tool_use`||t.type===`tool_use`)){try{t.input=l[e.index]?JSON.parse(l[e.index]):t.input||{}}catch{t.input={}}a({type:t.type===`tool_use`?`tool_input`:`search_query`,step:o,index:e.index,id:t.id,input:t.input})}}else if(e.type===`message_delta`){if(e.delta&&e.delta.stop_reason&&(d=e.delta.stop_reason),e.usage)for(let[t,n]of Object.entries(e.usage))n!=null&&(u[t]=n)}else if(e.type===`error`)throw Ct(e.error&&e.error.type===`overloaded_error`?529:500,{error:e.error});let f=c.filter(e=>e&&!(e.type===`text`&&!e.text));return{content:f.length?f:[{type:`text`,text:`(no answer)`}],usage:u,stop:d}}async function Ot({key:e,model:t=X,system:n,history:r,signal:i,emit:a}){let o=null,s=null;for(let c=0;c<6;c++){let l=await Dt({key:e,model:t,system:n,messages:r,signal:i,emit:a,step:c}),u=rt(t,l.usage);if(u.requests=1,u.usage=l.usage,o=o?Object.assign(it(o,u),{usages:[...o.usages,l.usage]}):Object.assign(u,{usages:[l.usage]}),a({type:`cost`,cost:o}),r.push({role:`assistant`,content:l.content}),s=l,l.stop!==`pause_turn`){if(l.stop===`tool_use`){let e=l.content.filter(e=>e.type===`tool_use`),t=[];for(let n of e){a({type:`tool_run`,id:n.id,input:n.input});try{let e=await vt(n.input||{});a({type:`tool_done`,id:n.id,label:e.label}),t.push({type:`tool_result`,tool_use_id:n.id,content:e.text})}catch(e){a({type:`tool_done`,id:n.id,label:`Companies House lookup failed`}),t.push({type:`tool_result`,tool_use_id:n.id,content:`Lookup failed: `+(e.message||e),is_error:!0})}}r.push({role:`user`,content:t})}else break}}return{cost:o,stop:s&&s.stop}}function kt(e,t){let n=e.slice(t),r=n[0],i=n.filter(e=>e.role===`assistant`),a=i[i.length-1],o=a?a.content.filter(e=>e.type===`text`).map(e=>e.text).join(``).trim():``;e.length=t,e.push(r,{role:`assistant`,content:[{type:`text`,text:o||`(no answer)`}]})}var At=()=>window.matchMedia(`(prefers-reduced-motion: reduce)`).matches;function jt(e=210,t=22,n=60){let r=Math.sqrt(e),i=t/(2*Math.sqrt(e)),a=r*Math.sqrt(1-i*i),o=[];for(let e=0;e<=n;e++){let t=e/n*1.25;o.push(1-Math.exp(-i*r*t)*(Math.cos(a*t)+i*r/a*Math.sin(a*t)))}return o[n]=1,`linear(`+o.map(e=>+e.toFixed(4)).join(`, `)+`)`}var Mt=jt(170,20),Nt=jt(170,24),Pt=`cubic-bezier(0.16, 1, 0.3, 1)`,Ft=`cubic-bezier(0.55, 0, 0.75, 0.2)`;function It(){let[e,t]=(0,B.useState)(()=>document.documentElement.classList.contains(`dark`));return(0,B.useEffect)(()=>{let e=new MutationObserver(()=>t(document.documentElement.classList.contains(`dark`)));return e.observe(document.documentElement,{attributes:!0,attributeFilter:[`class`]}),()=>e.disconnect()},[]),e}var Lt=1,Rt=`zuli.ai.spent`,zt=()=>new Date().toLocaleDateString(`en-CA`,{timeZone:`Europe/London`}),Bt=()=>{try{let e=JSON.parse(localStorage.getItem(Rt)||`null`);return e&&e.d===zt()?e.usd:0}catch{return 0}},Vt=e=>{try{localStorage.setItem(Rt,JSON.stringify({d:zt(),usd:Bt()+e}))}catch{}},Ht={idle:`idle`,reading:`reading`,thinking:`thinking`,searching:`working`,looking:`reading`,typing:`typing`,error:`error`,key:`asking`},Ut=new Set([`and`,`of`,`the`,`for`,`in`,`on`,`at`,`to`,`de`]);function Q(e){let t=String(e||``).trim();return!t||t!==t.toUpperCase()?t:t.toLowerCase().split(/(\s+|-|\(|\))/).map((e,t)=>/^(plc|llp|lp|uk|cic|ii|iii|iv)$/.test(e)?e.toUpperCase():t&&Ut.has(e)?e:e.replace(/^([a-z])/,e=>e.toUpperCase()).replace(/^Mc([a-z])/,(e,t)=>`Mc`+t.toUpperCase())).join(``).replace(/\b(\w)'(\w)/g,(e,t,n)=>t+`'`+n)}var Wt=e=>Q(e).replace(/[ ,]+(Ltd|Limited|PLC|LLP|LP|Holdings)\.?$/i,``),$=e=>{try{return new URL(e).hostname.replace(/^www\./,``)}catch{return e}};function Gt(e){return e.kind===`web`?O:e.kind===`filing`?m:/Officers/.test(e.label)?h:/Charges/.test(e.label)?l:/Person|PSC|Director|Secretary|Member/i.test(e.sub||``)?C:x}function Kt({s:e,n:t,i:n}){let r=Gt(e),i=/^https?:/.test(e.href),a=e.kind===`web`?$(e.href):e.kind===`filing`?e.label:Q(e.label),o=e.kind===`web`?``:e.sub;return(0,V.jsxs)(b,{children:[(0,V.jsx)(f,{asChild:!0,children:(0,V.jsxs)(`a`,{className:`zc-chip`,href:e.href,target:i?`_blank`:void 0,rel:`noreferrer`,style:{"--i":n},children:[(0,V.jsx)(`span`,{className:`zc-chip-n`,children:t}),(0,V.jsx)(r,{className:`size-3.5 shrink-0`}),(0,V.jsx)(`span`,{className:`truncate`,children:a}),o?(0,V.jsx)(`span`,{className:`zc-chip-sub`,children:o}):null]})}),(0,V.jsxs)(d,{side:`top`,className:`max-w-72`,children:[(0,V.jsx)(`span`,{className:`block font-medium`,children:e.title||(e.kind===`web`?e.title:e.label)}),e.kind===`web`?(0,V.jsx)(`span`,{className:`block opacity-70`,children:e.href}):e.kind===`filing`?(0,V.jsxs)(`span`,{className:`block opacity-70`,children:[`Filed `,e.sub,` · opens the filing`]}):(0,V.jsx)(`span`,{className:`block opacity-70`,children:e.sub})]})]})}function qt({cost:e,model:t}){let[n,r]=(0,B.useState)(!1),i=(0,B.useRef)(null);if((0,B.useEffect)(()=>{if(n){let e=setTimeout(()=>i.current?.scrollIntoView({block:`nearest`,behavior:`smooth`}),360);return()=>clearTimeout(e)}},[n]),!e)return null;let a=e.tokens,o=W[t],s=e.parts,c=(e,t,n)=>t?(0,V.jsxs)(`div`,{className:`zc-pr-row`,children:[(0,V.jsx)(`span`,{children:e}),(0,V.jsx)(`span`,{className:`tabular-nums`,children:n}),(0,V.jsx)(`b`,{className:`tabular-nums`,children:G(t)})]}):null;return(0,V.jsxs)(`div`,{className:`zc-price`,ref:i,children:[(0,V.jsxs)(`button`,{className:`zc-price-btn`,onClick:()=>r(e=>!e),"aria-expanded":n,children:[(0,V.jsxs)(`span`,{children:[`This answer cost `,(0,V.jsx)(`b`,{children:G(e.usd)}),` `,(0,V.jsxs)(`span`,{className:`opacity-80`,children:[`(`,at(e.usd),`)`]})]}),(0,V.jsxs)(`span`,{className:`zc-price-meta`,children:[(a.input+a.cacheWrite+a.cacheRead).toLocaleString(`en-GB`),` in · `,a.output.toLocaleString(`en-GB`),` out`,e.searches?` · ${e.searches} search${e.searches>1?`es`:``}`:``]})]}),(0,V.jsx)(`div`,{className:`zc-pr-wrap`,"data-open":n,children:(0,V.jsxs)(`div`,{className:`zc-pr`,children:[c(`Input`,s.input,`${a.input.toLocaleString(`en-GB`)} × $${e.longTier?o.long.in:o.in}/M`),c(`Cache write`,s.cacheWrite,`${a.cacheWrite.toLocaleString(`en-GB`)} × $${e.longTier?o.long.w5m:o.w5m}/M`),c(`Cache read`,s.cacheRead,`${a.cacheRead.toLocaleString(`en-GB`)} × $${e.longTier?o.long.read:o.read}/M`),c(`Output`,s.output,`${a.output.toLocaleString(`en-GB`)} × $${e.longTier?o.long.out:o.out}/M`),c(`Web search`,s.search,`${e.searches} × $0.01`),(0,V.jsxs)(`div`,{className:`zc-pr-foot`,children:[o.name,` · `,e.requests||1,` API call`,(e.requests||1)>1?`s`:``,` · `,(0,V.jsx)(`a`,{href:$e,target:`_blank`,rel:`noreferrer`,className:`underline underline-offset-2`,children:`Anthropic prices`}),` checked `,Qe,` · £ at `,tt,` per $ (ECB, `,nt,`)`]})]})})]})}function Jt({steps:e,done:t}){let[n,r]=(0,B.useState)(!1);if(!e.length)return null;let i=!t||n;return(0,V.jsxs)(`div`,{className:`zc-steps`,children:[t?(0,V.jsxs)(`button`,{className:`zc-steps-sum`,onClick:()=>r(e=>!e),children:[(0,V.jsx)(p,{className:`size-3.5`}),Yt(e),(0,V.jsx)(`span`,{className:`zc-caret`,"data-open":n})]}):null,(0,V.jsx)(`div`,{className:`zc-steps-wrap`,"data-open":i,children:(0,V.jsx)(`ol`,{className:`zc-steps-list`,children:e.map(e=>{let t=e.kind===`web`?O:e.kind===`ch`?w:m;return(0,V.jsxs)(`li`,{"data-state":e.state,className:`zc-step`,children:[(0,V.jsx)(`span`,{className:`zc-step-ic`,children:e.state===`done`?(0,V.jsx)(p,{className:`size-3`}):(0,V.jsx)(t,{className:`size-3`})}),(0,V.jsx)(`span`,{className:e.state===`run`?`zc-shimmer`:``,children:e.label}),e.results?(0,V.jsxs)(`span`,{className:`zc-step-n`,children:[e.results.length,` result`,e.results.length===1?``:`s`]}):null]},e.id)})})})]})}function Yt(e){let t=e.filter(e=>e.kind===`web`).length,n=e.filter(e=>e.kind===`ch`).length,r=[`Checked the filings`];return n&&r.push(`${n} Companies House lookup${n>1?`s`:``}`),t&&r.push(`${t} web search${t>1?`es`:``}`),r.join(` · `)}function Xt({m:e,model:t}){let{blocks:n,list:r,idx:i}=(0,B.useMemo)(()=>{let t=[],n=new Map,r=(e,r)=>(n.has(e)||(n.set(e,t.length+1),t.push(r)),n.get(e));return{blocks:e.blocks.filter(e=>!e.pre&&e.text.trim()).map(e=>{let t=/\[((?:x[A-Z0-9]{8}-)?(?:co|off|chg|o\d+|p\d+|f\d+))\]/g,n;for(;n=t.exec(e.text);){let e=mt.get(n[1]);e&&r(`ch:`+(e.kind===`filing`?e.href:e.label+e.href),e)}let i=[];for(let t of e.citations||[])if(t.url){let e=r(`web:`+t.url,{kind:`web`,href:t.url,title:t.title,label:$(t.url)});i.includes(e)||i.push(e)}return{...e,web:i}}),list:t,idx:n}},[e.blocks,e.v]),a=e=>{let t=mt.get(e);if(!t)return null;let n=i.get(`ch:`+(t.kind===`filing`?t.href:t.label+t.href));return(0,V.jsx)($t,{n,s:t})},o=n.map(e=>e.text).join(``),s=``;n.forEach(e=>{s+=e.text+(e.web.length?e.web.map(e=>`\u0000${e}\u0000`).join(``):``)});let c=e=>a(e),l=s.split(/\u0000(\d+)\u0000/),u=l.length>1?Zt(l,r,c):(0,V.jsx)(Ze,{text:s,mark:c,tail:e.done?null:(0,V.jsx)(`span`,{className:`zc-caret-type`})});return(0,V.jsxs)(`div`,{className:`zc-a`,children:[(0,V.jsx)(Jt,{steps:e.steps,done:e.done}),o?(0,V.jsx)(`div`,{className:`zc-text`,children:u}):null,e.error?(0,V.jsxs)(`div`,{className:`zc-err`,children:[(0,V.jsx)(ie,{className:`size-4 shrink-0`}),(0,V.jsx)(`span`,{children:e.error})]}):null,e.done&&r.length?(0,V.jsx)(`div`,{className:`zc-chips`,children:r.map((e,t)=>(0,V.jsx)(Kt,{s:e,n:t+1,i:t},t))}):null,e.done&&e.cost?(0,V.jsx)(qt,{cost:e.cost,model:t}):null]})}function Zt(e,t,n){let r=``;for(let t=0;t<e.length;t++)r+=t%2?`[w${e[t]}]`:e[t];return(0,V.jsx)(Qt,{text:r,list:t,mark:e=>n(e)})}function Qt({text:e,list:t,mark:n}){let r=new Map,i=0,a=e.replace(/\[w(\d+)\]/g,(e,t)=>{let n=`o`+(9e5+i++);return r.set(n,+t),`[${n}]`});return(0,V.jsx)(Ze,{text:a,mark:e=>r.has(e)?(0,V.jsx)($t,{n:r.get(e),s:t[r.get(e)-1]}):n(e)})}function $t({n:e,s:t}){if(!e||!t)return null;let n=/^https?:/.test(t.href);return(0,V.jsxs)(b,{children:[(0,V.jsx)(f,{asChild:!0,children:(0,V.jsx)(`a`,{className:`zc-mark`,href:t.href,target:n?`_blank`:void 0,rel:`noreferrer`,"aria-label":`Source `+e,children:e})}),(0,V.jsxs)(d,{side:`top`,className:`max-w-72`,children:[(0,V.jsx)(`span`,{className:`block font-medium`,children:t.kind===`web`?t.title||$(t.href):t.kind===`filing`?`${t.label} · ${t.sub}`:t.label}),(0,V.jsx)(`span`,{className:`block opacity-70`,children:t.kind===`web`?$(t.href):t.kind===`filing`?t.title:t.sub})]})]})}function en({onSaved:e,again:t}){let[n,r]=(0,B.useState)(``);return(0,V.jsxs)(`form`,{className:`zc-key`,onSubmit:t=>{t.preventDefault(),n.trim()&&(St(n),e())},children:[(0,V.jsx)(`div`,{className:`zc-key-orb`,children:(0,V.jsx)(U,{mood:`asking`,size:64,palette:`zuli`,heat:!1})}),(0,V.jsx)(`h3`,{children:t?`Change your Claude API key`:`Add your Claude API key`}),(0,V.jsx)(`p`,{children:`It’s saved in this browser only and sent straight to Anthropic, nowhere else.`}),(0,V.jsxs)(`label`,{className:`zc-field`,children:[(0,V.jsx)(re,{className:`size-4`}),(0,V.jsx)(`input`,{type:`password`,autoComplete:`off`,spellCheck:!1,placeholder:`sk-ant-…`,value:n,onChange:e=>r(e.target.value),"aria-label":`Claude API key`})]}),(0,V.jsx)(`button`,{className:`zc-btn`,disabled:!n.trim(),children:`Save key`}),(0,V.jsxs)(`a`,{className:`zc-link`,href:`https://platform.claude.com/settings/keys`,target:`_blank`,rel:`noreferrer`,children:[`Get a key `,(0,V.jsx)(u,{className:`size-3`})]})]})}var tn=e=>[`What does ${Wt(e)} actually do?`,`Who owns ${e}?`,`When are the next accounts due?`,`Who are the directors?`];function nn({n:e}){let t=It()?`zuli-night`:`zuli`,[n,r]=(0,B.useState)(!1),[i,a]=(0,B.useState)(!1),[o,s]=(0,B.useState)(`idle`),[c,l]=(0,B.useState)([]),[u,d]=(0,B.useState)(()=>!!xt()),[f,p]=(0,B.useState)(!1),[m,h]=(0,B.useState)(``),[b,x]=(0,B.useState)(null),[C,w]=(0,B.useState)(!1),[ie,T]=(0,B.useState)(0),E=(0,B.useRef)([]),D=(0,B.useRef)(null),O=(0,B.useRef)(null),k=(0,B.useRef)(null),ce=(0,B.useRef)(null),A=(0,B.useRef)(null),j=Q(b?b.name:document.querySelector(`h1`)?.textContent||`this company`);(0,B.useEffect)(()=>{E.current=[],l([]),x(null),D.current?.abort()},[e]);let M=(0,B.useCallback)(async()=>{if(b&&b.number===e)return b;let t=await gt(e);return x(t),t},[b,e]);(0,B.useEffect)(()=>{n&&M().catch(()=>{})},[n,e]),(0,B.useLayoutEffect)(()=>{let e=O.current,t=k.current;if(!e||!t)return;let r=At();if(n){a(!0),e.dataset.shown=`true`;let n=e.getBoundingClientRect(),i=56/n.width,o=56/n.height;if(r){t.style.opacity=`0`;return}t.animate([{transform:`scale(1)`,opacity:1},{transform:`scale(.5)`,opacity:0}],{duration:220,easing:Ft,fill:`forwards`}),e.animate([{transform:`scale(${i}, ${o})`,borderRadius:`${28/i}px / ${28/o}px`},{transform:`scale(1)`,borderRadius:`4px`}],{duration:760,easing:Mt}),e.querySelector(`.zc-morph`)?.animate([{opacity:1},{opacity:1,offset:.25},{opacity:0}],{duration:520,easing:`ease-out`,fill:`forwards`}),e.querySelectorAll(`.zc-in`).forEach((e,t)=>e.animate([{opacity:0,transform:`translateY(10px)`,filter:`blur(4px)`},{opacity:1,transform:`none`,filter:`blur(0)`}],{duration:520,delay:110+t*60,easing:Pt,fill:`backwards`})),setTimeout(()=>A.current?.focus({preventScroll:!0}),380)}else if(i){let n=e.getBoundingClientRect(),i=56/n.width,o=56/n.height;if(r){a(!1),t.style.opacity=`1`;return}e.querySelector(`.zc-morph`)?.animate([{opacity:0},{opacity:1}],{duration:260,delay:60,easing:`ease-in`,fill:`forwards`});let s=e.animate([{transform:`scale(1)`,borderRadius:`4px`},{transform:`scale(${i}, ${o})`,borderRadius:`${28/i}px / ${28/o}px`}],{duration:340,easing:`cubic-bezier(0.5, 0, 0.75, 0)`,fill:`forwards`});s.onfinish=()=>{a(!1),s.cancel(),e.querySelector(`.zc-morph`)?.getAnimations().forEach(e=>e.cancel())},t.getAnimations().forEach(e=>e.cancel()),t.animate([{transform:`scale(.4)`,opacity:0},{transform:`scale(1)`,opacity:1}],{duration:620,delay:250,easing:Nt,fill:`backwards`})}},[n]),(0,B.useEffect)(()=>{let e=e=>{e.key===`Escape`&&n&&r(!1)};return window.addEventListener(`keydown`,e),()=>window.removeEventListener(`keydown`,e)},[n]);let N=(0,B.useRef)(!0);(0,B.useEffect)(()=>{let e=ce.current;e&&N.current&&e.scrollTo({top:e.scrollHeight,behavior:C?`auto`:`smooth`})},[c,C]);let P=(e,t)=>l(n=>n.map(n=>n.id===e?t({...n,v:(n.v||0)+1}):n));async function F(e){if(e=String(e||``).trim(),!e||C)return;let t=xt();if(!t){d(!1);return}if(Bt()>=Lt){l(t=>[...t,{id:`u`+Date.now(),role:`user`,text:e},{id:`a`+Date.now(),role:`assistant`,steps:[],blocks:[],done:!0,error:`Today’s test spend cap of $${Lt} is reached. It resets at midnight.`}]);return}h(``),N.current=!0;let n=`u`+Date.now(),r=`a`+Date.now();l(t=>[...t,{id:n,role:`user`,text:e},{id:r,role:`assistant`,steps:[{id:`s0`,kind:`file`,label:`Reading the filings`,state:`run`}],blocks:[],done:!1}]),w(!0),s(`reading`);let i=new AbortController;D.current=i;let a=E.current.length,o;try{o=await M()}catch(e){P(r,t=>({...t,done:!0,steps:[],error:e.message||`Couldn’t load the company record.`})),w(!1),I();return}P(r,e=>({...e,steps:e.steps.map(e=>e.id===`s0`?{...e,state:`done`,label:`Checked ${Q(o.name)}’s filings`}:e)})),s(`thinking`),E.current.push({role:`user`,content:e});let c=null,u=e=>{e.type===`thinking`?s(`thinking`):e.type===`text_start`?P(r,t=>({...t,blocks:[...t.blocks,{key:e.step+`:`+e.index,text:``,citations:[]}]})):e.type===`text`?(s(`typing`),P(r,t=>({...t,blocks:t.blocks.map(t=>t.key===e.step+`:`+e.index?{...t,text:t.text+e.text}:t)}))):e.type===`citation`?P(r,t=>({...t,blocks:t.blocks.map(t=>t.key===e.step+`:`+e.index?{...t,citations:[...t.citations,e.citation]}:t)})):e.type===`search_start`?(s(`searching`),P(r,t=>({...t,blocks:t.blocks.map(e=>({...e,pre:!0})),steps:[...t.steps,{id:`w`+e.step+`:`+e.index,kind:`web`,label:`Searching the web`,state:`run`}]}))):e.type===`search_query`?P(r,t=>({...t,steps:t.steps.map(t=>t.id===`w`+e.step+`:`+e.index?{...t,sid:e.id,label:`Searching the web for “${e.input.query||``}”`}:t)})):e.type===`search_results`?(s(`looking`),P(r,t=>({...t,steps:t.steps.map(t=>t.sid===e.id?{...t,state:`done`,label:t.label.replace(`Searching the web for`,`Searched the web for`),results:e.results,error:e.error}:t)}))):e.type===`tool_start`?(s(`searching`),P(r,e=>({...e,blocks:e.blocks.map(e=>({...e,pre:!0}))}))):e.type===`tool_run`?P(r,t=>({...t,steps:[...t.steps,{id:`t`+e.id,kind:`ch`,label:e.input&&e.input.action===`search`?`Searching Companies House for “${e.input.query||``}”`:`Reading company ${e.input&&e.input.number}`,state:`run`}]})):e.type===`tool_done`?(s(`thinking`),P(r,t=>({...t,steps:t.steps.map(t=>t.id===`t`+e.id?{...t,state:`done`,label:e.label}:t)}))):e.type===`cost`&&(c=e.cost)};try{let e=await Ot({key:t,model:X,system:yt(o),history:E.current,signal:i.signal,emit:u});kt(E.current,a),Vt(e.cost.usd),T(t=>t+e.cost.usd),P(r,t=>({...t,done:!0,cost:e.cost,steps:t.steps.map(e=>({...e,state:`done`})),stopped:e.stop===`max_tokens`})),s(`idle`)}catch(e){E.current.length=a,c&&(Vt(c.usd),T(e=>e+c.usd));let t=e.name===`AbortError`;P(r,n=>({...n,done:!0,cost:c,steps:n.steps.map(e=>({...e,state:`done`})),error:t?`Stopped.`:e.message||String(e)})),e.kind===`key`&&p(!0),t?s(`idle`):I()}finally{w(!1),D.current=null}}let le=(0,B.useRef)(0);function I(){s(`error`),clearTimeout(le.current),le.current=setTimeout(()=>s(`idle`),2600)}let ue=()=>{D.current?.abort(),E.current=[],l([]),s(`idle`)},L=!u||f?`key`:o,de=!c.length;return(0,V.jsxs)(`div`,{className:`zai-test`,children:[(0,V.jsxs)(`button`,{ref:k,className:`zc-launch`,"data-hidden":i,onClick:()=>r(!0),"aria-label":`Ask about ${j}`,"aria-expanded":n,children:[(0,V.jsx)(U,{mood:Ht[o===`idle`?`idle`:o],size:60,palette:t,label:`Zuli assistant`}),(0,V.jsxs)(`span`,{className:`zc-launch-tip`,children:[`Ask about `,j]})]}),(0,V.jsxs)(`section`,{ref:O,className:`zc-panel`,"data-shown":i,"aria-label":`Zuli assistant`,role:`dialog`,"aria-hidden":!i,children:[(0,V.jsx)(`span`,{className:`zc-morph`,"aria-hidden":!0}),(0,V.jsxs)(`header`,{className:`zc-head zc-in`,children:[(0,V.jsx)(U,{mood:L===`key`?`idle`:Ht[L],size:30,palette:t,heat:!1}),(0,V.jsxs)(`div`,{className:`min-w-0 flex-1`,children:[(0,V.jsx)(`div`,{className:`zc-title`,children:`Zuli Assistant`}),(0,V.jsx)(`div`,{className:`zc-sub truncate`,children:o===`idle`||L===`key`?j:o===`reading`?`Reading the filings…`:o===`thinking`?`Thinking…`:o===`searching`?`Searching…`:o===`looking`?`Reading results…`:o===`typing`?`Writing…`:o===`error`?`Something went wrong`:j})]}),(0,V.jsxs)(ee,{children:[(0,V.jsx)(te,{asChild:!0,children:(0,V.jsx)(`button`,{className:`zc-icon`,"aria-label":`More`,children:(0,V.jsx)(oe,{className:`size-4`})})}),(0,V.jsxs)(ne,{align:`end`,className:`w-60 zc-menu`,children:[(0,V.jsxs)(v,{className:`text-xs font-normal text-muted-foreground`,children:[W[X].name,` · web search on`]}),(0,V.jsxs)(_,{onSelect:ue,disabled:de,children:[(0,V.jsx)(g,{}),`Clear chat`]}),(0,V.jsxs)(_,{onSelect:()=>p(!0),children:[(0,V.jsx)(re,{}),`Change Claude key`]}),(0,V.jsx)(S,{}),(0,V.jsxs)(v,{className:`text-xs font-normal text-muted-foreground`,children:[`Spent today `,(0,V.jsx)(`b`,{className:`text-foreground`,children:G(Bt())}),` of $`,Lt,` cap`]})]})]}),(0,V.jsx)(`button`,{className:`zc-icon`,onClick:()=>r(!1),"aria-label":`Close`,children:(0,V.jsx)(y,{className:`size-4`})})]}),(0,V.jsx)(`div`,{className:`zc-body zc-in`,ref:ce,onScroll:e=>{let t=e.currentTarget;N.current=t.scrollHeight-t.scrollTop-t.clientHeight<40},children:!u||f?(0,V.jsx)(en,{again:u,onSaved:()=>{d(!0),p(!1)}}):de?(0,V.jsxs)(`div`,{className:`zc-empty`,children:[(0,V.jsx)(`div`,{className:`zc-empty-orb`,children:(0,V.jsx)(U,{mood:o===`idle`?`idle`:Ht[o],size:76,palette:t})}),(0,V.jsxs)(`h3`,{children:[`Ask about `,j]}),(0,V.jsx)(`p`,{children:`Owners, directors, filings and dates, or what the company actually does.`}),(0,V.jsx)(`div`,{className:`zc-sugg`,children:tn(j).map((e,t)=>(0,V.jsxs)(`button`,{style:{"--i":t},onClick:()=>F(e),children:[e,(0,V.jsx)(ae,{className:`size-3.5 rotate-45`})]},e))})]}):(0,V.jsx)(`div`,{className:`zc-thread`,children:c.map(e=>e.role===`user`?(0,V.jsx)(`div`,{className:`zc-q`,children:e.text},e.id):(0,V.jsx)(Xt,{m:e,model:X},e.id))})}),u&&!f?(0,V.jsxs)(`form`,{className:`zc-compose zc-in`,onSubmit:e=>{e.preventDefault(),F(m)},children:[(0,V.jsx)(`textarea`,{ref:A,rows:1,value:m,placeholder:`Ask about ${j}…`,onChange:e=>{h(e.target.value),e.target.style.height=`auto`,e.target.style.height=Math.min(120,e.target.scrollHeight)+`px`},onKeyDown:e=>{e.key===`Enter`&&!e.shiftKey&&(e.preventDefault(),F(m))}}),C?(0,V.jsx)(`button`,{type:`button`,className:`zc-send`,onClick:()=>D.current?.abort(),"aria-label":`Stop`,children:(0,V.jsx)(se,{className:`size-3 fill-current`})}):(0,V.jsx)(`button`,{className:`zc-send`,disabled:!m.trim(),"aria-label":`Send`,children:(0,V.jsx)(ae,{className:`size-4`})})]}):null,u&&!f?(0,V.jsxs)(`div`,{className:`zc-foot zc-in`,children:[ie?(0,V.jsxs)(V.Fragment,{children:[`This chat `,(0,V.jsx)(`b`,{children:G(ie)}),` · `]}):null,W[X].name.replace(`Claude `,``),` · web search only when needed`]}):null]})]})}export{nn as AiTest};