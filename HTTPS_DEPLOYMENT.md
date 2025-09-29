# 🔒 HTTPS Deployment Guide

This guide covers deploying your travel booking application with HTTPS support for secure transactions.

## 🚀 Quick Start (Development)

### 1. Generate Self-Signed Certificates (Local Testing)

**On Linux/macOS:**
```bash
chmod +x scripts/generate-ssl.sh
./scripts/generate-ssl.sh
```

**On Windows:**
```cmd
scripts\generate-ssl.bat
```

### 2. Enable HTTPS in Development
```bash
# Update your .env file
USE_HTTPS=true
HTTPS_PORT=3443
REDIRECT_HTTP=true
```

### 3. Start the Server
```bash
npm start
```

Access your app at: `https://localhost:3443`

## 🌐 Production Deployment

### Option 1: Let's Encrypt (Recommended)

**Install Certbot:**
```bash
# Ubuntu/Debian
sudo apt install certbot

# CentOS/RHEL
sudo yum install certbot
```

**Generate SSL Certificate:**
```bash
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com
```

**Update .env for Production:**
```bash
USE_HTTPS=true
HTTPS_PORT=443
HTTP_PORT=80
REDIRECT_HTTP=true
SSL_KEY_PATH=/etc/letsencrypt/live/yourdomain.com/privkey.pem
SSL_CERT_PATH=/etc/letsencrypt/live/yourdomain.com/fullchain.pem
NODE_ENV=production
```

### Option 2: Commercial SSL Certificate

1. Purchase SSL certificate from a trusted CA
2. Download certificate files
3. Update paths in .env:
```bash
SSL_KEY_PATH=./ssl/your-domain.key
SSL_CERT_PATH=./ssl/your-domain.crt
SSL_CA_PATH=./ssl/ca-bundle.crt
```

### Option 3: Cloudflare (Easiest)

1. Sign up for Cloudflare
2. Add your domain
3. Enable "Full (strict)" SSL/TLS encryption
4. Use Cloudflare's origin certificates
5. Deploy your app on HTTP (Cloudflare handles HTTPS)

## 🐳 Docker Deployment with HTTPS

**Dockerfile:**
```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY . .
EXPOSE 80 443

CMD ["npm", "start"]
```

**docker-compose.yml:**
```yaml
version: '3.8'
services:
  travel-app:
    build: .
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./ssl:/app/ssl:ro
      - ./.env:/app/.env:ro
    environment:
      - NODE_ENV=production
      - USE_HTTPS=true
```

## ☁️ Cloud Platform Deployment

### Heroku
```bash
# Heroku handles SSL automatically with custom domains
heroku create your-travel-app
heroku config:set NODE_ENV=production
heroku config:set USE_HTTPS=false  # Heroku handles this
git push heroku main
```

### AWS EC2 with Application Load Balancer
1. Deploy app on EC2 (HTTP only)
2. Create Application Load Balancer
3. Add SSL certificate to ALB
4. Route HTTPS traffic to EC2 instances

### Google Cloud Platform
```bash
gcloud app deploy
# GCP handles SSL automatically
```

### DigitalOcean App Platform
1. Connect your GitHub repo
2. Enable "Force HTTPS Redirects"
3. Add custom domain with SSL

## 🔧 Environment Variables Reference

```bash
# Required
AMADEUS_CLIENT_ID=your_client_id
AMADEUS_CLIENT_SECRET=your_client_secret

# Server Configuration
PORT=3000                    # Fallback port
HTTP_PORT=80                 # HTTP port (production)
HTTPS_PORT=443               # HTTPS port (production)

# HTTPS Settings
USE_HTTPS=true               # Enable HTTPS
REDIRECT_HTTP=true           # Redirect HTTP to HTTPS

# SSL Certificate Paths
SSL_KEY_PATH=./ssl/private.key
SSL_CERT_PATH=./ssl/certificate.crt
SSL_CA_PATH=./ssl/ca_bundle.crt

# Security
NODE_ENV=production          # Production mode
```

## 🛡️ Security Features Included

- **HSTS Headers**: Enforces HTTPS connections
- **CSP Headers**: Prevents XSS attacks
- **Security Headers**: X-Frame-Options, X-Content-Type-Options
- **CORS Configuration**: Restricts cross-origin requests
- **Input Validation**: Sanitizes user inputs
- **Rate Limiting**: Prevents API abuse

## 🔍 Testing HTTPS

### SSL Certificate Validation
```bash
# Check certificate
openssl x509 -in ssl/certificate.crt -text -noout

# Test HTTPS connection
curl -I https://localhost:3443

# Check SSL rating
# Visit: https://www.ssllabs.com/ssltest/
```

### Security Headers Test
```bash
curl -I https://yourdomain.com
```

## 🚨 Troubleshooting

### Common Issues

**Certificate Not Found:**
```
Error: ENOENT: no such file or directory, open './ssl/private.key'
```
- Run SSL generation script
- Check file paths in .env

**Port Already in Use:**
```
Error: listen EADDRINUSE: address already in use :::443
```
- Stop other services using port 443
- Use different port in development

**Self-Signed Certificate Warning:**
- **This is completely normal and expected for development!**
- Browser shows "Not Secure" or "Your connection is not private"
- Click "Advanced" → "Proceed to localhost (unsafe)" or "Continue to localhost"
- **Your connection IS actually encrypted**, just not verified by a trusted authority
- Use trusted certificates (Let's Encrypt, commercial CA) in production only

### Performance Optimization

**Enable HTTP/2:**
```javascript
// Add to index.js for HTTP/2 support
const http2 = require('http2');
const server = http2.createSecureServer(httpsOptions, app);
```

**Enable Compression:**
```bash
npm install compression
```

```javascript
const compression = require('compression');
app.use(compression());
```

## 📋 Production Checklist

- [ ] SSL certificate from trusted CA
- [ ] HTTPS redirect enabled
- [ ] Security headers configured
- [ ] Environment variables set
- [ ] Firewall configured (ports 80, 443)
- [ ] Domain DNS configured
- [ ] SSL certificate auto-renewal setup
- [ ] Monitoring and logging enabled
- [ ] Backup strategy implemented

## 🔄 SSL Certificate Renewal

**Let's Encrypt Auto-Renewal:**
```bash
# Add to crontab
0 12 * * * /usr/bin/certbot renew --quiet
```

**Manual Renewal:**
```bash
sudo certbot renew
sudo systemctl restart your-app
```

Your travel booking application is now ready for secure HTTPS deployment! 🚀🔒