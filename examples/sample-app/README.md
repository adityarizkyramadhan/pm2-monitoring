# sample-app

Tiny HTTP service so the PM2 dashboard has something to monitor.

```bash
cd examples/sample-app
pm2 start ecosystem.config.js
pm2 ls                       # confirm it's running
curl http://localhost:5050   # exercise the endpoint
```

Open the dashboard — `sample-app` appears live, with CPU/memory updating every few seconds. Try **Restart**, **Reload**, and **View logs** on it; the heartbeat lines (`[sample-app] heartbeat —`) print every 5 s so the logs modal shows fresh output.

Clean up:

```bash
pm2 delete sample-app
```
