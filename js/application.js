
(function(window, document) {
  "use strict";

  function boot() {

    // Backend configuration
    // Port 3001 = curl proxy
    // Port 3000 = Peanut Credits API
    window.PEANUT_CREDITS_PROXY_URL =
      "http://127.0.0.1:3001";

    // Default game configuration
    window.DrissnowAppData = {
      game: {
        gridSize: 4
      }
    };

    window.requestAnimationFrame(function() {
      try {

        // Initialize 2048
        var game = new GameManager(
          4,
          KeyboardInputManager,
          HTMLActuator,
          LocalStorageManager,
          CreditsManager
        );

        window.drissnowGame = game;

        console.log(
          "[DrissNow] 2048 initialized successfully"
        );

        // Initialize additional features
        if (typeof FeatureManager !== "undefined") {
          window.drissnowFeatures =
            new FeatureManager(game);
        }

        var redeemButton =
          document.querySelector(".redeem-button");

        var redeemInput =
          document.querySelector(".redeem-input");

        var redeemMessage =
          document.querySelector(".redeem-message");

        // Peanut code redemption
        if (redeemButton) {
          redeemButton.addEventListener(
            "click",
            async function(event) {

              if (event) {
                event.preventDefault();
              }

              if (redeemButton.dataset.loading === "true") {
                return;
              }

              try {

                var code =
                  (redeemInput.value || "").trim();

                if (!code) {
                  redeemMessage.textContent =
                    "Enter a peanut code.";

                  redeemMessage.className =
                    "redeem-message error";

                  return;
                }

                // Prevent duplicate submissions
                redeemButton.dataset.loading = "true";
                redeemButton.style.opacity = "0.6";

                redeemMessage.textContent =
                  "Redeeming your code...";

                redeemMessage.className =
                  "redeem-message";

                // Send redemption request
                var result =
                  await game.creditsManager.redeemCode(code);

                console.log(
                  "[DrissNow] Redemption response:",
                  result
                );

                if (!result || result.success !== true) {
                  throw new Error(
                    (result && result.message) ||
                    "Redemption failed."
                  );
                }

                // Display backend success message
                redeemMessage.textContent =
                  result.message ||
                  "Code redeemed successfully!";

                redeemMessage.className =
                  "redeem-message success";

                redeemInput.value = "";

                // Refresh balance
                var credits =
                  await game.creditsManager.getCredits();

                game.actuator.updateCredits(credits);

                // Start redeemed session
                var codeAmount =
                  Number(result.amount);

                if (
                  !isFinite(codeAmount) ||
                  codeAmount <= 0
                ) {
                  await game.setup();
                } else {
                  await game.startRedeemedRound(
                    codeAmount
                  );
                }

              } catch (error) {

                console.error(
                  "[DrissNow] Redemption error:",
                  error
                );

                // Show the actual backend/API error
                redeemMessage.textContent =
                  error.message ||
                  "Unable to redeem code. Please try again.";

                redeemMessage.className =
                  "redeem-message error";

              } finally {

                redeemButton.dataset.loading = "false";
                redeemButton.style.opacity = "1";

              }
            }
          );
        }

        // Keep game board square
        var gameContainer =
          document.querySelector(".game-container");

        function squareUpBoard() {
          if (!gameContainer) return;

          var width = gameContainer.offsetWidth;

          if (width > 0) {
            gameContainer.style.height =
              width + "px";
          }
        }

        squareUpBoard();

        window.addEventListener(
          "resize",
          squareUpBoard
        );

        window.addEventListener(
          "orientationchange",
          squareUpBoard
        );

      } catch (error) {

        console.error(
          "[DrissNow] Game initialization failed:",
          error
        );

        var message =
          document.querySelector(".redeem-message");

        if (message) {
          message.textContent =
            "Game initialization failed. Check the browser console.";

          message.className =
            "redeem-message error";
        }
      }
    });
  }

  boot();

})(window, document);
