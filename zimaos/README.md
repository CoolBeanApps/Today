# Today on Zima OS

This folder is the server half of Today. It runs one private container and keeps all accounts, tasks, and server backups in the Docker volume named `today-data`.

The release bundle includes a ready-to-upload Portainer build-context archive plus `portainer-stack.yml`. That is the recommended Zima OS installation path because your server already uses Portainer.

## First installation in Portainer

1. Extract the `Today-v0.8.1-zimaos-package.zip` file somewhere convenient.
2. Open Portainer on Zima OS and go to **Images** → **Build a new image**.
3. Choose **Upload**, upload `Today-v0.8.1-portainer-build-context.tar.gz`, name the image `today:0.8.1`, then build it.
4. Go to **Stacks** → **Add stack**. Name it `today`, then upload or paste `portainer-stack.yml` and deploy it.
5. Open `http://YOUR_ZIMA_LAN_IP:8094` in a desktop browser. Create the first Today account there.

The same browser address is the desktop app: categories and calendar are on the left, the task list is centered, and sync, settings, backups, and recently deleted tasks are on the right.

## Connect Android

In the Android app, open **Settings** → **Connect your server**. Enter either `YOUR_ZIMA_LAN_IP:8094` or your private Tailscale IP with `:8094`, then sign in with the account you just created. If you already made local tasks on the phone, they are merged into your account after signing in.

## Updates and data safety

- Do not delete the `today-data` Docker volume. It contains the server database and its stored CSV backups.
- Rebuilding or redeploying the `today` stack keeps that volume intact.
- A GitHub release can provide the next ZimaOS package through the app's **Settings → GitHub updates** screen. Download it, build its included context as the displayed image tag, then redeploy its included stack. Portainer asks you to make that server-side change deliberately; the phone app does not remotely modify your Docker stack.
- Use the app's Backups screen to create and export CSV copies whenever you want an extra portable backup.
- Keep port `8094` private to your LAN or Tailscale. Do not expose it through router port forwarding.

## Alternative compose setup

If you ever use a Zima OS terminal or SSH instead of Portainer, run this from the project root:

```bash
docker compose up -d --build
```

`docker-compose-build.yml` is provided for a compose workflow that starts from this `zimaos` folder.
