import { cn } from "@/lib/utils";

export function Panel({
  className,
  children,
  glow = false,
}: {
  className?: string;
  children: React.ReactNode;
  glow?: boolean;
}) {
  return (
    <section className={cn("panel p-5 sm:p-6", glow && "panel-glow", className)}>{children}</section>
  );
}

export function PanelHeader({
  title,
  desc,
  action,
  icon,
}: {
  title: React.ReactNode;
  desc?: React.ReactNode;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <header className="mb-4 flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        {icon ? <span className="mt-0.5 text-arcana">{icon}</span> : null}
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-white sm:text-lg">{title}</h2>
          {desc ? <p className="mt-0.5 text-sm text-mist">{desc}</p> : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}
