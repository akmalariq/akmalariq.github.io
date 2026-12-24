process.env.PORT = '3070';
process.env.HOST = '127.0.0.1';
// process.env.PUBLIC = 'on';   // opens rooms with strangers
// process.env.DATA = '/path/to/a/folder';   // where feedback is kept. Without this: ./data next to this file
await import('./server.js');
