export const accountSections=['profile','orders','addresses','wishlist','support','product-requests','listing-reports','rfqs','returns','business','payments','security','notifications','privacy'] as const;
export type AccountSection=typeof accountSections[number];
export function isAccountSection(value:unknown):value is AccountSection{return typeof value==='string'&&(accountSections as readonly string[]).includes(value)}
export function accountHref(section:AccountSection){return '/account/'+section}
