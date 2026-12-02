import {build} from 'esbuild';
import {mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
mkdirSync('outputs',{recursive:true});
await build({entryPoints:['tests/commerce.test.ts'],bundle:true,platform:'node',format:'esm',target:'node24',outfile:'outputs/commerce.test.mjs'});
const result=spawnSync(process.execPath,['--test','outputs/commerce.test.mjs'],{stdio:'inherit'});process.exit(result.status??1);
