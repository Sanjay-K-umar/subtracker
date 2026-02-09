FROM node:20-alpine

WORKDIR /app

# Copy backend package files
COPY backend/package*.json ./

# Install production dependencies
RUN npm ci --omit=dev

# Copy backend source
COPY backend/src ./src
COPY backend/railway.json ./

# Expose port
EXPOSE 3001

# Start the server
CMD ["node", "src/index.js"]
