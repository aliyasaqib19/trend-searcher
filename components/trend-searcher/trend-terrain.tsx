"use client";

import * as React from "react";

/**
 * WebGL point scenes for Trend Searcher, in two variants:
 *
 * - "terrain": a field of glowing points whose height rolls like a sea, with a
 *   few trend peaks rising out of it. The camera flies forward on scroll.
 * - "globe": a sphere of points whose surface swells in slow waves, turning
 *   on its own and faster as you scroll. Sits to the right on wide screens.
 *
 * Both tilt with the pointer.
 *
 * - three.js is loaded on demand, so it never weighs on the first paint.
 * - Colours come from the brand tokens (read at runtime), never hex in JSX.
 * - Reduced motion: one still frame. No WebGL: renders nothing, and the CSS
 *   aurora behind it stays as the fallback.
 * - Pauses while off-screen or in a background tab.
 */
export type SceneVariant = "terrain" | "globe";

export function TrendTerrain({ className, variant = "terrain" }: { className?: string; variant?: SceneVariant }) {
  const host = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    import("three").then((THREE) => {
      if (disposed) return;

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
      } catch {
        return; // No WebGL: keep the CSS fallback.
      }
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.style.cssText = "width:100%;height:100%;display:block";
      renderer.domElement.setAttribute("aria-hidden", "true");
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);

      const globe = variant === "globe";
      let positions: Float32Array;
      if (globe) {
        // Evenly spread points on a unit sphere (Fibonacci lattice).
        const N = 9000;
        positions = new Float32Array(N * 3);
        const golden = Math.PI * (3 - Math.sqrt(5));
        for (let k = 0; k < N; k++) {
          const y = 1 - (k / (N - 1)) * 2;
          const r = Math.sqrt(1 - y * y);
          positions[k * 3] = Math.cos(golden * k) * r;
          positions[k * 3 + 1] = y;
          positions[k * 3 + 2] = Math.sin(golden * k) * r;
        }
      } else {
        // A dense grid of points on the ground plane; height is computed on the GPU.
        const COLS = 180, ROWS = 90, W = 28, D = 16;
        positions = new Float32Array(COLS * ROWS * 3);
        for (let r = 0, i = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++, i += 3) {
            positions[i] = (c / (COLS - 1) - 0.5) * W;
            positions[i + 1] = 0;
            positions[i + 2] = (r / (ROWS - 1) - 0.5) * D;
          }
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

      const uniforms = {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
        uColorLow: { value: new THREE.Color() },
        uColorMid: { value: new THREE.Color() },
        uColorHigh: { value: new THREE.Color() },
        uOpacity: { value: 1 },
        uSpin: { value: 0 },
      };

      const globeVertex = /* glsl */ `
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uSpin;
        varying float vHeight;
        varying float vFade;

        mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }

        void main() {
          vec3 n = position;
          float t = uTime;
          // Waves travelling over the surface — interest swelling and settling.
          float w = sin(n.x * 4.0 + t * 0.9) * sin(n.y * 3.0 - t * 0.7) * 0.5
                  + sin(n.z * 5.0 + n.y * 2.0 + t * 0.6) * 0.5;
          float bump = pow(max(0.0, w), 2.0);
          vec3 p = rotY(t * 0.12 + uSpin) * (n * (3.0 + bump * 0.55));
          vHeight = clamp(bump * 1.6 + (n.y * 0.5 + 0.5) * 0.25, 0.0, 1.0);

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float dist = -mv.z;
          gl_PointSize = (1.8 + vHeight * 4.0) * uPixelRatio * (9.0 / dist);
          // The far side of the globe fades back.
          vFade = 0.25 + 0.75 * smoothstep(-3.0, 2.5, p.z);
        }
      `;

      const material = new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        vertexShader: globe ? globeVertex : /* glsl */ `
          uniform float uTime;
          uniform float uPixelRatio;
          varying float vHeight;
          varying float vFade;

          float peak(vec2 p, vec2 c, float r, float h) {
            float d = length(p - c);
            return h * exp(-(d * d) / (r * r));
          }

          void main() {
            vec3 p = position;
            float t = uTime;
            // Rolling sea of interest.
            float y = sin(p.x * 0.45 + t * 0.6) * 0.28
                    + sin(p.z * 0.7 - t * 0.4) * 0.22
                    + sin((p.x + p.z) * 0.25 + t * 0.3) * 0.35;
            // Trend peaks that slowly breathe.
            y += peak(p.xz, vec2(-4.5, -1.5), 1.6, 1.9 + sin(t * 0.7) * 0.35);
            y += peak(p.xz, vec2(3.8, -3.0), 1.3, 2.6 + sin(t * 0.5 + 1.3) * 0.45);
            y += peak(p.xz, vec2(8.5, 1.5), 1.1, 1.4 + sin(t * 0.9 + 2.1) * 0.3);
            y += peak(p.xz, vec2(-9.0, 2.5), 1.4, 1.1 + sin(t * 0.6 + 0.7) * 0.25);
            p.y = y;
            vHeight = clamp((y + 0.6) / 3.4, 0.0, 1.0);

            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            float dist = -mv.z;
            gl_PointSize = (2.3 + vHeight * 5.0) * uPixelRatio * (9.0 / dist);
            // Fade the far edge and the sides into the page.
            vFade = smoothstep(26.0, 10.0, dist) * (1.0 - smoothstep(10.0, 14.0, abs(p.x)));
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColorLow;
          uniform vec3 uColorMid;
          uniform vec3 uColorHigh;
          uniform float uOpacity;
          varying float vHeight;
          varying float vFade;

          void main() {
            vec2 c = gl_PointCoord - 0.5;
            float d = length(c);
            if (d > 0.5) discard;
            float soft = smoothstep(0.5, 0.0, d);
            vec3 col = mix(uColorLow, uColorMid, smoothstep(0.0, 0.55, vHeight));
            col = mix(col, uColorHigh, smoothstep(0.55, 1.0, vHeight));
            gl_FragColor = vec4(col, soft * vFade * uOpacity * (0.6 + vHeight * 0.9));
          }
        `,
      });

      const points = new THREE.Points(geometry, material);
      scene.add(points);

      // Brand tokens → linear colours. Painting one pixel resolves any CSS colour syntax.
      const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      const tokenColor = (name: string, target: import("three").Color) => {
        // Read from the scene's own element: the palette is scoped to .ts-theme.
        const v = getComputedStyle(el).getPropertyValue(name).trim();
        if (!probe || !v) return;
        probe.clearRect(0, 0, 1, 1);
        probe.fillStyle = v;
        probe.fillRect(0, 0, 1, 1);
        const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
        target.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
      };
      const applyTheme = () => {
        const dark = document.documentElement.classList.contains("dark");
        // Editorial palette: ink-grey dots, with the "rising" green only on the peaks.
        tokenColor("--muted-foreground", uniforms.uColorLow.value);
        tokenColor("--foreground", uniforms.uColorMid.value);
        tokenColor("--brand-success", uniforms.uColorHigh.value);
        material.blending = THREE.NormalBlending;
        uniforms.uOpacity.value = dark ? 0.75 : 0.6;
        material.needsUpdate = true;
      };
      applyTheme();
      // With reduced motion there is no loop, so redraw the still frame on changes.
      const still = () => reduce && renderer.render(scene, camera);
      const themeWatch = new MutationObserver(() => {
        applyTheme();
        still();
      });
      themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

      const resize = () => {
        const { width, height } = el.getBoundingClientRect();
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        // Narrow screens: pull back so the peaks stay in frame.
        camera.fov = width < 640 ? 62 : 50;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(() => {
        resize();
        still();
      });
      ro.observe(el);

      // Pointer tilt and scroll fly-through, both eased.
      const target = { x: 0, y: 0 };
      const eased = { x: 0, y: 0, s: 0 };
      const onPointer = (e: PointerEvent) => {
        target.x = (e.clientX / window.innerWidth) * 2 - 1;
        target.y = (e.clientY / window.innerHeight) * 2 - 1;
      };
      window.addEventListener("pointermove", onPointer, { passive: true });

      const scrollProgress = () => {
        const r = el.getBoundingClientRect();
        return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
      };

      const place = () => {
        const s = eased.s;
        if (globe) {
          // Wide screens: globe to the right so the page text stays clear.
          const wide = el.clientWidth >= 1024;
          points.position.set(wide ? 3.6 : 0, wide ? 0 : -0.4, 0);
          uniforms.uSpin.value = s * 2.4;
          camera.position.set(eased.x * 0.9, -eased.y * 0.6, wide ? 10 : 12);
          camera.lookAt(0, 0, 0);
          return;
        }
        camera.position.set(eased.x * 1.6, 3.4 - s * 1.6 + eased.y * -0.5, 9.5 - s * 6);
        camera.lookAt(eased.x * 0.8, 0.4 - s * 0.4, -2 - s * 3);
      };

      let visible = true;
      const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
      io.observe(el);

      let raf = 0;
      const clock = new THREE.Clock();
      const frame = () => {
        raf = requestAnimationFrame(frame);
        if (!visible || document.hidden) {
          clock.getDelta();
          return;
        }
        uniforms.uTime.value += Math.min(clock.getDelta(), 0.05);
        eased.x += (target.x - eased.x) * 0.04;
        eased.y += (target.y - eased.y) * 0.04;
        eased.s += (scrollProgress() - eased.s) * 0.08;
        place();
        renderer.render(scene, camera);
      };

      if (reduce) {
        uniforms.uTime.value = 2.5;
        place();
        renderer.render(scene, camera);
      } else {
        frame();
      }

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("pointermove", onPointer);
        ro.disconnect();
        io.disconnect();
        themeWatch.disconnect();
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, [variant]);

  return <div ref={host} aria-hidden className={className} />;
}

/** A 3D scene behind the top of a page, fading into the background below. */
export function SceneBackdrop({ variant, className }: { variant: SceneVariant; className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 -z-10 overflow-hidden ${className ?? "h-[560px]"}`}>
      <TrendTerrain variant={variant} className="absolute inset-0" />
      <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-background" />
    </div>
  );
}
