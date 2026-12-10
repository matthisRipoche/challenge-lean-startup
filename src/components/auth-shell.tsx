import Image from "next/image";

// Cadre des écrans non connectés : fond sombre de la charte (classe .auth), logo et baseline.
export function AuthShell({ children, logo = true }: { children: React.ReactNode; logo?: boolean }) {
  return (
    <main className="auth flex flex-1 flex-col bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-7 px-4 pt-10 pb-6">
        {logo && (
          <header className="flex flex-col gap-2">
            <Image src="/brand/logo-blanc.svg" alt="LUCIDD" width={152} height={34} priority unoptimized className="h-auto w-[152px]" />
            <p className="text-sm font-semibold italic text-link">100 % des performances commencent dans la tête</p>
          </header>
        )}
        {children}
      </div>
    </main>
  );
}
