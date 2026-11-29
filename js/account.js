
(function (window, document) {
  "use strict";

  console.log("[Account] account.js loaded");

  /*
   * =========================================================
   * CONFIG
   * =========================================================
   */

  var AUTH_API =
    "http://127.0.0.1:3000/api/auth";

  var ECONOMY_PROXY =
    "http://127.0.0.1:3001/curl";

  var TOKEN_KEY =
    "drissnowAuthToken";

  var USER_KEY =
    "drissnowUser";

  var ECONOMY_REFRESH_INTERVAL = 1000;

  var economyTimer = null;
  var economyLoading = false;
  var activePlayerId = null;


  /*
   * =========================================================
   * DOM
   * =========================================================
   */

  var details =
    document.getElementById("account-details");

  var balance =
    document.getElementById("account-balance");

  var message =
    document.getElementById("account-message");

  var signout =
    document.getElementById("signout-button");


  /*
   * =========================================================
   * INITIAL DISPLAY
   * =========================================================
   */

  if (message) {
    message.textContent = "Account script loaded.";
    message.className = "account-message loading";
  }

  if (balance) {
    balance.textContent = "Loading balance...";
    balance.classList.add("loading");
  }


  /*
   * =========================================================
   * AUTH STORAGE
   * =========================================================
   */

  function getToken() {

    return localStorage.getItem(TOKEN_KEY);

  }


  function getStoredUser() {

    try {

      return JSON.parse(
        localStorage.getItem(USER_KEY) || "null"
      );

    } catch (error) {

      return null;

    }

  }


  function clearSession() {

    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);

  }


  /*
   * =========================================================
   * MESSAGE
   * =========================================================
   */

  function setMessage(text, type) {

    if (!message) return;

    message.textContent = text || "";

    message.className = "account-message";

    if (type) {
      message.classList.add(type);
    }

  }


  /*
   * =========================================================
   * FORMAT LABEL
   * =========================================================
   */

  function formatLabel(key) {

    return String(key)
      .replace(/_/g, " ")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/\b\w/g, function (letter) {
        return letter.toUpperCase();
      });

  }


  /*
   * =========================================================
   * SENSITIVE FIELDS
   * =========================================================
   */

  function isSensitive(key) {

    var sensitive = [
      "password",
      "password_hash",
      "token",
      "accessToken",
      "access_token",
      "refreshToken",
      "refresh_token",
      "secret",
      "secret_key",
      "secretKey"
    ];

    return sensitive.indexOf(key) !== -1;

  }


  /*
   * =========================================================
   * DISPLAY ONE FIELD
   * =========================================================
   */

  function addField(key, value) {

    if (!details || isSensitive(key)) return;

    var row = document.createElement("div");

    row.className = "account-detail";

    var label = document.createElement("span");

    label.className = "account-detail-label";
    label.textContent = formatLabel(key);

    var valueElement = document.createElement("span");

    valueElement.className = "account-detail-value";

    if (value !== null && typeof value === "object") {

      var pre = document.createElement("pre");

      pre.className = "account-detail-object";

      pre.textContent = JSON.stringify(value, null, 2);

      valueElement.appendChild(pre);

    } else if (value === null || value === undefined) {

      valueElement.textContent = "NULL";

    } else {

      valueElement.textContent = String(value);

    }

    row.appendChild(label);
    row.appendChild(valueElement);

    details.appendChild(row);

  }


  /*
   * =========================================================
   * DISPLAY ACCOUNT
   * =========================================================
   */

  function displayAccount(data) {

    if (!details) return;

    details.innerHTML = "";

    var account =
      data.account ||
      data.user ||
      data;

    if (!account || typeof account !== "object") {

      details.textContent = "No account data was returned.";

      return;

    }

    Object.keys(account).forEach(function (key) {

      addField(key, account[key]);

    });

    if (
      data.player &&
      typeof data.player === "object"
    ) {

      addField("player", data.player);

    }

    if (details.children.length === 0) {

      details.textContent =
        "No displayable account information.";

    }

  }


  /*
   * =========================================================
   * LOAD AUTHENTICATED USER
   * =========================================================
   */

  async function loadUserDetails() {

    var token = getToken();

    console.log(
      "[Account] Token exists:",
      !!token
    );

    if (!token) {

      setMessage("No login session found.", "error");

      setTimeout(function () {

        window.location.href = "signin.html";

      }, 1000);

      return null;

    }

    var response;

    try {

      response = await fetch(
        AUTH_API + "/me",
        {
          method: "GET",

          headers: {
            "Authorization": "Bearer " + token,
            "Accept": "application/json"
          }
        }
      );

    } catch (error) {

      console.error(
        "[Account] Authentication connection error:",
        error
      );

      throw new Error(
        "Cannot connect to authentication server on port 3000."
      );

    }

    var text = await response.text();

    console.log(
      "[Account] /me HTTP:",
      response.status
    );

    console.log(
      "[Account] /me response:",
      text
    );

    var data;

    try {

      data = JSON.parse(text);

    } catch (error) {

      throw new Error(
        "Authentication server returned invalid JSON."
      );

    }

    if (response.status === 401) {

      clearSession();

      window.location.href = "signin.html";

      return null;

    }

    if (!response.ok) {

      throw new Error(
        data.message || "Unable to load user details."
      );

    }

    displayAccount(data);

    try {

      localStorage.setItem(
        USER_KEY,
        JSON.stringify(
          data.account ||
          data.user ||
          data
        )
      );

    } catch (error) {

      console.warn(
        "[Account] Could not save user data:",
        error
      );

    }

    return data;

  }


  /*
   * =========================================================
   * GET PLAYER ID
   * =========================================================
   */

  function getPlayerId(data) {

    if (!data) return null;

    var account =
      data.account ||
      data.user ||
      data;

    if (account.playerId) {
      return account.playerId;
    }

    if (account.player_id) {
      return account.player_id;
    }

    if (account.player && account.player.id) {
      return account.player.id;
    }

    if (data.player && data.player.id) {
      return data.player.id;
    }

    var stored = getStoredUser();

    if (stored) {

      if (stored.playerId) {
        return stored.playerId;
      }

      if (stored.player_id) {
        return stored.player_id;
      }

      if (stored.player && stored.player.id) {
        return stored.player.id;
      }

    }

    return null;

  }


  /*
   * =========================================================
   * ECONOMY API REQUEST
   * =========================================================
   */


