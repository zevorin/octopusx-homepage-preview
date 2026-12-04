// Light Rays shader adapted from React Bits by David Haz.
// Source: https://github.com/DavidHDev/react-bits/tree/main/src/content/Backgrounds/LightRays
// License: assets/React-Bits-LICENSE.md
(() => {
  const MAX_PULSES = 4;
  const vertex = `#version 300 es
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);
}`;
  const fragment = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uScale;
uniform float uTime;
uniform vec2 uSource;
uniform vec2 uAim;
uniform float uReach;
uniform vec3 uColor;
uniform float uSpread;
uniform float uLength;
uniform float uFade;
uniform float uSaturation;
uniform float uPulsating;
uniform float uNoise;
uniform float uDistortion;
uniform float uDensity;
uniform float uSharpness;
uniform float uGlow;
uniform float uHaze;
uniform float uAtmosphere;
uniform float uIntensity;
uniform vec4 uShadow;
uniform vec4 uPulses[${MAX_PULSES}];
uniform vec2 uIntro;
uniform float uLight;
uniform float uOpacity;
out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), w.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), w.x), w.y);
}

float shape(float strength, float width) {
  float edge = max(mix(0.5, 0.08, uSharpness), width);
  return mix(strength, smoothstep(0.62 - edge, 0.62 + edge, strength), uSharpness);
}

