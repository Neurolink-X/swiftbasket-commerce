import type {DatabaseBinding} from './database';
import {ApiError} from './domain';
/** Shared database fixed-window limit for verified accounts, independent of serverless instance count. */
export async function limitAccount(db:DatabaseBinding,actor:string,bucket:'write'|'checkout'|'media',now=Date.now()){
 const limit=bucket==='checkout'?12:bucket==='media'?15:120,window=Math.floor(now/60000);
 const result=await db.prepare("INSERT INTO api_rate_limits(actor_id,bucket,window_start,hits) VALUES(?,?,?,1) ON CONFLICT(actor_id,bucket) DO UPDATE SET hits=CASE WHEN api_rate_limits.window_start<excluded.window_start THEN 1 ELSE api_rate_limits.hits+1 END,window_start=excluded.window_start WHERE api_rate_limits.window_start<excluded.window_start OR (api_rate_limits.window_start=excluded.window_start AND api_rate_limits.hits<?) RETURNING hits").bind(actor,bucket,window,limit).first();
 if(!result)throw new ApiError(429,'Too many requests. Retry in a minute.');
}
