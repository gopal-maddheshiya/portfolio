import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { canHoverFinePointer, prefersReducedMotion } from "@/lib/motion";

interface MagneticWrapProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

/** Desktop-only magnetic pointer lift backed by reusable gsap.quickTo setters (zero tween churn). */
export function MagneticWrap({ children, className, strength = 0.25 }: MagneticWrapProps) {
  const ref = useRef<HTMLDivElement>(null);
  const quickXRef = useRef<gsap.QuickToFunc | null>(null);
  const quickYRef = useRef<gsap.QuickToFunc | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      quickXRef.current = gsap.quickTo(node, "x", { duration: 0.32, ease: "power3.out" });
      quickYRef.current = gsap.quickTo(node, "y", { duration: 0.32, ease: "power3.out" });
    }, ref);

    return () => {
      quickXRef.current = null;
      quickYRef.current = null;
      ctx.revert();
    };
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const node = ref.current;
      if (!node || !quickXRef.current || !quickYRef.current || !canHoverFinePointer()) return;
      const rect = node.getBoundingClientRect();
      const x = (e.clientX - rect.left - rect.width / 2) * strength;
      const y = (e.clientY - rect.top - rect.height / 2) * strength;
      quickXRef.current(x);
      quickYRef.current(y);
    },
    [strength],
  );

  const handlePointerLeave = useCallback(() => {
    const node = ref.current;
    if (!node || !canHoverFinePointer()) return;
    quickXRef.current?.(0);
    quickYRef.current?.(0);
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {children}
    </div>
  );
}