void main() {
  vec2 coord = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / uScale;
  vec2 delta = coord - uSource;
  float distance = length(delta);
  vec2 dir = delta / max(distance, 1e-4);
  float cosAngle = dot(dir, uAim);
  float angle = cosAngle + uDistortion * sin(uTime * 2.0 + distance * 0.02) * 0.2;
  float slope = fwidth(angle);
  float depth = distance / uReach;

  float source = exp(-depth * depth * 9.0) * 0.9 + exp(-depth * 3.2) * 0.25;
  float glowLight = uGlow * source * smoothstep(-0.2, 0.6, cosAngle);
  float spread = pow(max(angle, 0.0), 1.0 / uSpread);
  float lengthFalloff = clamp(1.0 - distance / (uReach * uLength), 0.0, 1.0);
  float fadeFalloff = clamp(1.0 - distance / (uReach * uFade), 0.5, 1.0);
  float envelope = spread * lengthFalloff * fadeFalloff;
  float reveal = uIntensity * uIntro.y * (1.0 - smoothstep(uIntro.x - 0.35, uIntro.x, depth));
  if ((envelope * 1.6 + glowLight) * reveal < 0.0015) {
    fragColor = vec4(0.0);
    return;
  }

  float phaseA = angle * 36.2214 * uDensity + uTime * 1.5;
  float phaseB = -angle * 21.11349 * uDensity + uTime * 1.5;
  float phaseC = angle * 22.3991 * uDensity + uTime * 1.1;
  float phaseD = -angle * 18.0234 * uDensity + uTime * 1.1;
  float strengthA = clamp(0.75 + 0.15 * sin(phaseA) + 0.2 * cos(phaseB), 0.0, 1.0);
  float strengthB = clamp(0.75 + 0.15 * sin(phaseC) + 0.2 * cos(phaseD), 0.0, 1.0);
  float widthA = abs(0.15 * 36.2214 * cos(phaseA) + 0.2 * 21.11349 * sin(phaseB)) * uDensity * slope;
  float widthB = abs(0.15 * 22.3991 * cos(phaseC) + 0.2 * 18.0234 * sin(phaseD)) * uDensity * slope;
  float pulseA = uPulsating > 0.5 ? 0.8 + 0.2 * sin(uTime * 4.5) : 1.0;
  float pulseB = uPulsating > 0.5 ? 0.8 + 0.2 * sin(uTime * 3.3) : 1.0;
  float rayLight = envelope * (0.5 * shape(strengthA, widthA) * pulseA + 0.4 * shape(strengthB, widthB) * pulseB);

  if (uHaze > 0.0) {
    float around = atan(uAim.x * dir.y - uAim.y * dir.x, cosAngle);
    vec2 drift = vec2(around * 2.2 + uTime * 0.035, depth * 2.6 - uTime * 0.11);
    float fog = 0.65 * valueNoise(drift * vec2(3.0, 1.0)) + 0.35 * valueNoise(drift * vec2(7.0, 2.3) + 4.1);
    rayLight *= mix(1.0, 0.25 + 1.2 * fog, uHaze);
  }

  if (uShadow.z > 0.0) {
    vec2 toCursor = uShadow.xy - uSource;
    float cursorDistance = length(toCursor);
    float along = dot(delta, toCursor) / max(cursorDistance * cursorDistance, 1e-4);
    float side = abs(delta.x * toCursor.y - delta.y * toCursor.x) / max(cursorDistance, 1e-4);
    float trail = max(along - 1.0, 0.0);
    float width = uShadow.w * along + 0.22 * trail * cursorDistance;
    float behind = smoothstep(0.97, 1.25, along) * exp(-trail * 1.1);
    float shade = (1.0 - smoothstep(width * 0.3, width * 1.6, side)) * behind;
    rayLight *= 1.0 - uShadow.z * 0.62 * shade;
  }

  float boost = 0.0;
  for (int i = 0; i < ${MAX_PULSES}; i++) {
    vec4 wave = uPulses[i];
    if (wave.z <= 0.0) continue;
    float x = (depth - wave.x) / wave.y;
    boost += wave.z * exp(-x * x);
  }
  float light = (rayLight * (1.0 + boost) + glowLight) * reveal;

  if (uNoise > 0.0) {
    float n = fract(sin(dot(coord * 0.02 + uTime * 0.1, vec2(12.9898, 78.233))) * 43758.5453123);
    light *= 1.0 - uNoise + uNoise * n;
  }

  float near = clamp(1.2 - distance / (uResolution.y / uScale), 0.0, 1.0);
  vec3 tint = mix(vec3(0.9), vec3(0.1, 0.3, 0.5) + near * vec3(0.8, 0.6, 0.5), uAtmosphere);
  float gray = dot(tint, vec3(0.299, 0.587, 0.114));
  vec3 hue = max(mix(vec3(gray), tint, uSaturation), 0.0) * uColor;

  float grain = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
  if (uLight > 0.5) {
    vec3 color = hue * light;
    float energy = max(color.r, max(color.g, color.b));
    vec3 tone = clamp(1.0 - (1.0 - hue / max(max(hue.r, max(hue.g, hue.b)), 1e-4)) * 1.8, 0.0, 1.0);
    float warm = clamp((min(tone.r, tone.g) - tone.b) * 2.0, 0.0, 1.0);
    vec3 ink = tone * (mix(0.66, 0.94, warm) - 0.1 * smoothstep(0.4, 1.2, energy));
    float density = clamp(0.82 * (1.0 - exp(-1.5 * energy * energy)) * uOpacity + grain, 0.0, 1.0);
    fragColor = vec4(ink * density, density);
    return;
  }
  float level = light < 0.75 ? light : 0.75 + 0.25 * (1.0 - exp(-(light - 0.75) / 0.25));
  float top = max(hue.r, max(hue.g, hue.b));
  hue = mix(hue, vec3(top), smoothstep(0.8, 1.0, level) * 0.45);
  vec3 shown = clamp(hue * level, 0.0, 1.0) * level;
  fragColor = vec4(clamp(shown + grain, 0.0, level) * uOpacity, level * uOpacity);
}`;

  const container = document.querySelector(".hero-rays");
  if (!container) return;
  const canvas = container.querySelector("canvas");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const settings = {
    color: [25 / 255, 81 / 255, 172 / 255],
    speed: 1.65,
    spread: .29,
    length: 1.4,
    density: .9,
    tilt: -53 * Math.PI / 180,
    glow: .4
  };
  const emptyPulses = new Float32Array(MAX_PULSES * 4);

  let gl;
  let program;
  let vao;
  let uniforms;
  let visible = true;
  let frameId = 0;
  let lastFrame = 0;
  let time = 0;
  let opening = 0;
  let cssWidth = 1;
  let cssHeight = 1;
  let scale = 1;

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(message || "Shader compilation failed");
    }
    return shader;
  }

  function initialize() {
    gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false
    });
    if (!gl) return;
    try {
      const vertexShader = compileShader(gl.VERTEX_SHADER, vertex);
      const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragment);
      program = gl.createProgram();
      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragmentShader);
      gl.linkProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      vao = gl.createVertexArray();
      uniforms = {};
      for (let index = 0; index < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); index++) {
        const info = gl.getActiveUniform(program, index);
        uniforms[info.name.replace(/[0]$/, "")] = gl.getUniformLocation(program, info.name);
      }
      container.dataset.renderer = "webgl2";
    } catch (error) {
      console.warn("Light Rays background unavailable:", error.message);
      program = null;
      container.dataset.renderer = "fallback";
    }
  }

  function resize() {
    if (!program) return;
    const bounds = container.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    cssWidth = bounds.width;
    cssHeight = bounds.height;
    const detail = settings.density * (.35 + .65 * .35);
    const sampling = Math.max(.5, .35 + .3 * detail);
    scale = Math.min(window.devicePixelRatio || 1, 1.25, sampling, Math.sqrt(2_400_000 / (cssWidth * cssHeight)));
    const width = Math.max(1, Math.round(cssWidth * scale));
    const height = Math.max(1, Math.round(cssHeight * scale));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    scale = width / cssWidth;
    wake();
  }

  function smooth(value) {
    const t = Math.max(0, Math.min(1, value));
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function render(now) {
    frameId = 0;
    if (!program || !visible || document.hidden) return;
    const delta = lastFrame ? Math.min(.05, (now - lastFrame) / 1000) : 0;
    lastFrame = now;
    if (!reducedMotion.matches) {
      time += delta * settings.speed;
      opening = Math.min(1, opening + delta / 1.8);
    } else {
      opening = 1;
    }

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(program);
    gl.bindVertexArray(vao);
    const u = uniforms;
    const reveal = 1 - (1 - opening) ** 3;
    gl.uniform2f(u.uResolution, canvas.width, canvas.height);
    gl.uniform1f(u.uScale, scale);
    gl.uniform1f(u.uTime, time);
    gl.uniform2f(u.uSource, 0, -.2 * cssHeight);
    gl.uniform2f(u.uAim, -Math.sin(settings.tilt), Math.cos(settings.tilt));
    gl.uniform1f(u.uReach, Math.max(cssWidth, cssHeight));
    gl.uniform3f(u.uColor, ...settings.color);
    gl.uniform1f(u.uSpread, settings.spread);
    gl.uniform1f(u.uLength, settings.length);
    gl.uniform1f(u.uFade, 1);
    gl.uniform1f(u.uSaturation, 1);
    gl.uniform1f(u.uPulsating, 0);
    gl.uniform1f(u.uNoise, 0);
    gl.uniform1f(u.uDistortion, 0);
    gl.uniform1f(u.uDensity, settings.density);
    gl.uniform1f(u.uSharpness, .35);
    gl.uniform1f(u.uGlow, settings.glow);
    gl.uniform1f(u.uHaze, .25);
    gl.uniform1f(u.uAtmosphere, 1);
    gl.uniform1f(u.uIntensity, 1);
    gl.uniform4f(u.uShadow, 0, 0, 0, 16);
    gl.uniform4fv(u.uPulses, emptyPulses);
    gl.uniform2f(u.uIntro, reveal * 2.6, smooth(opening / .5));
    gl.uniform1f(u.uLight, 0);
    gl.uniform1f(u.uOpacity, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);

    if (!reducedMotion.matches) frameId = requestAnimationFrame(render);
  }

  function wake() {
    if (!frameId && program && visible && !document.hidden) {
      lastFrame = 0;
      frameId = requestAnimationFrame(render);
    }
  }

  function suspend() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    lastFrame = 0;
  }

  initialize();
  resize();
  new ResizeObserver(resize).observe(container);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
    else suspend();
  }).observe(container);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) suspend();
    else wake();
  });
  reducedMotion.addEventListener("change", () => {
    suspend();
    wake();
  });
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    suspend();
    program = null;
    container.dataset.renderer = "fallback";
  });
  canvas.addEventListener("webglcontextrestored", () => {
    initialize();
    resize();
  });
})();
