
# ==========================================
# Stage 1: Build React frontend
# ==========================================
FROM node:22-alpine AS frontend-build

WORKDIR /workspace/frontend

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./

# Production API uses the same domain as Spring Boot
ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

ARG VITE_WS_BASE_URL=
ENV VITE_WS_BASE_URL=${VITE_WS_BASE_URL}

RUN npm run build


# ==========================================
# Stage 2: Build Spring Boot backend
# ==========================================
FROM maven:3.9-eclipse-temurin-23 AS backend-build

WORKDIR /workspace/backend

COPY backend/ ./

# Include the React production build in Spring Boot
COPY --from=frontend-build /workspace/frontend/dist/ ./src/main/resources/static/

RUN mvn -B -DskipTests package


# ==========================================
# Stage 3: Run application
# ==========================================
FROM eclipse-temurin:23-jre

WORKDIR /app

COPY --from=backend-build /workspace/backend/target/*.jar app.jar

# TiDB Cloud SSL truststore
COPY --from=backend-build /workspace/backend/src/main/resources/certs/tidb-truststore.p12 /app/certs/tidb-truststore.p12

EXPOSE 8080

ENTRYPOINT ["sh", "-c", "java -Dserver.port=${PORT:-8080} -jar app.jar"]
