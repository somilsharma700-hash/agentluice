import { ImageResponse } from "next/og";
export const alt = "Agent Louis — Website, WhatsApp, Social Media and Ads for local businesses";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function OpenGraphImage() {
  return new ImageResponse((<div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",justifyContent:"center",padding:"72px 88px",background:"#ffffff",color:"#0b1220",fontFamily:"sans-serif"}}><div style={{display:"flex",alignItems:"center",gap:18}}><div style={{width:64,height:64,borderRadius:16,background:"#2563eb",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:38,fontWeight:800}}>A</div><div style={{fontSize:44,fontWeight:800,letterSpacing:-1}}>Agent Louis</div></div><div style={{marginTop:52,fontSize:64,lineHeight:1.08,letterSpacing:-2,maxWidth:920,fontWeight:700}}>Website, WhatsApp, Social Media and Ads for local businesses.</div><div style={{marginTop:28,fontSize:26,color:"#475569"}}>Choose a plan, build from a template, manage everything from one dashboard.</div></div>), size);
}
