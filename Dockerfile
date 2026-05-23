FROM node:20-alpine

WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm ci

# Copy the rest of the application files
COPY . .

# Build the project (if they want to run preview)
RUN npm run build

# Expose Vite dev server port (5173) and preview port (4173)
EXPOSE 5173 4173

# Default command to run dev server
CMD ["npm", "run", "dev", "--", "--host"]
