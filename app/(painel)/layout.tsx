import { Shell } from "@/components/shell";
import { TvProvider } from "@/components/tv-provider";

/** Telas do sistema: conexão com a TV, menu lateral e busca. */
export default function PainelLayout({ children }: { children: React.ReactNode }) {
  return <TvProvider><Shell>{children}</Shell></TvProvider>;
}
