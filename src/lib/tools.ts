import { FileImage, Images, Combine, Scissors, FileText, FileType2, Sheet } from "lucide-react";

export type ToolId = "imagens-para-pdf" | "pdf-para-imagens" | "juntar-pdf" | "dividir-pdf" | "word-para-pdf" | "pdf-para-word" | "excel-para-pdf";

export interface Tool {
  id: ToolId;
  title: string;
  desc: string;
  icon: typeof FileImage;
  accept: string;
  multiple: boolean;
  api: boolean;
  from?: string;
  to?: string;
}

export const TOOLS: Tool[] = [
  { id: "imagens-para-pdf", title: "Imagens para PDF", desc: "Converta JPG, PNG e WEBP em um único PDF, na ordem que quiser.", icon: FileImage, accept: "image/jpeg,image/png,image/webp", multiple: true, api: false },
  { id: "pdf-para-imagens", title: "PDF para Imagens", desc: "Exporte cada página como PNG ou JPG, individualmente ou em .zip.", icon: Images, accept: "application/pdf", multiple: false, api: false },
  { id: "juntar-pdf", title: "Juntar PDFs", desc: "Combine vários PDFs em um só, reordenando como preferir.", icon: Combine, accept: "application/pdf", multiple: true, api: false },
  { id: "dividir-pdf", title: "Dividir PDF", desc: "Extraia intervalos de páginas em novos arquivos.", icon: Scissors, accept: "application/pdf", multiple: false, api: false },
  { id: "word-para-pdf", title: "Word para PDF", desc: "Converta .docx em PDF com fidelidade máxima.", icon: FileText, accept: ".doc,.docx", multiple: false, api: true, from: "docx", to: "pdf" },
  { id: "pdf-para-word", title: "PDF para Word", desc: "Transforme PDF em documento .docx editável.", icon: FileType2, accept: "application/pdf", multiple: false, api: true, from: "pdf", to: "docx" },
  { id: "excel-para-pdf", title: "Excel para PDF", desc: "Converta planilhas .xlsx em PDF.", icon: Sheet, accept: ".xls,.xlsx", multiple: false, api: true, from: "xlsx", to: "pdf" },
];

export const getTool = (id: string) => TOOLS.find((t) => t.id === id);
