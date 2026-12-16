import { LogoMark } from "../Logo";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="container-x flex justify-center py-12 sm:py-16">
      <div className="w-full max-w-md">
        <LogoMark className="mx-auto h-12 w-12" />
        <h1 className="mt-4 text-center font-display text-3xl font-bold uppercase">{title}</h1>
        {subtitle && <p className="mt-1 text-center text-sm text-steel">{subtitle}</p>}
        <div className="card mt-6 p-6 sm:p-8">{children}</div>
      </div>
    </div>
  );
}
