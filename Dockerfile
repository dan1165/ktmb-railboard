# Stage 1: Build the application
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package descriptors
COPY package*.json ./

# Install all dependencies including devDependencies for building
RUN npm ci

# Copy the rest of the application files
COPY . .

# Build both frontend assets and backend server
RUN npm run build

# Stage 2: Create production runtime image
FROM node:20-alpine AS runner

WORKDIR /app

# Set production environment
ENV NODE_ENV=production

# Copy package descriptors and built artifacts from the builder stage
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/dist ./dist

# Install only production dependencies to keep the image slim
RUN npm ci --only=production

# Expose port 3000
EXPOSE 3000

# Start the compiled server
CMD ["npm", "run", "start"]
