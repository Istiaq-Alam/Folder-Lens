# Extensionless build file — detected by name, not by extension.
FROM nginx:1.27-alpine

LABEL org.opencontainers.image.title="folder-lens-demo"

COPY index.html /usr/share/nginx/html/index.html
COPY assets/ /usr/share/nginx/html/assets/

EXPOSE 80
HEALTHCHECK CMD wget -qO- http://localhost/ || exit 1
