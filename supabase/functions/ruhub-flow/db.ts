// Deno Edge adapter for RUHUB Flow's existing SQLite-style repository methods.
// All SQL is parameterized and runs server-side. Never expose SUPABASE_DB_URL to the browser.
import postgres from 'npm:postgres@3.4.7';
const url=Deno.env.get('SUPABASE_DB_URL');
if(!url)throw Error('Missing SUPABASE_DB_URL');
const sql=postgres(url,{prepare:false,max:3,idle_timeout:20,connect_timeout:10});
function parametrize(q:string){
 // SQL from the application's fixed source only, not from user input.
 let index=0;
 return q.replace(/\?/g,()=>'$'+(++index));
}
type Statement={execute:(tx?:any)=>Promise<any>};
export const db={
 prepare(query:string){
  const values:unknown[]=[];
  const compiled=parametrize(query);
  const statement={
   bind(...params:unknown[]){values.splice(0,values.length,...params);return statement},
   async execute(tx:any=sql){
    const rows:any=await tx.unsafe(compiled,values);
    return {results:Array.from(rows),meta:{changes:Number(rows.count??rows.length??0)}};
   },
   async first(){return (await statement.execute()).results[0]??null},
   async all(){const {results}=await statement.execute();return {results}},
   async run(){return await statement.execute()}
  };
  return statement;
 },
 async batch(statements:Statement[]){
  return await sql.begin(async tx=>{
   const out=[];
   for(const statement of statements)out.push(await statement.execute(tx));
   return out;
  });
 }
};
