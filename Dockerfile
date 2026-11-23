FROM node:20-alpine

# Cài đặt ffmpeg để tối ưu hóa video tải lên
RUN apk add --no-cache ffmpeg

WORKDIR /app

# Tối ưu cache: copy package files và cài dependencies trước
COPY package*.json ./
RUN npm ci --omit=dev || npm install --omit=dev

# Copy toàn bộ mã nguồn
COPY . .

# Tạo thư mục data và uploads nếu chưa có
RUN mkdir -p /app/data /app/public/uploads

EXPOSE 8000

ENV NODE_ENV=production \
    PORT=8000 \
    HOST=0.0.0.0

CMD ["node", "server.js"]