async function getEconomyBalance(playerId) {

  if (!playerId) {
    throw new Error("Player ID was not found.");
  }

  var token = getToken();

  if (!token) {
    throw new Error("Authentication token is missing.");
  }

  var requestBody = {
    path: "/game/economy/current",
    method: "POST",
    playerId: playerId,

    // The proxy reads this property and
    // forwards it as an Authorization header.
    authorization: "Bearer " + token,

    body: {}
  };

  console.log(
    "[Account Economy] Request:",
    requestBody
  );

  var response = await fetch(ECONOMY_PROXY, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json"
    },

    body: JSON.stringify(requestBody)
  });

  var text = await response.text();

  console.log(
    "[Account Economy] HTTP:",
    response.status
  );

  console.log(
    "[Account Economy] Raw response:",
    text
  );

  var data;

  try {
    data = JSON.parse(text);
  } catch (error) {
    throw new Error(
      "Economy proxy returned invalid JSON."
    );
  }

  if (!response.ok || data.success !== true) {
    throw new Error(
      data.message || "Economy API request failed."
    );
  }

  // Proxy wraps backend response inside data.
  var result = data.data;

  if (!result || result.success === false) {
    throw new Error(
      result && result.message
        ? result.message
        : "Economy balance request failed."
    );
  }

  var amount = Number(result.balance);

  if (!Number.isFinite(amount)) {
    throw new Error(
      "Economy API returned an invalid balance."
    );
  }

  if (balance) {
    balance.textContent = amount.toFixed(6);
    balance.classList.remove("loading");
  }

  console.log(
    "[Account Economy] DISPLAYED BALANCE:",
    amount
  );

  return result;
}


  /*
   * =========================================================
   * LOAD BALANCE
   * =========================================================
   */

  async function loadBalance(account) {

    var playerId = getPlayerId(account);

    console.log(
      "[Account Economy] Player ID:",
      playerId
    );

    if (!playerId) {

      throw new Error(
        "User details loaded, but no player ID was returned."
      );

    }

    activePlayerId = playerId;

    try {

      await getEconomyBalance(playerId);

      setMessage(
        "Account information loaded.",
        "success"
      );

    } catch (error) {

      console.error(
        "[Account Economy] Error:",
        error
      );

      setMessage(
        "Account loaded. " + error.message,
        "error"
      );

      throw error;

    }

  }


  /*
   * =========================================================
   * LIVE BALANCE REFRESH
   * =========================================================
   */

  async function refreshLiveBalance() {

    if (!activePlayerId || economyLoading) {
      return;
    }

    economyLoading = true;

    try {

      await getEconomyBalance(activePlayerId);

    } catch (error) {

      console.error(
        "[Account Economy] Refresh error:",
        error
      );

    } finally {

      economyLoading = false;

    }

  }


  function startLiveBalance() {

    if (economyTimer) {

      clearInterval(economyTimer);

    }

    economyTimer = setInterval(
      refreshLiveBalance,
      ECONOMY_REFRESH_INTERVAL
    );

    console.log(
      "[Account Economy] Live balance refresh started."
    );

  }


  /*
   * =========================================================
   * SIGN OUT
   * =========================================================
   */

  if (signout) {

    signout.addEventListener(
      "click",
      async function () {

        signout.disabled = true;

        signout.textContent = "SIGNING OUT...";

        var token = getToken();

        try {

          if (token) {

            await fetch(
              AUTH_API + "/signout",
              {
                method: "POST",

                headers: {
                  "Authorization": "Bearer " + token
                }
              }
            );

          }

        } catch (error) {

          console.warn(
            "[Account] Signout failed:",
            error
          );

        } finally {

          if (economyTimer) {
            clearInterval(economyTimer);
          }

          clearSession();

          window.location.href = "signin.html";

        }

      }
    );

  }


