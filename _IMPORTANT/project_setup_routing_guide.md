# Multi-Project Hosting & Routing Setup

This repository/server setup hosts two separate Vue.js Single Page Applications (`portfolio` and `client`) alongside a WordPress installation (`wp-portfolio`) on a single Apache server using `mod_rewrite`.

## Directory Structure

Ensure your server's document root (e.g., `public_html/` or `www/`) matches the following layout:

```text
public_html/
├── .htaccess               # Master routing configuration
├── portfolio/              # Built production files for the 'portfolio' Vue app
│   ├── index.html
│   └── assets/
├── client/                 # Built production files for the 'client' Vue app
│   ├── index.html
│   └── assets/
└── wp-portfolio/           # WordPress installation root
    ├── index.php
    ├── wp-admin/
    ├── wp-content/
    └── wp-includes/
```

## Apache `.htaccess` Configuration

Place the following rules in your root `.htaccess` file. Ensure `mod_rewrite` is enabled on your Apache server.

### Option 1: `portfolio` served at the root domain (`yourdomain.com/`) — *Default*

Use this configuration if you want `portfolio` to act as your primary site at `/` while its files remain organized inside the `/portfolio/` folder, keeping `/client/` and `/wp-portfolio/` isolated on their own subpaths.

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /

  # ----------------------------------------------------------------------
  # 1. WORDPRESS (/wp-portfolio)
  # ----------------------------------------------------------------------
  RewriteRule ^wp-portfolio/index\.php$ - [L]
  RewriteCond %{REQUEST_URI} ^/wp-portfolio/ [NC]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /wp-portfolio/index.php [L]

  # ----------------------------------------------------------------------
  # 2. VUE SUB-PROJECT: CLIENT (/client)
  # ----------------------------------------------------------------------
  RewriteRule ^client/index\.html$ - [L]
  RewriteCond %{REQUEST_URI} ^/client/ [NC]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /client/index.html [L]

  # ----------------------------------------------------------------------
  # 3. VUE SUB-PROJECT: PORTFOLIO (Root / or /portfolio)
  # ----------------------------------------------------------------------
  # Serve 'portfolio' at the root domain (yourdomain.com/)
  # while its built files remain inside the /portfolio/ folder:
  RewriteCond %{REQUEST_URI} !^/wp-portfolio [NC]
  RewriteCond %{REQUEST_URI} !^/client [NC]
  RewriteCond %{REQUEST_URI} !^/portfolio [NC]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule ^(.*)$ /portfolio/$1 [L]

  # Handle Vue Router history mode for /portfolio
  RewriteRule ^portfolio/index\.html$ - [L]
  RewriteCond %{REQUEST_URI} ^/portfolio/ [NC]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /portfolio/index.html [L]
</IfModule>
```

### Option 2: All projects in explicit subdirectories (`/portfolio`, `/client`, `/wp-portfolio`)

If you prefer `portfolio` to be accessed strictly via `yourdomain.com/portfolio/` rather than taking over the root domain, replace **Section 3** above with:

```apache
  # ----------------------------------------------------------------------
  # 3. VUE SUB-PROJECT: PORTFOLIO (/portfolio)
  # ----------------------------------------------------------------------
  RewriteRule ^portfolio/index\.html$ - [L]
  RewriteCond %{REQUEST_URI} ^/portfolio/ [NC]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /portfolio/index.html [L]
```

## Important Project Configurations

Because these applications run inside subdirectories rather than the standard domain root, you must configure their base URLs so assets and client-side routes resolve properly.

### 1. Vue Applications (`portfolio` & `client`)

#### Vite Configuration (`vite.config.js`)

Set the `base` property so compiled JS, CSS, and image paths point to the correct URL path:

* **For `portfolio`:**
  * Use `base: '/'` (or omit it) if using **Option 1** (served at root domain `yourdomain.com/`). Apache will silently rewrite `/assets/...` requests to `/portfolio/assets/...`.
  * Use `base: '/portfolio/'` if using **Option 2** (served at `yourdomain.com/portfolio/`).

* **For `client`:**
  ```js
  import { defineConfig } from 'vite'
  import vue from '@vitejs/plugin-vue'

  export default defineConfig({
    base: '/client/',
    plugins: [vue()]
  })
  ```

#### Vue Router (`src/router/index.js`)

Pass the matching base path into `createWebHistory()` so HTML5 history mode works on page reloads and deep links:

```js
import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  // Match this to your Vite 'base' setting:
  // '/' for portfolio (Option 1), '/portfolio/' (Option 2), or '/client/' for client
  history: createWebHistory('/client/'),
  routes: [
    // ...your routes
  ]
})

export default router
```

### 2. WordPress (`wp-portfolio`)

1. **General Settings:**
   Log in to the WordPress Admin dashboard (`yourdomain.com/wp-portfolio/wp-admin`), navigate to **Settings > General**, and verify both URLs include the subdirectory:
   * **WordPress Address (URL):** `https://yourdomain.com/wp-portfolio`
   * **Site Address (URL):** `https://yourdomain.com/wp-portfolio`

2. **Permalinks:**
   Go to **Settings > Permalinks** and click **Save Changes** to ensure WordPress flushes its rewrite rules cleanly.

3. **Subfolder `.htaccess`:**
   If WordPress generates its own `.htaccess` file inside `/wp-portfolio/`, ensure its `RewriteBase` is set to `/wp-portfolio/` (or remove the duplicate file and let the root `.htaccess` handle all routing).

4. **WordPress REST API Requests:**
   When fetching WordPress content from either `portfolio` or `client`, target the subdirectory endpoint:
   `https://yourdomain.com/wp-portfolio/wp-json/wp/v2/...`

## Troubleshooting Checklist

* **Blank white screen on Vue apps:** Open browser DevTools (`F12`) and check the Network/Console tab. If assets return `404`, verify that `base` in `vite.config.js` matches the public URL path (`/` for `portfolio` under Option 1, and `/client/` for `client`) and rebuild (`npm run build`).
* **404 Error when refreshing a Vue sub-page:** Verify that `mod_rewrite` is active on Apache and that `AllowOverride All` is enabled in your Apache VirtualHost configuration so `.htaccess` rules are not ignored.
* **WordPress redirecting to root domain:** Check `wp-config.php` for hardcoded `WP_HOME` or `WP_SITEURL` constants overriding your dashboard settings.