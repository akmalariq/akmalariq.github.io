FROM node:22-alpine
WORKDIR /app
COPY package.json server.js pages.js chat.js blocklist.txt ./
COPY public ./public
RUN mkdir data && chown node:node data
USER node
EXPOSE 3000
CMD ["node", "server.js"]
