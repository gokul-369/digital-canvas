import { useEffect, useRef } from "react";
import * as THREE from "three";
import { clampDelta, damp, prefersReducedMotion } from "../../utils/threePerf";
import { useAppContext } from "../../context/AppContext";

interface DistantGargantuaProps {
  onClick: () => void;
}

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = `
  precision highp float;

  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uHover;

  float hash31(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(
        mix(hash31(i + vec3(0.0, 0.0, 0.0)), hash31(i + vec3(1.0, 0.0, 0.0)), f.x),
        mix(hash31(i + vec3(0.0, 1.0, 0.0)), hash31(i + vec3(1.0, 1.0, 0.0)), f.x),
        f.y
      ),
      mix(
        mix(hash31(i + vec3(0.0, 0.0, 1.0)), hash31(i + vec3(1.0, 0.0, 1.0)), f.x),
        mix(hash31(i + vec3(0.0, 1.0, 1.0)), hash31(i + vec3(1.0, 1.0, 1.0)), f.x),
        f.y
      ),
      f.z
    );
  }

  float fbm2(vec3 p) {
    float v = 0.0;
    float a = 0.55;
    for (int i = 0; i < 2; i++) {
      v += a * noise3(p);
      p = p * 2.06 + vec3(13.1, 7.7, 19.3);
      a *= 0.5;
    }
    return v;
  }

  vec4 evaluateDisk(vec3 hitPos, vec3 rayDir, float uRs) {
    float r = length(hitPos.xz);
    float rIn = 1.46 * uRs;
    float rOut = 23.0 * uRs;
    if (r < rIn || r > rOut) return vec4(0.0);

    float t = (r - rIn) / (rOut - rIn);
    float logR = log(max(r / uRs, 0.1));
    float angle = atan(hitPos.z, hitPos.x);
    float omega = 1.95 * pow(r / uRs, -1.25);

    float cycle = 20.0;
    float phaseA = fract(uTime / cycle);
    float phaseB = fract(phaseA + 0.5);
    float tA = (phaseA - 0.5) * cycle;
    float tB = (phaseB - 0.5) * cycle;

    float angA = angle + 0.78 * logR + omega * tA;
    float angB = angle + 0.78 * logR + omega * tB;

    vec3 coordA = vec3(logR * 2.4, cos(angA) * 1.8, sin(angA) * 1.8);
    vec3 coordB = vec3(logR * 2.4, cos(angB) * 1.8, sin(angB) * 1.8);
    float rawTurb = mix(fbm2(coordA), fbm2(coordB), abs(phaseA * 2.0 - 1.0));

    float streaks = smoothstep(0.18, 0.78, rawTurb);
    float lightBand = mix(0.62, 1.24, streaks);

    vec3 tangentVel = normalize(vec3(hitPos.z, 0.0, -hitPos.x));
    float mu = dot(tangentVel, -normalize(rayDir));
    float v = min(sqrt(0.5 * uRs / max(r - uRs, 0.30 * uRs)), 0.80);
    float gamma = inversesqrt(max(1.0 - v * v, 1e-3));
    float beaming = 1.0 / max(gamma * (1.0 - v * mu), 1e-3);
    float gravity = sqrt(max(1.0 - uRs / r, 0.0));
    float boost = clamp(pow(gravity * beaming, 2.85), 0.32, 3.8);

    vec3 hotCream = vec3(1.0, 0.96, 0.92);
    vec3 warmSand = vec3(0.86, 0.66, 0.50);
    vec3 terracotta = vec3(0.60, 0.33, 0.20);
    vec3 deepSienna = vec3(0.19, 0.08, 0.045);

    vec3 baseCol = mix(hotCream, warmSand, smoothstep(0.0, 0.20, t));
    baseCol = mix(baseCol, terracotta, smoothstep(0.16, 0.50, t));
    baseCol = mix(baseCol, deepSienna, smoothstep(0.46, 0.92, t));

    float tEdge = clamp(t + (rawTurb - 0.5) * 0.16, 0.0, 1.0);
    float falloff = pow(1.0 - tEdge, 1.10);
    float opacity = smoothstep(0.0, 0.025, t) * (1.0 - smoothstep(0.48, 0.94, tEdge)) * (0.82 + 0.18 * streaks);

    float leftPeak = 1.0 + 0.42 * smoothstep(0.0, 0.85, mu) * (1.0 - smoothstep(0.0, 0.45, t));
    float photonRim = exp(-pow((r - rIn) / (0.28 * uRs), 2.0)) * (1.15 + 0.55 * max(mu, 0.0));
    vec3 finalCol = baseCol * lightBand * boost * falloff * leftPeak + hotCream * photonRim;
    return vec4(finalCol, clamp(opacity + photonRim * 0.25, 0.0, 0.99));
  }

  void main() {
    vec2 uv = vUv - 0.5;
    float edgeMask = 1.0 - smoothstep(0.30, 0.48, length(vec2(uv.x * 0.88, uv.y * 1.28)));
    if (edgeMask <= 0.001) {
      gl_FragColor = vec4(0.0);
      return;
    }

    const float uRs = 1.0;
    float roll = 0.11 + uHover.x * 0.04;
    float cr = cos(roll);
    float sr = sin(roll);
    uv = mat2(cr, -sr, sr, cr) * uv;

    float camDist = 78.0;
    float pitch = 0.095 + uHover.y * 0.03;
    vec3 pos = vec3(0.0, sin(pitch) * camDist, cos(pitch) * camDist);
    vec3 forward = normalize(-pos);
    vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(right, forward);
    vec3 dir = normalize(forward * 1.45 + uv.x * right + uv.y * up);

    vec3 h = cross(pos, dir);
    float h2 = dot(h, h);
    float hLen = sqrt(h2 + 1e-4);

    float rStart = 32.0 * uRs;
    if (dot(pos, pos) > rStart * rStart) {
      float bSphere = dot(pos, dir);
      float cSphere = dot(pos, pos) - rStart * rStart;
      float discSphere = bSphere * bSphere - cSphere;
      if (discSphere > 0.0 && bSphere < 0.0) {
        float tEnter = -bSphere - sqrt(discSphere);
        if (tEnter > 0.0) pos += dir * tEnter;
      }
    }

    vec3 color = vec3(0.0);
    float alpha = 0.0;
    bool captured = false;

    const int STEPS = 44;
    for (int i = 0; i < STEPS; i++) {
      float r2 = dot(pos, pos);
      float r = sqrt(r2);
      if (r < uRs * 1.02) {
        captured = true;
        break;
      }
      if (r > 34.0 * uRs && dot(pos, dir) > 0.0 && i > 6) {
        break;
      }

      float relax = mix(1.0, 2.2, float(i) / float(STEPS));
      float dt = clamp(0.11 * (r2 / hLen) * relax, 0.03 * uRs, 1.8 * uRs);

      vec3 acc = -1.5 * uRs * h2 * pos / (r2 * r2 * r + 1e-5);
      vec3 nextPos = pos + dir * dt + 0.5 * acc * (dt * dt);
      float n2 = dot(nextPos, nextPos);
      float nR = sqrt(n2);
      vec3 nextAcc = -1.5 * uRs * h2 * nextPos / (n2 * n2 * nR + 1e-5);
      vec3 nextDir = normalize(dir + 0.5 * (acc + nextAcc) * dt);

      if ((pos.y > 0.0 && nextPos.y <= 0.0) || (pos.y < 0.0 && nextPos.y >= 0.0)) {
        float tHit = pos.y / (pos.y - nextPos.y);
        vec3 hit = mix(pos, nextPos, tHit);
        vec4 d = evaluateDisk(hit, nextDir, uRs);
        if (d.a > 0.001) {
          color += (1.0 - alpha) * d.rgb * d.a;
          alpha += (1.0 - alpha) * d.a;
          if (alpha > 0.94) break;
        }
      }

      pos = nextPos;
      dir = nextDir;
    }

    color = color / (1.0 + color * 0.36);
    float shadowMask = captured ? 0.45 : alpha;
    float outAlpha = shadowMask * edgeMask * 0.9;

    gl_FragColor = vec4(color * edgeMask, outAlpha);
  }
`;

