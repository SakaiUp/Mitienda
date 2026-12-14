import {randomUUID} from "node:crypto";
import {put,get,del,head} from "@vercel/blob";
const path="preview/checks/"+randomUUID()+".json";
const opts={access:"private",contentType:"application/json",addRandomSuffix:false};
const note=(...args)=>console.log("catalog-check",...args);
if(process.env.VERCEL_ENV==="preview" && (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)){
let created;
try{
 created=await put(path,JSON.stringify({products:[{name:"Ejemplo",price:20}]}),{...opts,allowOverwrite:false});
 const item=await get(path,{access:"private",useCache:false});
 const data=await new Response(item.stream).json();
 const tag=item.blob.etag;
 const meta=await head(path);
 note("created",!!created.etag,"get",!!tag,"quoted",tag.startsWith('"'),"equalsPut",created.etag===tag,"equalsHead",meta.etag===tag,"unquotedEquals",tag.replaceAll('"','')===meta.etag);
 data.products.push({name:"Ejemplo 2",price:22});
 for(const [test,condition] of [["original",tag?{ifMatch:tag}:{allowOverwrite:false}],["head",{ifMatch:meta.etag}],["clean",{ifMatch:tag.replaceAll('"','')}],["overwrite",{allowOverwrite:true}]]){
 try{await put(path,JSON.stringify(data),{...opts,...condition});note(test,"ok");break}
 catch(e){note(test,"failed",e.name,e.message?.replace(/[^a-zA-Z .]/g,'').slice(0,100))}
 }
}finally{if(created){await del(created.url);note("cleaned")}}
}