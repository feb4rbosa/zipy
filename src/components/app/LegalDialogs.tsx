import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const DOCS = {
  Privacidade: {
    title: "Política de Privacidade",
    items: [
      "Planilhas, CSV, imagens, Juntar PDF, Assinar PDF e o fallback local de PDF → Word são processados 100% no seu navegador: os arquivos não saem do seu aparelho.",
      "Word → PDF e Excel → PDF são enviados por conexão criptografada (HTTPS) à iLoveAPI, que converte e descarta os arquivos automaticamente após a conversão.",
      "O Zipy não usa rastreadores nem cookies de publicidade. Apenas o armazenamento local do navegador guarda seu tema e suas preferências.",
      "O histórico recente existe só nesta aba e some ao fechar a página.",
      "Armazenamento local (cookies essenciais): guardamos apenas zipy_theme (tema escolhido), zipy_auto_download (download automático ligado/desligado) e zipy_cookie_ok (aviso de cookies já lido). Nada disso identifica você, e você pode apagar tudo limpando os dados do site no navegador.",
      "Responsável: o Zipy é um projeto independente desenvolvido por Felipe Barbosa Franceliano (@feb4rbosa, instagram.com/feb4rbosa). O código-fonte, a identidade visual e a marca “Zipy” têm todos os direitos reservados.",
    ],
  },
  Termos: {
    title: "Termos de Uso",
    items: [
      "Você mantém total propriedade sobre seus documentos; o Zipy não reivindica nenhum direito sobre eles.",
      "Use o Zipy apenas com arquivos que você tem o direito de converter.",
      "O serviço é oferecido gratuitamente, como está, sem garantia de disponibilidade contínua.",
      "Isenção de responsabilidade: o Zipy não guarda cópias dos seus arquivos. Mantenha sempre um backup do original; o desenvolvedor não se responsabiliza por perdas, falhas de conversão ou arquivos sem backup.",
      "Assinar PDF adiciona uma assinatura eletrônica visual simples ao documento, sem certificado digital ICP-Brasil e sem validação de identidade do signatário.",
      "Limites de uso: até 15 MB por arquivo, apenas PDF, Word (.docx), Excel (.xlsx), CSV e imagens (PNG, JPG, WEBP), com intervalo mínimo de 3 segundos entre conversões.",
      "Autoria: Felipe Barbosa Franceliano (@feb4rbosa, instagram.com/feb4rbosa). O código-fonte, a identidade visual e a marca “Zipy” têm todos os direitos reservados.",
      "Em conformidade com a LGPD, nenhum dado pessoal é coletado ou vendido.",
    ],
  },
} as const;

export function LegalLink({ doc }: { doc: keyof typeof DOCS }) {
  const d = DOCS[doc];
  return (
    <Dialog>
      <DialogTrigger className="rounded px-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">{doc}</DialogTrigger>
      <DialogContent className="max-w-md rounded-3xl">
        <DialogHeader><DialogTitle>{d.title}</DialogTitle><DialogDescription>Resumo em linguagem simples.</DialogDescription></DialogHeader>
        <ul className="list-disc space-y-2 pl-5 text-sm">{d.items.map((t) => <li key={t}>{t}</li>)}</ul>
      </DialogContent>
    </Dialog>
  );
}
