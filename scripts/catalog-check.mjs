import {randomUUID} from "node:crypto";
import {del, BlobPreconditionFailedError} from "@vercel/blob";
import {read,write} from "../server/storage.js";
import assert from "node:assert/strict";
if(process.env.VERCEL_ENV==="preview" && (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)){
for (const n of [1150,5400]){
const key="checks/"+randomUUID()+".json";
let created;
try{
const data={products:[{id:"one",name:"Llavero",description:"a".repeat(n),price:25}]};
created=await write(key,data);
const initial=await read(key);
initial.data.products.push({id:"two",name:"Azul",price:30});
await write(key,initial.data,initial.etag);
const added=await read(key);assert.equal(added.data.products.length,2);
console.log("catalog-check",n,"create ok");
added.data.products[1].price=28;
await write(key,added.data,added.etag);
const edited=await read(key);assert.equal(edited.data.products[1].price,28);
console.log("catalog-check",n,"edit ok");
await assert.rejects(write(key,data,added.etag),BlobPreconditionFailedError);
console.log("catalog-check",n,"concurrent write rejected");
edited.data.products[1]={id:"two",removed:true};
await write(key,edited.data,edited.etag);
const end=await read(key);assert.equal(end.data.products[1].removed,true);assert.deepEqual(end.data.products[0],data.products[0]);
console.log("catalog-check",n,"delete ok");
}finally{if(created){await del(created.url);console.log("catalog-check",n,"cleaned")}}
}
}