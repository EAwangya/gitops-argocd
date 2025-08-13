# Use the official Node.js 20 LTS image
FROM node:20-alpine

# Set the working directory inside the container
WORKDIR /usr/src/app

# Copy package.json and package-lock.json to install dependencies
# This step is separated to leverage Docker's layer caching.
# If only app.js changes, dependencies won't be reinstalled.
COPY ./src/package*.json ./

# Install application dependencies
RUN npm install

# Copy the rest of the application code
COPY ./src/app.js .
COPY ./src/getSecret.js .


# Expose the port the Node.js app listens on
EXPOSE 3000

# Command to run the application
CMD ["npm", "start"]
