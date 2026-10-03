import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { useAcs } from "../lib/acs";
import { TEMAS, aplicarTema } from "../lib/temas";
import { Home, Users, UserPlus, ListTodo, UsersRound, HeartPulse } from "lucide-react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-6xl font-bold">404</h1>
        <p className="mt-2 text-sm text-muted-foreground">Página não encontrada.</p>
        <Link to="/" className="btn-primary mt-6">Voltar ao início</Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">Esta página não carregou</h1>
        <button onClick={() => { router.invalidate(); reset(); }} className="btn-primary mt-6">Tentar novamente</button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "ACS Conectado" },
      { name: "description", content: "Acompanhamento de pacientes da microárea para Agentes Comunitários de Saúde." },
      { property: "og:title", content: "ACS Conectado" },
      { property: "og:description", content: "Acompanhamento de pacientes da microárea para Agentes Comunitários de Saúde." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Sora:wght@600;700&display=swap" },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  );
}

const NAV = [
  { to: "/", label: "Início", icon: Home },
  { to: "/pacientes", label: "Pacientes", icon: Users },
  { to: "/pacientes/novo", label: "Cadastrar", icon: UserPlus },
  { to: "/tarefas", label: "Tarefas", icon: ListTodo },
  { to: "/grupos", label: "Grupos", icon: UsersRound },
] as const;

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { tema } = useAcs();
  useEffect(() => aplicarTema(tema), [tema]);
  const campanha = TEMAS.find((t) => t.id === tema && t.causa);
  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen md:flex">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-card p-4 md:flex">
          <div className="mb-8 flex items-center gap-2 px-2">
            <span className="hero-bg grid h-9 w-9 place-items-center rounded-xl text-primary-foreground"><HeartPulse className="h-5 w-5" /></span>
            <span className="font-display text-lg font-bold">ACS Conectado</span>
          </div>
          <nav className="flex flex-col gap-1">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} activeOptions={{ exact: true }}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted-foreground hover:bg-muted"
                activeProps={{ className: "bg-accent !text-accent-foreground" }}>
                <n.icon className="h-5 w-5" />{n.label}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-4 md:px-8 md:pb-10 md:pt-8">
          {campanha && (
            <div className="mb-4 flex items-start gap-3 rounded-2xl border border-primary/30 bg-accent p-3 text-accent-foreground">
              <span className="mt-1 h-3 w-3 shrink-0 rounded-full bg-primary" />
              <p className="text-sm"><strong>{campanha.nome} · {campanha.causa}</strong> — {campanha.mensagem}</p>
            </div>
          )}
          <Outlet />
        </main>
        <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} activeOptions={{ exact: true }}
              className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold text-muted-foreground"
              activeProps={{ className: "!text-primary" }}>
              <n.icon className="h-5 w-5" />{n.label}
            </Link>
          ))}
        </nav>
      </div>
    </QueryClientProvider>
  );
}
