FROM node:22-slim
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY ./services/file/package*.json ./services/file/
RUN cd services/file && npm ci --omit=dev

COPY services/file ./services/file
COPY shared ./shared

WORKDIR /app/services/file
EXPOSE 8003

CMD ["npm", "start"]
