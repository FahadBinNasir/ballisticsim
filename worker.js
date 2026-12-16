export default {
 async fetch(request,env) {
  const session=request.headers.get('Cookie')?.match(/(?:^|; *)lab=([a-f0-9-]{36})(?:;|$)/)?.[1] || crypto.randomUUID()
  const respond=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','Set-Cookie':'lab='+session+'; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Strict'}})
  if(request.method==='GET'){
   const {results}=await env.DB.prepare('SELECT payload FROM runs WHERE owner=? ORDER BY id DESC LIMIT 100').bind(session).all()
   return respond(results.map(row=>JSON.parse(row.payload)))
  }
  if(request.method!=='POST'||request.headers.get('Origin')!==new URL(request.url).origin)return respond(null,403)
  const body=await request.text()
  if(body.length>1024)return respond(null,413)
  const item=await new Response(body).json().catch(()=>null)
  if(!item?.c||typeof item.date!=='string'||!Number.isFinite(Date.parse(item.date))||!['speed','height','mass','diameter','angle','wind','cd','dt'].every(k=>Number.isFinite(item.c[k]))||item.c.dt<.01||item.c.mass<100||!['time','range','peak'].every(k=>Number.isFinite(item[k])))return respond(null,400)
  await env.DB.prepare('INSERT INTO runs(owner,payload) VALUES (?,?)').bind(session,body).run()
  return respond(true,201)
 }
}
