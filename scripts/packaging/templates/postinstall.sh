#!/bin/sh

# Create ardublocks user if it doesn't exist
if ! id "ardublocks" >/dev/null 2>&1; then
    useradd --system --no-create-home --shell /bin/false ardublocks
fi

# Add user to dialout group for serial port access (Arduino)
usermod -aG dialout ardublocks || true

# Set permissions
chown -R ardublocks:ardublocks /opt/ardublocks

# Install systemd service
if [ -d "/etc/systemd/system" ]; then
    cp /opt/ardublocks/ardublocks.service /etc/systemd/system/
    systemctl daemon-reload
    systemctl enable ardublocks
    systemctl start ardublocks
fi

# Optional Nginx configuration
if [ -d "/etc/nginx/sites-available" ] && [ -d "/etc/nginx/sites-enabled" ]; then
    cat << 'EOF' > /etc/nginx/sites-available/ardublocks
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF
    ln -sf /etc/nginx/sites-available/ardublocks /etc/nginx/sites-enabled/ardublocks
    systemctl reload nginx || true
fi

# Optional Apache configuration
if [ -d "/etc/apache2/sites-available" ] && [ -d "/etc/apache2/sites-enabled" ]; then
    cat << 'EOF' > /etc/apache2/sites-available/ardublocks.conf
<VirtualHost *:80>
    ProxyPreserveHost On
    ProxyPass / http://127.0.0.1:8080/
    ProxyPassReverse / http://127.0.0.1:8080/
</VirtualHost>
EOF
    ln -sf /etc/apache2/sites-available/ardublocks.conf /etc/apache2/sites-enabled/ardublocks.conf
    a2enmod proxy || true
    a2enmod proxy_http || true
    systemctl reload apache2 || true
fi

echo "Ardublocks Server installed and started successfully!"
