import { readFileSync,writeFileSync } from 'node:fs'
const api=new URL(process.env.VITE_API_URL)
const host=new URL(process.env.VITE_PUBLIC_ORIGIN).hostname
if(!/^[a-z0-9.-]+$/.test(host)||!/^[a-z0-9.-]+$/.test(api.hostname))throw Error('Invalid deployment host')
writeFileSync('default.conf',readFileSync('nginx.conf','utf8')
 .replaceAll('__HOST__',host).replaceAll('__API_ORIGIN__',api.origin))
