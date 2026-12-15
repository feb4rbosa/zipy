# ⚡ Zipy — Conversor Inteligente em Fluxo

> **Conversão e assinatura rápida de documentos sem etapas manuais desnecessárias.**

🔗 **Acesse o aplicativo ao vivo:** [zipyapp.lovable.app](https://lovable.app)

---

## 💡 Sobre o Projeto
O **Zipy** é uma aplicação web minimalista e responsiva (PWA) inspirada na fluidez visual de fluxos de automação. O objetivo do projeto é eliminar o atrito e os problemas comuns de conversores tradicionais — como perda de formatação, quebra de acentuação em planilhas CSV e excesso de cliques.

### ✨ Principais Funcionalidades
- **Conversão em Fluxo (Auto-Detect):** Suporte para `PDF ↔ Word`, `PDF → Markdown (.md)`, `Excel ↔ CSV`, `Excel → PDF`, `Imagens → PDF`, `Imagem → STL (3D)` e `Junção de PDFs`.
- **Imagem para STL 3D (100% Client-Side):** Geração de malha `.stl` binária estanque (*manifold*, *Z-up*, pronta para Bambu Studio, OrcaSlicer, PrusaSlicer e Cura) com modos **Relevo / Logo** e **Litofania**, formatos de base (recorte *flood fill*, placa retangular e medalha circular), argola opcional para chaveiro e compartilhamento nativo (`Web Share API`) direto para apps de impressão 3D no celular.
- **Extração de PDF para Markdown (100% Client-Side):** Conversão estruturada de documentos PDF para texto limpo em Markdown com detecção de hierarquia de títulos, preservação de listas e botão de cópia rápida para uso em LLMs (ChatGPT, Claude, NotebookLM) e documentação técnica.
- **Tratamento Inteligente de Dados (CSV):** Exportação automática com codificação **UTF-8 BOM** (preservando acentos no Excel) e seletor de delimitador (`;` ou `,`).
- **Assinatura Rápida de PDF:** Ferramenta integrada para desenhar ou digitar assinaturas caligráficas e aplicá-las direto no documento pelo celular ou PC.
- **Processamento em Lote e Atalhos:** Suporte a múltiplos arquivos simultâneos (`.zip`), upload via `Ctrl+V` e download automático.
- **Personalização Interativa (Easter Egg):** Ao clicar no mascote do Zipy, o usuário pode customizar cores, acessórios e expressões do robô com persistência 100% local via `localStorage`.
- **Arquitetura Híbrida e Privacidade (LGPD):** Planilhas, imagens, STL 3D, junção/assinatura de PDFs e extrações para Markdown são processados 100% localmente no navegador (*client-side*). Documentos Office (`PDF ↔ Word` e `Excel → PDF`) passam por **Edge Functions** no backend com chaves protegidas via *Secrets*, aviso discreto e solicitação de exclusão imediata após o download.
- **PWA Instalável:** Pode ser instalado na tela inicial do smartphone ou desktop e receber arquivos via compartilhamento nativo.

---

## 🛠️ Tecnologias e Ferramentas Utilizadas
- **Frontend:** React, TypeScript, Tailwind CSS, Vite PWA
- **Processamento Local:** SheetJS (`xlsx`), `pdf-lib`, `pdfjs-dist`, `jszip`, Canvas API (malha STL binária *manifold*), `Web Share API`, `localStorage`
- **Backend & Segurança:** Edge Functions (Secrets), ConvertAPI, iLoveAPI
- **Prototipação & IA:** Lovable + Engenharia de Prompt

---

## 📌 Atualizações (Changelog)
- **v1.5:** Otimização geométrica do motor **Imagem → STL (3D)** com fechamento de quinas diagonais e camadas casadas (garantindo malha 100% *manifold* sem faces internas), furo vazado na argola e botão de compartilhamento nativo (`Web Share API`) para apps de impressão 3D.
- **v1.4:** Adicionado conversor **Imagem → STL (3D)** 100% *client-side*, `sitemap.xml`, `robots.txt`, favicon `96×96 px`, dados estruturados `WebSite` e revisão de Privacidade, Termos e banner enxuto de Cookies.
- **v1.3:** Adicionado *easter egg* de personalização do mascote (cores, acessórios e expressões) com salvamento local via `localStorage` e atualização do inventário de dados na Política de Privacidade.
- **v1.2:** Blindagem de credenciais via Edge Functions (*Secrets*), chamada de exclusão imediata de arquivos temporários pós-conversão, avisos de transferência internacional e adequação completa à LGPD e Termos de Uso.
- **v1.1:** Adicionada conversão **PDF → Markdown (`.md`)** rodando 100% *client-side* via `pdfjs-dist` e otimizações de indexação (SEO).
- **v1.0:** Lançamento oficial com suporte a `PDF ↔ Word`, `Excel ↔ CSV`, `Excel → PDF`, `Imagens → PDF`, `Juntar PDF` e assinatura rápida.

---

## 👨‍💻 Autor
Desenvolvido por **Felipe Barbosa Franceliano** — **[@feb4rbosa](https://instagram.com)**

---

## ⚖️ Licença
**Todos os direitos reservados.** Este código está disponível apenas para visualização em portfólio e avaliação técnica. Consulte o arquivo [LICENSE](./LICENSE) para mais detalhes.