/**
 * Distant, embedded Gargantua black hole in the Hero cosmic background.
 * Clicking or pressing Enter/Space navigates to the full Gargantua view.
 */
export default function DistantGargantua({ onClick }: DistantGargantuaProps) {
  const { isGargantuaOpen, theme } = useAppContext();
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (theme !== "dark") return;
    const container = mountRef.current;
    const button = buttonRef.current;
    if (!container || !button) return;

    const reducedMotion = prefersReducedMotion();
    const size = container.clientWidth || 144;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
    renderer.setSize(size, size);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uHover: { value: new THREE.Vector2(0, 0) },
      },
    });
    const quad = new THREE.Mesh(geometry, material);
    scene.add(quad);

    const clock = new THREE.Clock();
    let elapsed = 0;
    let isVisible = true;
    let targetHoverX = 0;
    let targetHoverY = 0;
    let smoothHoverX = 0;
    let smoothHoverY = 0;
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = button.getBoundingClientRect();
      targetHoverX = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      targetHoverY = -(((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1);
    };
    const onPointerLeave = () => {
      targetHoverX = 0;
      targetHoverY = 0;
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (reducedMotion || rafId || !isVisible || document.hidden) return;
      clock.getDelta();
      rafId = requestAnimationFrame(animate);
    };

    const animate = () => {
      if (!isVisible || document.hidden) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);

      const dt = clampDelta(clock.getDelta());
      elapsed += dt;
      smoothHoverX = damp(smoothHoverX, targetHoverX, 6.0, dt);
      smoothHoverY = damp(smoothHoverY, targetHoverY, 6.0, dt);

      material.uniforms.uTime.value = elapsed;
      material.uniforms.uHover.value.set(smoothHoverX, smoothHoverY);
      renderer.render(scene, camera);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible && !document.hidden) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.01 }
    );
    observer.observe(button);

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else if (isVisible) {
        startLoop();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    const onResize = () => {
      const nextSize = container.clientWidth || 144;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
      renderer.setSize(nextSize, nextSize);
      if (reducedMotion) renderer.render(scene, camera);
    };

    button.addEventListener("pointermove", onPointerMove, { passive: true });
    button.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    if (reducedMotion) {
      renderer.render(scene, camera);
    } else {
      startLoop();
    }

    return () => {
      stopLoop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      button.removeEventListener("pointermove", onPointerMove);
      button.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [theme]);

  if (theme !== "dark") return null;

  return (
    <button
      ref={buttonRef}
      type="button"
      disabled={isGargantuaOpen}
      onClick={() => {
        if (!isGargantuaOpen) onClick();
      }}
      aria-label="Explore Gargantua black hole"
      className={`group absolute top-16 right-4 sm:top-20 sm:right-12 md:right-20 z-10 w-24 h-24 sm:w-32 sm:h-32 md:w-36 md:h-36 rounded-full cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-200/50 transition-[opacity,filter] duration-500 motion-reduce:transition-none ${
        isGargantuaOpen
          ? "opacity-0 pointer-events-none"
          : "opacity-90 hover:opacity-100 hover:drop-shadow-[0_0_22px_rgba(245,200,145,0.35)]"
      }`}
    >
      <div
        ref={mountRef}
        className="w-full h-full pointer-events-none mix-blend-screen"
      />
    </button>
  );
}
