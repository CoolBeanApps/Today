#!/usr/bin/env bash
set -euo pipefail

repo="${1:-CoolBeanApps/Today}"
secret_name="TODAY_RELEASE_KEY_BASE64"
# This unlock string is deliberately non-secret. The private key is the
# credential and is encrypted by GitHub Actions as the secret above.
key_unlock="android"

for command in gh keytool base64 tr; do
  if ! command -v "$command" >/dev/null 2>&1; then
    echo "Missing required command: $command" >&2
    exit 1
  fi
done

if ! gh auth status --hostname github.com >/dev/null 2>&1; then
  echo "Sign in to GitHub in the browser window that opens."
  gh auth login --hostname github.com --web --git-protocol https
fi

existing_secret_names="$(gh secret list --repo "$repo" --json name --jq '.[].name')"
if printf '%s\n' "$existing_secret_names" | grep -Fxq "$secret_name"; then
  echo "$secret_name already exists. Refusing to replace the signing identity." >&2
  exit 1
fi

key_dir="$(mktemp -d)"
key_file="$key_dir/today-release.p12"
trap 'rm -rf "$key_dir"' EXIT

keytool -genkeypair \
  -keystore "$key_file" \
  -storetype PKCS12 \
  -storepass "$key_unlock" \
  -keypass "$key_unlock" \
  -alias today-release \
  -keyalg RSA \
  -keysize 4096 \
  -validity 36500 \
  -dname "CN=Today Release, OU=Cool Bean Apps, O=Cool Bean Apps, L=Baton Rouge, ST=Louisiana, C=US" \
  >/dev/null

base64 < "$key_file" | tr -d '\r\n' | gh secret set "$secret_name" --repo "$repo"
echo "Done. The signing key is now encrypted in GitHub Actions Secrets."
