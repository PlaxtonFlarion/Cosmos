import {access,readFile} from 'node:fs/promises';
const slugs=['appserver','memrix','framix','fabric','mind','aether'];
const routes=['','macrocosm/','microcosm/','atlas/','downloads/',...slugs.flatMap(s=>['macrocosm/'+s+'/','microcosm/'+s+'/'])];
for(const route of routes){const p='dist/'+route+'index.html';await access(p);const html=await readFile(p,'utf8');if(!html.includes('<title>')||!html.includes('id="main"'))throw new Error('Missing document shell: '+p);for(const [,href] of html.matchAll(/href="(\/[^"#?]*)"/g)){if(href.endsWith('/'))await access('dist'+href+'index.html');else await access('dist'+href);}}
console.log('Verified '+routes.length+' static pages and internal links.');
