import { privateMedia } from "@/lib/private";

export const dynamic = "force-dynamic";

export async function GET(_: Request, {params}:{params:Promise<{asset:string}>}) {
  const {asset}=await params;
  const resource=await privateMedia(asset);
  if(!resource) return new Response(null,{status:404});
  const policy=resource.type==="image/svg+xml"
    ?"default-src 'none'; style-src 'unsafe-inline'; font-src data:; sandbox"
    :"default-src 'none'; sandbox";
  return new Response(new Uint8Array(resource.bytes),{headers:{
    "Content-Type":resource.type,
    "Cache-Control":"private, no-store",
    "Content-Security-Policy":policy,
    "X-Content-Type-Options":"nosniff",
    "Cross-Origin-Resource-Policy":"same-origin",
  }});
}
