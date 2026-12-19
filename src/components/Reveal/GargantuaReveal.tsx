import { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { clampDelta, damp, prefersReducedMotion } from "../../utils/threePerf";
import { StarDustLayer } from "../Button/StarDustLayer";

interface GargantuaRevealProps {
  mode?: "intro" | "explore";
  onStartEnter?: () => void;
  onComplete: () => void;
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

  uniform vec2 uResolution;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uEnter;
  uniform float uArrive;
  uniform float uExit;

  #define PI 3.14159265359

  float hash31(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  // Smooth 3D value noise (100% periodic & seamless when sampled with cos/sin angles)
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

  float fbm3(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * noise3(p);
      p = p * 2.04 + vec3(13.1, 7.7, 19.3);
      a *= 0.5;
    }
    return v;
  }

  // Pitch-black deep space with 3D world-space foreground/midground star parallax + Einstein lensing
  vec3 sampleStars(vec3 dir, vec3 camPos, vec2 screenUv, float minR) {
    vec2 pointerDelta = screenUv - uMouse * vec2(uResolution.x / max(uResolution.y, 1.0), 1.0) * 0.45;
    float pDist = length(pointerDelta);
    float warp = exp(-pDist * 3.0) * 0.038;
    float ringLens = smoothstep(5.0, 1.5, minR);
    vec2 radialUv = normalize(screenUv + vec2(1e-4));
    vec2 tangUv = vec2(-radialUv.y, radialUv.x);
    vec3 warpedDir = normalize(
      dir
      + vec3(pointerDelta / max(pDist, 0.001), 0.0) * warp
      + vec3(tangUv * ringLens * 0.025, 0.0)
    );

    // Pure pitch-black deep space void (zero dusty haze)
    vec3 col = vec3(0.0);

    // Foreground 3D cosmic dust & near stars rushing past camera along real 3D flight path
    vec3 fgGrid = (camPos * 0.55 + warpedDir * 24.0) * 0.42;
    vec3 fgCell = floor(fgGrid);
    float hFg = hash31(fgCell + 53.0);
    float dFg = length(fract(fgGrid) - 0.5);
    float sFg = step(0.996, hFg) * smoothstep(0.28, 0.0, dFg);
    col += vec3(0.84, 0.90, 1.0) * sFg * 0.42;

    // Mid-ground 3D stars with medium parallax along flight path
    vec3 mgGrid = (camPos * 0.20 + warpedDir * 68.0) * 0.65;
    vec3 mgCell = floor(mgGrid);
    float hMg = hash31(mgCell + 71.0);
    float dMg = length(fract(mgGrid) - 0.5);
    float sMg = step(0.994, hMg) * smoothstep(0.28, 0.0, dMg);
    col += mix(vec3(0.82, 0.88, 1.0), vec3(1.0, 0.92, 0.80), fract(hMg * 19.3)) * sMg * 0.58;

    // Primary crisp stars (naturally sheared into tangential arcs near the Einstein ring)
    vec3 p1 = warpedDir * 170.0;
    vec3 cell1 = floor(p1);
    float h1 = hash31(cell1);
    float d1 = length(fract(p1) - 0.5);
    float twinkle1 = 0.82 + 0.18 * sin(uTime * 1.4 + h1 * 40.0);
    float s1 = step(0.992, h1) * smoothstep(0.32, 0.0, d1) * twinkle1;
    vec3 tint1 = mix(vec3(0.78, 0.88, 1.0), vec3(1.0, 0.90, 0.78), fract(h1 * 31.7));
    col += tint1 * s1 * (0.75 + 0.45 * hash31(cell1 + 7.0));

    // Secondary deep-field stars
    vec3 p2 = warpedDir * 300.0;
    vec3 cell2 = floor(p2);
    float h2 = hash31(cell2 + 13.0);
    float d2 = length(fract(p2) - 0.5);
    float s2 = step(0.9935, h2) * smoothstep(0.30, 0.0, d2);
    col += vec3(0.76, 0.84, 0.98) * s2 * 0.55;

    // Fine distant pinprick stars
    vec3 p3 = warpedDir * 460.0;
    vec3 cell3 = floor(p3);
    float h3 = hash31(cell3 + 29.0);
    float d3 = length(fract(p3) - 0.5);
    float s3 = step(0.995, h3) * smoothstep(0.28, 0.0, d3);
    col += vec3(0.85, 0.90, 1.0) * s3 * 0.32;

    return col;
  }

  // Smooth Keplerian FBM noise (20s seamless cycle, spiral winding 1.15) -> silky warped light ribbons
  float sampleDiskNoise(float logR, float angle, float omega, float proximity) {
    float cycle = 20.0;
    float phaseA = fract(uTime / cycle);
    float phaseB = fract(phaseA + 0.5);

    float tA = (phaseA - 0.5) * cycle;
    float tB = (phaseB - 0.5) * cycle;

    float angA = angle + 0.78 * logR + omega * tA;
    float angB = angle + 0.78 * logR + omega * tB;

    // Balanced radial vs angular scale breaks uniform CG rings into natural Interstellar dust clouds
    float radialScale = mix(2.5, 3.8, proximity);
    float angScale = mix(1.85, 2.45, proximity);
    vec3 coordA = vec3(logR * radialScale, cos(angA) * angScale, sin(angA) * angScale);
    vec3 coordB = vec3(logR * radialScale, cos(angB) * angScale, sin(angB) * angScale);

    // Organic domain warp for irregular smoky wisps
    vec3 warpA = vec3(
      noise3(coordA + vec3(1.7, 9.2, 3.1)),
      noise3(coordA + vec3(8.3, 2.8, 5.4)),
      noise3(coordA + vec3(4.1, 6.7, 1.9))
    );
    vec3 warpB = vec3(
      noise3(coordB + vec3(1.7, 9.2, 3.1)),
      noise3(coordB + vec3(8.3, 2.8, 5.4)),
      noise3(coordB + vec3(4.1, 6.7, 1.9))
    );

    float warpAmt = mix(0.48, 1.15, proximity);
    vec3 curlA = coordA + warpAmt * (warpA - 0.5);
    vec3 curlB = coordB + warpAmt * (warpB - 0.5);

    // Secondary curl + fine dark ink-filament ridge for Interstellar curled smoke eddies
    float ridgeA = smoothstep(0.03, 0.30, abs(noise3(curlA * 2.6) - 0.5));
    float ridgeB = smoothstep(0.03, 0.30, abs(noise3(curlB * 2.6) - 0.5));

    float fineWeight = mix(0.14, 0.35, proximity);
    float ridgeWeight = mix(0.12, 0.32, proximity);
    float nA = (fbm3(curlA) * (1.0 - fineWeight) + noise3(curlA * 2.1) * fineWeight) * (1.0 - ridgeWeight + ridgeWeight * ridgeA);
    float nB = (fbm3(curlB) * (1.0 - fineWeight) + noise3(curlB * 2.1) * fineWeight) * (1.0 - ridgeWeight + ridgeWeight * ridgeB);

    float blend = abs(phaseA * 2.0 - 1.0);
    return mix(nA, nB, blend);
  }

  // Equatorial plane (y = 0) accretion disk evaluation matching jonasjavier.dev
  vec4 evaluateDisk(vec3 hitPos, vec3 rayDir, float uRs, float proximity) {
    float r = length(hitPos.xz);
    float rIn = 1.46 * uRs;
    float rOut = 25.0 * uRs;

    if (r < rIn || r > rOut) return vec4(0.0);

    float t = (r - rIn) / (rOut - rIn);
    float logR = log(max(r / uRs, 0.1));
    float angle = atan(hitPos.z, hitPos.x);

    // Graceful Keplerian differential spin
    float omega = 1.95 * pow(r / uRs, -1.25);

    // Balanced wispy eddies + warm smoky umber lanes (no black holes/spots, not overly flat)
    float rawTurb = sampleDiskNoise(logR, angle, omega, proximity);

    float streaks = smoothstep(0.18, 0.78, rawTurb);
    float lightBand = mix(0.32, 1.32, streaks);

    // Relativistic Doppler beaming & gravitational redshift
    vec3 tangentVel = normalize(vec3(hitPos.z, 0.0, -hitPos.x));
    float mu = dot(tangentVel, -normalize(rayDir));
    float v = min(sqrt(0.5 * uRs / max(r - uRs, 0.30 * uRs)), 0.80);
    float gamma = inversesqrt(max(1.0 - v * v, 1e-3));
    float beaming = 1.0 / max(gamma * (1.0 - v * mu), 1e-3);
    float gravity = sqrt(max(1.0 - uRs / r, 0.0));
    float g = gravity * beaming;
    float boost = clamp(pow(g, 2.9), 0.30, 4.2);

    // Exact jonasjavier.dev luminous palette: white-cream -> warm sand -> rust terracotta -> deep sienna
    vec3 hotCream = vec3(1.0, 0.96, 0.92);
    vec3 warmSand = vec3(0.86, 0.66, 0.50);
    vec3 terracotta = vec3(0.60, 0.33, 0.20);
    vec3 deepSienna = vec3(0.19, 0.08, 0.045);

    vec3 baseCol = mix(hotCream, warmSand, smoothstep(0.0, 0.20, t));
    baseCol = mix(baseCol, terracotta, smoothstep(0.16, 0.50, t));
    baseCol = mix(baseCol, deepSienna, smoothstep(0.46, 0.92, t));

    // Subtle cool blue-slate wisp on the receding lower-right outer halo (matching reference)
    if (mu < -0.20 && t > 0.32) {
      baseCol = mix(baseCol, vec3(0.16, 0.28, 0.44), 0.16 * (-mu) * smoothstep(0.32, 0.70, t));
    }

    float tEdge = clamp(t + (rawTurb - 0.5) * 0.18, 0.0, 1.0);
    float falloff = pow(1.0 - tEdge, 1.05);
    float opacity = smoothstep(0.0, 0.025, t) * (1.0 - smoothstep(0.68, 0.98, tEdge)) * (0.82 + 0.18 * streaks);

    // Continuous luminous warped light disk with subtle inner photon-ring crispness as camera closes in
    float photonRim = exp(-pow((r - rIn) / (0.24 * uRs), 2.0)) * (0.22 * proximity);
    vec3 finalCol = baseCol * lightBand * boost * falloff * 1.04 + hotCream * photonRim;

    return vec4(finalCol, clamp(opacity, 0.0, 0.99));
  }

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 uv = (vUv - 0.5) * vec2(aspect, 1.0);

    const float uRs = 1.0;
    float plunge = pow(uEnter, 2.2);
    float dive = uEnter * uEnter * (3.0 - 2.0 * uEnter);
    float arriveEase = 1.0 - pow(1.0 - clamp(uArrive, 0.0, 1.0), 3.0);
    float arriveFlight = 1.0 - arriveEase;
    float recede = pow(uExit, 1.85);
    float remoteFrac = clamp(arriveFlight + recede, 0.0, 1.0);
    float proximity = 1.0 - remoteFrac;

    // Match jonasjavier.dev ~5.5° upward-right sweep + frame-dragging roll on plunge
    float roll = 0.095 + plunge * 0.24 - remoteFrac * 0.06;
    float cr = cos(roll);
    float sr = sin(roll);
    uv = mat2(cr, -sr, sr, cr) * uv;

    // True 3D camera trajectory from distant Hero world position (-24, -14, 210) -> centered Gargantua (0, 5.4, 70)
    float camDist = mix(70.0, 1.12, plunge);
    float yaw = dive * 0.55 + plunge * 0.35;
    float pitch = 0.078 * (1.0 - plunge * 0.85);

    vec3 centeredPos = vec3(
      sin(yaw) * cos(pitch) * camDist,
      sin(pitch) * camDist,
      cos(yaw) * cos(pitch) * camDist
    );
    vec3 distantPos = vec3(-24.0, -14.0, 210.0);
    vec3 camPos = mix(centeredPos, distantPos, remoteFrac);
    vec3 pos = camPos;

    // Smooth lookAt target steers from distant Hero offset (-8, -4.5, 0) onto Gargantua (0, 0, 0)
    vec3 lookTarget = mix(vec3(0.0), vec3(-8.0, -4.5, 0.0), remoteFrac);
    vec3 forward = normalize(lookTarget - pos);
    vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(right, forward);

    // Steady natural focal length (no fake FOV squeeze; apparent size comes from real 3D distance)
    float portraitScale = clamp(aspect, 0.45, 1.0);
    float focal = mix(2.05, 0.72, plunge) * portraitScale;
    vec3 dir = normalize(forward * focal + uv.x * right + uv.y * up);

    vec3 h = cross(pos, dir);
    float h2 = dot(h, h);
    float hLen = sqrt(h2 + 1e-4);

    // Fast-forward incoming rays in flat outer space to r = 34 * uRs (saves ~25 empty-space steps)
    float rStart = 34.0 * uRs;
    if (dot(pos, pos) > rStart * rStart) {
      float bSphere = dot(pos, dir);
      float cSphere = dot(pos, pos) - rStart * rStart;
      float discSphere = bSphere * bSphere - cSphere;
      if (discSphere > 0.0 && bSphere < 0.0) {
        float tEnter = -bSphere - sqrt(discSphere);
        if (tEnter > 0.0) {
          pos += dir * tEnter;
        }
      }
    }

    vec3 color = vec3(0.0);
    float alpha = 0.0;
    bool captured = false;
    float minR = 100.0;

    const int STEPS = 72;

    for (int i = 0; i < STEPS; i++) {
      float r2 = dot(pos, pos);
      float r = sqrt(r2);
      minR = min(minR, r);

      if (r < uRs * 1.02) {
        captured = true;
        break;
      }

      if (r > 36.0 * uRs && dot(pos, dir) > 0.0 && i > 8) {
        break;
      }

      float budgetFrac = float(i) / float(STEPS);
      float relax = mix(1.0, 1.95, budgetFrac);
      float dt = clamp(0.098 * (r2 / hLen) * relax, 0.025 * uRs, 1.65 * uRs);

      // Pure Schwarzschild Velocity Verlet geodesic integration (clean shadow, no kidney-bean pinch)
      vec3 acc = -1.5 * uRs * h2 * pos / (r2 * r2 * r + 1e-5);
      vec3 nextPos = pos + dir * dt + 0.5 * acc * (dt * dt);
      float n2 = dot(nextPos, nextPos);
      float nR = sqrt(n2);
      vec3 nextAcc = -1.5 * uRs * h2 * nextPos / (n2 * n2 * nR + 1e-5);
      vec3 nextDir = normalize(dir + 0.5 * (acc + nextAcc) * dt);

      // Only evaluate disk undulation & intersection when ray is near the equatorial plane (skips ~90% of atan/sin/cos)
      if (min(abs(pos.y), abs(nextPos.y)) < 0.14 || pos.y * nextPos.y <= 0.0) {
        float rXZ = length(pos.xz);
        float angXZ = atan(pos.z, pos.x);
        float waveY = (0.032 * sin(angXZ * 2.0 - rXZ * 0.22 + uTime * 0.30) + 0.015 * cos(angXZ * 3.0 + rXZ * 0.14)) * smoothstep(3.5, 12.0, rXZ);
        float rNextXZ = length(nextPos.xz);
        float angNextXZ = atan(nextPos.z, nextPos.x);
        float waveNextY = (0.032 * sin(angNextXZ * 2.0 - rNextXZ * 0.22 + uTime * 0.30) + 0.015 * cos(angNextXZ * 3.0 + rNextXZ * 0.14)) * smoothstep(3.5, 12.0, rNextXZ);

        float yCur = pos.y - waveY;
        float yNext = nextPos.y - waveNextY;

        if ((yCur > 0.0 && yNext <= 0.0) || (yCur < 0.0 && yNext >= 0.0)) {
          float tHit = yCur / (yCur - yNext);
          vec3 hit = mix(pos, nextPos, tHit);
          vec4 d = evaluateDisk(hit, nextDir, uRs, proximity);
          if (d.a > 0.001) {
            float lowerSoft = 1.0 - 0.16 * smoothstep(-0.04, -0.20, uv.y) * smoothstep(0.0, -3.5, hit.z);
            color += (1.0 - alpha) * d.rgb * d.a * lowerSoft;
            alpha += (1.0 - alpha) * d.a;
            if (alpha > 0.95) break;
          }
        }
      }

      pos = nextPos;
      dir = nextDir;
    }

    if (!captured && alpha < 0.95) {
      vec3 starCol = sampleStars(normalize(dir), camPos, uv, minR);
      // Subtle cool blue-slate atmospheric wisp below-right of the lower lensing arch (matching reference)
      float blueDist = length((uv - vec2(0.09, -0.11)) * vec2(1.1, 0.85));
      float blueWisp = exp(-blueDist * blueDist * 130.0) * (0.55 + 0.45 * noise3(vec3(uv * 18.0, uTime * 0.05))) * (1.0 - uEnter);
      starCol += vec3(0.09, 0.22, 0.42) * blueWisp * 0.48 * (1.0 - remoteFrac);
      color += (1.0 - alpha) * starCol;
    }

    // Smooth HDR shoulder + soft 8-bit sRGB ceiling (~0.96) for rich glow without flat white burn
    color = color / (1.0 + color * 0.36);
    color = (color * 0.96) / (0.96 + color * 0.05);

    // Brief warm-cream photon-ring flash as camera crosses the event horizon, then settle into deep void
    float horizonFlash = smoothstep(0.45, 0.74, uEnter) * (1.0 - smoothstep(0.74, 0.96, uEnter));
    color += vec3(0.95, 0.84, 0.72) * horizonFlash * 0.35;
    color *= 1.0 - smoothstep(0.76, 1.0, uEnter);

    // Subtle dither only on lit gradients (keeps pitch-black space at true 0.0)
    float luma = dot(color, vec3(0.299, 0.587, 0.114));
    if (luma > 0.004) {
      color += (hash31(vec3(gl_FragCoord.xy, fract(uTime) * 60.0)) - 0.5) * (1.0 / 255.0);
    }

    gl_FragColor = vec4(color, 1.0);
  }
`;

export default function GargantuaReveal({
  mode = "intro",
  onStartEnter,
  onComplete,
}: GargantuaRevealProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [isEntering, setIsEntering] = useState(false);
  const isEnteringRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const onStartEnterRef = useRef(onStartEnter);
  const modeRef = useRef(mode);

  useEffect(() => {
    onCompleteRef.current = onComplete;
    onStartEnterRef.current = onStartEnter;
    modeRef.current = mode;
  }, [onComplete, onStartEnter, mode]);

  const triggerEnter = useCallback(() => {
    if (isEnteringRef.current) return;
    isEnteringRef.current = true;
    setIsEntering(true);
    if (prefersReducedMotion()) {
      onStartEnterRef.current?.();
      onCompleteRef.current();
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
        e.preventDefault();
        triggerEnter();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [triggerEnter]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = prefersReducedMotion();
    const width = window.innerWidth;
    const height = window.innerHeight;
    const computeRenderDpr = (w: number, h: number) => {
      const baseCap = w < 768 ? 0.85 : 1.0;
      const baseDpr = Math.min(window.devicePixelRatio || 1, baseCap);
      // Cap total shaded pixels to ~1.55M for crisp 2K plasma detail at smooth frame rates
      const maxPixels = 1_550_000;
      const resScale = Math.min(1, Math.sqrt(maxPixels / Math.max(w * h, 1)));
      return Math.max(0.5, baseDpr * resScale);
    };

    const dpr = computeRenderDpr(width, height);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const renderer = new THREE.WebGLRenderer({
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.setClearColor(0x010103, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    container.appendChild(renderer.domElement);

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: false,
      depthWrite: false,
      uniforms: {
        uResolution: { value: new THREE.Vector2(width, height) },
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uEnter: { value: 0 },
        uArrive: { value: modeRef.current === "explore" && !reducedMotion ? 0 : 1 },
        uExit: { value: 0 },
      },
    });

    const quad = new THREE.Mesh(geometry, material);
    scene.add(quad);

    // Real HDR Post-Processing Bloom (creates authentic Interstellar white-cream optical halation)
    const renderW = Math.floor(width * dpr);
    const renderH = Math.floor(height * dpr);
    const renderTarget = new THREE.WebGLRenderTarget(
      renderW,
      renderH,
      { type: THREE.HalfFloatType }
    );
    const composer = new EffectComposer(renderer, renderTarget);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(renderW, renderH),
      0.62, // strength: luminous Interstellar cream-gold glow without harsh clipping
      0.72, // radius
      0.62  // threshold
    );
    composer.addPass(renderPass);
    composer.addPass(bloomPass);

    const clock = new THREE.Clock();
    let elapsed = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;
    let arriveProgress = modeRef.current === "explore" && !reducedMotion ? 0 : 1;
    let enterProgress = 0;
    let finished = false;
    let rafId = 0;

    const updatePointer = (clientX: number, clientY: number) => {
      targetMouseX = (clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      targetMouseY = -((clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
    };

    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) updatePointer(touch.clientX, touch.clientY);
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const nextDpr = computeRenderDpr(w, h);
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h);
      composer.setPixelRatio(nextDpr);
      composer.setSize(w, h);
      bloomPass.setSize(Math.floor(w * nextDpr), Math.floor(h * nextDpr));
      material.uniforms.uResolution.value.set(w, h);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    if (reducedMotion) {
      composer.render();
    }

    const animate = () => {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);
      const dt = clampDelta(clock.getDelta());
      elapsed += dt;

      smoothMouseX = damp(smoothMouseX, targetMouseX, 4.5, dt);
      smoothMouseY = damp(smoothMouseY, targetMouseY, 4.5, dt);
      arriveProgress = damp(arriveProgress, 1, 2.8, dt);

      if (wrapperRef.current && modeRef.current === "explore") {
        const fadeIn = Math.min(1, arriveProgress * 2.8);
        const fadeOut = enterProgress <= 0.55
          ? 1
          : 1 - Math.pow((enterProgress - 0.55) / 0.45, 1.5);
        wrapperRef.current.style.opacity = String(
          isEnteringRef.current ? Math.max(0, fadeOut) : fadeIn
        );
      }

      const arriveEase = 1 - Math.pow(1 - Math.min(Math.max(arriveProgress, 0), 1), 3);
      const exitEase = modeRef.current === "explore" ? Math.pow(enterProgress, 1.85) : 0;
      const flightProximity = modeRef.current === "explore" ? arriveEase * (1 - exitEase) : 1;
      let nextBloomStrength = 0.34 + (0.62 - 0.34) * flightProximity;
      renderer.toneMappingExposure = 0.85 + (0.98 - 0.85) * flightProximity;

      if (isEnteringRef.current) {
        const speed = modeRef.current === "explore" ? 1.15 : 0.68;
        enterProgress = Math.min(1, enterProgress + dt * speed);

        // Ramp bloom subtly during horizon crossing, then settle cleanly into #010103 void
        const flashCurve = Math.sin(Math.min(enterProgress / 0.8, 1) * Math.PI);
        nextBloomStrength += flashCurve * 0.52;

        if (enterProgress >= 1 && !finished) {
          finished = true;
          cancelAnimationFrame(rafId);
          rafId = 0;
          onStartEnterRef.current?.();
          onCompleteRef.current();
          return;
        }
      }
      bloomPass.strength = nextBloomStrength;

      material.uniforms.uTime.value = elapsed;
      material.uniforms.uMouse.value.set(smoothMouseX, smoothMouseY);
      material.uniforms.uEnter.value = modeRef.current === "explore" ? 0 : enterProgress;
      material.uniforms.uArrive.value = arriveProgress;
      material.uniforms.uExit.value = modeRef.current === "explore" ? enterProgress : 0;

      composer.render();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!reducedMotion && !finished && !rafId) {
        clock.getDelta();
        rafId = requestAnimationFrame(animate);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    if (!reducedMotion) {
      rafId = requestAnimationFrame(animate);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("resize", onResize);

      bloomPass.dispose();
      composer.dispose();
      renderTarget.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();

      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      role="dialog"
      aria-modal="true"
      aria-label="Gargantua Singularity Intro"
      className={`fixed inset-0 z-[200] bg-[#010103] select-none overflow-hidden ${
        isEntering ? "pointer-events-none" : ""
      }`}
    >
      {/* Raymarched Gargantua WebGL Canvas */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Minimal Cosmic Telemetry & Enter Action */}
      <div
        className={`relative z-10 h-full w-full flex flex-col items-center justify-between pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:py-12 px-5 sm:px-6 pointer-events-none transition-opacity duration-300 ${
          isEntering ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="flex items-center gap-2 sm:gap-2.5 px-3.5 sm:px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/10 backdrop-blur-md">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-200 animate-pulse shrink-0" />
          <span className="font-mono text-[9px] sm:text-xs uppercase tracking-[0.14em] sm:tracking-[0.25em] text-slate-300 whitespace-nowrap">
            Singularity // Gokul&apos;s Digital Canvas
          </span>
        </div>

        <div className="flex flex-col items-center gap-3 pointer-events-auto">
          <button
            type="button"
            onClick={triggerEnter}
            className="group relative inline-flex items-center px-5 py-2.5 text-amber-50/95 hover:text-white font-mono text-xs sm:text-sm uppercase tracking-[0.22em] drop-shadow-[0_0_16px_rgba(245,215,175,0.45)] transition-[color,transform,filter] duration-300 motion-reduce:transition-none cursor-pointer active:scale-95"
          >
            <StarDustLayer tone="warm" />
            <span className="relative z-10">
              {mode === "explore" ? "Return to Orbit" : "Cross the Horizon"}
            </span>
          </button>
          <span className="font-mono text-[10px] tracking-widest uppercase text-slate-500 text-center">
            <span className="sm:hidden">Swipe to warp</span>
            <span className="hidden sm:inline">Move pointer to warp</span>
          </span>
        </div>
      </div>
    </div>
  );
}
