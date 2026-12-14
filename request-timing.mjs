export function requestTiming() {
  const start=performance.now(),stages=new Map();
  return {
    mark(stage,since) {
      stages.set(stage,(stages.get(stage) ?? 0)+Math.max(0,performance.now()-since));
    },
    header() {
      return [...stages,['server',performance.now()-start]]
        .map(([stage,ms])=>stage+';dur='+ms.toFixed(1)).join(', ');
    },
  };
}
