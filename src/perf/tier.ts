// Boot tier (static guess) and the quality ladder the runtime monitor walks.
export interface Env { w: number; dpr: number; cores: number; mem: number; saveData: boolean; renderer: string; coarse: boolean }
export interface Level { dpr: number; n: number }

const WEAK_GPU = /swiftshader|llvmpipe|software|mali-4|adreno \(tm\) [23]\d\d|powervr/i;

/** Returns the top level of the ladder: max DPR and particle count for this device. */
export function pickTier(e: Env, max: number): Level & { tier: 1 | 2 | 3 } {
  const mobile = e.coarse || e.w < 768;
  if (e.saveData || e.cores <= 2 || e.mem <= 2 || WEAK_GPU.test(e.renderer)) return { tier: 1, dpr: 1, n: Math.min(6000, max) };
  if (mobile) return { tier: 2, dpr: Math.min(e.dpr, 1.5), n: Math.min(10000, max) };
  return { tier: 3, dpr: Math.min(e.dpr, 2), n: e.cores <= 4 || e.mem <= 4 ? Math.min(12000, max) : max };
}

/** Report order: DPR 2 -> 1.5 -> 1.25 -> 1, then N x0.5 twice (drawRange; targets are random per index, so any prefix is a fair subset). */
export function ladder(top: Level): Level[] {
  const steps = [top.dpr, 1.5, 1.25, 1].filter((d) => d <= top.dpr);
  const dprs = steps.filter((d, i) => steps.indexOf(d) === i);
  return [...dprs.map((dpr) => ({ dpr, n: top.n })), { dpr: 1, n: top.n >> 1 }, { dpr: 1, n: top.n >> 2 }];
}

export function readEnv(gl: WebGLRenderingContext | WebGL2RenderingContext): Env {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  return {
    w: innerWidth, dpr: devicePixelRatio, cores: nav.hardwareConcurrency || 4, mem: nav.deviceMemory || 8,
    saveData: !!nav.connection?.saveData, renderer: ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '',
    coarse: matchMedia('(pointer: coarse)').matches,
  };
}
