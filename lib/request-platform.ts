import {cache} from 'react';
import {readPlatform,defaultPlatform} from './platform';
import {postgresDatabase} from './postgres';
export const requestPlatform=cache(async()=>process.env.DATABASE_URL?readPlatform(postgresDatabase(process.env.DATABASE_URL)):defaultPlatform);
