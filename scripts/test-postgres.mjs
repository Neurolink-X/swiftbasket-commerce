import {build} from 'esbuild';import {spawnSync} from 'node:child_process';import {mkdirSync} from 'node:fs';
mkdirSync('outputs',{recursive:true});await build({entryPoints:['tests/postgres.test.ts'],bundle:true,packages:'external',platform:'node',format:'esm',target:'node24',outfile:'outputs/postgres.test.mjs'});
const r=spawnSync(process.execPath,['--test','outputs/postgres.test.mjs'],{stdio:'inherit'});process.exit(r.status??1);
