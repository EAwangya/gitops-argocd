FROM nginx:latest

# Remove default conf
RUN rm /etc/nginx/conf.d/*

# Copy your fixed nginx.conf
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
