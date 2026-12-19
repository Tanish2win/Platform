import {createServer} from 'node:http';
// Empty, disposable PostgREST-shaped fixture for compilation and smoke testing.
// Does NOT simulate authentication, transactions, RLS or external services.
createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 res.setHeader('content-type','application/json');res.setHeader('content-range','*/0');
 if(url.pathname.startsWith('/rest/v1/')){res.end('[]');return}
 if(url.pathname.startsWith('/auth/v1/')){res.statusCode=401;res.end(JSON.stringify({message:'No session'}));return}
 res.statusCode=404;res.end('{}');
}).listen(54321,'127.0.0.1',()=>console.log('Mock catalogue ready'));
