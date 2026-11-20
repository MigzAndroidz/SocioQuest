import { useEffect, useState } from "react";

/** Ambient step clock running at `fps` frames per second. */
export function useFrame(fps = 6): number {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const ms = Math.max(16, Math.round(1000 / fps));
    const timer = window.setInterval(() => {
      setFrame((f) => (f + 1) % 1000000);
    }, ms);
    return () => window.clearInterval(timer);
  }, [fps]);

  return frame;
}
