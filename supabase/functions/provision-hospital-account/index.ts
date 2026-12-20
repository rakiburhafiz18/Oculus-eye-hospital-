const allowed=new Set(['https://rakiburhafiz18.github.io','https://www.oculuseyehospitalnagaon.com','https://oculuseyehospitalnagaon.com','https://oculuseyehospitalassam.com','https://www.oculuseyehospitalassam.com']);
const base=Deno.env.get('SUPABASE_URL')!,service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const today=()=>new Date(Date.now()+330*60000).toISOString().slice(0,10);
const text=(v:unknown,max:number)=>typeof v==='string'?v.trim().slice(0,max+1):'';
Deno.serve(async req=>{
 const origin=req.headers.get('Origin')||'';
 const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':allowed.has(origin)?origin:'https://rakiburhafiz18.github.io','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
 const reply=(status:number,body:unknown)=>new Response(JSON.stringify(body),{status,headers});
 if(origin&&!allowed.has(origin))return reply(403,{error:'Origin not allowed'});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply(405,{error:'Method not allowed'});
 const auth=req.headers.get('Authorization')||'';
 if(!auth.startsWith('Bearer ')||!service||!base)return reply(401,{error:'Sign in required'});
 const call=async(path:string,method='GET',body?:unknown,authorization='Bearer '+service,extra:Record<string,string>={})=>fetch(base+path,{method,headers:{apikey:service,Authorization:authorization,...(body===undefined?{}:{'Content-Type':'application/json'}),...extra},body:body===undefined?undefined:JSON.stringify(body)});
 let createdId='';
 try{
 const u=await call('/auth/v1/user','GET',undefined,auth);
 if(!u.ok)return reply(401,{error:'Session expired. Sign in again.'});
 const user=await u.json();const isAdmin=user.app_metadata?.hospital_admin===true||user.app_metadata?.hospital_admin==='true';
 const raw=await req.text();if(raw.length>16000)return reply(400,{error:'Request too large'});
 let data;try{data=JSON.parse(raw)}catch{return reply(400,{error:'Invalid request'})}
 const type=data.type;
 if(!['staff','camp_staff','pharmacy'].includes(type))return reply(400,{error:'Invalid account type'});
 if(type==='pharmacy'){
 if(!isAdmin){const access=await call('/rest/v1/camp_arranger_access?select=user_id&user_id=eq.'+encodeURIComponent(user.id)+'&active=eq.true');if(!access.ok||!(await access.json()).length)return reply(403,{error:'Camp staff access required'});}
 }else if(!isAdmin)return reply(403,{error:'Administrator access required'});
 const email=text(data.email,254).toLowerCase(),password=typeof data.password==='string'?data.password:'';
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||password.length<10||password.length>72||!/[A-Za-z]/.test(password)||!/[0-9]/.test(password))return reply(400,{error:'Enter a valid email and a password of 10–72 characters containing letters and numbers.'});
 let name=text(data.name,100),camp=null,campId=null;
 if(type==='staff'&&(name.length<2||name.length>100))return reply(400,{error:'Enter staff name'});
 if(type==='pharmacy'){
 if(data.camp_id){if(!uuid.test(data.camp_id))return reply(400,{error:'Invalid camp'});campId=data.camp_id;const check=await call('/rest/v1/eye_camps?select=id&id=eq.'+campId+'&completed=eq.false&camp_date=gte.'+today());if(!check.ok||!(await check.json()).length)return reply(400,{error:'Camp is closed or unavailable'});}
 else {const d=data.camp||{};camp={title:text(d.title,120),host_name:text(d.host_name,120),host_contact:text(d.host_contact,40),camp_date:text(d.camp_date,10),venue:text(d.venue,220),description:text(d.description,600),start_time:text(d.start_time,5),end_time:text(d.end_time,5),published:d.published===true,accepting:d.accepting===true};if(camp.title.length<2||camp.title.length>120||camp.host_name.length<2||camp.host_name.length>120||camp.host_contact.length>40||!camp.host_contact||camp.venue.length<2||camp.venue.length>220||camp.description.length>600||!/^\d{4}-\d{2}-\d{2}$/.test(camp.camp_date)||camp.camp_date<today()||!/^([01]\d|2[0-3]):[0-5]\d$/.test(camp.start_time)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(camp.end_time)||camp.start_time>=camp.end_time)return reply(400,{error:'Enter valid pharmacy name, contact, future/today date, venue and camp times.'});}
 }
 const create=await call('/auth/v1/admin/users','POST',{email,password,email_confirm:true});
 if(!create.ok){const e=await create.json().catch(()=>({}));if(create.status===422||e.error_code==='email_exists'||e.code==='email_exists'||e.error_code==='user_already_exists')return reply(409,{error:'Email may already have an account or password was rejected. Use existing account assignment; passwords are never overwritten.'});return reply(400,{error:'Account could not be created. Check email and password requirements.'})}
 const result=await create.json();createdId=result.id||result.user?.id;
 if(!uuid.test(createdId))return reply(500,{error:'Account creation could not be confirmed. Check the account before retrying.'});
 let assigned;
 if(type==='staff')assigned=await call('/rest/v1/reception_staff_access','POST',{user_id:createdId,staff_name:name,email,status:'approved'},undefined,{Prefer:'return=minimal'});
 else if(type==='camp_staff')assigned=await call('/rest/v1/camp_arranger_access','POST',{user_id:createdId,email,active:true},undefined,{Prefer:'return=minimal'});
 else assigned=await call('/rest/v1/rpc/provision_camp_account_assignment','POST',{p_user:createdId,p_email:email,p_camp:campId,p_details:camp});
 if(!assigned.ok){const deleted=await call('/auth/v1/admin/users/'+createdId,'DELETE');return reply(500,{error:deleted.ok?'Account setup failed and the new login was removed. Check details and try again.':'Account exists but access setup failed. Contact admin before retrying.'});}
 const id=type==='pharmacy'?await assigned.json():null;
 return reply(200,{ok:true,type,camp_id:id});
 }catch{return reply(500,{error:createdId?'Account may exist; verify access before retrying.':'Unable to process request. Please try again.'})}
});