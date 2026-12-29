FROM node:22-slim
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY ./services/project/package*.json ./services/project/
RUN cd services/project && npm ci --omit=dev

COPY services/project ./services/project
COPY shared ./shared

WORKDIR /app/services/project
EXPOSE 8002

CMD ["npm", "start"]
