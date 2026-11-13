#!/bin/bash
# Ardublocks Server Setup & Uninstall Script
# Sets up the Ardublocks server as a systemd service and optionally configures Nginx.

set -e

APP_NAME="ardublocks-server"
BIN_PATH="/usr/local/bin/$APP_NAME"
SERVICE_FILE="/etc/systemd/system/$APP_NAME.service"
USER="ardublocks"

if [ "$EUID" -ne 0 ]; then
  echo "Please run as root (sudo)"
  exit 1
fi

install() {
    echo "Installing $APP_NAME..."
    
    if [ ! -f "$APP_NAME" ]; then
        echo "Error: Could not find $APP_NAME executable in the current directory."
        echo "Make sure to run this script from the directory containing the server binary."
        exit 1
    fi

    # Create dedicated user
    if ! id "$USER" &>/dev/null; then
        useradd -r -s /bin/false $USER
    fi

    # Install binary
    cp $APP_NAME $BIN_PATH
    chmod 755 $BIN_PATH
    chown $USER:$USER $BIN_PATH

    # Create systemd service
    cat > $SERVICE_FILE <<EOF
[Unit]
Description=Ardublocks Web Server
After=network.target

[Service]
Type=simple
User=$USER
ExecStart=$BIN_PATH
Restart=on-failure
# Environment=WAILS_VITE_PORT=8080

[Install]
WantedBy=multi-user.target
EOF

    systemctl daemon-reload
    systemctl enable $APP_NAME
    systemctl start $APP_NAME

    echo "$APP_NAME installed and started as a systemd service."
    
    echo -n "Do you want to configure an Nginx reverse proxy? (y/n) "
    read -r response
    if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
        configure_nginx
    fi
}

configure_nginx() {
    if ! command -v nginx &> /dev/null; then
        echo "Nginx is not installed. Please install it first."
        return
    fi
    
    echo -n "Enter the domain name (e.g., ardublocks.local): "
    read -r domain
    
    cat > /etc/nginx/sites-available/$APP_NAME <<EOF
server {
    listen 80;
    server_name $domain;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    }
}
EOF

    ln -sf /etc/nginx/sites-available/$APP_NAME /etc/nginx/sites-enabled/
    nginx -t && systemctl restart nginx
    echo "Nginx reverse proxy configured for $domain."
}

uninstall() {
    echo "Uninstalling $APP_NAME..."
    
    systemctl stop $APP_NAME || true
    systemctl disable $APP_NAME || true
    rm -f $SERVICE_FILE
    systemctl daemon-reload
    
    rm -f $BIN_PATH
    
    if id "$USER" &>/dev/null; then
        userdel $USER || true
    fi

    if [ -f "/etc/nginx/sites-available/$APP_NAME" ]; then
        rm -f "/etc/nginx/sites-available/$APP_NAME"
        rm -f "/etc/nginx/sites-enabled/$APP_NAME"
        systemctl restart nginx || true
    fi

    echo "$APP_NAME successfully uninstalled."
}

case "$1" in
    install)
        install
        ;;
    uninstall)
        uninstall
        ;;
    *)
        echo "Usage: $0 {install|uninstall}"
        exit 1
esac
