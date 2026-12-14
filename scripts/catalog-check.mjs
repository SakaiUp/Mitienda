import {randomUUID} from "node:crypto";
import {put,get,del,head} from "@vercel/blob";
import {read,write} from "../server/storage.js";
const note=(...args)=>console.log("catalog-check",...args);
if(process.env.VERCEL_ENV==="preview" && (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)){
 for (const n of [1150,5400]) {
  const key="checks/"+randomUUID()+".json",path="preview/"+key;
  let created;
  try {
  const data={products:[{id:"one",name:"Llavero de prueba",price:30,description:"a".repeat(n)}]};
  created=await write(key,data);
  for(const step of ["create","edit","delete"]) {
   const current=await read(key);
   const info=await head(path);
   const item=await get(path,{access:"private",useCache:false,headers:{"Accept-Encoding":"identity"}});
   await new Response(item.stream).text();
   note(n,step,"equal",current.etag===info.etag,"weak",current.etag.startsWith("W/"),"identity",item.blob.etag===info.etag);
   if(step==="create")current.data.products.push({id:"two",name:"Azul",price:55});
   if(step==="edit")current.data.products[0].price=35;
   if(step==="delete")current.data.products[1]={id:"two",removed:true};
   try{await write(key,current.data,current.etag);note(step,"ok")}
   catch(e){note(step,"failed",e.constructor.name,e.message?.slice(0,100));await write(key,current.data,info.etag);note("head succeeded")}
  }
 }finally{if(created){await del(created.url);note("cleaned")}}
 }
}