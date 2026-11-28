2048 – Credits API Backend Integration

This is the classic 2048 game, integrated with a backend connected to a Credits API.

How to Run

Follow these three steps to launch the application locally.

Step 1: Start the HTTP Server

Use Python to start an HTTP server on port "8080".

python -m http.server 8080

Step 2: Start the Credits cURL Proxy

Open a separate terminal and run:

node credits_curl_proxy.js

The proxy exposes the following API endpoints:

1. Authentication API
   
   http://127.0.0.1:3000/api/auth

2. Credits API
   
   http://127.0.0.1:3000/api/credits

3. Feature API
   
   http://127.0.0.1:3000/api/features

Step 3: Open the Game

Open your browser and navigate to:

http://127.0.0.1:8080/index.html

The 2048 game should now be accessible in your browser, with its Credits API backend proxy running.

---

Note: Keep both terminal sessions running while playing the game:

- Python HTTP server (port "8080").
- Node.js Credits cURL proxy (port "3000").