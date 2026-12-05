# Moduli Made by SC

Eseguire `node contact/test.mjs` dalla radice. Il test simula Turnstile e la posta.
Il Worker è separato da dist. Pubblicarlo con `wrangler deploy -c contact/wrangler.toml`.
Configurare TURNSTILE_SECRET come segreto del Worker, mai nei file pubblici.

Per aggiungere un sito, autorizzare il dominio nel widget Turnstile e nella lista hosts del modulo in worker.mjs. Per un nuovo modulo aggiungere un percorso e un oggetto subject e hosts nella mappa forms. Usare come action Turnstile il percorso senza slash. Inviare via POST JSON nome, email, messaggio e token. Solo HTTP 204 conferma la presa in carico. Il destinatario resta fisso nel Worker e nel binding. Verificare la ricezione prima di pubblicare il nuovo sito.
