FROM node:22-slim
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY ./services/payment/package*.json ./services/payment/
RUN cd services/payment && npm ci --omit=dev

COPY services/payment ./services/payment
COPY shared ./shared

WORKDIR /app/services/payment
EXPOSE 8006

CMD ["npm", "start"]
