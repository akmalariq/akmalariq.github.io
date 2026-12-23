process.env.PORT = '3070';
process.env.HOST = '127.0.0.1';
// process.env.PUBLIC = 'off';   // closes rooms with strangers
await import('./server.js');
