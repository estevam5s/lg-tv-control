import type { MetadataRoute } from "next";
import { casa, menuTodo } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap { return menuTodo.map(([p]) => ({ url: casa.url + (p === "/" ? "" : p) })); }
