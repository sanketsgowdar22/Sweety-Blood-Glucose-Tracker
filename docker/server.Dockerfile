FROM node:20-slim
WORKDIR /app
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/ .
EXPOSE 4000
CMD ["sh", "-c", "npm run migrate && node src/index.js"]
