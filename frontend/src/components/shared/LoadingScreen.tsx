import { DotGrid } from '@/components/shared/DotGrid';
import { Logo } from '@/components/shared/Logo';

export default function LoadingScreen() {
  return (
    <div className="min-h-screen w-screen bg-[#0A0A0F] flex items-center justify-center relative overflow-hidden">
      {/* Dot grid */}
      <DotGrid />

      <div className="relative z-10 flex flex-col items-center gap-6">
        {/* Logo */}
        <Logo size="lg" />

        {/* Spinner */}
        <div className="relative w-12 h-12">
          {/* Outer glow ring */}
          <div className="absolute inset-0 rounded-full border-2 border-[#6C63FF]/20" />
          {/* Spinning arc */}
          <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#6C63FF] animate-spin shadow-[0_0_12px_rgba(108,99,255,0.5)]" />
        </div>

        {/* Label */}
        <p className="text-[#6E6E8A] text-sm font-mono tracking-wider">
          Loading...
        </p>
      </div>
    </div>
  );
}
