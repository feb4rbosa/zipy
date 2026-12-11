import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Cloud, Zap } from "lucide-react";
import { getTool } from "@/lib/tools";
import { ToolRunner } from "@/components/app/ToolRunner";

export const Route = createFileRoute("/ferramenta/$id")({
  loader: ({ params }) => {
    const tool = getTool(params.id);
    if (!tool) throw notFound();
    return { id: tool.id };
  },
  head: ({ loaderData }) => {
    const t = loaderData ? getTool(loaderData.id) : undefined;
    const title = t ? `${t.title} grátis online | LaranjaPDF` : "Ferramenta | LaranjaPDF";
    const description = t?.desc ?? "Ferramentas de PDF online.";
    return { meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] };
  },
  component: ToolPage,
  errorComponent: () => <p className="p-10 text-center">Erro ao carregar a ferramenta.</p>,
  notFoundComponent: () => <div className="p-10 text-center"><p>Ferramenta não encontrada.</p><Link to="/" className="text-primary underline">Voltar</Link></div>,
});

function ToolPage() {
  const { id } = Route.useLoaderData();
  const tool = getTool(id)!;
  const Icon = tool.icon;
  return (
    <main className="px-4 py-10 sm:py-14">
      <div className="mx-auto mb-8 max-w-3xl">
        <Link to="/" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-primary"><ArrowLeft className="size-4" /> Todas as ferramentas</Link>
        <div className="flex animate-fade-up items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><Icon className="size-7" /></span>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold sm:text-3xl">{tool.title}</h1>
            <p className="text-muted-foreground">{tool.desc}</p>
          </div>
        </div>
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
          {tool.api ? <><Cloud className="size-3.5" /> Conversão na nuvem via ConvertAPI</> : <><Zap className="size-3.5" /> Instantâneo — seus arquivos não saem do navegador</>}
        </p>
      </div>
      <ToolRunner key={tool.id} tool={tool} />
    </main>
  );
}
