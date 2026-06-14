# Single-image build: compiles the React client and runs the Node/Socket.io
# server that serves both the API (WebSockets) and the static client.
FROM node:20-slim

WORKDIR /app

# Install client deps and build the static bundle
COPY client/package*.json ./client/
RUN npm install --prefix client
COPY client ./client
RUN npm run build --prefix client

# Install server deps
COPY server/package*.json ./server/
RUN npm install --omit=dev --prefix server
COPY server ./server

ENV PORT=3001
EXPOSE 3001
CMD ["npm", "start", "--prefix", "server"]