///new addition for back to game button

  // BACK TO GAME
document
  .getElementById("back-to-game")
  ?.addEventListener("click", function (event) {
    event.preventDefault();

    window.parent.postMessage(
      { type: "DRISSNOW_CLOSE_ACCOUNT" },
      window.location.origin
    );
  });

  /*
   * =========================================================
   * START ACCOUNT PAGE
   * =========================================================
   */

  async function start() {

    console.log(
      "[Account] Starting account page..."
    );

    try {

      setMessage(
        "Loading account...",
        "loading"
      );

      var account = await loadUserDetails();

      if (!account) {
        return;
      }

      /*
       * Fetch initial economy balance.
       */

      await loadBalance(account);

      /*
       * Start automatic balance refresh.
       */

      startLiveBalance();

    } catch (error) {

      console.error(
        "[Account] Fatal error:",
        error
      );

      if (balance && !activePlayerId) {

        balance.textContent =
          "Balance unavailable";

      }

      if (details && !details.children.length) {

        details.textContent =
          "Unable to load account information.";

      }

      setMessage(
        error.message ||
        "Unable to load account information.",
        "error"
      );

    }

  }


  /*
   * =========================================================
   * INITIALIZE
   * =========================================================
   */

  start();


  /*
   * =========================================================
   * CLEANUP
   * =========================================================
   */

  window.addEventListener(
    "beforeunload",
    function () {

      if (economyTimer) {

        clearInterval(economyTimer);

      }

    }
  );


})(window, document);
