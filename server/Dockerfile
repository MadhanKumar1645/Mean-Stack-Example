# Use official Node.js image
FROM node:18

# Set working directory
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# Copy all server files
COPY . .

# Expose the server port
EXPOSE 5200

# Start the server
CMD ["npm", "start"]