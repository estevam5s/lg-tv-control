import type { MetadataRoute } from "next";
import { casa, menuTodo } from "@/lib/site";
import { LEGAL, LEGAL_ISO, enderecoLegal } from "@/lib/legal";

export default function sitemap(): MetadataRoute.Sitemap { 
  return [
    ...menuTodo.map(([p]) => ({ url: casa.url + (p === "/" ? "" : p) })),
    ...["/legal", ...LEGAL.filter((d) => !d.endereco).map(enderecoLegal)].map((p) => ({ url: casa.url + p, lastModified: LEGAL_ISO, changeFrequency: "yearly" as const, priority: 0.3 })),
  ];
 }
