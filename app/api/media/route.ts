import { connection } from "next/server";
import { api } from "@/lib/api";
import { TvError } from "@/lib/tv/connection";
import { addMedia, listMedia } from "@/lib/tv/media";

export const GET = api(async () => {
  await connection();
  return listMedia().map(({ file: _file, ...m }) => m);
});

export const POST = api(async (req) => {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) throw new TvError("Envie um arquivo", 400);
  if (!/^(video|audio|image)\//.test(file.type)) throw new TvError("Só vídeo, áudio ou imagem", 400);
  const { file: _f, ...item } = await addMedia(file);
  return item;
});
