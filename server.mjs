process.env.PORT = '3070';
process.env.HOST = '127.0.0.1';
// process.env.PUBLIC = 'on';   // opens rooms with strangers
await import('./server.js');
