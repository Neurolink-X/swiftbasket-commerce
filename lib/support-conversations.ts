import type {DatabaseBinding} from './database';
import {ApiError,text,integer} from './domain';
export async function supportConversations(db:DatabaseBinding,actor:string,admin:boolean,method:string,id:string|undefined,body:any,url:URL){
 const all=async(q:string,...a:any[])=>((await db.prepare(q).bind(...a).all()).results||[]) as any[];
 const one=async(q:string,...a:any[])=>db.prepare(q).bind(...a).first() as Promise<any>;
 const stmt=(q:string,...a:any[])=>db.prepare(q).bind(...a);
 const page=integer(Number(url.searchParams.get('page')||1),'Page',1,10000);
 if(!id&&method==='GET'){
  const status=url.searchParams.get('status')||'',q=(url.searchParams.get('q')||'').trim().slice(0,100),where:string[]=[],args:any[]=[];
  if(!admin){where.push('t.user_id=?');args.push(actor)}
  if(status){if(!['open','resolved'].includes(status))throw new ApiError(400,'Invalid ticket status.');where.push('t.status=?');args.push(status)}
  if(q){const value='%'+q.replace(/[\\%_]/g,'\\$&')+'%';where.push("(t.subject LIKE ? ESCAPE '\\' OR t.id LIKE ? ESCAPE '\\')");args.push(value,value)}
  const rows=await all("SELECT t.id,t.subject,t.status,t.created_at,"+(admin?'a.name AS customer_name,':'')+"COALESCE((SELECT MAX(m.created_at) FROM ticket_messages m WHERE m.ticket_id=t.id),t.created_at) AS updated_at,(SELECT COUNT(*) FROM ticket_messages m WHERE m.ticket_id=t.id) AS messages FROM tickets t"+(admin?' JOIN accounts a ON a.id=t.user_id':'')+(where.length?' WHERE '+where.join(' AND '):'')+" ORDER BY CASE WHEN t.status='open' THEN 0 ELSE 1 END,updated_at DESC,t.id LIMIT 21 OFFSET ?",...args,(page-1)*20);
  return {items:rows.slice(0,20),page,hasMore:rows.length>20};
 }
 if(!id)throw new ApiError(404,'Ticket not found.');
 const ticket=await one('SELECT id,user_id,subject,body,status,reply,created_at FROM tickets WHERE id=?'+(admin?'':' AND user_id=?'),...admin?[id]:[id,actor]);
 if(!ticket)throw new ApiError(404,'Ticket not found.');
 if(method==='GET'){
  const messages=await all('SELECT id,author_role,body,resulting_status,created_at FROM ticket_messages WHERE ticket_id=? ORDER BY created_at DESC,id DESC LIMIT 41 OFFSET ?',id,(page-1)*40);
  return {ticket:{id:ticket.id,subject:ticket.subject,body:ticket.body,status:ticket.status,reply:ticket.reply,created_at:ticket.created_at},messages:messages.slice(0,40).reverse(),page,hasMore:messages.length>40};
 }
 if(method!=='POST')throw new ApiError(404,'Support action not found.');
 const message=text(body.message,'Message',5,2000),status=admin&&body.resolve===true?'resolved':'open',at=new Date().toISOString(),messageId=crypto.randomUUID();
 // The ticket and append-only message are committed together; an unsuccessful batch never loses a reply.
 await db.batch([stmt('INSERT INTO ticket_messages(id,ticket_id,actor_id,author_role,body,resulting_status,created_at) VALUES(?,?,?,?,?,?,?)',messageId,id,actor,admin?'admin':'customer',message,status,at),stmt('UPDATE tickets SET status=? WHERE id=?',status,id),stmt('INSERT INTO audit_log(actor_id,action,entity_id,created_at) VALUES(?,?,?,?)',actor,status==='resolved'?'ticket.resolved':'ticket.message',id,at)]);
 return {ok:true,id:messageId,status};
}
