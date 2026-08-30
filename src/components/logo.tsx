export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center shrink-0 ${className}`}>
      <img
        src="/logo.png"
        alt="DINOVA"
        className="size-full object-contain"
      />
    </div>
  );
}
