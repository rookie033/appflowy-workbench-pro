# ===== 多阶段构建：前端编译 + 后端运行 =====
# 阶段1：构建 Vue 前端
FROM node:22-alpine AS web-builder
WORKDIR /web
COPY web/package*.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
RUN npm run build

# 阶段2：后端运行环境
FROM node:22-alpine
WORKDIR /app
# 后端依赖
COPY server/package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
# 后端源码
COPY server/src ./src
# 前端构建产物
COPY --from=web-builder /web/dist /app/web/dist

ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0 \
    DB_PATH=/app/data/workbench.db \
    STATIC_DIR=/app/web/dist
RUN mkdir -p /app/data
VOLUME ["/app/data"]
EXPOSE 3000

CMD ["node", "src/app.js"]
