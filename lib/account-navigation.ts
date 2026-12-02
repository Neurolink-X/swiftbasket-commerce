export const accountSections=['profile','orders','addresses','wishlist','support','product-requests','listing-reports','rfqs','returns','business','payments','security','notifications','privacy'] as const;
export type AccountSection=typeof accountSections[number];
export function isAccountSection(value:unknown):value is AccountSection{return typeof value==='string'&&(accountSections as readonly string[]).includes(value)}
export function accountHref(section:AccountSection){return '/account/'+section}

/** Preserve only section-specific intent across sign-in; never copy arbitrary redirect parameters. */
export function accountResumeHref(section:AccountSection,search:string){const input=new URLSearchParams(search),out=new URLSearchParams();const keys=section==='orders'||section==='payments'?['order']:section==='support'?['ticket']:section==='listing-reports'?['product']:section==='product-requests'?['title','pin']:[];for(const key of keys){const v=input.get(key);if(!v)continue;if(key==='title'){out.set(key,v.slice(0,120));continue}if(key==='pin'?/^[1-9][0-9]{5}$/.test(v):/^[A-Za-z0-9_-]{1,100}$/.test(v))out.set(key,v)}return accountHref(section)+(out.size?'?'+out.toString():'')}
