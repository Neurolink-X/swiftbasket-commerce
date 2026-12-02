export interface QueryResult {results?:any[];meta:{changes:number};success?:boolean}
export interface Statement {bind(...values:any[]):Statement;first():Promise<any>;all():Promise<QueryResult>;run():Promise<QueryResult>}
export interface DatabaseBinding {prepare(query:string):Statement;batch(statements:Statement[]):Promise<QueryResult[]>}
