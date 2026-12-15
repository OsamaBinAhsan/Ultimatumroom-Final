"use client";
import { useEffect, useRef } from "react";

/**
 * Low-resolution WebGL hero backgrounds.
 *  - "dither": Bayer 4x4 ordered-dither of flowing noise, drag to push the field (inertia). Arcade/home.
 *  - "silk":   liquid silk mesh with soft film grain. Fashion.
 * Renders at 1/3 resolution and upscales with pixelated sampling; pauses when off-screen
 * and honours prefers-reduced-motion (draws one still frame).
 */

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const COMMON = `
precision mediump float;
uniform vec2 res; uniform float t; uniform vec2 drag; uniform vec3 c1; uniform vec3 c2; uniform vec3 bg;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }
`;

const DITHER = COMMON + `
float bayer(vec2 c){
  int x = int(mod(c.x,4.)); int y = int(mod(c.y,4.)); int i = x + y*4;
  float m[16];
  m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;
  m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
  for(int k=0;k<16;k++){ if(k==i) return m[k]/16.; }
  return 0.;
}
void main(){
  vec2 uv = gl_FragCoord.xy / res.y;
  vec2 q = uv*2.2 + drag;
  float n = fbm(q + vec2(t*.05, -t*.03) + fbm(q*1.7 - t*.04));
  float g = smoothstep(.35,.95,n);
  float d = step(bayer(gl_FragCoord.xy), g);
  float d2 = step(bayer(gl_FragCoord.xy + 2.), g*g*1.1);
  vec3 col = mix(bg, c1, d*.5);
  col = mix(col, c2, d2*.35*step(.6,n));
  gl_FragColor = vec4(col,1.);
}`;

const SILK = COMMON + `
void main(){
  vec2 uv = gl_FragCoord.xy / res.xy;
  vec2 p = uv*vec2(res.x/res.y,1.)*1.6;
  float w = sin(p.x*2.2 + fbm(p*1.3 + t*.06)*4. + t*.25) * .5 + .5;
  float w2 = sin(p.y*3.1 - fbm(p*0.9 - t*.05)*3. + t*.18) * .5 + .5;
  float sheen = pow(smoothstep(.35,1.,w*w2), 2.);
  vec3 col = mix(bg, c1, .18 + .5*w*w2);
  col += c2 * sheen * .25;
  float grain = (hash(gl_FragCoord.xy + fract(t)*100.) - .5) * .06;
  gl_FragColor = vec4(col + grain, 1.);
}`;

function hex(h: string): [number, number, number] {
  const v = parseInt(h.slice(1), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

export default function ShaderHero({
  variant = "dither", c1 = "#00f0ff", c2 = "#ff0077", bg = "#07080a", scale = 3, className, style,
}: { variant?: "dither" | "silk"; c1?: string; c2?: string; bg?: string; scale?: number; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const gl = canvas.getContext("webgl", { antialias: false, preserveDrawingBuffer: false });
    if (!gl) return;
    const compile = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, variant === "silk" ? SILK : DITHER));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    gl.uniform3fv(u("c1"), hex(c1));
    gl.uniform3fv(u("c2"), hex(c2));
    gl.uniform3fv(u("bg"), hex(bg));

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, visible = true, t0 = performance.now();
    const drag = { x: 0, y: 0, vx: 0, vy: 0, down: false, lx: 0, ly: 0 };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(r.width / scale));
      canvas.height = Math.max(1, Math.floor(r.height / scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const frame = (now: number) => {
      if (!drag.down) { drag.x += drag.vx; drag.y += drag.vy; drag.vx *= 0.95; drag.vy *= 0.95; }
      gl.uniform2f(u("res"), canvas.width, canvas.height);
      gl.uniform1f(u("t"), (now - t0) / 1000);
      gl.uniform2f(u("drag"), drag.x, drag.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduce && visible) raf = requestAnimationFrame(frame);
    };
    const onDown = (e: PointerEvent) => { drag.down = true; drag.lx = e.clientX; drag.ly = e.clientY; };
    const onMove = (e: PointerEvent) => {
      if (!drag.down) return;
      const dx = (e.clientX - drag.lx) / -300, dy = (e.clientY - drag.ly) / 300;
      drag.x += dx; drag.y += dy; drag.vx = dx; drag.vy = dy; drag.lx = e.clientX; drag.ly = e.clientY;
    };
    const onUp = () => { drag.down = false; };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !reduce) { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
    });
    resize();
    io.observe(canvas);
    window.addEventListener("resize", resize);
    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    t0 = performance.now() - 20000;
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [variant, c1, c2, bg, scale]);

  return <canvas ref={ref} aria-hidden className={className} style={{ width: "100%", height: "100%", display: "block", imageRendering: "pixelated", cursor: variant === "dither" ? "grab" : undefined, touchAction: "pan-y", ...style }} />;
}
