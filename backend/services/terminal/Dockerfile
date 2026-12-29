FROM node:22-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY ./services/terminal/package*.json ./services/terminal/
RUN cd services/terminal && npm ci --omit=dev

COPY services/terminal ./services/terminal
COPY shared ./shared

WORKDIR /app/services/terminal
EXPOSE 8005

CMD ["npm", "start"]
