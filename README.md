this is the game 2048 but with an attached to a credits API backend.

how to run.

step  1
use python to run a http server on port 8080

step 2 
serve the credits curl proxy
in terminal run $node credits_curl_proxy.js

the proxy serves....
1.Authentication API: http://127.0.0.1:3000/api/auth
2.Credits API: http://127.0.0.1:3000/api/credits
3.Feature API: http://127.0.0.1:3000/api/features

step 3
open the browser at http://127.0.0.1:8080/index.html