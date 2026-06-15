FROM node:22-alpine

WORKDIR /app

# Copy package.json and install dependencies
COPY package.json package-lock.json* ./
RUN npm install

# Copy the rest of the dashboard code
COPY . .

# Expose port 3000 for the Vite/Tanstack app
EXPOSE 3000

# Start in development mode so we get live reloads
CMD ["npm", "run", "dev", "--", "--port", "3000", "--host", "0.0.0.0"]
