import { ImageResponse } from "next/og";
import { TOKEN } from "@/components/tokens";
export const size = { width: 64, height: 64 };
export const contentType = "image/png";
export default function Icon() {
  return new ImageResponse((<div style={{width:"100%",height:"100%",display:"flex",alignItems:"center",justifyContent:"center",background:TOKEN.accent,borderRadius:12,color:TOKEN.surface,fontSize:42,fontWeight:800}}>A</div>), size);
}
